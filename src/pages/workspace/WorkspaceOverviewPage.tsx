import React from 'react';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Calculator,
  Copy,
  Eye,
  MapPin,
  MessageSquare,
  Ticket,
  Users,
  Wrench,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { computeWorkspaceMetrics } from '../../lib/campusPackage';
import { getCategoryMeta, type WorkspaceModuleId } from '../../types/platform';

export const WorkspaceOverviewPage: React.FC = () => {
  const {
    activeWorkspace,
    activePersona,
    setActivePersona,
    navigateWorkspace,
    customizeDemoWorkspace,
    getSupportRequests,
  } = usePlatform();

  if (!activeWorkspace) return null;
  const pkg = activeWorkspace.packageData;
  const cat = getCategoryMeta(pkg.manifest.category);
  const metrics = computeWorkspaceMetrics(pkg);
  const requests = getSupportRequests(activeWorkspace.id);
  const isVisitorPreview = activePersona !== 'admin';

  const allQuickModules: Array<{
    id: WorkspaceModuleId;
    title: string;
    detail: string;
    count?: number;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'departments',
      title: 'Departments & Contacts',
      detail: 'Offices, hours, locations, and direct contact details.',
      count: metrics.departments,
      icon: Users,
    },
    {
      id: 'facilities',
      title: 'Facilities & Locations',
      detail: 'Buildings, study or visitor spaces, and access notes.',
      count: metrics.facilities,
      icon: MapPin,
    },
    {
      id: 'services',
      title: 'Services & Procedures',
      detail: 'Step-by-step campus workflows and stored service fees.',
      count: metrics.services,
      icon: Wrench,
    },
    {
      id: 'knowledge',
      title: 'Knowledge Sources',
      detail: 'Approved FAQs and source documents powering the assistant.',
      count: metrics.faqs + metrics.sourceDocuments,
      icon: BookOpen,
    },
    {
      id: 'announcements',
      title: 'Announcements & Events',
      detail: 'Current notices, schedules, and campus updates.',
      count: metrics.announcements,
      icon: Bell,
    },
    {
      id: 'support',
      title: 'Support Requests',
      detail: 'Log local demo support requests with reference numbers.',
      count: requests.length,
      icon: Ticket,
    },
    {
      id: 'fee_estimator',
      title: 'Fee Estimator',
      detail: 'Estimate annual tuition and housing from stored education data.',
      icon: Calculator,
    },
  ];
  const quickModules = allQuickModules.filter((m) => pkg.manifest.enabledModules.includes(m.id));

  return (
    <div className="space-y-6">
      {/* Read-only sample campus banner (single discreet strip with Customize CTA) */}
      {activeWorkspace.isReadOnlyTemplate && (
        <div className="p-4 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5 text-xs sm:text-sm">
            <p className="font-semibold text-slate-900 dark:text-white">
              Sample campus (read-only shared template)
            </p>
            <p className="text-slate-600 dark:text-slate-300">
              All records here are fictional starter data. Create a local copy to edit departments, knowledge sources, or modules.
            </p>
          </div>
          <button
            type="button"
            onClick={() => customizeDemoWorkspace(activeWorkspace.id)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Customize this demo</span>
          </button>
        </div>
      )}

      {/* Workspace Hero Header */}
      <section className="p-6 rounded-2xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-teal-700 dark:text-teal-300">{cat.label}</span>
              <span aria-hidden="true">·</span>
              <span>{pkg.manifest.location}</span>
              <span aria-hidden="true">·</span>
              <span>{pkg.manifest.currency}</span>
              {pkg.manifest.isFictional && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Fictional sample data</span>
                </>
              )}
            </div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
              {pkg.manifest.name}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {pkg.manifest.description || pkg.manifest.tagline}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigateWorkspace(activeWorkspace.id, 'assistant')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Open Campus Assistant</span>
            </button>
            <button
              type="button"
              onClick={() => setActivePersona(isVisitorPreview ? 'admin' : 'guest')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
              title="Toggle visitor preview vs admin view (local UI view only)"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{isVisitorPreview ? 'Exit Preview View' : 'Visitor Preview'}</span>
            </button>
          </div>
        </div>

        {/* Real Computed Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          {[
            { label: 'Approved Records', value: metrics.approvedTotal },
            { label: 'Departments', value: metrics.departments },
            { label: 'Facilities & Services', value: metrics.facilities + metrics.services },
            { label: 'Draft / Unpublished', value: metrics.draftOrUnpublishedTotal },
          ].map((stat) => (
            <div
              key={stat.label}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0A1525] border border-slate-200/70 dark:border-slate-800"
            >
              <p className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</p>
              <p className="font-display font-bold text-2xl text-slate-900 dark:text-white tabular-nums mt-0.5">
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Enabled Workspace Modules Grid */}
      <section aria-label="Workspace modules" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {quickModules.map((mod) => {
          const Icon = mod.icon;
          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => navigateWorkspace(activeWorkspace.id, mod.id)}
              className="group text-left p-5 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 hover:border-[#0F4C81]/50 dark:hover:border-teal-500/50 transition-colors flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Icon className="w-5 h-5 text-[#0F4C81] dark:text-teal-400" aria-hidden="true" />
                  {typeof mod.count === 'number' && (
                    <span className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {mod.count}
                    </span>
                  )}
                </div>
                <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">{mod.title}</h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{mod.detail}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C81] dark:text-teal-300 group-hover:underline">
                <span>Open module</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          );
        })}
      </section>

      {/* Latest Approved Announcements */}
      {pkg.announcements.filter((a) => a.approvalStatus === 'approved').length > 0 && (
        <section className="p-5 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
              Latest Campus Announcements
            </h2>
            <button
              type="button"
              onClick={() => navigateWorkspace(activeWorkspace.id, 'announcements')}
              className="text-xs font-semibold text-[#0F4C81] dark:text-teal-300 hover:underline cursor-pointer"
            >
              View all →
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {pkg.announcements
              .filter((a) => a.approvalStatus === 'approved')
              .slice(0, 3)
              .map((a) => (
                <div key={a.id} className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{a.title}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{a.summary}</p>
                  </div>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                    {a.date}
                  </span>
                </div>
              ))}
          </div>
        </section>
      )}
    </div>
  );
};
