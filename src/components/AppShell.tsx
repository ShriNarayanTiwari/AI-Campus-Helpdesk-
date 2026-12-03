import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Building2,
  Calculator,
  Check,
  ChevronDown,
  Compass,
  Database,
  FileUp,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Moon,
  Settings,
  Sparkles,
  Sun,
  Ticket,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { usePlatform } from '../context/PlatformContext';
import {
  getCategoryMeta,
  type AccentTheme,
  type DemoPersona,
  type GlobalRouteId,
  type WorkspaceModuleId,
} from '../types/platform';

const GLOBAL_NAV_ITEMS: Array<{ id: GlobalRouteId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'My Workspaces', icon: LayoutDashboard },
  { id: 'demos', label: 'Explore Demo Campuses', icon: Compass },
  { id: 'build', label: 'Build Your Campus', icon: Sparkles },
  { id: 'import', label: 'Import Campus Data', icon: FileUp },
  { id: 'generator', label: 'Generate Sample Data', icon: Database },
  { id: 'settings', label: 'Help & Settings', icon: Settings },
];

const WORKSPACE_NAV_META: Record<
  WorkspaceModuleId,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  overview: { label: 'Overview', icon: LayoutDashboard },
  assistant: { label: 'Campus Assistant', icon: MessageSquare },
  departments: { label: 'Departments & Contacts', icon: Users },
  facilities: { label: 'Facilities & Locations', icon: MapPin },
  services: { label: 'Services & Procedures', icon: Wrench },
  announcements: { label: 'Announcements & Events', icon: Bell },
  knowledge: { label: 'Knowledge Sources', icon: BookOpen },
  support: { label: 'Support Requests', icon: Ticket },
  fee_estimator: { label: 'Fee Estimator', icon: Calculator },
  settings: { label: 'Workspace Settings', icon: Settings },
};

function accentClasses(accent?: AccentTheme): string {
  switch (accent) {
    case 'emerald':
      return 'bg-emerald-700 dark:bg-emerald-600 text-white';
    case 'indigo':
      return 'bg-indigo-700 dark:bg-indigo-600 text-white';
    case 'amber':
      return 'bg-amber-700 dark:bg-amber-600 text-white';
    case 'slate':
      return 'bg-slate-800 dark:bg-slate-700 text-white';
    case 'teal':
      return 'bg-teal-700 dark:bg-teal-600 text-white';
    case 'ocean':
    default:
      return 'bg-[#0F4C81] dark:bg-teal-600 text-white';
  }
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    route,
    theme,
    toggleTheme,
    activeProfile,
    activePersona,
    setActivePersona,
    localWorkspaces,
    sharedDemos,
    activeWorkspace,
    navigateToWelcome,
    navigateGlobal,
    navigateWorkspace,
    signOutToWelcome,
    autosaveStatus,
    storageError,
    dismissStorageError,
    toasts,
    dismissToast,
  } = usePlatform();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSwitcherOpen(false);
        setProfileMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const isWorkspaceView = route.view === 'workspace' && activeWorkspace;
  const enabledModules = activeWorkspace
    ? activeWorkspace.packageData.manifest.enabledModules
    : [];
  const activeAccent = activeWorkspace?.packageData.manifest.accentTheme;
  const activeNavCls = accentClasses(activeAccent);

  const renderSidebarNav = () => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => {
            navigateGlobal('dashboard');
            setMobileMenuOpen(false);
          }}
          className="cursor-pointer text-left"
          aria-label="Campus Assist Global Dashboard"
        >
          <BrandLogo variant={theme === 'dark' ? 'dark' : 'light'} size="sm" />
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Sidebar Nav Body */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {isWorkspaceView && activeWorkspace ? (
          <>
            <div>
              <button
                type="button"
                onClick={() => {
                  navigateGlobal('dashboard');
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>All Workspaces &amp; Dashboard</span>
              </button>
            </div>

            <div className="px-3 py-2.5 rounded-lg bg-slate-100/80 dark:bg-[#0D1C31] border border-slate-200/80 dark:border-slate-800 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="truncate font-medium">
                  {getCategoryMeta(activeWorkspace.packageData.manifest.category).shortLabel}
                </span>
                {activeWorkspace.isReadOnlyTemplate && (
                  <span className="shrink-0 font-medium text-teal-700 dark:text-teal-300">Sample campus</span>
                )}
              </div>
              <p className="font-display font-bold text-sm text-slate-900 dark:text-white leading-snug">
                {activeWorkspace.packageData.manifest.name}
              </p>
            </div>

            <nav aria-label="Workspace navigation" className="space-y-1">
              {(Object.keys(WORKSPACE_NAV_META) as WorkspaceModuleId[])
                .filter((mod) => enabledModules.includes(mod))
                .map((mod) => {
                  const meta = WORKSPACE_NAV_META[mod];
                  const Icon = meta.icon;
                  const active = route.workspaceModule === mod;
                  return (
                    <button
                      key={mod}
                      type="button"
                      onClick={() => {
                        navigateWorkspace(activeWorkspace.id, mod);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-left cursor-pointer ${
                        active
                          ? activeNavCls
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{meta.label}</span>
                    </button>
                  );
                })}
            </nav>
          </>
        ) : (
          <nav aria-label="Global dashboard navigation" className="space-y-1">
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Platform Dashboard
            </p>
            {GLOBAL_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = route.view === 'global' && route.globalPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    navigateGlobal(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-left cursor-pointer ${
                    active
                      ? 'bg-[#0F4C81] dark:bg-teal-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      {/* Sidebar Footer */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="truncate">
            {autosaveStatus === 'saving'
              ? 'Saving locally…'
              : autosaveStatus === 'error'
              ? 'Save error'
              : 'Saved on this browser'}
          </span>
          <button
            type="button"
            onClick={() => {
              navigateToWelcome();
              setMobileMenuOpen(false);
            }}
            className="text-[#0F4C81] dark:text-teal-300 hover:underline shrink-0 cursor-pointer"
          >
            Welcome
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#07111F] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white dark:bg-[#091526] border-r border-slate-200 dark:border-slate-800 z-30">
        {renderSidebarNav()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] bg-white dark:bg-[#091526] h-full shadow-xl z-10">
            {renderSidebarNav()}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 dark:bg-[#091526]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Prominent Campus Switcher */}
            <div ref={switcherRef} className="relative">
              <button
                type="button"
                onClick={() => setSwitcherOpen((o) => !o)}
                aria-expanded={switcherOpen}
                aria-haspopup="listbox"
                data-testid="campus-switcher-btn"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0E1E34] hover:bg-slate-100 dark:hover:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 transition-colors max-w-[220px] sm:max-w-[290px] cursor-pointer"
              >
                <Building2 className="w-4 h-4 text-[#0F4C81] dark:text-teal-400 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {activeWorkspace ? activeWorkspace.packageData.manifest.name : 'Global Dashboard'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              </button>

              {switcherOpen && (
                <div
                  role="listbox"
                  aria-label="Switch campus workspace"
                  className="absolute left-0 mt-1.5 w-80 max-w-[90vw] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E1B2F] shadow-xl py-2 z-40"
                >
                  <button
                    type="button"
                    onClick={() => {
                      navigateGlobal('dashboard');
                      setSwitcherOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <LayoutDashboard className="w-3.5 h-3.5" />
                      <span>Global Platform Dashboard</span>
                    </span>
                    {route.view === 'global' && <Check className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />}
                  </button>

                  {localWorkspaces.length > 0 && (
                    <div className="mt-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                      <p className="px-3.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Your Local Workspaces ({localWorkspaces.length})
                      </p>
                      <div className="max-h-44 overflow-y-auto">
                        {localWorkspaces.map((ws) => (
                          <button
                            key={ws.id}
                            type="button"
                            onClick={() => {
                              navigateWorkspace(ws.id, 'overview');
                              setSwitcherOpen(false);
                            }}
                            className="w-full flex items-center justify-between gap-2 px-3.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                {ws.packageData.manifest.name}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {getCategoryMeta(ws.packageData.manifest.category).shortLabel} · Local editable
                              </p>
                            </div>
                            {activeWorkspace?.id === ws.id && (
                              <Check className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                    <p className="px-3.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Sample Campuses (Read-Only)
                    </p>
                    {sharedDemos.map((demo) => (
                      <button
                        key={demo.id}
                        type="button"
                        onClick={() => {
                          navigateWorkspace(demo.id, 'overview');
                          setSwitcherOpen(false);
                        }}
                        className="w-full flex items-center justify-between gap-2 px-3.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {demo.packageData.manifest.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {getCategoryMeta(demo.packageData.manifest.category).shortLabel} · Sample campus
                          </p>
                        </div>
                        {activeWorkspace?.id === demo.id && (
                          <Check className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Local Persona Preview Switcher inside Workspace */}
            {isWorkspaceView && (
              <div
                className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0E1E34]"
                title="Local demo persona view switcher (UI preview only — not secure access control)"
              >
                <span className="text-[11px] text-slate-500 dark:text-slate-400 pr-1">View:</span>
                {(['guest', 'member', 'admin'] as DemoPersona[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setActivePersona(p)}
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold capitalize transition-colors cursor-pointer ${
                      activePersona === p
                        ? 'bg-[#0F4C81] dark:bg-teal-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700/70'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Profile Dropdown */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((o) => !o)}
                aria-expanded={profileMenuOpen}
                className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <span className="w-6 h-6 rounded-md bg-[#0F4C81]/15 dark:bg-teal-500/20 text-[#0F4C81] dark:text-teal-300 flex items-center justify-center font-bold text-xs">
                  {(activeProfile?.displayName || 'G').slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden md:inline max-w-[120px] truncate">
                  {activeProfile?.displayName || 'Guest Explorer'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-60 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E1B2F] shadow-xl py-2 z-40">
                  <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {activeProfile?.displayName || 'Guest Explorer'}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {activeProfile?.isGuest ? 'Guest session · Local browser' : 'Demo profile · Local browser'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigateGlobal('settings');
                      setProfileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>Manage Demo Profiles &amp; Backups</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      signOutToWelcome();
                      setProfileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Switch Profile / Welcome Page</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Visible Storage Error / Warning Banner */}
        {storageError && (
          <div
            role="alert"
            className="bg-amber-50 dark:bg-amber-950/50 border-b border-amber-200 dark:border-amber-800 px-4 sm:px-6 py-2.5 text-xs sm:text-sm text-amber-900 dark:text-amber-200 flex items-center justify-between gap-4"
          >
            <span>{storageError}</span>
            <button type="button" onClick={dismissStorageError} className="underline font-semibold shrink-0 cursor-pointer">
              Dismiss
            </button>
          </div>
        )}

        {/* Main Workspace Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto min-w-0">{children}</main>
      </div>

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`px-4 py-3 rounded-xl shadow-lg border text-xs sm:text-sm flex items-center justify-between gap-3 ${
                t.tone === 'error'
                  ? 'bg-red-50 dark:bg-red-950/90 border-red-200 dark:border-red-800 text-red-900 dark:text-red-100'
                  : t.tone === 'warning'
                  ? 'bg-amber-50 dark:bg-amber-950/90 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-100'
                  : t.tone === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/90 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100'
                  : 'bg-white dark:bg-[#0E1B2F] border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
              }`}
            >
              <span>{t.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="opacity-70 hover:opacity-100 cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
