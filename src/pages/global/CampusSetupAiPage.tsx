import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  FolderPlus,
  Loader2,
  Paperclip,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { MarkdownRenderer } from '../../components/MarkdownRenderer';
import { usePlatform } from '../../context/PlatformContext';
import { createStableId, detectPackageDuplicates, slugifyCampus } from '../../lib/campusPackage';
import {
  ALL_WORKSPACE_MODULES,
  CAMPUS_CATEGORIES,
  getCategoryMeta,
  type CampusCategory,
  type CampusPackageV1,
  type ChatMessage,
  type ParsedImportFile,
  type SetupAiProposal,
  type SetupDraft,
  type WorkspaceModuleId,
} from '../../types/platform';

const MODULE_LABELS: Record<WorkspaceModuleId, string> = {
  overview: 'Overview',
  assistant: 'Campus Assistant',
  departments: 'Departments & Contacts',
  facilities: 'Facilities & Locations',
  services: 'Services & Procedures',
  announcements: 'Announcements & Events',
  knowledge: 'Knowledge Sources',
  support: 'Support Requests',
  fee_estimator: 'Fee Estimator (Education)',
  settings: 'Workspace Settings',
};

const STARTER_PROMPTS = [
  'Arre yaar, I have these hospital files. How should I make this campus?',
  'Help me set up a research institute workspace with lab safety, facilities, and visitor badges.',
  'Review my attached files and list any missing details, duplicates, or suggested modules.',
];

function createEmptyDraft(profileId: string): SetupDraft {
  const cat = getCategoryMeta('custom');
  return {
    id: createStableId('draft'),
    profileId,
    title: 'Untitled Campus Draft',
    category: 'custom',
    campusName: '',
    tagline: '',
    location: '',
    locale: 'en-IN',
    timezone: 'Asia/Kolkata',
    currency: 'INR',
    enabledModules: [...cat.defaultModules],
    attachedFiles: [],
    messages: [],
    updatedAt: new Date().toISOString(),
  };
}

export const CampusSetupAiPage: React.FC = () => {
  const {
    activeProfile,
    aiStatus,
    localWorkspaces,
    setupDrafts,
    activeSetupDraftId,
    setActiveSetupDraftId,
    saveSetupDraft,
    deleteSetupDraft,
    createWorkspaceFromPackage,
    updateWorkspace,
    navigateWorkspace,
    pushToast,
  } = usePlatform();

  const profileId = activeProfile?.id || 'guest-sandbox';

  const activeDraft = useMemo(() => {
    if (activeSetupDraftId) {
      const found = setupDrafts.find((d) => d.id === activeSetupDraftId);
      if (found) return found;
    }
    return setupDrafts[0] || null;
  }, [setupDrafts, activeSetupDraftId]);

  const [draft, setDraft] = useState<SetupDraft>(() => activeDraft || createEmptyDraft(profileId));
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (activeDraft && activeDraft.id !== draft.id) {
      setDraft(activeDraft);
    }
  }, [activeDraft, draft.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [draft.messages.length, sending]);

  const persistDraft = async (next: SetupDraft) => {
    const titled = {
      ...next,
      title: next.campusName.trim() || next.title || 'Untitled Campus Draft',
      updatedAt: new Date().toISOString(),
    };
    setDraft(titled);
    await saveSetupDraft(titled);
    setActiveSetupDraftId(titled.id);
    return titled;
  };

  const handleNewDraft = async () => {
    const fresh = createEmptyDraft(profileId);
    setDraft(fresh);
    setActiveSetupDraftId(fresh.id);
    setApiError(null);
    await saveSetupDraft(fresh);
  };

  const handleAttachFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setApiError(null);
    try {
      const form = new FormData();
      Array.from(fileList).forEach((f) => form.append('files', f));
      const resp = await fetch('/api/import/parse', { method: 'POST', body: form });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Unable to parse attached files.');
      }
      const parsed: ParsedImportFile[] = Array.isArray(data.files) ? data.files : [];
      const mergedFiles = [...draft.attachedFiles, ...parsed].slice(0, 12);
      await persistDraft({ ...draft, attachedFiles: mergedFiles });
      pushToast(`Attached ${parsed.length} file(s) to this setup draft for AI inspection.`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'File upload failed.';
      setApiError(msg);
      pushToast(msg, 'error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSend = async (textOverride?: string) => {
    const msgText = (textOverride ?? input).trim();
    if (!msgText || sending) return;

    setApiError(null);
    setInput('');
    setSending(true);

    const userMsg: ChatMessage = {
      id: createStableId('msg'),
      role: 'user',
      content: msgText,
      createdAt: new Date().toISOString(),
    };

    const updatedWithUser = await persistDraft({
      ...draft,
      messages: [...draft.messages, userMsg],
    });

    try {
      const resp = await fetch('/api/ai/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: msgText,
          history: updatedWithUser.messages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
          draftContext: {
            campusName: updatedWithUser.campusName,
            category: updatedWithUser.category,
            tagline: updatedWithUser.tagline,
            location: updatedWithUser.location,
            enabledModules: updatedWithUser.enabledModules,
            targetWorkspaceId: updatedWithUser.targetWorkspaceId,
          },
          attachedFiles: updatedWithUser.attachedFiles.map((f) => ({
            fileName: f.fileName,
            status: f.status,
            reason: f.reason,
            extractedText: f.extractedText,
          })),
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Campus Setup AI could not process this message.');
      }

      const proposal: SetupAiProposal | undefined = data.hasProposal && data.proposal ? data.proposal : undefined;
      const aiMsg: ChatMessage = {
        id: createStableId('msg'),
        role: 'assistant',
        content: data.replyMarkdown || 'I reviewed your setup notes.',
        createdAt: new Date().toISOString(),
        setupProposal: proposal,
      };

      const nextDraft: SetupDraft = {
        ...updatedWithUser,
        messages: [...updatedWithUser.messages, aiMsg],
        latestProposal: proposal || updatedWithUser.latestProposal,
        campusName: proposal?.suggestedCampusName || updatedWithUser.campusName,
        tagline: proposal?.suggestedTagline || updatedWithUser.tagline,
        location: proposal?.suggestedLocation || updatedWithUser.location,
        category: proposal?.detectedCategory || updatedWithUser.category,
        enabledModules:
          proposal?.suggestedModules && proposal.suggestedModules.length > 0
            ? Array.from(new Set<WorkspaceModuleId>(['overview', 'assistant', ...proposal.suggestedModules, 'settings']))
            : updatedWithUser.enabledModules,
      };
      await persistDraft(nextDraft);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unable to reach Campus Setup AI.';
      setApiError(errMsg);
    } finally {
      setSending(false);
    }
  };

  const toggleModule = async (mod: WorkspaceModuleId) => {
    const exists = draft.enabledModules.includes(mod);
    const next = exists
      ? draft.enabledModules.filter((m) => m !== mod)
      : [...draft.enabledModules, mod];
    if (!next.includes('overview')) next.unshift('overview');
    if (!next.includes('settings')) next.push('settings');
    await persistDraft({ ...draft, enabledModules: next });
  };

  const handleApproveAndApply = async () => {
    const campusName = draft.campusName.trim();
    if (campusName.length < 2) {
      pushToast('Enter a campus name (at least 2 characters) before creating or updating a workspace.', 'warning');
      return;
    }

    setApplying(true);
    try {
      const now = new Date().toISOString();
      const catMeta = getCategoryMeta(draft.category);
      const prop = draft.latestProposal;

      const proposedDepts = (prop?.proposedRecords.departments || []).map((d) => ({
        ...d,
        id: d.id || createStableId('dept', d.name),
        approvalStatus: 'approved' as const,
      }));
      const validDeptIds = new Set(proposedDepts.map((d) => d.id));

      const proposedFacilities = (prop?.proposedRecords.facilities || []).map((f) => ({
        ...f,
        id: f.id || createStableId('fac', f.name),
        departmentId: f.departmentId && validDeptIds.has(f.departmentId) ? f.departmentId : undefined,
        approvalStatus: 'approved' as const,
      }));

      const proposedServices = (prop?.proposedRecords.services || []).map((s) => ({
        ...s,
        id: s.id || createStableId('srv', s.name),
        departmentId: s.departmentId && validDeptIds.has(s.departmentId) ? s.departmentId : undefined,
        feeCurrency: typeof s.feeAmount === 'number' ? s.feeCurrency || draft.currency : undefined,
        feePeriod: typeof s.feeAmount === 'number' ? s.feePeriod || 'one-time' : undefined,
        approvalStatus: 'approved' as const,
      }));

      const proposedFaqs = (prop?.proposedRecords.faqs || []).map((q) => ({
        ...q,
        id: q.id || createStableId('faq'),
        approvalStatus: 'approved' as const,
      }));

      const proposedAnns = (prop?.proposedRecords.announcements || []).map((a) => ({
        ...a,
        id: a.id || createStableId('ann'),
        approvalStatus: 'approved' as const,
      }));

      const proposedDocs = [
        ...(prop?.proposedRecords.sourceDocuments || []).map((doc) => ({
          ...doc,
          id: doc.id || createStableId('doc', doc.title),
          approvalStatus: 'approved' as const,
        })),
        ...draft.attachedFiles
          .filter((f) => f.status === 'parsed' && f.extractedText)
          .map((f) => ({
            id: createStableId('doc', f.fileName),
            title: f.fileName,
            category: 'Uploaded Source',
            content: f.extractedText || '',
            version: '1.0',
            effectiveDate: now.slice(0, 10),
            sourceFileName: f.fileName,
            approvalStatus: 'approved' as const,
          })),
      ];

      if (draft.targetWorkspaceId) {
        const target = localWorkspaces.find((w) => w.id === draft.targetWorkspaceId);
        if (target) {
          const dupes = detectPackageDuplicates(target.packageData, {
            departments: proposedDepts,
            facilities: proposedFacilities,
            services: proposedServices,
            faqs: proposedFaqs,
            announcements: proposedAnns,
            sourceDocuments: proposedDocs,
          });
          const dupeKeys = new Set(dupes.map((d) => `${d.collection}:${d.key}`));
          const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

          await updateWorkspace(target.id, (prev) => {
            prev.packageData.manifest.name = campusName;
            prev.packageData.manifest.tagline = draft.tagline || prev.packageData.manifest.tagline;
            prev.packageData.manifest.location = draft.location || prev.packageData.manifest.location;
            prev.packageData.manifest.category = draft.category;
            prev.packageData.manifest.enabledModules = [...draft.enabledModules];
            prev.packageData.departments.push(
              ...proposedDepts.filter((d) => !dupeKeys.has(`departments:${norm(d.name)}`))
            );
            prev.packageData.facilities.push(
              ...proposedFacilities.filter((f) => !dupeKeys.has(`facilities:${norm(f.name)}`))
            );
            prev.packageData.services.push(
              ...proposedServices.filter((s) => !dupeKeys.has(`services:${norm(s.name)}`))
            );
            prev.packageData.faqs.push(
              ...proposedFaqs.filter((q) => !dupeKeys.has(`faqs:${norm(q.question)}`))
            );
            prev.packageData.announcements.push(
              ...proposedAnns.filter((a) => !dupeKeys.has(`announcements:${norm(a.title)}`))
            );
            prev.packageData.sourceDocuments.push(
              ...proposedDocs.filter((doc) => !dupeKeys.has(`sourceDocuments:${norm(doc.title)}`))
            );
            return prev;
          });
          pushToast(`Applied approved setup changes to "${campusName}".`, 'success');
          navigateWorkspace(target.id, 'overview');
          return;
        }
      }

      const pkg: CampusPackageV1 = {
        manifest: {
          id: createStableId('ws', campusName),
          slug: slugifyCampus(campusName),
          schemaVersion: '1.0',
          name: campusName,
          tagline: draft.tagline.trim() || `${catMeta.shortLabel} workspace organized with Campus Setup AI.`,
          description: draft.tagline.trim() || `Local campus workspace for ${campusName}.`,
          category: draft.category,
          location: draft.location.trim() || 'Campus Main Site',
          locale: draft.locale,
          timezone: draft.timezone,
          currency: draft.currency,
          accentTheme: catMeta.defaultAccent,
          enabledModules: [...draft.enabledModules],
          isFictional: false,
          dataOrigin: draft.attachedFiles.length > 0 ? 'user_imported' : 'mixed',
          createdAt: now,
          updatedAt: now,
        },
        departments: proposedDepts,
        facilities: proposedFacilities,
        services: proposedServices,
        faqs: proposedFaqs,
        announcements: proposedAnns,
        sourceDocuments: proposedDocs,
      };

      const created = await createWorkspaceFromPackage(pkg, 'ready');
      navigateWorkspace(created.id, 'overview');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to apply workspace changes.', 'error');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-teal-700 dark:text-teal-300">
            AI Role One · Conversational Campus Builder
          </p>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
            Campus Setup AI
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
            Attach campus files or describe your organization in English, Hindi, or Hinglish. Setup AI inspects attached files, proposes modules and records, and applies changes only after you approve.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {setupDrafts.length > 0 && (
            <select
              aria-label="Switch unfinished setup draft"
              value={draft.id}
              onChange={(e) => {
                const found = setupDrafts.find((d) => d.id === e.target.value);
                if (found) {
                  setDraft(found);
                  setActiveSetupDraftId(found.id);
                }
              }}
              className="px-3 py-2 text-xs rounded-lg bg-white dark:bg-[#0E1B2F] border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 max-w-[180px]"
            >
              {setupDrafts.map((d) => (
                <option key={d.id} value={d.id}>
                  Draft: {d.title}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={handleNewDraft}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0E1B2F] border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Draft</span>
          </button>
        </div>
      </div>

      {!aiStatus.aiConfigured && aiStatus.checked && (
        <div
          role="status"
          className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs sm:text-sm text-amber-900 dark:text-amber-200 flex items-start gap-3"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Server Gemini API key is not configured</p>
            <p className="mt-0.5">
              Campus Setup AI calls require <code className="font-mono">GEMINI_API_KEY</code> on the server. You can still configure the draft form on the right, attach files, and click Approve &amp; Create Workspace manually.
            </p>
          </div>
        </div>
      )}

      {/* Split Layout: Left Chat, Right Draft & Approval Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Conversational Setup Thread */}
        <section
          aria-label="Campus Setup AI Conversation"
          className="lg:col-span-7 bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col min-h-[540px] max-h-[720px]"
        >
          {/* Attached Files Bar */}
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span className="font-semibold">Setup Conversation</span>
              <span className="text-slate-400">·</span>
              <span>{draft.attachedFiles.length} file(s) attached</span>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".zip,.pdf,.docx,.txt,.md,.csv,.xlsx,.xls,.json"
                onChange={(e) => handleAttachFiles(e.target.files)}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer disabled:opacity-60"
              >
                {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Paperclip className="w-3.5 h-3.5" />}
                <span>Attach Files</span>
              </button>
            </div>
          </div>

          {draft.attachedFiles.length > 0 && (
            <div className="px-4 py-2 bg-slate-50 dark:bg-[#0A1525] border-b border-slate-200 dark:border-slate-800 flex flex-wrap gap-2">
              {draft.attachedFiles.map((f, idx) => (
                <span
                  key={`${f.fileName}-${idx}`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                >
                  <FileText className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                  <span className="max-w-[160px] truncate">{f.fileName}</span>
                  <span className="text-[10px] text-slate-400">({f.status})</span>
                  <button
                    type="button"
                    onClick={() =>
                      persistDraft({
                        ...draft,
                        attachedFiles: draft.attachedFiles.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-slate-400 hover:text-red-500 cursor-pointer"
                    aria-label={`Remove ${f.fileName}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {draft.messages.length === 0 ? (
              <div className="py-8 space-y-5">
                <div className="space-y-1.5 max-w-lg">
                  <p className="font-display font-bold text-base text-slate-900 dark:text-white">
                    Start organizing your campus
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Tell Setup AI what kind of campus you are setting up, or attach files first so it can inspect your actual content before proposing modules and records.
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Try asking:</p>
                  <div className="flex flex-col gap-2">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => handleSend(prompt)}
                        className="text-left px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#0F4C81] dark:hover:border-teal-500 bg-slate-50/70 dark:bg-[#0B1729] text-xs sm:text-sm text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              draft.messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-4 py-3 ${
                      m.role === 'user'
                        ? 'bg-[#0F4C81] dark:bg-teal-700 text-white text-sm'
                        : 'bg-slate-50 dark:bg-[#0B1729] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {m.role === 'user' ? (
                      <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                    ) : (
                      <>
                        <MarkdownRenderer content={m.content} />
                        {m.setupProposal && (
                          <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs text-teal-700 dark:text-teal-300 font-medium flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Proposal updated in the review panel — review and click Approve &amp; Apply.</span>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))
            )}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin text-teal-600 dark:text-teal-400" />
                <span>Inspecting draft and preparing structured recommendations…</span>
              </div>
            )}

            {apiError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200"
              >
                {apiError}
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Describe your campus, ask how to organize files, or refine the proposal..."
              className="flex-1 px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </section>

        {/* Right: Structured Preview & Explicit Approval Panel */}
        <aside
          aria-label="Draft Preview and Approval"
          className="lg:col-span-5 bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
                Workspace Draft &amp; Approval
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Nothing is published until you explicitly approve below.
              </p>
            </div>
            {setupDrafts.some((d) => d.id === draft.id) && (
              <button
                type="button"
                onClick={async () => {
                  await deleteSetupDraft(draft.id);
                  setDraft(createEmptyDraft(profileId));
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                title="Delete this draft"
                aria-label="Delete setup draft"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Target Workspace
              </label>
              <select
                value={draft.targetWorkspaceId || ''}
                onChange={(e) => persistDraft({ ...draft, targetWorkspaceId: e.target.value || undefined })}
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                <option value="">Create a new local workspace</option>
                {localWorkspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    Update existing: {ws.packageData.manifest.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Campus Name
              </label>
              <input
                type="text"
                value={draft.campusName}
                onChange={(e) => persistDraft({ ...draft, campusName: e.target.value })}
                placeholder="e.g., Greenview Medical Center"
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Campus Category
                </label>
                <select
                  value={draft.category}
                  onChange={(e) => {
                    const nextCat = e.target.value as CampusCategory;
                    const meta = getCategoryMeta(nextCat);
                    persistDraft({ ...draft, category: nextCat, enabledModules: [...meta.defaultModules] });
                  }}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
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
                  Location
                </label>
                <input
                  type="text"
                  value={draft.location}
                  onChange={(e) => persistDraft({ ...draft, location: e.target.value })}
                  placeholder="City or district"
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Tagline
              </label>
              <input
                type="text"
                value={draft.tagline}
                onChange={(e) => persistDraft({ ...draft, tagline: e.target.value })}
                placeholder="One-line campus purpose"
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>

            {/* Enabled Modules */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Enabled Modules</p>
              <div className="grid grid-cols-2 gap-1.5">
                {ALL_WORKSPACE_MODULES.map((mod) => (
                  <label
                    key={mod}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={draft.enabledModules.includes(mod)}
                      disabled={mod === 'overview' || mod === 'settings'}
                      onChange={() => toggleModule(mod)}
                      className="rounded accent-[#0F4C81]"
                    />
                    <span className="truncate">{MODULE_LABELS[mod]}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* AI Proposal Review Details */}
          {draft.latestProposal && (
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
              <p className="font-semibold text-slate-900 dark:text-white">AI Proposal Summary</p>
              <p className="text-slate-600 dark:text-slate-300 tabular-nums">
                Proposed records: {draft.latestProposal.proposedRecords.departments.length} depts ·{' '}
                {draft.latestProposal.proposedRecords.facilities.length} facilities ·{' '}
                {draft.latestProposal.proposedRecords.services.length} services ·{' '}
                {draft.latestProposal.proposedRecords.faqs.length} FAQs
              </p>

              {draft.latestProposal.changeSummary.length > 0 && (
                <div>
                  <p className="font-semibold text-slate-700 dark:text-slate-200 mb-1">Changes to apply:</p>
                  <ul className="list-disc pl-4 space-y-0.5 text-slate-600 dark:text-slate-300">
                    {draft.latestProposal.changeSummary.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {draft.latestProposal.missingDetails.length > 0 && (
                <div>
                  <p className="font-semibold text-amber-700 dark:text-amber-300 mb-1">Missing details noted:</p>
                  <ul className="list-disc pl-4 space-y-0.5 text-slate-600 dark:text-slate-300">
                    {draft.latestProposal.missingDetails.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {draft.latestProposal.conflictsAndDuplicates.length > 0 && (
                <div>
                  <p className="font-semibold text-red-700 dark:text-red-300 mb-1">Conflicts / duplicates flagged:</p>
                  <ul className="list-disc pl-4 space-y-0.5 text-slate-600 dark:text-slate-300">
                    {draft.latestProposal.conflictsAndDuplicates.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={applying || draft.campusName.trim().length < 2}
            onClick={handleApproveAndApply}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            {applying ? <Loader2 className="w-4 h-4 animate-spin" /> : <FolderPlus className="w-4 h-4" />}
            <span>
              {draft.targetWorkspaceId ? 'Approve & Update Workspace' : 'Approve & Create Workspace'}
            </span>
          </button>
        </aside>
      </div>
    </div>
  );
};
