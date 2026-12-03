import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Compass,
  Database,
  Download,
  FileUp,
  FolderOpen,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { computeWorkspaceMetrics } from '../../lib/campusPackage';
import { downloadCampusPackageZip } from '../../lib/packageExport';
import { getCategoryMeta } from '../../types/platform';

export const DashboardOverviewPage: React.FC = () => {
  const {
    activeProfile,
    localWorkspaces,
    sharedDemos,
    setupDrafts,
    importReports,
    navigateGlobal,
    navigateWorkspace,
    customizeDemoWorkspace,
    deleteWorkspace,
    setActiveSetupDraftId,
    pushToast,
  } = usePlatform();

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleExportZip = async (wsId: string) => {
    const ws = localWorkspaces.find((w) => w.id === wsId);
    if (!ws) return;
    await downloadCampusPackageZip(ws.packageData);
    pushToast(`Exported "${ws.packageData.manifest.name}" as ZIP.`, 'success');
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-teal-700 dark:text-teal-300">
            Global Platform Dashboard · {activeProfile?.displayName || 'Guest Explorer'}
          </p>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
            My Workspaces
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Build, import, or customize campus workspaces saved locally in this browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigateGlobal('build')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Build Your Campus</span>
          </button>
          <button
            type="button"
            onClick={() => navigateGlobal('import')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-[#0E1B2F] border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <FileUp className="w-4 h-4" />
            <span>Import Data</span>
          </button>
        </div>
      </div>

      {/* Quick Action Cards */}
      <section aria-label="Quick creation tools" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            title: 'Campus Setup AI',
            desc: 'Describe your campus or upload files and let Setup AI propose a workspace layout.',
            icon: Sparkles,
            action: () => navigateGlobal('build'),
            cta: 'Open Setup AI',
          },
          {
            title: 'Import Campus Data',
            desc: 'Upload ZIP, PDF, DOCX, CSV, XLSX, JSON, or Markdown files with full extraction reports.',
            icon: FileUp,
            action: () => navigateGlobal('import'),
            cta: 'Import files',
          },
          {
            title: 'Generate Sample Data',
            desc: 'Create a bounded, schema-validated fictional starter dataset for any of 13 campus types.',
            icon: Database,
            action: () => navigateGlobal('generator'),
            cta: 'Open Generator',
          },
          {
            title: 'Explore Demo Campuses',
            desc: `Browse ${sharedDemos.length} read-only fictional sample campuses or copy one locally.`,
            icon: Compass,
            action: () => navigateGlobal('demos'),
            cta: 'Browse demos',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.title}
              type="button"
              onClick={card.action}
              className="group text-left p-5 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 hover:border-[#0F4C81]/50 dark:hover:border-teal-500/50 transition-colors flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div className="space-y-2">
                <Icon className="w-5 h-5 text-[#0F4C81] dark:text-teal-400" aria-hidden="true" />
                <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">{card.title}</h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{card.desc}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C81] dark:text-teal-300 group-hover:underline">
                <span>{card.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          );
        })}
      </section>

      {/* Local Workspaces List */}
      <section aria-labelledby="local-ws-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 id="local-ws-heading" className="font-display font-bold text-lg text-slate-900 dark:text-white">
            Your Local Workspaces ({localWorkspaces.length})
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Saved in this browser for {activeProfile?.displayName || 'Guest Explorer'}
          </span>
        </div>

        {localWorkspaces.length === 0 ? (
          <div className="p-8 rounded-xl bg-white dark:bg-[#0E1B2F] border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3">
            <FolderOpen className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
            <div className="space-y-1 max-w-md mx-auto">
              <p className="font-display font-semibold text-base text-slate-900 dark:text-white">
                No local workspaces saved under this profile yet
              </p>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                Customize one of the 4 fictional sample campuses below, import your own campus files, or build a fresh campus with Setup AI.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => customizeDemoWorkspace(sharedDemos[0].id)}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg cursor-pointer"
              >
                Copy Northbridge University
              </button>
              <button
                type="button"
                onClick={() => navigateGlobal('import')}
                className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
              >
                Import Files
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {localWorkspaces.map((ws) => {
              const pkg = ws.packageData;
              const metrics = computeWorkspaceMetrics(pkg);
              const cat = getCategoryMeta(pkg.manifest.category);
              return (
                <article
                  key={ws.id}
                  className="p-5 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-teal-700 dark:text-teal-300">{cat.label}</span>
                      <span className="capitalize">
                        {ws.publishedStatus}
                        {pkg.manifest.isFictional ? ' · Fictional data' : ''}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                      {pkg.manifest.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                      {pkg.manifest.tagline || pkg.manifest.description}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums pt-1">
                      {metrics.departments} depts · {metrics.facilities} facilities · {metrics.services} services ·{' '}
                      {metrics.approvedTotal} approved records
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => navigateWorkspace(ws.id, 'overview')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg cursor-pointer"
                    >
                      <Building2 className="w-3.5 h-3.5" />
                      <span>Open Workspace</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleExportZip(ws.id)}
                        className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        title="Export workspace ZIP"
                        aria-label={`Export ${pkg.manifest.name} as ZIP`}
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      {confirmDeleteId === ws.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteWorkspace(ws.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
                          >
                            Confirm delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(ws.id)}
                          className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                          title="Delete workspace"
                          aria-label={`Delete ${pkg.manifest.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Shared Sample Campuses Strip */}
      <section aria-labelledby="shared-demos-strip" className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 id="shared-demos-strip" className="font-display font-bold text-lg text-slate-900 dark:text-white">
            Public Sample Campuses
          </h2>
          <button
            type="button"
            onClick={() => navigateGlobal('demos')}
            className="text-xs font-semibold text-[#0F4C81] dark:text-teal-300 hover:underline cursor-pointer"
          >
            View all {sharedDemos.length} demos →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {sharedDemos.map((demo) => {
            const pkg = demo.packageData;
            const cat = getCategoryMeta(pkg.manifest.category);
            return (
              <div
                key={demo.id}
                className="p-4 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-teal-700 dark:text-teal-300">{cat.shortLabel}</span>
                    <span>Sample campus</span>
                  </div>
                  <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">{pkg.manifest.name}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{pkg.manifest.tagline}</p>
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => navigateWorkspace(demo.id, 'overview')}
                    className="flex-1 py-1.5 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg cursor-pointer"
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => customizeDemoWorkspace(demo.id)}
                    className="flex-1 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
                  >
                    Customize
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Setup Drafts & Import Progress */}
      {(setupDrafts.length > 0 || importReports.length > 0) && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-5 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
              Unfinished Setup Drafts ({setupDrafts.length})
            </h2>
            {setupDrafts.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No unfinished Setup AI drafts.</p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {setupDrafts.slice(0, 4).map((d) => (
                  <li key={d.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{d.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {getCategoryMeta(d.category).shortLabel} · {d.attachedFiles.length} file(s) ·{' '}
                        {d.messages.length} message(s)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSetupDraftId(d.id);
                        navigateGlobal('build');
                      }}
                      className="text-xs font-semibold text-[#0F4C81] dark:text-teal-300 hover:underline shrink-0 cursor-pointer"
                    >
                      Resume →
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="p-5 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
              Recent Import Reports ({importReports.length})
            </h2>
            {importReports.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No file imports recorded yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {importReports.slice(0, 4).map((r) => (
                  <li key={r.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{r.sourceLabel}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {r.parsedCount}/{r.totalFiles} parsed · {r.warningCount} warning · {r.rejectedCount} rejected
                      </p>
                    </div>
                    <span className="text-xs font-medium capitalize text-teal-700 dark:text-teal-300 shrink-0">
                      {r.stage}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
