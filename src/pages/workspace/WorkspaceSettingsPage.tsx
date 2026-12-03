import React, { useState } from 'react';
import { Copy, Download, Save, Trash2 } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { downloadCampusPackageZip, downloadJsonFile } from '../../lib/packageExport';
import {
  ALL_WORKSPACE_MODULES,
  CAMPUS_CATEGORIES,
  type AccentTheme,
  type CampusCategory,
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

const ACCENT_OPTIONS: AccentTheme[] = ['ocean', 'teal', 'emerald', 'indigo', 'amber', 'slate'];

export const WorkspaceSettingsPage: React.FC = () => {
  const { activeWorkspace, updateWorkspace, deleteWorkspace, customizeDemoWorkspace, pushToast } = usePlatform();

  const pkg = activeWorkspace?.packageData;
  const [name, setName] = useState(pkg?.manifest.name || '');
  const [tagline, setTagline] = useState(pkg?.manifest.tagline || '');
  const [description, setDescription] = useState(pkg?.manifest.description || '');
  const [location, setLocation] = useState(pkg?.manifest.location || '');
  const [category, setCategory] = useState<CampusCategory>(pkg?.manifest.category || 'custom');
  const [locale, setLocale] = useState(pkg?.manifest.locale || 'en-IN');
  const [timezone, setTimezone] = useState(pkg?.manifest.timezone || 'Asia/Kolkata');
  const [currency, setCurrency] = useState(pkg?.manifest.currency || 'INR');
  const [accentTheme, setAccentTheme] = useState<AccentTheme>(pkg?.manifest.accentTheme || 'ocean');
  const [enabledModules, setEnabledModules] = useState<WorkspaceModuleId[]>(pkg?.manifest.enabledModules || []);
  const [publishedStatus, setPublishedStatus] = useState<'draft' | 'ready'>(activeWorkspace?.publishedStatus || 'ready');
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!activeWorkspace || !pkg) return null;

  const isReadOnly = activeWorkspace.isReadOnlyTemplate;

  const toggleMod = (mod: WorkspaceModuleId) => {
    if (mod === 'overview' || mod === 'settings') return;
    setEnabledModules((prev) => (prev.includes(mod) ? prev.filter((m) => m !== mod) : [...prev, mod]));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;
    await updateWorkspace(activeWorkspace.id, (prev) => {
      prev.publishedStatus = publishedStatus;
      prev.packageData.manifest.name = name.trim() || prev.packageData.manifest.name;
      prev.packageData.manifest.tagline = tagline.trim();
      prev.packageData.manifest.description = description.trim();
      prev.packageData.manifest.location = location.trim();
      prev.packageData.manifest.category = category;
      prev.packageData.manifest.locale = locale.trim() || 'en-IN';
      prev.packageData.manifest.timezone = timezone.trim() || 'UTC';
      prev.packageData.manifest.currency = currency.trim() || 'INR';
      prev.packageData.manifest.accentTheme = accentTheme;
      prev.packageData.manifest.enabledModules = Array.from(
        new Set<WorkspaceModuleId>(['overview', ...enabledModules, 'settings'])
      );
      return prev;
    });
    pushToast('Workspace settings saved locally.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">Workspace Settings</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Configure campus identity, accent theme, enabled sidebar modules, and portable v1.0 package exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadJsonFile(pkg, `${pkg.manifest.slug}-v1.json`)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0E1B2F] border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export .JSON</span>
          </button>
          <button
            type="button"
            onClick={() => downloadCampusPackageZip(pkg)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0E1B2F] border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export .ZIP</span>
          </button>
        </div>
      </div>

      {isReadOnly && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
          <span>This is a shared read-only sample campus. Create an editable local copy to change its settings or modules.</span>
          <button
            type="button"
            onClick={() => customizeDemoWorkspace(activeWorkspace.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg shrink-0 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Customize this demo</span>
          </button>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="p-6 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Campus Name</label>
            <input
              type="text"
              disabled={isReadOnly}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white disabled:opacity-60"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Category</label>
            <select
              disabled={isReadOnly}
              value={category}
              onChange={(e) => setCategory(e.target.value as CampusCategory)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white disabled:opacity-60"
            >
              {CAMPUS_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Tagline</label>
            <input
              type="text"
              disabled={isReadOnly}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white disabled:opacity-60"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Location</label>
            <input
              type="text"
              disabled={isReadOnly}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white disabled:opacity-60"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Description</label>
          <textarea
            rows={2}
            disabled={isReadOnly}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white disabled:opacity-60"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Locale</label>
            <input
              type="text"
              disabled={isReadOnly}
              value={locale}
              onChange={(e) => setLocale(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white disabled:opacity-60"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Time Zone</label>
            <input
              type="text"
              disabled={isReadOnly}
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white disabled:opacity-60"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Currency</label>
            <input
              type="text"
              disabled={isReadOnly}
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white disabled:opacity-60"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Accent Theme</label>
            <select
              disabled={isReadOnly}
              value={accentTheme}
              onChange={(e) => setAccentTheme(e.target.value as AccentTheme)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white capitalize disabled:opacity-60"
            >
              {ACCENT_OPTIONS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Status</label>
            <select
              disabled={isReadOnly}
              value={publishedStatus}
              onChange={(e) => setPublishedStatus(e.target.value as 'draft' | 'ready')}
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white disabled:opacity-60"
            >
              <option value="ready">Ready</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Enabled Workspace Modules</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {ALL_WORKSPACE_MODULES.map((mod) => (
              <label
                key={mod}
                className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={enabledModules.includes(mod)}
                  disabled={isReadOnly || mod === 'overview' || mod === 'settings'}
                  onChange={() => toggleMod(mod)}
                  className="accent-[#0F4C81]"
                />
                <span className="truncate">{MODULE_LABELS[mod]}</span>
              </label>
            ))}
          </div>
        </div>

        {!isReadOnly && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Workspace Settings</span>
            </button>

            {confirmDelete ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => deleteWorkspace(activeWorkspace.id)}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
                >
                  Confirm Delete Workspace
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-2.5 py-2 text-xs text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Workspace</span>
              </button>
            )}
          </div>
        )}
      </form>
    </div>
  );
};
