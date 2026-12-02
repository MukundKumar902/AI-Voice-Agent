export type ScreenId =
  | 'login'
  | 'signup'
  | 'forgot'
  | 'dashboard'
  | 'voice'
  | 'history'
  | 'agents'
  | 'analytics'
  | 'settings'
  | 'profile'
  | 'pricing';

export type PlanTier = 'free' | 'pro';

export interface UserProfile {
  name: string;
  email: string;
  bio: string;
  plan: PlanTier;
  memberSince: string;
  validUntil: string;
  voiceMinutesUsed: number;
  storageUsedGb: number;
  connectedAccounts: {
    google: boolean;
    github: boolean;
    microsoft: boolean;
  };
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

export interface ConversationItem {
  id: string;
  title: string;
  dateLabel: string;
  timeframe: 'today' | 'week' | 'older';
  duration: string;
  durationSec: number;
  messages: ChatMessage[];
}

export interface AIAgent {
  id: string;
  name: string;
  personality: string;
  language: 'English (US)' | 'Hindi (IN)';
  instructions: string;
  voiceStyle: string;
  avatarVariant: 'nova' | 'cyber' | 'aura';
}

export interface AppSettings {
  micDevice: string;
  speakerDevice: string;
  defaultLanguage: string;
  speechRate: number;
  wakeWord: boolean;
  autoSaveTranscripts: boolean;
  noiseSuppression: boolean;
  desktopNotifications: boolean;
  usageTelemetry: boolean;
}

export interface ActivityEntry {
  id: string;
  title: string;
  time: string;
  badge: string;
  tone: 'success' | 'info' | 'warning';
}
