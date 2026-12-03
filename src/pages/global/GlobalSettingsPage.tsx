import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  HardDrive,
  Server,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { downloadJsonFile } from '../../lib/packageExport';

export const GlobalSettingsPage: React.FC = () => {
  const {
    profiles,
    activeProfile,
    createDemoProfile,
    selectDemoProfile,
    deleteDemoProfile,
    storageStatus,
    aiStatus,
    localWorkspaces,
    exportFullBackup,
    importFullBackup,
    resetAllLocalData,
    pushToast,
  } = usePlatform();

  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetPhrase, setResetPhrase] = useState('');
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newName.trim().length < 2) {
      pushToast('Display name must be at least 2 characters.', 'warning');
      return;
    }
    await createDemoProfile(newName.trim(), newRole.trim() || undefined);
    setNewName('');
    setNewRole('');
  };

  const handleExportBackup = async () => {
    const snap = await exportFullBackup();
    downloadJsonFile(snap, `campus-assist-backup-${new Date().toISOString().slice(0, 10)}.json`);
    pushToast('Exported complete browser backup JSON.', 'success');
  };

  const handleImportBackup = async (file: File | null) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await importFullBackup(parsed);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Invalid backup JSON file.', 'error');
    } finally {
      if (backupInputRef.current) backupInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
          Help &amp; Settings
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Manage local demo profiles, IndexedDB backups, and review demonstration environment status.
        </p>
      </div>

      {/* Demo Profiles */}
      <section className="p-6 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-[#0F4C81] dark:text-teal-400" />
              <span>Local Demo Profiles (Passwordless)</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Demo profiles and workspaces are saved on this browser for local organization, not secure authentication or cloud sync.
            </p>
          </div>
        </div>

        {profiles.length > 0 && (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
            {profiles.map((p) => {
              const isCurrent = activeProfile?.id === p.id;
              return (
                <li key={p.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {p.displayName} {isCurrent && <span className="text-xs text-teal-600 dark:text-teal-300">(Active)</span>}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{p.roleLabel || 'Demo profile'}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!isCurrent && (
                      <button
                        type="button"
                        onClick={() => selectDemoProfile(p.id)}
                        className="px-3 py-1.5 text-xs font-semibold text-[#0F4C81] dark:text-teal-300 hover:underline cursor-pointer"
                      >
                        Switch
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteDemoProfile(p.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                      aria-label={`Delete profile ${p.displayName}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New demo profile display name"
            className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
          />
          <input
            type="text"
            value={newRole}
            onChange={(e) => setNewRole(e.target.value)}
            placeholder="Optional label (e.g., Campus Ops)"
            className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Create Demo Profile</span>
          </button>
        </form>
      </section>

      {/* Storage & Backup */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-[#0F4C81] dark:text-teal-400" />
            <span>Local Browser Storage &amp; Backups</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Storage engine: <strong className="font-semibold">{storageStatus.backend}</strong> · Workspaces in current profile:{' '}
            <strong className="font-semibold tabular-nums">{localWorkspaces.length}</strong>.
          </p>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON Backup</span>
            </button>
            <input
              ref={backupInputRef}
              type="file"
              accept=".json"
              onChange={(e) => handleImportBackup(e.target.files?.[0] || null)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Restore Backup JSON</span>
            </button>
          </div>
        </div>

        <div className="p-6 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-3">
          <h2 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Server className="w-4 h-4 text-[#0F4C81] dark:text-teal-400" />
            <span>Server AI Configuration</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Gemini API calls execute strictly on the Express backend. API keys are never stored in browser storage or shipped in the frontend bundle.
          </p>
          <div className="text-xs space-y-1 pt-1">
            <p>
              Status:{' '}
              <strong
                className={
                  aiStatus.aiConfigured
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-amber-700 dark:text-amber-300'
                }
              >
                {aiStatus.aiConfigured ? 'Connected (server key detected)' : 'Unavailable (GEMINI_API_KEY not set)'}
              </strong>
            </p>
            <p className="text-slate-500 dark:text-slate-400">
              Configured model: <code className="font-mono">{aiStatus.model}</code>
            </p>
          </div>
        </div>
      </section>

      {/* Clearly Confirmed Local Data Reset */}
      <section className="p-6 rounded-xl bg-red-50/60 dark:bg-red-950/20 border border-red-200 dark:border-red-900/60 space-y-3">
        <h2 className="font-display font-bold text-base text-red-900 dark:text-red-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          <span>Reset All Local Browser Data</span>
        </h2>
        <p className="text-xs text-red-800 dark:text-red-300">
          This permanently deletes all local demo profiles, customized workspaces, chat histories, drafts, and demo support requests from this browser. The 4 built-in sample campuses remain available.
        </p>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
          >
            Reset Local Data…
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <input
              type="text"
              value={resetPhrase}
              onChange={(e) => setResetPhrase(e.target.value)}
              placeholder='Type RESET to confirm'
              className="px-3 py-2 text-xs rounded-lg bg-white dark:bg-[#0B1729] border border-red-300 dark:border-red-800 text-slate-900 dark:text-white"
            />
            <button
              type="button"
              disabled={resetPhrase.trim().toUpperCase() !== 'RESET'}
              onClick={async () => {
                await resetAllLocalData();
                setConfirmReset(false);
                setResetPhrase('');
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer disabled:opacity-50"
            >
              Confirm Delete Everything
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmReset(false);
                setResetPhrase('');
              }}
              className="px-3 py-2 text-xs text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
