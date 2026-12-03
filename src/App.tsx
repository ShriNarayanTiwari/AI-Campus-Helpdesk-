import React from 'react';
import { AppShell } from './components/AppShell';
import { PlatformProvider, usePlatform } from './context/PlatformContext';
import { WelcomePage } from './pages/WelcomePage';
import { CampusSetupAiPage } from './pages/global/CampusSetupAiPage';
import { DashboardOverviewPage } from './pages/global/DashboardOverviewPage';
import { DemoGalleryPage } from './pages/global/DemoGalleryPage';
import { GlobalSettingsPage } from './pages/global/GlobalSettingsPage';
import { ImportDataPage } from './pages/global/ImportDataPage';
import { SampleGeneratorPage } from './pages/global/SampleGeneratorPage';
import { CampusAssistantPage } from './pages/workspace/CampusAssistantPage';
import { WorkspaceAnnouncementsPage } from './pages/workspace/WorkspaceAnnouncementsPage';
import { WorkspaceDirectoryPage } from './pages/workspace/WorkspaceDirectoryPage';
import { WorkspaceFeeEstimatorPage } from './pages/workspace/WorkspaceFeeEstimatorPage';
import { WorkspaceKnowledgePage } from './pages/workspace/WorkspaceKnowledgePage';
import { WorkspaceOverviewPage } from './pages/workspace/WorkspaceOverviewPage';
import { WorkspaceSettingsPage } from './pages/workspace/WorkspaceSettingsPage';
import { WorkspaceSupportPage } from './pages/workspace/WorkspaceSupportPage';

const PlatformRouter: React.FC = () => {
  const { ready, route, activeWorkspace, navigateGlobal } = usePlatform();

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#07111F] text-slate-600 dark:text-slate-300 text-sm">
        Loading Campus Assist…
      </div>
    );
  }

  if (route.view === 'welcome') {
    return <WelcomePage />;
  }

  if (route.view === 'workspace') {
    if (!activeWorkspace) {
      return (
        <AppShell>
          <div className="p-8 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 max-w-lg mx-auto text-center space-y-4">
            <h1 className="font-display font-bold text-xl text-slate-900 dark:text-white">Workspace Not Found</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              This campus workspace does not exist under the active local demo profile or may have been deleted.
            </p>
            <button
              type="button"
              onClick={() => navigateGlobal('dashboard')}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg cursor-pointer"
            >
              Return to My Workspaces
            </button>
          </div>
        </AppShell>
      );
    }

    const renderWorkspaceModule = () => {
      switch (route.workspaceModule) {
        case 'assistant':
          return <CampusAssistantPage />;
        case 'departments':
          return <WorkspaceDirectoryPage mode="departments" />;
        case 'facilities':
          return <WorkspaceDirectoryPage mode="facilities" />;
        case 'services':
          return <WorkspaceDirectoryPage mode="services" />;
        case 'announcements':
          return <WorkspaceAnnouncementsPage />;
        case 'knowledge':
          return <WorkspaceKnowledgePage />;
        case 'support':
          return <WorkspaceSupportPage />;
        case 'fee_estimator':
          return <WorkspaceFeeEstimatorPage />;
        case 'settings':
          return <WorkspaceSettingsPage />;
        case 'overview':
        default:
          return <WorkspaceOverviewPage />;
      }
    };

    return <AppShell>{renderWorkspaceModule()}</AppShell>;
  }

  // Global Platform Dashboard views
  const renderGlobalPage = () => {
    switch (route.globalPage) {
      case 'demos':
        return <DemoGalleryPage />;
      case 'build':
        return <CampusSetupAiPage />;
      case 'import':
        return <ImportDataPage />;
      case 'generator':
        return <SampleGeneratorPage />;
      case 'settings':
        return <GlobalSettingsPage />;
      case 'dashboard':
      default:
        return <DashboardOverviewPage />;
    }
  };

  return <AppShell>{renderGlobalPage()}</AppShell>;
};

export function App() {
  return (
    <PlatformProvider>
      <PlatformRouter />
    </PlatformProvider>
  );
}

export default App;
