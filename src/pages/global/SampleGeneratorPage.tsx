import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FolderPlus,
  Loader2,
  RefreshCw,
  StopCircle,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { validateCampusPackage } from '../../lib/campusPackage';
import { downloadCampusPackageZip, downloadJsonFile } from '../../lib/packageExport';
import {
  CAMPUS_CATEGORIES,
  type CampusCategory,
  type CampusPackageV1,
  type ValidationResult,
} from '../../types/platform';

const ALL_SECTIONS = [
  { id: 'departments', label: 'Departments & Contacts' },
  { id: 'facilities', label: 'Facilities & Locations' },
  { id: 'services', label: 'Services & Procedures' },
  { id: 'faqs', label: 'FAQs' },
  { id: 'announcements', label: 'Announcements & Events' },
  { id: 'sourceDocuments', label: 'Knowledge Source Docs' },
] as const;

type SectionId = (typeof ALL_SECTIONS)[number]['id'];

export const SampleGeneratorPage: React.FC = () => {
  const { aiStatus, createWorkspaceFromPackage, navigateWorkspace, pushToast } = usePlatform();

  const [category, setCategory] = useState<CampusCategory>('hospital');
  const [campusName, setCampusName] = useState('Crestview Medical Campus');
  const [locale, setLocale] = useState('en-IN');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [currency, setCurrency] = useState('INR');
  const [size, setSize] = useState<'small' | 'medium'>('small');
  const [selectedSections, setSelectedSections] = useState<SectionId[]>(ALL_SECTIONS.map((s) => s.id));

  const [generating, setGenerating] = useState(false);
  const [regeneratingSection, setRegeneratingSection] = useState<SectionId | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [generatedPkg, setGeneratedPkg] = useState<CampusPackageV1 | null>(null);
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [activeTab, setActiveTab] = useState<SectionId>('departments');
  const abortRef = useRef<AbortController | null>(null);

  const toggleSection = (sec: SectionId) => {
    setSelectedSections((prev) =>
      prev.includes(sec) ? (prev.length > 1 ? prev.filter((s) => s !== sec) : prev) : [...prev, sec]
    );
  };

  const runGeneration = async (regenSection?: SectionId) => {
    if (!campusName.trim()) {
      setErrorMsg('Enter a fictional campus name before generating.');
      return;
    }
    setErrorMsg(null);
    if (regenSection) {
      setRegeneratingSection(regenSection);
    } else {
      setGenerating(true);
    }

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const resp = await fetch('/api/ai/generate-sample', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          category,
          campusName: campusName.trim(),
          locale,
          timezone,
          currency,
          size,
          selectedSections,
          regenerateSection: regenSection,
          existingPackage: regenSection ? generatedPkg : undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to generate fictional campus dataset.');
      }
      setGeneratedPkg(data.packageData);
      setValidation(data.validation || validateCampusPackage(data.packageData));
      pushToast(
        regenSection
          ? `Regenerated "${regenSection}" without overwriting your other sections.`
          : `Generated fictional starter dataset for "${campusName.trim()}".`,
        'success'
      );
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') {
        setErrorMsg('Generation cancelled.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Generation failed.');
      }
    } finally {
      setGenerating(false);
      setRegeneratingSection(null);
      abortRef.current = null;
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  const updateDeptName = (idx: number, nextName: string) => {
    if (!generatedPkg) return;
    const copy = structuredClone(generatedPkg);
    copy.departments[idx].name = nextName;
    setGeneratedPkg(copy);
    setValidation(validateCampusPackage(copy));
  };

  const updateFaqAnswer = (idx: number, nextAnswer: string) => {
    if (!generatedPkg) return;
    const copy = structuredClone(generatedPkg);
    copy.faqs[idx].answer = nextAnswer;
    setGeneratedPkg(copy);
    setValidation(validateCampusPackage(copy));
  };

  const handleCreateWorkspace = async () => {
    if (!generatedPkg) return;
    const check = validateCampusPackage(generatedPkg);
    setValidation(check);
    if (!check.valid) {
      pushToast('Resolve validation errors before creating a workspace.', 'warning');
      return;
    }
    const created = await createWorkspaceFromPackage(generatedPkg, 'ready');
    navigateWorkspace(created.id, 'overview');
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
          Fictional Campus-Data Generator
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
          Generate a bounded, schema-validated fictional starter dataset for any of the 13 campus categories. Review, edit manually, regenerate individual sections, export JSON/ZIP, or create a workspace.
        </p>
      </div>

      {!aiStatus.aiConfigured && aiStatus.checked && (
        <div
          role="status"
          className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs sm:text-sm text-amber-900 dark:text-amber-200 flex items-start gap-3"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            AI generation requires <code className="font-mono">GEMINI_API_KEY</code> on the server. Without it, you can still customize the 4 built-in fictional sample campuses in Explore Demo Campuses.
          </span>
        </div>
      )}

      {/* Configuration Form */}
      <section className="p-6 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Campus Category (13 types)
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

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Fictional Campus Name
            </label>
            <input
              type="text"
              value={campusName}
              onChange={(e) => setCampusName(e.target.value)}
              placeholder="e.g., Crestview Medical Campus"
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Starter Dataset Size (Bounded)
            </label>
            <select
              value={size}
              onChange={(e) => setSize(e.target.value as 'small' | 'medium')}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              <option value="small">Small starter (~3 per category)</option>
              <option value="medium">Medium starter (~5 per category)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Locale</label>
            <input
              type="text"
              value={locale}
              onChange={(e) => setLocale(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Time Zone</label>
            <input
              type="text"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              <option value="INR">INR (Indian Rupee)</option>
              <option value="USD">USD (US Dollar)</option>
              <option value="EUR">EUR (Euro)</option>
              <option value="GBP">GBP (British Pound)</option>
              <option value="SGD">SGD (Singapore Dollar)</option>
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Categories to Generate</p>
          <div className="flex flex-wrap gap-2">
            {ALL_SECTIONS.map((sec) => (
              <label
                key={sec.id}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={selectedSections.includes(sec.id)}
                  onChange={() => toggleSection(sec.id)}
                  className="accent-[#0F4C81]"
                />
                <span>{sec.label}</span>
              </label>
            ))}
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs sm:text-sm text-red-800 dark:text-red-200"
          >
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={generating || Boolean(regeneratingSection)}
            onClick={() => runGeneration()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg cursor-pointer disabled:opacity-50"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
            <span>{generating ? 'Generating Fictional Dataset…' : 'Generate Fictional Dataset'}</span>
          </button>

          {(generating || regeneratingSection) && (
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg cursor-pointer"
            >
              <StopCircle className="w-4 h-4" />
              <span>Cancel</span>
            </button>
          )}
        </div>
      </section>

      {/* Generated Preview, Validation & Export */}
      {generatedPkg && (
        <section className="space-y-4">
          <div className="p-4 rounded-xl bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 text-xs sm:text-sm">
              <p className="font-semibold text-teal-900 dark:text-teal-200">
                Fictional Starter Dataset Ready — Clearly marked as fictional sample data
              </p>
              <p className="text-teal-800/80 dark:text-teal-300/80">
                Do not mix fictional generated records with live operational policies without reviewing each record.
              </p>
            </div>
            {validation && (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold shrink-0 ${
                  validation.valid
                    ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200'
                    : 'bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-200'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{validation.valid ? 'Schema v1.0 Valid' : `${validation.issues.length} issue(s)`}</span>
              </span>
            )}
          </div>

          <div className="bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {ALL_SECTIONS.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveTab(sec.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      activeTab === sec.id
                        ? 'bg-[#0F4C81] dark:bg-teal-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {sec.label} ({generatedPkg[sec.id].length})
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={generating || Boolean(regeneratingSection)}
                onClick={() => runGeneration(activeTab)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F4C81] dark:text-teal-300 border border-[#0F4C81]/30 dark:border-teal-500/40 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
              >
                {regeneratingSection === activeTab ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>Regenerate {activeTab} only</span>
              </button>
            </div>

            {/* Editable preview list */}
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {activeTab === 'departments' &&
                generatedPkg.departments.map((d, idx) => (
                  <div key={d.id} className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-200 dark:border-slate-800 space-y-1.5">
                    <input
                      type="text"
                      value={d.name}
                      onChange={(e) => updateDeptName(idx, e.target.value)}
                      className="w-full px-2.5 py-1 text-sm font-semibold rounded bg-white dark:bg-[#0E1B2F] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                    />
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {d.location} · {d.hours || 'Hours listed'} · {d.contactEmail}
                    </p>
                  </div>
                ))}

              {activeTab === 'facilities' &&
                generatedPkg.facilities.map((f) => (
                  <div key={f.id} className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-200 dark:border-slate-800">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {f.name} <span className="text-xs font-normal text-slate-500">({f.type})</span>
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {f.building} · {f.hours} — {f.accessNotes}
                    </p>
                  </div>
                ))}

              {activeTab === 'services' &&
                generatedPkg.services.map((s) => (
                  <div key={s.id} className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-200 dark:border-slate-800">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{s.name}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{s.summary}</p>
                    {typeof s.feeAmount === 'number' && (
                      <p className="text-xs font-medium text-teal-700 dark:text-teal-300 mt-1">
                        Sample fee: {s.feeCurrency} {s.feeAmount.toLocaleString()} {s.feePeriod}
                      </p>
                    )}
                  </div>
                ))}

              {activeTab === 'faqs' &&
                generatedPkg.faqs.map((q, idx) => (
                  <div key={q.id} className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-200 dark:border-slate-800 space-y-1.5">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{q.question}</p>
                    <textarea
                      rows={2}
                      value={q.answer}
                      onChange={(e) => updateFaqAnswer(idx, e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded bg-white dark:bg-[#0E1B2F] border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                    />
                  </div>
                ))}

              {activeTab === 'announcements' &&
                generatedPkg.announcements.map((a) => (
                  <div key={a.id} className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-200 dark:border-slate-800">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {a.title} <span className="text-xs font-normal text-slate-500">({a.date})</span>
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{a.summary}</p>
                  </div>
                ))}

              {activeTab === 'sourceDocuments' &&
                generatedPkg.sourceDocuments.map((doc) => (
                  <div key={doc.id} className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-200 dark:border-slate-800">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {doc.title} <span className="text-xs font-normal text-slate-500">v{doc.version}</span>
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-3">{doc.content}</p>
                  </div>
                ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={handleCreateWorkspace}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg cursor-pointer"
              >
                <FolderPlus className="w-4 h-4" />
                <span>Create workspace from this data</span>
              </button>
              <button
                type="button"
                onClick={() => downloadJsonFile(generatedPkg, `${generatedPkg.manifest.slug}-fictional-v1.json`)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .JSON</span>
              </button>
              <button
                type="button"
                onClick={() => downloadCampusPackageZip(generatedPkg)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .ZIP</span>
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
