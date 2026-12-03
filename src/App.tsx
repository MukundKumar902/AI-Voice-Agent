import React, { useEffect } from 'react';
import { AppShell } from './components/AppShell';
import { AppProvider, useApp } from './context/AppContext';
import { AgentsPage } from './pages/AgentsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { AuthPages } from './pages/AuthPages';
import { DashboardPage } from './pages/DashboardPage';
import { HistoryPage } from './pages/HistoryPage';
import { PricingPage } from './pages/PricingPage';
import { ProfilePage } from './pages/ProfilePage';
import { QualityLabPage } from './pages/QualityLabPage';
import { SettingsPage } from './pages/SettingsPage';
import { VoiceAssistantPage } from './pages/VoiceAssistantPage';

const RouterView: React.FC = () => {
  const { screen, toast, settings } = useApp();

  useEffect(() => {
    const t = settings.theme && settings.theme !== ('monochrome-duo' as any) ? settings.theme : 'midnight-neon';
    document.documentElement.setAttribute('data-theme', t);
  }, [settings.theme]);

  const renderScreen = () => {
    if (screen === 'login' || screen === 'signup' || screen === 'forgot') {
      return <AuthPages mode={screen} />;
    }
    return (
      <AppShell>
        {screen === 'dashboard' && <DashboardPage />}
        {screen === 'voice' && <VoiceAssistantPage />}
        {screen === 'appointments' && <AppointmentsPage />}
        {screen === 'history' && <HistoryPage />}
        {screen === 'agents' && <AgentsPage />}
        {screen === 'analytics' && <AnalyticsPage />}
        {screen === 'quality' && <QualityLabPage />}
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
