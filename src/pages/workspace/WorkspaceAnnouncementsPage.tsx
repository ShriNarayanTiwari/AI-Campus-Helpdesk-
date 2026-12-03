import React, { useState } from 'react';
import { Bell, Copy, Plus, Search, Trash2 } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { createStableId } from '../../lib/campusPackage';
import type { ApprovalStatus } from '../../types/platform';

export const WorkspaceAnnouncementsPage: React.FC = () => {
  const { activeWorkspace, activePersona, updateWorkspace, customizeDemoWorkspace, pushToast } = usePlatform();
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('General');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [location, setLocation] = useState('');
  const [summary, setSummary] = useState('');

  if (!activeWorkspace) return null;
  const pkg = activeWorkspace.packageData;
  const canEdit = !activeWorkspace.isReadOnlyTemplate && activePersona === 'admin';

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await updateWorkspace(activeWorkspace.id, (prev) => {
      prev.packageData.announcements.unshift({
        id: createStableId('ann', title),
        title: title.trim(),
        category: category.trim() || 'General',
        date: date || new Date().toISOString().slice(0, 10),
        location: location.trim() || undefined,
        summary: summary.trim() || 'Campus announcement.',
        approvalStatus: 'approved',
      });
      return prev;
    });
    setTitle('');
    setLocation('');
    setSummary('');
    setShowAdd(false);
    pushToast('Announcement saved to workspace.', 'success');
  };

  const visible = pkg.announcements
    .filter((a) => canEdit || a.approvalStatus === 'approved')
    .filter((a) => `${a.title} ${a.summary} ${a.category} ${a.location || ''}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            Announcements &amp; Events
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Campus schedules, maintenance notices, and upcoming events stored in this workspace.
          </p>
        </div>

        {activeWorkspace.isReadOnlyTemplate ? (
          <button
            type="button"
            onClick={() => customizeDemoWorkspace(activeWorkspace.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Customize demo to post notices</span>
          </button>
        ) : canEdit ? (
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Announcement</span>
          </button>
        ) : null}
      </div>

      {showAdd && canEdit && (
        <form
          onSubmit={handleAdd}
          className="p-5 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Announcement title"
              className="sm:col-span-2 px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category (e.g., Facilities, Academics)"
              className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location (optional)"
              className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
          <textarea
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Details and timing"
            className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg cursor-pointer"
            >
              Publish Notice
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

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search announcements and events..."
          className="w-full pl-10 pr-4 py-2 text-sm rounded-lg bg-white dark:bg-[#0E1B2F] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
        />
      </div>

      {visible.length === 0 ? (
        <div className="p-8 rounded-xl bg-white dark:bg-[#0E1B2F] border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
          <Bell className="w-7 h-7 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">No announcements listed</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Announcements added here appear in the workspace overview and Campus Assistant.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((a) => (
            <article
              key={a.id}
              className="p-5 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-2"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-teal-700 dark:text-teal-300">{a.category}</span>
                    <span>·</span>
                    <span className="font-mono tabular-nums">{a.date}</span>
                    {a.location && (
                      <>
                        <span>·</span>
                        <span>{a.location}</span>
                      </>
                    )}
                  </div>
                  <h2 className="font-display font-bold text-base text-slate-900 dark:text-white mt-0.5">{a.title}</h2>
                </div>

                {canEdit && (
                  <div className="flex items-center gap-1.5">
                    <select
                      aria-label={`Approval status for ${a.title}`}
                      value={a.approvalStatus}
                      onChange={async (e) => {
                        const status = e.target.value as ApprovalStatus;
                        await updateWorkspace(activeWorkspace.id, (prev) => {
                          const target = prev.packageData.announcements.find((item) => item.id === a.id);
                          if (target) target.approvalStatus = status;
                          return prev;
                        });
                      }}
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
                          prev.packageData.announcements = prev.packageData.announcements.filter((item) => item.id !== a.id);
                          return prev;
                        })
                      }
                      className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                      aria-label={`Delete ${a.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{a.summary}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
