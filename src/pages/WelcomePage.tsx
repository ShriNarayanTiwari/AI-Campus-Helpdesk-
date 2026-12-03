import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Compass,
  Copy,
  FileUp,
  Moon,
  Sparkles,
  Sun,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { CampusHeroMotion } from '../components/CampusHeroMotion';
import { usePlatform } from '../context/PlatformContext';
import { getCategoryMeta, type AccentTheme } from '../types/platform';

const ACCENT_BAR_CLASS: Record<AccentTheme, string> = {
  ocean: 'bg-blue-700 dark:bg-blue-500',
  teal: 'bg-teal-600 dark:bg-teal-400',
  emerald: 'bg-emerald-600 dark:bg-emerald-400',
  indigo: 'bg-indigo-600 dark:bg-indigo-400',
  amber: 'bg-amber-600 dark:bg-amber-400',
  slate: 'bg-slate-600 dark:bg-slate-400',
};

type AccessTab = 'existing' | 'create';

export const WelcomePage: React.FC = () => {
  const {
    theme,
    toggleTheme,
    profiles,
    activeProfile,
    sharedDemos,
    createDemoProfile,
    selectDemoProfile,
    enterAsGuest,
    navigateGlobal,
    navigateWorkspace,
    customizeDemoWorkspace,
    storageError,
    dismissStorageError,
  } = usePlatform();

  const [accessTab, setAccessTab] = useState<AccessTab>(
    profiles.length > 0 ? 'existing' : 'create'
  );
  const [displayName, setDisplayName] = useState('');
  const [roleLabel, setRoleLabel] = useState('');
  const [formError, setFormError] = useState('');
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = displayName.trim();
    if (cleanName.length < 2) {
      setFormError('Enter a display name with at least 2 characters.');
      return;
    }
    setFormError('');
    setBusyAction('create-profile');
    try {
      await createDemoProfile(cleanName, roleLabel.trim() || undefined);
      setDisplayName('');
      setRoleLabel('');
    } finally {
      setBusyAction(null);
    }
  };

  const handleOpenDemo = async (demoId: string) => {
    setBusyAction(`open-${demoId}`);
    try {
      if (activeProfile) {
        navigateWorkspace(demoId, 'overview');
      } else {
        await enterAsGuest({
          view: 'workspace',
          workspaceId: demoId,
          workspaceModule: 'overview',
        });
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleCustomizeDemo = async (demoId: string) => {
    setBusyAction(`copy-${demoId}`);
    try {
      await customizeDemoWorkspace(demoId);
    } finally {
      setBusyAction(null);
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#071120] text-slate-900 dark:text-slate-100 overflow-x-hidden">
      {/* Visible Storage Error Banner if IndexedDB quota/availability fails */}
      {storageError && (
        <div
          role="alert"
          className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800 px-5 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-4"
        >
          <span>{storageError}</span>
          <button
            type="button"
            onClick={dismissStorageError}
            className="font-semibold underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Minimal Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-slate-50/90 dark:bg-[#071120]/90 backdrop-blur-md">
        <div className="w-full max-w-[1220px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="focus-visible:outline-none"
          >
            <BrandLogo variant={theme === 'dark' ? 'dark' : 'light'} size="md" />
          </a>

          <nav
            aria-label="Welcome page navigation"
            className="flex items-center gap-2 sm:gap-3"
          >
            <button
              type="button"
              onClick={() => scrollToSection('demo-gallery')}
              className="hidden sm:inline-flex px-3 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Sample Campuses
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('demo-access')}
              className="hidden sm:inline-flex px-3 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Demo Profiles
            </button>

            {activeProfile && (
              <button
                type="button"
                onClick={() => navigateGlobal('dashboard')}
                className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold text-white bg-[#1E3A8A] hover:bg-blue-900 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="sm:hidden">Dashboard</span>
                <span className="hidden sm:inline">Open Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 bg-white dark:bg-[#0E1C32] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors shrink-0 cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" aria-hidden="true" />
              )}
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1220px] mx-auto px-5 sm:px-8 py-8 sm:py-12 space-y-16 sm:space-y-20">
        {/* HERO SECTION */}
        <section
          aria-labelledby="welcome-hero-heading"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center"
        >
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F766E] dark:text-teal-400">
                Multi-Campus Workspace Platform · Interactive Demo
              </p>
              <h1
                id="welcome-hero-heading"
                className="font-display font-extrabold text-4xl sm:text-5xl lg:text-[3.25rem] leading-[1.08] tracking-tight text-slate-950 dark:text-white"
              >
                Your campus, connected.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Turn campus information into an interactive workspace—with AI to help you organize it and an assistant to help people use it.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => enterAsGuest({ view: 'global', globalPage: 'dashboard' })}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1E3A8A] hover:bg-blue-900 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-xl transition-colors cursor-pointer"
              >
                <span>Continue as Guest</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('demo-access')}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-[#0E1C32] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                <Users className="w-4 h-4 text-[#0F766E] dark:text-teal-400" aria-hidden="true" />
                <span>Demo Profiles</span>
              </button>

              <button
                type="button"
                onClick={() => enterAsGuest({ view: 'global', globalPage: 'build' })}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-blue-600 dark:text-teal-400" aria-hidden="true" />
                <span>Open Setup AI</span>
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Built for universities, hospitals, corporate parks, research institutes, residential campuses, and 8 more campus types.
            </p>
          </div>

          <div className="lg:col-span-6">
            <CampusHeroMotion />
          </div>
        </section>

        {/* 3-STEP WORKFLOW EXPLAINER */}
        <section aria-labelledby="how-it-works-heading" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h2
                id="how-it-works-heading"
                className="font-display font-bold text-xl sm:text-2xl text-slate-950 dark:text-white"
              >
                Upload your information → Organize it with AI → Explore your campus.
              </h2>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
              Approval-gated setup · Grounded assistant
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-white dark:bg-[#0E1C32] border border-slate-200 dark:border-slate-800 p-5 space-y-2.5">
              <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 flex items-center justify-center">
                <FileUp className="w-4.5 h-4.5" aria-hidden="true" />
              </div>
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                1. Upload your information
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Import PDFs, Word documents, spreadsheets, Markdown notes, JSON packages, or ZIP bundles—or generate structured fictional sample data.
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#0E1C32] border border-slate-200 dark:border-slate-800 p-5 space-y-2.5">
              <div className="w-9 h-9 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center">
                <Sparkles className="w-4.5 h-4.5" aria-hidden="true" />
              </div>
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                2. Organize it with AI
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Campus Setup AI inspects your files, suggests departments, facilities, and services, flags conflicts, and applies changes only after you approve.
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#0E1C32] border border-slate-200 dark:border-slate-800 p-5 space-y-2.5">
              <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 flex items-center justify-center">
                <Compass className="w-4.5 h-4.5" aria-hidden="true" />
              </div>
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                3. Explore your campus.
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Switch seamlessly across campus workspaces with tailored directories, announcements, knowledge sources, and a workspace-scoped Campus Assistant.
              </p>
            </div>
          </div>
        </section>

        {/* GUEST INVITATION & 4-CAMPUS DEMO GALLERY */}
        <section id="demo-gallery" aria-labelledby="demo-gallery-heading" className="space-y-6 scroll-mt-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1.5">
              <h2
                id="demo-gallery-heading"
                className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-slate-950 dark:text-white"
              >
                Explore first. Make it yours.
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
                Take a look around—no account needed.
              </p>
            </div>

            <button
              type="button"
              onClick={() => enterAsGuest({ view: 'global', globalPage: 'demos' })}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E3A8A] dark:text-teal-400 hover:underline self-start sm:self-auto cursor-pointer"
            >
              <span>View full demo gallery</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {sharedDemos.map((demo) => {
              const { manifest, departments, facilities, services, faqs, sourceDocuments } =
                demo.packageData;
              const categoryMeta = getCategoryMeta(manifest.category);
              const totalRecords =
                departments.length + facilities.length + services.length + faqs.length;
              return (
                <article
                  key={demo.id}
                  className="rounded-2xl bg-white dark:bg-[#0E1C32] border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col justify-between transition-colors hover:border-slate-300 dark:hover:border-slate-700"
                >
                  <div>
                    <div
                      className={`h-1.5 w-full ${ACCENT_BAR_CLASS[manifest.accentTheme] || ACCENT_BAR_CLASS.ocean}`}
                      aria-hidden="true"
                    />
                    <div className="p-5 sm:p-6 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            {categoryMeta.shortLabel}
                          </span>
                          <h3 className="font-display font-bold text-lg text-slate-950 dark:text-white mt-0.5">
                            {manifest.name}
                          </h3>
                        </div>
                        <span className="text-[11px] font-medium px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0">
                          Sample campus
                        </span>
                      </div>

                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {manifest.description}
                      </p>

                      {manifest.category === 'hospital' && (
                        <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-900/60 rounded-lg px-3 py-2">
                          Non-clinical administrative &amp; wayfinding guidance only—no medical diagnosis or clinical advice.
                        </p>
                      )}

                      {manifest.category === 'military_admin' && (
                        <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2">
                          Non-sensitive routine campus administration, housing, and family support information only.
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400 pt-1">
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                          {manifest.location || 'Fictional campus'}
                        </span>
                        <span className="tabular-nums">
                          {totalRecords} structured records · {sourceDocuments.length}{' '}
                          {sourceDocuments.length === 1 ? 'knowledge source' : 'knowledge sources'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 sm:px-6 py-4 bg-slate-50/80 dark:bg-[#091426]/70 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => handleOpenDemo(demo.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1E3A8A] hover:bg-blue-900 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <span>Open Workspace</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => handleCustomizeDemo(demo.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0E1C32] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Customize this demo</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* PASSWORDLESS DEMO ACCESS PANEL */}
        <section
          id="demo-access"
          aria-labelledby="demo-access-heading"
          className="scroll-mt-20 rounded-2xl bg-white dark:bg-[#0E1C32] border border-slate-200 dark:border-slate-800 overflow-hidden grid grid-cols-1 lg:grid-cols-12"
        >
          <div className="lg:col-span-5 p-6 sm:p-8 bg-slate-900 dark:bg-[#091527] text-white flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-teal-300">
                Browser-Local Demo Access
              </p>
              <h2
                id="demo-access-heading"
                className="font-display font-bold text-2xl sm:text-3xl leading-tight"
              >
                Keep your custom campuses organized in this browser.
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Create a quick passwordless demo profile to separate your workspaces, setup drafts, assistant conversations, and support requests—or explore immediately as a Guest.
              </p>
            </div>

            <div className="space-y-2.5 pt-4 border-t border-white/10 text-xs text-slate-300">
              <p className="font-medium text-white">
                Demo profiles and workspaces are saved on this browser.
              </p>
              <p className="text-slate-400 leading-relaxed">
                No passwords, cloud accounts, or external login providers are used in this demonstration. You can export or import a full JSON backup anytime from Settings.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 space-y-5">
            {/* Tabs */}
            <div
              role="tablist"
              aria-label="Demo profile access options"
              className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#091426] border border-slate-200 dark:border-slate-800"
            >
              <button
                type="button"
                role="tab"
                aria-selected={accessTab === 'existing'}
                onClick={() => {
                  setAccessTab('existing');
                  setFormError('');
                }}
                className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                  accessTab === 'existing'
                    ? 'bg-white dark:bg-[#132542] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Existing Demo Profile ({profiles.length})</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={accessTab === 'create'}
                onClick={() => {
                  setAccessTab('create');
                  setFormError('');
                }}
                className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                  accessTab === 'create'
                    ? 'bg-white dark:bg-[#132542] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Create Demo Profile</span>
              </button>
            </div>

            {accessTab === 'existing' ? (
              <div className="space-y-3">
                {profiles.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center space-y-3">
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      No demo profiles saved in this browser yet.
                    </p>
                    <button
                      type="button"
                      onClick={() => setAccessTab('create')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] hover:bg-blue-900 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Create your first demo profile</span>
                    </button>
                  </div>
                ) : (
                  <ul className="space-y-2.5">
                    {profiles.map((profile) => (
                      <li key={profile.id}>
                        <button
                          type="button"
                          onClick={() => selectDemoProfile(profile.id)}
                          className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-[#091426] hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-left transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-[#1E3A8A]/10 dark:bg-teal-500/15 text-[#1E3A8A] dark:text-teal-300 font-display font-bold text-sm flex items-center justify-center shrink-0">
                              {profile.displayName.slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <span className="block text-sm font-semibold text-slate-900 dark:text-white truncate">
                                {profile.displayName}
                              </span>
                              <span className="block text-xs text-slate-500 dark:text-slate-400 truncate">
                                {profile.roleLabel || 'Demo Profile'} · Saved locally
                              </span>
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A8A] dark:text-teal-400 shrink-0">
                            <span>Open</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <form onSubmit={handleCreateProfile} className="space-y-4" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="demo-profile-name"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Display Name
                    </label>
                    <input
                      id="demo-profile-name"
                      name="displayName"
                      type="text"
                      value={displayName}
                      onChange={(e) => {
                        setDisplayName(e.target.value);
                        if (formError) setFormError('');
                      }}
                      placeholder="e.g., Aarav Sharma"
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-[#091426] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-teal-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="demo-profile-role"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Role or Context <span className="font-normal text-slate-400">(optional)</span>
                    </label>
                    <input
                      id="demo-profile-role"
                      name="roleLabel"
                      type="text"
                      value={roleLabel}
                      onChange={(e) => setRoleLabel(e.target.value)}
                      placeholder="e.g., Operations Lead, Coordinator"
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-[#091426] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-teal-400"
                    />
                  </div>
                </div>

                {formError && (
                  <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busyAction !== null}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1E3A8A] hover:bg-blue-900 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-xl transition-colors cursor-pointer disabled:opacity-60"
                >
                  <span>Create Demo Profile</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>
            )}

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-slate-200 dark:border-slate-800" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-3 bg-white dark:bg-[#0E1C32] text-slate-500 dark:text-slate-400">
                  or explore immediately
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => enterAsGuest({ view: 'global', globalPage: 'dashboard' })}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl transition-colors cursor-pointer"
            >
              <UserCheck className="w-4 h-4 text-[#0F766E] dark:text-teal-300" aria-hidden="true" />
              <span>Continue as Guest</span>
            </button>
          </div>
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 mt-10">
        <div className="w-full max-w-[1220px] mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2.5">
            <BrandLogo variant="monochrome" size="sm" showWordmark={false} className="text-slate-500 dark:text-slate-400" />
            <span>
              Campus Assist · Interactive platform demonstration. All sample campuses contain fictional data.
            </span>
          </div>
          <span>Demo profiles and workspaces are saved on this browser.</span>
        </div>
      </footer>
    </div>
  );
};
