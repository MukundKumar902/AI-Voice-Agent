import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  INITIAL_ACTIVITIES,
  INITIAL_AGENTS,
  INITIAL_CONVERSATIONS,
  INITIAL_SETTINGS,
  INITIAL_USER,
  PLAN_LIMITS,
} from '../data/mockData';
import { ApiError, apiFetch, getAuthToken, setAuthToken } from '../lib/api';
import type {
  AIAgent,
  ActivityEntry,
  AppSettings,
  ChaosFlags,
  ChatMessage,
  ConversationItem,
  PlanTier,
  ScreenId,
  ToolTraceItem,
  UserProfile,
} from '../types';

interface AppContextValue {
  screen: ScreenId;
  navigate: (next: ScreenId) => void;
  user: UserProfile;
  updateUser: (patch: Partial<UserProfile>) => Promise<void>;
  setPlan: (plan: PlanTier) => Promise<void>;
  createBillingOrder: (billingCycle: 'monthly' | 'yearly') => Promise<{
    mode: 'live' | 'demo';
    keyId?: string;
    orderId: string;
    amountPaise: number;
    amountInr: number;
    currency: string;
  } | null>;
  verifyBillingPayment: (payload: { orderId: string; paymentId?: string; signature?: string }) => Promise<boolean>;
  upgradeWithBilling: (billingCycle: 'monthly' | 'yearly') => Promise<boolean>;
  conversations: ConversationItem[];
  addConversation: (conv: ConversationItem) => void;
  sendVoicePrompt: (
    prompt: string,
    agentId: string,
    history: ChatMessage[],
    saveTranscript: boolean,
    chaos?: ChaosFlags
  ) => Promise<{
    reply: string;
    model?: string;
    latencyMs?: number;
    costUsd?: number;
    toolTrace?: ToolTraceItem[];
  }>;
  agents: AIAgent[];
  activeAgentId: string;
  setActiveAgentId: (id: string) => void;
  addAgent: (agent: Omit<AIAgent, 'id'>) => Promise<{ ok: boolean; reason?: string }>;
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  saveSettingsToServer: () => Promise<void>;
  activities: ActivityEntry[];
  addActivity: (title: string, badge?: string, tone?: ActivityEntry['tone']) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  toast: string | null;
  showToast: (msg: string) => void;
  loginWithCredentials: (email: string, password: string) => Promise<void>;
  signupWithCredentials: (name: string, email: string, password: string, avatarUrl?: string) => Promise<void>;
  requestOAuthChallenge: (
    provider: 'google' | 'github',
    email: string,
    name?: string
  ) => Promise<{
    challengeId: string;
    provider: 'google' | 'github';
    maskedEmail: string;
    expiresInSec: number;
    verificationCode: string;
  } | null>;
  verifyOAuthChallenge: (challengeId: string, code: string) => Promise<boolean>;
  requestPasswordReset: (email: string) => Promise<void>;
  logout: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);
const STORAGE_KEY = 'voice_ai_frontend_v1';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [screen, setScreen] = useState<ScreenId>(() => (getAuthToken() ? 'dashboard' : 'login'));
  const [user, setUser] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved).user ?? INITIAL_USER;
    } catch {}
    return INITIAL_USER;
  });
  const [conversations, setConversations] = useState<ConversationItem[]>(INITIAL_CONVERSATIONS);
  const [agents, setAgents] = useState<AIAgent[]>(INITIAL_AGENTS);
  const [activeAgentId, setActiveAgentId] = useState<string>(INITIAL_AGENTS[0].id);
  const [settings, setSettings] = useState<AppSettings>(INITIAL_SETTINGS);
  const [activities, setActivities] = useState<ActivityEntry[]>(INITIAL_ACTIVITIES);
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ user, settings }));
    } catch {}
  }, [user, settings]);

  const syncWorkspaceFromServer = async () => {
    if (!getAuthToken()) return;
    try {
      const [meRes, agentsRes, convsRes, settingsRes] = await Promise.all([
        apiFetch<{ user: UserProfile }>('/auth/me'),
        apiFetch<{ agents: AIAgent[] }>('/agents'),
        apiFetch<{ conversations: ConversationItem[] }>('/conversations'),
        apiFetch<{ settings: AppSettings | null }>('/settings'),
      ]);
      if (meRes.user) setUser(meRes.user);
      if (agentsRes.agents?.length) {
        setAgents(agentsRes.agents);
        setActiveAgentId(agentsRes.agents[0].id);
      }
      if (Array.isArray(convsRes.conversations)) setConversations(convsRes.conversations);
      if (settingsRes.settings) setSettings(settingsRes.settings);
    } catch {
      // Keep local fallback cleanly if server is offline or token invalid
    }
  };

  useEffect(() => {
    if (getAuthToken()) {
      void syncWorkspaceFromServer();
    }
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3400);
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

  const loginWithCredentials = async (email: string, password: string) => {
    try {
      const res = await apiFetch<{ token: string; user: UserProfile }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAuthToken(res.token);
      setUser(res.user);
      await syncWorkspaceFromServer();
      navigate('dashboard');
      showToast(`Welcome back, ${res.user.name}!`);
    } catch (err) {
      if (err instanceof ApiError) {
        showToast(err.message);
        return;
      }
      // Graceful offline fallback
      setUser((prev) => ({ ...prev, email: email.trim() || prev.email }));
      navigate('dashboard');
      showToast('Signed in (Offline Demo Mode)');
    }
  };

  const signupWithCredentials = async (name: string, email: string, password: string, avatarUrl?: string) => {
    try {
      const res = await apiFetch<{ token: string; user: UserProfile }>('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, avatarUrl }),
      });
      setAuthToken(res.token);
      setUser(res.user);
      await syncWorkspaceFromServer();
      navigate('dashboard');
      showToast(`Account created! Welcome, ${res.user.name}.`);
    } catch (err) {
      if (err instanceof ApiError) {
        showToast(err.message);
        return;
      }
      setUser((prev) => ({
        ...prev,
        name: name.trim() || prev.name,
        email: email.trim() || prev.email,
        avatarUrl: avatarUrl || prev.avatarUrl || '',
      }));
      navigate('dashboard');
      showToast('Account created (Offline Demo Mode)');
    }
  };

  const requestOAuthChallenge = async (provider: 'google' | 'github', email: string, name?: string) => {
    try {
      return await apiFetch<{
        challengeId: string;
        provider: 'google' | 'github';
        maskedEmail: string;
        expiresInSec: number;
        verificationCode: string;
      }>('/auth/oauth/challenge', {
        method: 'POST',
        body: JSON.stringify({ provider, email, name }),
      });
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : `Could not start ${provider} verification.`);
      return null;
    }
  };

  const verifyOAuthChallenge = async (challengeId: string, code: string) => {
    try {
      const res = await apiFetch<{ token: string; user: UserProfile; verifiedProvider: string }>('/auth/oauth/verify', {
        method: 'POST',
        body: JSON.stringify({ challengeId, code }),
      });
      setAuthToken(res.token);
      setUser(res.user);
      await syncWorkspaceFromServer();
      navigate('dashboard');
      const label = res.verifiedProvider === 'github' ? 'GitHub' : 'Google';
      showToast(`${label} verified! Signed in as ${res.user.email}.`);
      return true;
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Verification failed.');
      return false;
    }
  };

  const requestPasswordReset = async (email: string) => {
    try {
      const res = await apiFetch<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      showToast(res.message);
    } catch {
      showToast(`Password recovery link sent to ${email}`);
    }
    navigate('login');
  };

  const logout = () => {
    setAuthToken(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    setUser({
      ...INITIAL_USER,
      name: 'Guest User',
      email: '',
      avatarUrl: '',
      voiceMinutesUsed: 0,
      storageUsedGb: 0.1,
    });
    setConversations([]);
    setActivities([]);
    navigate('login');
    showToast('Signed out of Voice.ai');
  };

  const updateUser = async (patch: Partial<UserProfile>) => {
    setUser((prev) => ({ ...prev, ...patch }));
    if (!getAuthToken()) return;
    try {
      const res = await apiFetch<{ user: UserProfile }>('/profile', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      if (res.user) setUser(res.user);
    } catch {}
  };

  const setPlan = async (plan: PlanTier) => {
    if (plan === 'free' && getAuthToken()) {
      try {
        const res = await apiFetch<{ user: UserProfile }>('/billing/downgrade-demo', { method: 'POST' });
        if (res.user) setUser(res.user);
      } catch {
        setUser((prev) => ({ ...prev, plan: 'free' }));
      }
    } else {
      setUser((prev) => ({ ...prev, plan }));
    }
    addActivity(
      plan === 'pro' ? 'Upgraded subscription to Voice.ai Pro' : 'Switched back to Free Plan',
      plan === 'pro' ? 'Pro Active' : 'Updated',
      'success'
    );
    showToast(plan === 'pro' ? 'Welcome to Voice.ai Pro! All limits unlocked.' : 'Switched to Free Plan.');
  };

  const createBillingOrder = async (billingCycle: 'monthly' | 'yearly') => {
    if (!getAuthToken()) return null;
    try {
      return await apiFetch<{
        mode: 'live' | 'demo';
        keyId?: string;
        orderId: string;
        amountPaise: number;
        amountInr: number;
        currency: string;
      }>('/billing/create-order', {
        method: 'POST',
        body: JSON.stringify({ billingCycle }),
      });
    } catch (err) {
      showToast((err as Error).message || 'Could not initialize payment order.');
      return null;
    }
  };

  const verifyBillingPayment = async (payload: {
    orderId: string;
    paymentId?: string;
    signature?: string;
  }): Promise<boolean> => {
    try {
      const verified = await apiFetch<{ user: UserProfile }>('/billing/verify', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (verified.user) setUser(verified.user);
      addActivity('Upgraded subscription to Voice.ai Pro', 'Pro Active', 'success');
      showToast('Payment verified! Welcome to Voice.ai Pro.');
      return true;
    } catch (err) {
      showToast((err as Error).message || 'Payment verification failed.');
      return false;
    }
  };

  const upgradeWithBilling = async (billingCycle: 'monthly' | 'yearly'): Promise<boolean> => {
    if (!getAuthToken()) {
      await setPlan('pro');
      return true;
    }
    const order = await createBillingOrder(billingCycle);
    if (!order) return false;
    return verifyBillingPayment({ orderId: order.orderId, paymentId: `pay_demo_${Date.now()}` });
  };

  const addConversation = (conv: ConversationItem) => {
    setConversations((prev) => [conv, ...prev]);
    setUser((prev) => ({ ...prev, voiceMinutesUsed: prev.voiceMinutesUsed + 2 }));
    addActivity(`New conversation: ${conv.title}`, 'Completed', 'success');
  };

  const sendVoicePrompt = async (
    prompt: string,
    agentId: string,
    history: ChatMessage[],
    saveTranscript: boolean,
    chaos?: ChaosFlags
  ): Promise<{
    reply: string;
    model?: string;
    latencyMs?: number;
    costUsd?: number;
    toolTrace?: ToolTraceItem[];
  }> => {
    if (getAuthToken()) {
      try {
        const res = await apiFetch<{
          reply: string;
          model: string;
          latencyMs?: number;
          costUsd?: number;
          toolTrace?: ToolTraceItem[];
          voiceMinutesUsed: number;
          conversation: ConversationItem | null;
        }>('/voice/chat', {
          method: 'POST',
          body: JSON.stringify({
            prompt,
            agentId,
            history: history.map((m) => ({ sender: m.sender, text: m.text })),
            saveTranscript,
            chaos,
          }),
        });
        setUser((prev) => ({ ...prev, voiceMinutesUsed: res.voiceMinutesUsed }));
        if (res.conversation) {
          setConversations((prev) => [res.conversation!, ...prev]);
          addActivity(`New conversation: ${res.conversation.title}`, 'Completed', 'success');
        }
        return {
          reply: res.reply,
          model: res.model,
          latencyMs: res.latencyMs,
          costUsd: res.costUsd,
          toolTrace: res.toolTrace,
        };
      } catch (err) {
        if (err instanceof ApiError && err.upgradeRequired) {
          showToast(err.message);
          navigate('pricing');
          throw err;
        }
      }
    }

    const activeAg = agents.find((a) => a.id === agentId) ?? agents[0];
    const isHindi = activeAg.language === 'Hindi (IN)' || /hindi|kaise|kya/i.test(prompt);
    const fallback = isHindi
      ? `Bilkul! Main ${activeAg.name} hoon. Aapne pucha: "${prompt}". Voice.ai ready hai!`
      : `Got it! As ${activeAg.name} (${activeAg.personality}), here is my response to "${prompt}".`;
    return { reply: fallback, model: 'offline-demo' };
  };

  const addAgent = async (agent: Omit<AIAgent, 'id'>): Promise<{ ok: boolean; reason?: string }> => {
    if (getAuthToken()) {
      try {
        const res = await apiFetch<{ agent: AIAgent }>('/agents', {
          method: 'POST',
          body: JSON.stringify(agent),
        });
        setAgents((prev) => [res.agent, ...prev]);
        setActiveAgentId(res.agent.id);
        addActivity(`Agent configured (${res.agent.name})`, 'Updated', 'info');
        showToast(`Saved AI Agent "${res.agent.name}"!`);
        return { ok: true };
      } catch (err) {
        if (err instanceof ApiError && err.upgradeRequired) {
          return { ok: false, reason: err.message };
        }
      }
    }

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

  const saveSettingsToServer = async () => {
    if (!getAuthToken()) return;
    try {
      await apiFetch('/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
    } catch {}
  };

  return (
    <AppContext.Provider
      value={{
        screen,
        navigate,
        user,
        updateUser,
        setPlan,
        createBillingOrder,
        verifyBillingPayment,
        upgradeWithBilling,
        conversations,
        addConversation,
        sendVoicePrompt,
        agents,
        activeAgentId,
        setActiveAgentId,
        addAgent,
        settings,
        updateSettings,
        saveSettingsToServer,
        activities,
        addActivity,
        searchQuery,
        setSearchQuery,
        toast,
        showToast,
        loginWithCredentials,
        signupWithCredentials,
        requestOAuthChallenge,
        verifyOAuthChallenge,
        requestPasswordReset,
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
