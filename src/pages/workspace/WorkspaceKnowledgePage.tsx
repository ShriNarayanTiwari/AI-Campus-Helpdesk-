import React, { useState } from 'react';
import { BookOpen, Copy, Eye, FileText, Plus, Search, Trash2, X } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { createStableId } from '../../lib/campusPackage';
import type { ApprovalStatus, SourceDocumentRecord } from '../../types/platform';

export const WorkspaceKnowledgePage: React.FC = () => {
  const { activeWorkspace, activePersona, updateWorkspace, customizeDemoWorkspace, pushToast } = usePlatform();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'documents' | 'faqs'>('documents');
  const [viewingDoc, setViewingDoc] = useState<SourceDocumentRecord | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  // Form state
  const [titleOrQuestion, setTitleOrQuestion] = useState('');
  const [category, setCategory] = useState('General');
  const [version, setVersion] = useState('1.0');
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().slice(0, 10));
  const [reviewDate, setReviewDate] = useState('');
  const [contentOrAnswer, setContentOrAnswer] = useState('');

  if (!activeWorkspace) return null;
  const pkg = activeWorkspace.packageData;
  const canEdit = !activeWorkspace.isReadOnlyTemplate && activePersona === 'admin';

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleOrQuestion.trim() || !contentOrAnswer.trim()) return;

    await updateWorkspace(activeWorkspace.id, (prev) => {
      if (tab === 'documents') {
        prev.packageData.sourceDocuments.unshift({
          id: createStableId('doc', titleOrQuestion),
          title: titleOrQuestion.trim(),
          category: category.trim() || 'General',
          version: version.trim() || '1.0',
          effectiveDate: effectiveDate || undefined,
          reviewDate: reviewDate || undefined,
          content: contentOrAnswer.trim(),
          approvalStatus: 'approved',
        });
      } else {
        prev.packageData.faqs.unshift({
          id: createStableId('faq', titleOrQuestion),
          question: titleOrQuestion.trim(),
          answer: contentOrAnswer.trim(),
          category: category.trim() || 'General',
          sourceTitle: 'Workspace FAQ Entry',
          approvalStatus: 'approved',
        });
      }
      return prev;
    });

    setTitleOrQuestion('');
    setContentOrAnswer('');
    setShowAdd(false);
    pushToast(
      `${tab === 'documents' ? 'Source document' : 'FAQ'} saved. Campus Assistant retrieval updated immediately.`,
      'success'
    );
  };

  const updateDocStatus = async (id: string, status: ApprovalStatus) => {
    await updateWorkspace(activeWorkspace.id, (prev) => {
      const target = prev.packageData.sourceDocuments.find((d) => d.id === id);
      if (target) target.approvalStatus = status;
      return prev;
    });
    pushToast(`Source document marked "${status}". Assistant retrieval updated immediately.`, 'info');
  };

  const updateFaqStatus = async (id: string, status: ApprovalStatus) => {
    await updateWorkspace(activeWorkspace.id, (prev) => {
      const target = prev.packageData.faqs.find((f) => f.id === id);
      if (target) target.approvalStatus = status;
      return prev;
    });
    pushToast(`FAQ marked "${status}". Assistant retrieval updated immediately.`, 'info');
  };

  const q = query.trim().toLowerCase();
  const docs = pkg.sourceDocuments
    .filter((d) => canEdit || d.approvalStatus === 'approved')
    .filter((d) => `${d.title} ${d.category} ${d.content}`.toLowerCase().includes(q));
  const faqs = pkg.faqs
    .filter((f) => canEdit || f.approvalStatus === 'approved')
    .filter((f) => `${f.question} ${f.answer} ${f.category}`.toLowerCase().includes(q));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">Knowledge Sources</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Track source title, version, approval status, and effective/review dates. Editing, unpublishing, or deleting records updates Campus Assistant retrieval immediately.
          </p>
        </div>

        {activeWorkspace.isReadOnlyTemplate ? (
          <button
            type="button"
            onClick={() => customizeDemoWorkspace(activeWorkspace.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg cursor-pointer shrink-0"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Customize demo to manage sources</span>
          </button>
        ) : canEdit ? (
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{tab === 'documents' ? 'Add Source Document' : 'Add FAQ'}</span>
          </button>
        ) : null}
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 self-start">
          <button
            type="button"
            onClick={() => setTab('documents')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              tab === 'documents'
                ? 'bg-white dark:bg-[#0E1B2F] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Source Documents ({docs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('faqs')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              tab === 'faqs'
                ? 'bg-white dark:bg-[#0E1B2F] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            FAQs ({faqs.length})
          </button>
        </div>

        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search knowledge sources..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-lg bg-white dark:bg-[#0E1B2F] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {showAdd && canEdit && (
        <form
          onSubmit={handleAdd}
          className="p-5 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-3"
        >
          <input
            type="text"
            required
            value={titleOrQuestion}
            onChange={(e) => setTitleOrQuestion(e.target.value)}
            placeholder={tab === 'documents' ? 'Source document title' : 'FAQ question'}
            className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
          />
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category"
              className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            {tab === 'documents' && (
              <>
                <input
                  type="text"
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  placeholder="Version (e.g., 1.0)"
                  className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
                <input
                  type="date"
                  value={effectiveDate}
                  onChange={(e) => setEffectiveDate(e.target.value)}
                  aria-label="Effective date"
                  className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
                <input
                  type="date"
                  value={reviewDate}
                  onChange={(e) => setReviewDate(e.target.value)}
                  aria-label="Review date"
                  className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </>
            )}
          </div>
          <textarea
            rows={4}
            required
            value={contentOrAnswer}
            onChange={(e) => setContentOrAnswer(e.target.value)}
            placeholder={tab === 'documents' ? 'Document content used to ground Campus Assistant...' : 'Verified answer...'}
            className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg cursor-pointer"
            >
              Save &amp; Approve
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-3 py-2 text-xs text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {tab === 'documents' ? (
        <div className="space-y-3">
          {docs.map((doc) => (
            <article
              key={doc.id}
              className="p-5 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-2.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <FileText className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    <span className="font-semibold text-teal-700 dark:text-teal-300">{doc.category}</span>
                    <span>·</span>
                    <span className="font-mono">v{doc.version}</span>
                    {doc.effectiveDate && (
                      <>
                        <span>·</span>
                        <span>Effective {doc.effectiveDate}</span>
                      </>
                    )}
                    {doc.reviewDate && (
                      <>
                        <span>·</span>
                        <span>Review {doc.reviewDate}</span>
                      </>
                    )}
                  </div>
                  <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">{doc.title}</h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setViewingDoc(doc)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#0F4C81] dark:text-teal-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Inspect</span>
                  </button>
                  {canEdit && (
                    <>
                      <select
                        aria-label={`Approval status for ${doc.title}`}
                        value={doc.approvalStatus}
                        onChange={(e) => updateDocStatus(doc.id, e.target.value as ApprovalStatus)}
                        className="px-2 py-1 text-[11px] rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                      >
                        <option value="approved">Approved</option>
                        <option value="draft">Draft</option>
                        <option value="unpublished">Unpublished</option>
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          updateWorkspace(activeWorkspace.id, (prev) => {
                            prev.packageData.sourceDocuments = prev.packageData.sourceDocuments.filter((d) => d.id !== doc.id);
                            return prev;
                          })
                        }
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        aria-label={`Delete ${doc.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-3 whitespace-pre-line">
                {doc.content}
              </p>
            </article>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {faqs.map((faq) => (
            <article
              key={faq.id}
              className="p-5 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-2"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                    {faq.category} {faq.sourceTitle ? `· ${faq.sourceTitle}` : ''}
                  </p>
                  <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">{faq.question}</h2>
                </div>
                {canEdit && (
                  <div className="flex items-center gap-1.5">
                    <select
                      aria-label={`Approval status for FAQ`}
                      value={faq.approvalStatus}
                      onChange={(e) => updateFaqStatus(faq.id, e.target.value as ApprovalStatus)}
                      className="px-2 py-1 text-[11px] rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                    >
                      <option value="approved">Approved</option>
                      <option value="draft">Draft</option>
                      <option value="unpublished">Unpublished</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        updateWorkspace(activeWorkspace.id, (prev) => {
                          prev.packageData.faqs = prev.packageData.faqs.filter((f) => f.id !== faq.id);
                          return prev;
                        })
                      }
                      className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                      aria-label="Delete FAQ"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{faq.answer}</p>
            </article>
          ))}
        </div>
      )}

      {/* Source Document Viewer Modal */}
      {viewingDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={viewingDoc.title}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
        >
          <div className="bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-700 rounded-2xl max-w-2xl w-full max-h-[82vh] flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-teal-700 dark:text-teal-300 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>
                    {viewingDoc.category} · v{viewingDoc.version} · {viewingDoc.approvalStatus}
                  </span>
                </p>
                <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white mt-0.5">
                  {viewingDoc.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setViewingDoc(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close source viewer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
              {viewingDoc.content}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
