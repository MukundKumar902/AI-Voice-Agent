import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  INITIAL_ACTIVITIES,
  INITIAL_AGENTS,
  INITIAL_CONVERSATIONS,
  INITIAL_SETTINGS,
  INITIAL_USER,
  PLAN_LIMITS,
} from '../data/mockData';
import type {
  AIAgent,
  ActivityEntry,
  AppSettings,
  ConversationItem,
  PlanTier,
  ScreenId,
  UserProfile,
} from '../types';

interface AppContextValue {
  screen: ScreenId;
  navigate: (next: ScreenId) => void;
  user: UserProfile;
  updateUser: (patch: Partial<UserProfile>) => void;
  setPlan: (plan: PlanTier) => void;
  conversations: ConversationItem[];
  addConversation: (conv: ConversationItem) => void;
  agents: AIAgent[];
  activeAgentId: string;
  setActiveAgentId: (id: string) => void;
  addAgent: (agent: Omit<AIAgent, 'id'>) => { ok: boolean; reason?: string };
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  activities: ActivityEntry[];
  addActivity: (title: string, badge?: string, tone?: ActivityEntry['tone']) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  toast: string | null;
  showToast: (msg: string) => void;
  loginAs: (name?: string, email?: string) => void;
  logout: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const STORAGE_KEY = 'voice_ai_frontend_v1';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [screen, setScreen] = useState<ScreenId>('login');
  const [user, setUser] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved).user ?? INITIAL_USER;
    } catch {}
    return INITIAL_USER;
  });
  const [conversations, setConversations] = useState<ConversationItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved).conversations ?? INITIAL_CONVERSATIONS;
    } catch {}
    return INITIAL_CONVERSATIONS;
  });
  const [agents, setAgents] = useState<AIAgent[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved).agents ?? INITIAL_AGENTS;
    } catch {}
    return INITIAL_AGENTS;
  });
  const [activeAgentId, setActiveAgentId] = useState<string>(INITIAL_AGENTS[0].id);
  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved).settings ?? INITIAL_SETTINGS;
    } catch {}
    return INITIAL_SETTINGS;
  });
  const [activities, setActivities] = useState<ActivityEntry[]>(INITIAL_ACTIVITIES);
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ user, conversations, agents, settings })
      );
    } catch {}
  }, [user, conversations, agents, settings]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const navigate = (next: ScreenId) => {
    setScreen(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addActivity = (title: string, badge = 'Updated', tone: ActivityEntry['tone'] = 'info') => {
    setActivities((prev) => [
      { id: `act-${Date.now()}`, title, time: 'Just now', badge, tone },
      ...prev.slice(0, 5),
    ]);
  };

  const updateUser = (patch: Partial<UserProfile>) => {
    setUser((prev) => ({ ...prev, ...patch }));
  };

  const setPlan = (plan: PlanTier) => {
    setUser((prev) => ({ ...prev, plan }));
    addActivity(
      plan === 'pro' ? 'Upgraded subscription to Voice.ai Pro' : 'Switched back to Free Plan',
      plan === 'pro' ? 'Pro Active' : 'Updated',
      'success'
    );
    showToast(plan === 'pro' ? 'Welcome to Voice.ai Pro! All limits unlocked.' : 'Switched to Free Plan.');
  };

  const addConversation = (conv: ConversationItem) => {
    setConversations((prev) => [conv, ...prev]);
    setUser((prev) => ({ ...prev, voiceMinutesUsed: prev.voiceMinutesUsed + 2 }));
    addActivity(`New conversation: ${conv.title}`, 'Completed', 'success');
  };

  const addAgent = (agent: Omit<AIAgent, 'id'>) => {
    const maxAllowed = PLAN_LIMITS[user.plan].maxAgents;
    if (agents.length >= maxAllowed) {
      return {
        ok: false,
        reason: `Free Plan allows up to ${maxAllowed} AI agents. Upgrade to Pro for unlimited agents!`,
      };
    }
    const created: AIAgent = { ...agent, id: `agent-${Date.now()}` };
    setAgents((prev) => [created, ...prev]);
    setActiveAgentId(created.id);
    addActivity(`Agent configured (${created.name})`, 'Updated', 'info');
    showToast(`Saved AI Agent "${created.name}"!`);
    return { ok: true };
  };

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const loginAs = (name?: string, email?: string) => {
    if (name || email) {
      setUser((prev) => ({
        ...prev,
        name: name?.trim() || prev.name,
        email: email?.trim() || prev.email,
      }));
    }
    navigate('dashboard');
    showToast(`Welcome back, ${name?.trim() || user.name}!`);
  };

  const logout = () => {
    navigate('login');
    showToast('Signed out of Voice.ai');
  };

  return (
    <AppContext.Provider
      value={{
        screen,
        navigate,
        user,
        updateUser,
        setPlan,
        conversations,
        addConversation,
        agents,
        activeAgentId,
        setActiveAgentId,
        addAgent,
        settings,
        updateSettings,
        activities,
        addActivity,
        searchQuery,
        setSearchQuery,
        toast,
        showToast,
        loginAs,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
