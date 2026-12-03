import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileArchive,
  FileUp,
  Info,
  Loader2,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { createExampleDownloadPackage } from '../../data/demoCampuses';
import {
  createStableId,
  detectPackageDuplicates,
  slugifyCampus,
  validateCampusPackage,
} from '../../lib/campusPackage';
import { downloadCampusPackageZip, downloadJsonFile } from '../../lib/packageExport';
import {
  CAMPUS_CATEGORIES,
  getCategoryMeta,
  type CampusCategory,
  type CampusPackageV1,
  type ImportReport,
  type ParsedImportFile,
  type SetupDraft,
} from '../../types/platform';

const STAGES: Array<{ id: ImportReport['stage']; label: string }> = [
  { id: 'upload', label: 'Upload' },
  { id: 'extraction', label: 'Extraction' },
  { id: 'organization', label: 'Organization' },
  { id: 'review', label: 'Review' },
  { id: 'ready', label: 'Ready' },
];

export const ImportDataPage: React.FC = () => {
  const {
    activeProfile,
    localWorkspaces,
    createWorkspaceFromPackage,
    updateWorkspace,
    recordImportReport,
    saveSetupDraft,
    setActiveSetupDraftId,
    navigateGlobal,
    navigateWorkspace,
    pushToast,
  } = usePlatform();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [stage, setStage] = useState<ImportReport['stage']>('upload');
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [parsedFiles, setParsedFiles] = useState<ParsedImportFile[]>([]);
  const [targetWorkspaceId, setTargetWorkspaceId] = useState<string>('');
  const [campusName, setCampusName] = useState('');
  const [category, setCategory] = useState<CampusCategory>('custom');
  const [duplicatePolicy, setDuplicatePolicy] = useState<'skip' | 'append'>('skip');
  const [importing, setImporting] = useState(false);
  const [createdWorkspaceId, setCreatedWorkspaceId] = useState<string | null>(null);

  const detectedPackage = useMemo<CampusPackageV1 | null>(() => {
    const pkgFile = parsedFiles.find((f) => f.status === 'parsed' && f.detectedType === 'campus_package' && f.structuredJson);
    if (!pkgFile) return null;
    const check = validateCampusPackage(pkgFile.structuredJson);
    return check.valid ? (pkgFile.structuredJson as CampusPackageV1) : null;
  }, [parsedFiles]);

  const parsedUsableFiles = useMemo(
    () => parsedFiles.filter((f) => f.status === 'parsed'),
    [parsedFiles]
  );

  const buildCandidatePackage = (): CampusPackageV1 => {
    const now = new Date().toISOString();
    if (detectedPackage) {
      const cloned = structuredClone(detectedPackage);
      if (campusName.trim()) {
        cloned.manifest.name = campusName.trim();
        cloned.manifest.slug = slugifyCampus(campusName.trim());
      }
      cloned.manifest.category = category || cloned.manifest.category;
      cloned.manifest.updatedAt = now;
      return cloned;
    }

    const catMeta = getCategoryMeta(category);
    const name = campusName.trim() || 'Imported Campus Workspace';

    // Map tabular rows (CSV/XLSX) cleanly into departments if columns look like directory rows, plus keep sourceDocuments
    const departments: CampusPackageV1['departments'] = [];
    const sourceDocuments: CampusPackageV1['sourceDocuments'] = [];

    for (const file of parsedUsableFiles) {
      if (file.detectedType === 'tabular' && Array.isArray(file.structuredJson)) {
        const rows = file.structuredJson as Array<Record<string, unknown>>;
        rows.slice(0, 40).forEach((row, idx) => {
          const keys = Object.keys(row);
          const nameKey = keys.find((k) => /name|department|dept|title|unit|wing/i.test(k));
          const locKey = keys.find((k) => /location|building|room|floor|block|address/i.test(k));
          const hoursKey = keys.find((k) => /hour|time|timing|schedule/i.test(k));
          const emailKey = keys.find((k) => /email|mail/i.test(k));
          const phoneKey = keys.find((k) => /phone|tel|contact|ext/i.test(k));
          const summaryKey = keys.find((k) => /summary|desc|note|service|info/i.test(k));
          const rowName = nameKey ? String(row[nameKey] || '').trim() : '';
          if (rowName) {
            departments.push({
              id: createStableId('dept', `${rowName}-${idx}`),
              name: rowName,
              summary: summaryKey && row[summaryKey] ? String(row[summaryKey]) : `Imported from ${file.fileName}`,
              location: locKey && row[locKey] ? String(row[locKey]) : 'Main Campus',
              hours: hoursKey && row[hoursKey] ? String(row[hoursKey]) : undefined,
              contactEmail: emailKey && row[emailKey] ? String(row[emailKey]) : undefined,
              contactPhone: phoneKey && row[phoneKey] ? String(row[phoneKey]) : undefined,
              approvalStatus: 'approved',
            });
          }
        });
      }

      if (file.extractedText) {
        sourceDocuments.push({
          id: createStableId('doc', file.fileName),
          title: file.fileName,
          category: file.detectedType === 'tabular' ? 'Imported Table' : 'Imported Document',
          content: file.extractedText,
          version: '1.0',
          effectiveDate: now.slice(0, 10),
          sourceFileName: file.fileName,
          approvalStatus: 'approved',
        });
      }
    }

    return {
      manifest: {
        id: createStableId('ws', name),
        slug: slugifyCampus(name),
        schemaVersion: '1.0',
        name,
        tagline: `Imported ${catMeta.shortLabel} workspace from ${parsedUsableFiles.length} file(s).`,
        description: `Created from uploaded campus files saved locally in this browser.`,
        category,
        location: 'Campus Site',
        locale: 'en-IN',
        timezone: 'Asia/Kolkata',
        currency: 'INR',
        accentTheme: catMeta.defaultAccent,
        enabledModules: [...catMeta.defaultModules],
        isFictional: false,
        dataOrigin: 'user_imported',
        createdAt: now,
        updatedAt: now,
      },
      departments,
      facilities: [],
      services: [],
      faqs: [],
      announcements: [],
      sourceDocuments,
    };
  };

  const targetWorkspace = localWorkspaces.find((w) => w.id === targetWorkspaceId);
  const duplicatePreview = useMemo(() => {
    if (!targetWorkspace || parsedUsableFiles.length === 0) return [];
    const candidate = buildCandidatePackage();
    return detectPackageDuplicates(targetWorkspace.packageData, candidate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetWorkspace, parsedUsableFiles, campusName, category, detectedPackage]);

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);
    setUploading(true);
    setStage('extraction');

    try {
      const form = new FormData();
      const names: string[] = [];
      Array.from(fileList).forEach((f) => {
        form.append('files', f);
        names.push(f.name);
      });

      const resp = await fetch('/api/import/parse', { method: 'POST', body: form });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Could not extract uploaded files.');
      }

      const files: ParsedImportFile[] = Array.isArray(data.files) ? data.files : [];
      setParsedFiles(files);

      // Pre-fill campus metadata if a valid v1.0 CampusPackage JSON was found
      const pkgEntry = files.find((f) => f.status === 'parsed' && f.detectedType === 'campus_package' && f.structuredJson);
      if (pkgEntry && validateCampusPackage(pkgEntry.structuredJson).valid) {
        const pkg = pkgEntry.structuredJson as CampusPackageV1;
        setCampusName(pkg.manifest.name);
        setCategory(pkg.manifest.category);
      } else if (!campusName) {
        const firstBase = (names[0] || 'Imported Campus').replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
        setCampusName(firstBase);
      }

      setStage('review');

      await recordImportReport({
        id: createStableId('imp'),
        profileId: activeProfile?.id || 'guest-sandbox',
        createdAt: new Date().toISOString(),
        sourceLabel: names.join(', ').slice(0, 80),
        stage: 'review',
        files,
        totalFiles: files.length,
        parsedCount: files.filter((f) => f.status === 'parsed').length,
        warningCount: files.filter((f) => f.status === 'needs_ocr' || f.status === 'unsupported').length,
        rejectedCount: files.filter((f) => f.status === 'rejected_unsafe' || f.status === 'failed').length,
      });
    } catch (err) {
      setStage('upload');
      setErrorMsg(err instanceof Error ? err.message : 'File extraction failed.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleHandoffToSetupAi = async () => {
    const catMeta = getCategoryMeta(category);
    const draft: SetupDraft = {
      id: createStableId('draft'),
      profileId: activeProfile?.id || 'guest-sandbox',
      title: campusName.trim() || 'Imported Files Draft',
      targetWorkspaceId: targetWorkspaceId || undefined,
      category,
      campusName: campusName.trim(),
      tagline: '',
      location: '',
      locale: 'en-IN',
      timezone: 'Asia/Kolkata',
      currency: 'INR',
      enabledModules: [...catMeta.defaultModules],
      attachedFiles: parsedFiles,
      messages: [],
      updatedAt: new Date().toISOString(),
    };
    await saveSetupDraft(draft);
    setActiveSetupDraftId(draft.id);
    setStage('organization');
    navigateGlobal('build');
    pushToast('Loaded extracted files into Campus Setup AI for guided organization.', 'info');
  };

  const handleApproveImport = async () => {
    if (parsedUsableFiles.length === 0) {
      pushToast('No readable files were parsed to import.', 'warning');
      return;
    }

    setImporting(true);
    try {
      const candidate = buildCandidatePackage();
      let finalWsId = '';
      let finalWsName = candidate.manifest.name;

      if (targetWorkspace) {
        const dupeKeys = new Set(duplicatePreview.map((d) => `${d.collection}:${d.key}`));
        const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
        const keep = (col: string, label: string) => duplicatePolicy === 'append' || !dupeKeys.has(`${col}:${norm(label)}`);

        await updateWorkspace(targetWorkspace.id, (prev) => {
          const wasFictional = prev.packageData.manifest.isFictional;
          prev.packageData.departments.push(...candidate.departments.filter((d) => keep('departments', d.name)));
          prev.packageData.facilities.push(...candidate.facilities.filter((f) => keep('facilities', f.name)));
          prev.packageData.services.push(...candidate.services.filter((s) => keep('services', s.name)));
          prev.packageData.faqs.push(...candidate.faqs.filter((q) => keep('faqs', q.question)));
          prev.packageData.announcements.push(...candidate.announcements.filter((a) => keep('announcements', a.title)));
          prev.packageData.sourceDocuments.push(
            ...candidate.sourceDocuments.filter((doc) => keep('sourceDocuments', doc.title))
          );
          if (wasFictional) {
            prev.packageData.manifest.dataOrigin = 'mixed';
          }
          return prev;
        });
        finalWsId = targetWorkspace.id;
        finalWsName = targetWorkspace.packageData.manifest.name;
      } else {
        const ws = await createWorkspaceFromPackage(candidate, 'ready');
        finalWsId = ws.id;
        finalWsName = ws.packageData.manifest.name;
      }

      setCreatedWorkspaceId(finalWsId);
      setStage('ready');

      await recordImportReport({
        id: createStableId('imp'),
        profileId: activeProfile?.id || 'guest-sandbox',
        createdAt: new Date().toISOString(),
        sourceLabel: `Imported into ${finalWsName}`,
        targetWorkspaceId: finalWsId,
        targetWorkspaceName: finalWsName,
        stage: 'ready',
        files: parsedFiles,
        totalFiles: parsedFiles.length,
        parsedCount: parsedFiles.filter((f) => f.status === 'parsed').length,
        warningCount: parsedFiles.filter((f) => f.status === 'needs_ocr' || f.status === 'unsupported').length,
        rejectedCount: parsedFiles.filter((f) => f.status === 'rejected_unsafe' || f.status === 'failed').length,
      });
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to complete import.', 'error');
    } finally {
      setImporting(false);
    }
  };

  const activeStageIdx = STAGES.findIndex((s) => s.id === stage);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
            Import Campus Data
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
            Upload a ZIP package or individual PDF, DOCX, TXT, MD, CSV, XLSX, or JSON files. Every archive entry is checked in memory for path safety and file-type limits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadCampusPackageZip(createExampleDownloadPackage(), 'campus-assist-example-v1.zip')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0E1B2F] border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Example .ZIP</span>
          </button>
          <button
            type="button"
            onClick={() => downloadJsonFile(createExampleDownloadPackage(), 'campus-assist-example-v1.json')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0E1B2F] border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Example .JSON</span>
          </button>
        </div>
      </div>

      {/* 5-Stage Pipeline Progress Bar */}
      <ol aria-label="Import progress stages" className="grid grid-cols-5 gap-2">
        {STAGES.map((st, idx) => {
          const reached = idx <= activeStageIdx;
          const current = idx === activeStageIdx;
          return (
            <li
              key={st.id}
              className={`px-3 py-2 rounded-lg border text-xs font-semibold text-center transition-colors ${
                current
                  ? 'bg-[#0F4C81] dark:bg-teal-600 text-white border-transparent'
                  : reached
                  ? 'bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 border-teal-200 dark:border-teal-800'
                  : 'bg-white dark:bg-[#0E1B2F] text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-800'
              }`}
            >
              <span className="hidden sm:inline">{idx + 1}. </span>
              {st.label}
            </li>
          );
        })}
      </ol>

      {/* Upload Dropzone */}
      <section className="p-6 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-4">
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleUploadFiles(e.dataTransfer.files);
          }}
          className="p-8 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0A1525] text-center space-y-3"
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            data-testid="import-file-input"
            accept=".zip,.pdf,.docx,.txt,.md,.csv,.xlsx,.xls,.json"
            onChange={(e) => handleUploadFiles(e.target.files)}
            className="hidden"
          />
          {uploading ? (
            <Loader2 className="w-8 h-8 animate-spin text-[#0F4C81] dark:text-teal-400 mx-auto" />
          ) : (
            <FileArchive className="w-8 h-8 text-[#0F4C81] dark:text-teal-400 mx-auto" />
          )}
          <div className="space-y-1">
            <p className="font-display font-bold text-base text-slate-900 dark:text-white">
              {uploading ? 'Extracting & inspecting files…' : 'Drop a campus ZIP or individual files here'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Supported: ZIP, PDF (searchable text), DOCX, TXT, MD, CSV, XLSX, JSON · Max 10 MB per upload · Max 25 files / 20 MB uncompressed per ZIP · Executable scripts and unsafe paths are blocked.
            </p>
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg cursor-pointer disabled:opacity-50"
          >
            <FileUp className="w-4 h-4" />
            <span>Select Files</span>
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs sm:text-sm text-red-800 dark:text-red-200 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </section>

      {/* Per-File Extraction Report & Review */}
      {parsedFiles.length > 0 && (
        <section className="space-y-5">
          <div className="bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
                Extraction &amp; Safety Report ({parsedFiles.length} item{parsedFiles.length === 1 ? '' : 's'})
              </h2>
              <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {parsedUsableFiles.length} parsed ·{' '}
                {parsedFiles.filter((f) => f.status === 'needs_ocr').length} needs OCR ·{' '}
                {parsedFiles.filter((f) => f.status === 'rejected_unsafe' || f.status === 'unsupported' || f.status === 'failed').length}{' '}
                blocked/failed
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 dark:bg-[#0A1525] text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">File</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                    <th className="px-4 py-2.5 font-semibold">Details / Preview</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {parsedFiles.map((file, idx) => (
                    <tr key={`${file.fileName}-${idx}`}>
                      <td className="px-4 py-3 font-mono text-xs text-slate-800 dark:text-slate-200 align-top">
                        {file.fileName}
                      </td>
                      <td className="px-4 py-3 align-top whitespace-nowrap">
                        {file.status === 'parsed' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Parsed ({file.detectedType || 'file'})</span>
                          </span>
                        ) : file.status === 'needs_ocr' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                            <Info className="w-3.5 h-3.5" />
                            <span>Needs OCR</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 dark:text-red-300">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span className="capitalize">{file.status.replace('_', ' ')}</span>
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300 align-top max-w-xl">
                        {file.reason && <p className="font-medium mb-1">{file.reason}</p>}
                        {file.extractedText && (
                          <p className="text-slate-500 dark:text-slate-400 line-clamp-2 font-mono text-[11px]">
                            {file.extractedText.slice(0, 220)}
                          </p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Target Mapping & Approval */}
          <div className="p-5 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-4">
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
              Mapping, Duplicate Check &amp; Destination
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Destination Workspace
                </label>
                <select
                  value={targetWorkspaceId}
                  onChange={(e) => setTargetWorkspaceId(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                >
                  <option value="">Create new local workspace</option>
                  {localWorkspaces.map((ws) => (
                    <option key={ws.id} value={ws.id}>
                      Merge into: {ws.packageData.manifest.name}
                    </option>
                  ))}
                </select>
              </div>

              {!targetWorkspaceId && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      New Workspace Name
                    </label>
                    <input
                      type="text"
                      value={campusName}
                      onChange={(e) => setCampusName(e.target.value)}
                      placeholder="Campus workspace name"
                      className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Campus Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as CampusCategory)}
                      className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                    >
                      {CAMPUS_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </div>

            {targetWorkspace?.packageData.manifest.isFictional && (
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
                <strong>Mixing Notice:</strong> &ldquo;{targetWorkspace.packageData.manifest.name}&rdquo; contains fictional sample records. Merging uploaded files will mark its origin as mixed data.
              </div>
            )}

            {duplicatePreview.length > 0 && (
              <div className="p-3.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 space-y-2">
                <p className="font-semibold">
                  Detected {duplicatePreview.length} potential duplicate record(s) in destination workspace:
                </p>
                <div className="flex items-center gap-4">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="dupPolicy"
                      checked={duplicatePolicy === 'skip'}
                      onChange={() => setDuplicatePolicy('skip')}
                    />
                    <span>Skip duplicates (recommended)</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="dupPolicy"
                      checked={duplicatePolicy === 'append'}
                      onChange={() => setDuplicatePolicy('append')}
                    />
                    <span>Import anyway as additional entries</span>
                  </label>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                disabled={importing || parsedUsableFiles.length === 0}
                onClick={handleApproveImport}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg cursor-pointer disabled:opacity-50"
              >
                {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>Approve &amp; Import Now</span>
              </button>

              <button
                type="button"
                disabled={parsedUsableFiles.length === 0}
                onClick={handleHandoffToSetupAi}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>Organize with Setup AI First</span>
              </button>

              {stage === 'ready' && createdWorkspaceId && (
                <button
                  type="button"
                  onClick={() => navigateWorkspace(createdWorkspaceId, 'overview')}
                  className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-lg cursor-pointer"
                >
                  Open Imported Workspace →
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Package Format Instructions */}
      <section className="p-5 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
        <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
          Campus Package Format Guide (v1.0)
        </h2>
        <p>
          For cleanest one-click importing, include a <code className="font-mono">campus-package.json</code> file with{' '}
          <code className="font-mono">schemaVersion: &quot;1.0&quot;</code>, <code className="font-mono">manifest</code>,{' '}
          <code className="font-mono">departments</code>, <code className="font-mono">facilities</code>,{' '}
          <code className="font-mono">services</code>, <code className="font-mono">faqs</code>,{' '}
          <code className="font-mono">announcements</code>, and <code className="font-mono">sourceDocuments</code>. Unstructured PDFs, DOCX handbooks, CSV/XLSX tables, and Markdown notes are also extracted and can be organized via Campus Setup AI.
        </p>
      </section>
    </div>
  );
};
