import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { parseUploadedPayload } from './fileParser';
import { createExampleDownloadPackage } from '../data/demoCampuses';

test('parseUploadedPayload parses real ZIP with valid JSON/CSV and blocks ZipSlip + executables', async () => {
  const zip = new JSZip();
  zip.file('campus-package.json', JSON.stringify(createExampleDownloadPackage()));
  zip.file('contacts.csv', 'name,location\nHelpdesk,Block A\nLibrary,Block B\n');
  zip.file('../escape.txt', 'malicious traversal');
  zip.file('scripts/payload.sh', 'echo unsafe');

  const zipBuf = await zip.generateAsync({ type: 'nodebuffer' });
  const results = await parseUploadedPayload([
    { originalname: 'bundle.zip', buffer: zipBuf, size: zipBuf.length },
  ]);

  assert.equal(results.length, 4);
  const pkgEntry = results.find((r) => r.fileName === 'campus-package.json');
  const csvEntry = results.find((r) => r.fileName === 'contacts.csv');
  const slipEntry = results.find((r) => r.fileName.includes('escape.txt'));
  const scriptEntry = results.find((r) => r.fileName.includes('payload.sh'));

  assert.equal(pkgEntry?.status, 'parsed');
  assert.equal(pkgEntry?.detectedType, 'campus_package');
  assert.equal(csvEntry?.status, 'parsed');
  assert.equal(csvEntry?.detectedType, 'tabular');
  assert.equal(csvEntry?.rowCount, 2);
  assert.equal(slipEntry?.status, 'rejected_unsafe');
  assert.equal(scriptEntry?.status, 'rejected_unsafe');
});

test('parseUploadedPayload reports corrupted ZIP honestly without crashing', async () => {
  const badBuf = Buffer.from('not-a-valid-zip-file');
  const results = await parseUploadedPayload([
    { originalname: 'broken.zip', buffer: badBuf, size: badBuf.length },
  ]);
  assert.equal(results.length, 1);
  assert.equal(results[0].status, 'failed');
  assert.match(results[0].reason || '', /Corrupted or invalid ZIP/i);
});
