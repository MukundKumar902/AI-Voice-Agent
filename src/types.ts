export type ScreenId =
  | 'login'
  | 'signup'
  | 'forgot'
  | 'dashboard'
  | 'voice'
  | 'history'
  | 'appointments'
  | 'agents'
  | 'analytics'
  | 'quality'
  | 'settings'
  | 'profile'
  | 'pricing';

export type PlanTier = 'free' | 'pro';

export interface UserProfile {
  name: string;
  email: string;
  bio: string;
  avatarUrl?: string;
  plan: PlanTier;
  memberSince: string;
  validUntil: string;
  voiceMinutesUsed: number;
  storageUsedGb: number;
  connectedAccounts: {
    google: boolean;
    github: boolean;
  };
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  latencyMs?: number;
  costUsd?: number;
  toolTrace?: ToolTraceItem[];
}

export interface ToolTraceItem {
  tool: string;
  via: 'MCP' | 'Internal';
  args: Record<string, unknown>;
  ok: boolean;
  summary: string;
  durationMs: number;
}

export interface ChaosFlags {
  simulateTimeout?: boolean;
  simulateSlotConflict?: boolean;
  simulateHumanOffline?: boolean;
}

export interface AppointmentItem {
  id: string;
  booking_code: string;
  customer_name: string;
  customer_phone: string;
  service: string;
  device_model: string;
  slot_date: string;
  slot_time: string;
  status: 'confirmed' | 'rescheduled' | 'cancelled';
  notes: string;
  created_at: string;
}

export interface KBDocItem {
  id: string;
  category: string;
  title: string;
  content: string;
}

export interface ImprovementProposal {
  id: string;
  theme: string;
  evidence_count: number;
  proposed_kb_title: string;
  proposed_kb_content: string;
  regression_passed: boolean;
  status: 'pending_approval' | 'approved_deployed' | 'rolled_back' | 'rejected';
  created_at: string;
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

export type ThemeId =
  | 'midnight-neon'
  | 'pure-light'
  | 'pitch-black'
  | 'cyber-emerald'
  | 'crimson-ember'
  | 'royal-aurora'
  | 'arctic-slate';

export interface VoiceRecordingItem {
  id: string;
  conversationId?: string | null;
  title: string;
  audioDataUrl: string;
  durationSec: number;
  createdAt: string;
}

export interface AIAgent {
  id: string;
  name: string;
  personality: string;
  language: 'English (US)' | 'Hindi (IN)';
  instructions: string;
  voiceStyle: string;
  avatarVariant: 'nova' | 'cyber' | 'aura' | 'pulse';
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
  theme: ThemeId;
  preferredVoice: string;
}

export interface ActivityEntry {
  id: string;
  title: string;
  time: string;
  badge: string;
  tone: 'success' | 'info' | 'warning';
}
