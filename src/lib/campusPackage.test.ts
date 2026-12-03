import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_SAMPLE_PACKAGES,
  createExampleDownloadPackage,
  HORIZON_TECH_PARK_PACKAGE,
  NORTHBRIDGE_UNIVERSITY_PACKAGE,
  RIVERSIDE_HOSPITAL_PACKAGE,
  SENTINEL_MILITARY_PACKAGE,
} from '../data/demoCampuses';
import {
  computeWorkspaceMetrics,
  detectPackageDuplicates,
  retrieveWorkspaceContext,
  validateArchiveEntryPath,
  validateCampusPackage,
} from './campusPackage';

test('All 4 sample campus packages and example download package pass schema v1.0 validation', () => {
  for (const pkg of [...ALL_SAMPLE_PACKAGES, createExampleDownloadPackage()]) {
    const res = validateCampusPackage(pkg);
    assert.equal(res.valid, true, `${pkg.manifest.name} failed validation: ${JSON.stringify(res.issues)}`);
  }
});

test('validateCampusPackage detects broken cross-references and missing fee currency/period', () => {
  const broken = structuredClone(NORTHBRIDGE_UNIVERSITY_PACKAGE);
  broken.facilities[0].departmentId = 'non-existent-dept';
  broken.services[0].feeAmount = 500;
  broken.services[0].feeCurrency = undefined;
  broken.services[0].feePeriod = undefined;

  const res = validateCampusPackage(broken);
  assert.equal(res.valid, false);
  assert.ok(res.issues.some((i) => i.path.includes('facilities[0].departmentId')));
  assert.ok(res.issues.some((i) => i.path.includes('services[0].feeAmount')));
});

test('validateArchiveEntryPath blocks ZipSlip, absolute paths, drive letters, and null bytes', () => {
  assert.equal(validateArchiveEntryPath('docs/handbook.md').safe, true);
  assert.equal(validateArchiveEntryPath('../escape.txt').safe, false);
  assert.equal(validateArchiveEntryPath('nested/../../etc/passwd').safe, false);
  assert.equal(validateArchiveEntryPath('/etc/passwd').safe, false);
  assert.equal(validateArchiveEntryPath('C:\\Windows\\system.ini').safe, false);
  assert.equal(validateArchiveEntryPath('good\0.txt').safe, false);
});

test('Editing, unpublishing, or deleting records immediately updates retrieval and metrics', () => {
  const pkg = structuredClone(NORTHBRIDGE_UNIVERSITY_PACKAGE);
  const before = retrieveWorkspaceContext(pkg, 'Northbridge Central Library');
  assert.ok(before.contextText.includes('Northbridge Central Library'));

  // Unpublish library
  pkg.facilities[0].approvalStatus = 'unpublished';
  const afterUnpublish = retrieveWorkspaceContext(pkg, 'Northbridge Central Library');
  assert.equal(afterUnpublish.contextText.includes('Northbridge Central Library'), false);

  const metrics = computeWorkspaceMetrics(pkg);
  assert.equal(metrics.draftOrUnpublishedTotal, 1);

  // Edit FAQ and check immediate update
  pkg.faqs[0].answer = 'Updated tuition circular text for testing.';
  const afterEdit = retrieveWorkspaceContext(pkg, 'tuition fees');
  assert.ok(afterEdit.contextText.includes('Updated tuition circular text for testing.'));
});

test('Workspace retrieval is strictly isolated between Hospital, Military, University, and Corporate campuses', () => {
  const hosp = retrieveWorkspaceContext(RIVERSIDE_HOSPITAL_PACKAGE, 'visiting hours and parking');
  assert.ok(hosp.contextText.includes('Riverside Hospital'));
  assert.equal(hosp.contextText.includes('Sentinel Military'), false);
  assert.equal(hosp.contextText.includes('Northbridge University'), false);

  const mil = retrieveWorkspaceContext(SENTINEL_MILITARY_PACKAGE, 'dining hall and gate pass');
  assert.ok(mil.contextText.includes('Sentinel Military Administrative Campus'));
  assert.equal(mil.contextText.includes('Riverside Hospital'), false);

  const corp = retrieveWorkspaceContext(HORIZON_TECH_PARK_PACKAGE, 'metro shuttle');
  assert.ok(corp.contextText.includes('Horizon Technology Park'));
  assert.equal(corp.contextText.includes('B.Tech'), false);
});

test('Broad fee query ("Give me fees for all branches") pulls the full fee schedule and coverage note', () => {
  const bundle = retrieveWorkspaceContext(NORTHBRIDGE_UNIVERSITY_PACKAGE, 'Give me fees for all branches');
  assert.equal(bundle.broadCoverageRequested, true);
  assert.ok(bundle.contextText.includes('Computer Science & Engineering'));
  assert.ok(bundle.contextText.includes('Electronics & Communication'));
  assert.ok(bundle.contextText.includes('Single rooms and other branches are not listed'));
});

test('detectPackageDuplicates identifies overlapping records before merge', () => {
  const dupes = detectPackageDuplicates(NORTHBRIDGE_UNIVERSITY_PACKAGE, {
    departments: [NORTHBRIDGE_UNIVERSITY_PACKAGE.departments[0]],
    facilities: [NORTHBRIDGE_UNIVERSITY_PACKAGE.facilities[0]],
  });
  assert.equal(dupes.length, 2);
});
