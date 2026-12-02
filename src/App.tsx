import React from 'react';
import { AppShell } from './components/AppShell';
import { AppProvider, useApp } from './context/AppContext';
import { AgentsPage } from './pages/AgentsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AuthPages } from './pages/AuthPages';
import { DashboardPage } from './pages/DashboardPage';
import { HistoryPage } from './pages/HistoryPage';
import { PricingPage } from './pages/PricingPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { VoiceAssistantPage } from './pages/VoiceAssistantPage';

const RouterView: React.FC = () => {
  const { screen, toast } = useApp();

  const renderScreen = () => {
    if (screen === 'login' || screen === 'signup' || screen === 'forgot') {
      return <AuthPages mode={screen} />;
    }
    return (
      <AppShell>
        {screen === 'dashboard' && <DashboardPage />}
        {screen === 'voice' && <VoiceAssistantPage />}
        {screen === 'history' && <HistoryPage />}
        {screen === 'agents' && <AgentsPage />}
        {screen === 'analytics' && <AnalyticsPage />}
        {screen === 'settings' && <SettingsPage />}
        {screen === 'profile' && <ProfilePage />}
        {screen === 'pricing' && <PricingPage />}
      </AppShell>
    );
  };

  return (
    <>
      {renderScreen()}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl bg-[#15123A] border border-cyan-400/60 text-sm font-medium text-white shadow-2xl glow-cyan">
          {toast}
        </div>
      )}
    </>
  );
};

export function App() {
  return (
    <AppProvider>
      <RouterView />
    </AppProvider>
  );
}

export default App;
