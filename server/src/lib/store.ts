import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'node:url';
import { supabaseAdmin } from './supabase.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = IS_SERVERLESS ? path.join(os.tmpdir(), 'voice-ai-data') : path.resolve(__dirname, '../../data');
const LOCAL_DB_PATH = path.join(DATA_DIR, 'db.json');
const AVATARS_PATH = path.join(DATA_DIR, 'avatars.json');
const SETTINGS_EXTRA_PATH = path.join(DATA_DIR, 'settings-extra.json');
const RECORDINGS_PATH = path.join(DATA_DIR, 'recordings.json');

function readJsonMap<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
  } catch {
    return fallback;
  }
}

function writeJsonFile(filePath: string, data: unknown) {
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  } catch {}
}

function readAvatarMap(): Record<string, string> {
  return readJsonMap<Record<string, string>>(AVATARS_PATH, {});
}

function saveAvatarEntry(userId: string, avatarUrl?: string) {
  if (avatarUrl === undefined) return;
  const map = readAvatarMap();
  if (avatarUrl) map[userId] = avatarUrl;
  else delete map[userId];
  writeJsonFile(AVATARS_PATH, map);
}

function attachAvatar(u: DBUser | null): DBUser | null {
  if (!u) return null;
  if (u.avatar_url) return u;
  const sidecar = readAvatarMap()[u.id];
  return sidecar ? { ...u, avatar_url: sidecar } : u;
}

function attachSettingsExtra(s: DBSettings | null): DBSettings | null {
  if (!s) return null;
  const map = readJsonMap<Record<string, { theme?: string; preferred_voice?: string }>>(SETTINGS_EXTRA_PATH, {});
  const extra = map[s.user_id];
  return {
    ...s,
    theme: s.theme || extra?.theme || 'midnight-neon',
    preferred_voice: s.preferred_voice ?? extra?.preferred_voice ?? '',
  };
}

export interface DBUser {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  bio: string;
  avatar_url?: string;
  plan: 'free' | 'pro';
  subscription_status: string;
  valid_until: string;
  voice_minutes_used: number;
  storage_used_gb: number;
  connected_accounts: { google: boolean; github: boolean };
}

export interface DBAgent {
  id: string;
  user_id: string;
  name: string;
  personality: string;
  language: 'English (US)' | 'Hindi (IN)';
  instructions: string;
  voice_style: string;
  avatar_variant: 'nova' | 'cyber' | 'aura' | 'pulse';
}

export interface DBVoiceRecording {
  id: string;
  user_id: string;
  conversation_id: string | null;
  title: string;
  audio_data_url: string;
  duration_sec: number;
  created_at: string;
}

export interface DBMessage {
  id: string;
  conversation_id: string;
  sender: 'user' | 'ai';
  text: string;
  created_at: string;
}

export interface DBConversation {
  id: string;
  user_id: string;
  agent_id: string | null;
  title: string;
  duration_sec: number;
  language: string;
  created_at: string;
  messages?: DBMessage[];
}

export interface DBSettings {
  user_id: string;
  mic_device: string;
  speaker_device: string;
  default_language: string;
  speech_rate: number;
  wake_word: boolean;
  auto_save_transcripts: boolean;
  noise_suppression: boolean;
  desktop_notifications: boolean;
  usage_telemetry: boolean;
  theme?: string;
  preferred_voice?: string;
}

export interface DBOrder {
  id: string;
  user_id: string;
  provider: string;
  order_id: string;
  payment_id?: string | null;
  plan: 'pro';
  billing_cycle: 'monthly' | 'yearly';
  amount_inr: number;
  status: 'created' | 'paid' | 'failed';
  created_at: string;
}

interface LocalStore {
  users: DBUser[];
  agents: DBAgent[];
  conversations: DBConversation[];
  messages: DBMessage[];
  settings: DBSettings[];
  orders: DBOrder[];
}

function seedLocalStore(): LocalStore {
  const defaultId = '00000000-0000-4000-8000-000000000001';
  const now = new Date().toISOString();
  const c1 = '10000000-0000-4000-8000-000000000001';
  const c2 = '10000000-0000-4000-8000-000000000002';

  return {
    users: [
      {
        id: defaultId,
        email: 'mukund@voice.ai',
        password_hash: bcrypt.hashSync('password123', 8),
        name: 'Mukund Kumar',
        bio: 'Product Builder & AI Enthusiast',
        plan: 'free',
        subscription_status: 'active',
        valid_until: 'Jan 02, 2027',
        voice_minutes_used: 2912,
        storage_used_gb: 1.4,
        connected_accounts: { google: true, github: true },
      },
    ],
    agents: [
      {
        id: '20000000-0000-4000-8000-000000000001',
        user_id: defaultId,
        name: 'Nova Voice Bot',
        personality: 'Friendly & Helpful',
        language: 'English (US)',
        instructions: 'You are a helpful voice assistant for students and developers. Keep answers crisp and friendly.',
        voice_style: 'Crystal Clear',
        avatar_variant: 'nova',
      },
      {
        id: '20000000-0000-4000-8000-000000000002',
        user_id: defaultId,
        name: 'Code Mentor AI',
        personality: 'Technical & Concise',
        language: 'English (US)',
        instructions: 'Help debug React, TypeScript, and system design questions step by step.',
        voice_style: 'Studio Warm',
        avatar_variant: 'cyber',
      },
      {
        id: '20000000-0000-4000-8000-000000000003',
        user_id: defaultId,
        name: 'Hindi Sahayak',
        personality: 'Polite & Conversational',
        language: 'Hindi (IN)',
        instructions: 'Respond naturally in simple Hinglish/Hindi for daily productivity tasks.',
        voice_style: 'Natural Calm',
        avatar_variant: 'aura',
      },
    ],
    conversations: [
      {
        id: c1,
        user_id: defaultId,
        agent_id: '20000000-0000-4000-8000-000000000001',
        title: 'How to use Voice.ai?',
        duration_sec: 12,
        language: 'English (US)',
        created_at: now,
      },
      {
        id: c2,
        user_id: defaultId,
        agent_id: '20000000-0000-4000-8000-000000000001',
        title: 'Project ideas for hackathon',
        duration_sec: 24,
        language: 'English (US)',
        created_at: now,
      },
    ],
    messages: [
      { id: crypto.randomUUID(), conversation_id: c1, sender: 'user', text: 'How to use Voice.ai?', created_at: now },
      {
        id: crypto.randomUUID(),
        conversation_id: c1,
        sender: 'ai',
        text: "You can simply click on the mic button and start speaking. I'll respond instantly and remember context across your session!",
        created_at: now,
      },
      { id: crypto.randomUUID(), conversation_id: c2, sender: 'user', text: 'Suggest a winning AI hackathon project idea for college.', created_at: now },
      {
        id: crypto.randomUUID(),
        conversation_id: c2,
        sender: 'ai',
        text: 'Build a real-time multilingual Voice AI assistant for students that summarizes lectures and answers doubts hands-free!',
        created_at: now,
      },
    ],
    settings: [
      {
        user_id: defaultId,
        mic_device: 'Studio USB Microphone (Default)',
        speaker_device: 'Realtek High Definition Audio',
        default_language: 'English (India / US)',
        speech_rate: 1.0,
        wake_word: true,
        auto_save_transcripts: true,
        noise_suppression: true,
        desktop_notifications: false,
        usage_telemetry: false,
      },
    ],
    orders: [],
  };
}

function readLocal(): LocalStore {
  const dir = path.dirname(LOCAL_DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(LOCAL_DB_PATH)) {
    const initial = seedLocalStore();
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(LOCAL_DB_PATH, 'utf-8')) as LocalStore;
}

function writeLocal(data: LocalStore) {
  const dir = path.dirname(LOCAL_DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(data, null, 2));
}

export const db = {
  async findUserByEmail(email: string): Promise<DBUser | null> {
    const normalized = email.toLowerCase().trim();
    if (supabaseAdmin) {
      const { data, error } = await supabaseAdmin.from('profiles').select('*').eq('email', normalized).maybeSingle();
      if (error) throw error;
      return attachAvatar(data as DBUser | null);
    }
    return attachAvatar(readLocal().users.find((u) => u.email.toLowerCase() === normalized) ?? null);
  },

  async findUserById(id: string): Promise<DBUser | null> {
    if (supabaseAdmin) {
      const { data, error } = await supabaseAdmin.from('profiles').select('*').eq('id', id).maybeSingle();
      if (error) throw error;
      return attachAvatar(data as DBUser | null);
    }
    return attachAvatar(readLocal().users.find((u) => u.id === id) ?? null);
  },

  async createUser(input: { email: string; name: string; passwordHash: string; avatarUrl?: string }): Promise<DBUser> {
    const cleanAvatar = typeof input.avatarUrl === 'string' ? input.avatarUrl.trim() : '';
    const user: DBUser = {
      id: crypto.randomUUID(),
      email: input.email.toLowerCase().trim(),
      password_hash: input.passwordHash,
      name: input.name.trim() || 'Voice.ai User',
      bio: 'Product Builder & AI Enthusiast',
      ...(cleanAvatar ? { avatar_url: cleanAvatar } : {}),
      plan: 'free',
      subscription_status: 'active',
      valid_until: 'Jan 02, 2027',
      voice_minutes_used: 0,
      storage_used_gb: 0.1,
      connected_accounts: { google: false, github: false },
    };

    const defaultAgent: Omit<DBAgent, 'id'> = {
      user_id: user.id,
      name: 'Nova Voice Bot',
      personality: 'Friendly & Helpful',
      language: 'English (US)',
      instructions: 'You are a helpful voice assistant for students and developers.',
      voice_style: 'Crystal Clear',
      avatar_variant: 'nova',
    };

    const defaultSettings: DBSettings = {
      user_id: user.id,
      mic_device: 'Studio USB Microphone (Default)',
      speaker_device: 'Realtek High Definition Audio',
      default_language: 'English (India / US)',
      speech_rate: 1.0,
      wake_word: true,
      auto_save_transcripts: true,
      noise_suppression: true,
      desktop_notifications: false,
      usage_telemetry: false,
    };

    if (supabaseAdmin) {
      if (cleanAvatar) saveAvatarEntry(user.id, cleanAvatar);
      let insertResult = await supabaseAdmin.from('profiles').insert(user).select().single();
      if (insertResult.error && insertResult.error.message.toLowerCase().includes('avatar_url')) {
        const { avatar_url: _drop, ...userWithoutAvatar } = user;
        insertResult = await supabaseAdmin.from('profiles').insert(userWithoutAvatar).select().single();
      }
      if (insertResult.error) throw insertResult.error;
      await supabaseAdmin.from('ai_agents').insert(defaultAgent);
      await supabaseAdmin.from('user_settings').insert(defaultSettings);
      return attachAvatar(insertResult.data as DBUser)!;
    }

    if (cleanAvatar) saveAvatarEntry(user.id, cleanAvatar);
    const store = readLocal();
    store.users.push(user);
    store.agents.push({ id: crypto.randomUUID(), ...defaultAgent });
    store.settings.push(defaultSettings);
    writeLocal(store);
    return user;
  },

  async updateUser(id: string, patch: Partial<DBUser>): Promise<DBUser | null> {
    if (patch.avatar_url !== undefined) saveAvatarEntry(id, patch.avatar_url);
    if (supabaseAdmin) {
      let updateResult = await supabaseAdmin
        .from('profiles')
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (updateResult.error && updateResult.error.message.toLowerCase().includes('avatar_url')) {
        const { avatar_url: _drop, ...patchWithoutAvatar } = patch;
        if (Object.keys(patchWithoutAvatar).length > 0) {
          updateResult = await supabaseAdmin
            .from('profiles')
            .update({ ...patchWithoutAvatar, updated_at: new Date().toISOString() })
            .eq('id', id)
            .select()
            .single();
        } else {
          return this.findUserById(id);
        }
      }
      if (updateResult.error) throw updateResult.error;
      return attachAvatar(updateResult.data as DBUser);
    }
    const store = readLocal();
    const idx = store.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    store.users[idx] = { ...store.users[idx], ...patch };
    writeLocal(store);
    return attachAvatar(store.users[idx]);
  },

  async listAgents(userId: string): Promise<DBAgent[]> {
    if (supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from('ai_agents')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as DBAgent[];
    }
    return readLocal().agents.filter((a) => a.user_id === userId);
  },

  async createAgent(agent: Omit<DBAgent, 'id'>): Promise<DBAgent> {
    if (supabaseAdmin) {
      const { data, error } = await supabaseAdmin.from('ai_agents').insert(agent).select().single();
      if (error) throw error;
      return data as DBAgent;
    }
    const store = readLocal();
    const created: DBAgent = { id: crypto.randomUUID(), ...agent };
    store.agents.unshift(created);
    writeLocal(store);
    return created;
  },

  async deleteAgent(userId: string, agentId: string): Promise<boolean> {
    if (supabaseAdmin) {
      const { error } = await supabaseAdmin.from('ai_agents').delete().eq('id', agentId).eq('user_id', userId);
      if (error) throw error;
      return true;
    }
    const store = readLocal();
    store.agents = store.agents.filter((a) => !(a.id === agentId && a.user_id === userId));
    writeLocal(store);
    return true;
  },

  async listConversations(userId: string): Promise<DBConversation[]> {
    if (supabaseAdmin) {
      const { data: convs, error } = await supabaseAdmin
        .from('conversations')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      const list = (convs ?? []) as DBConversation[];
      if (list.length === 0) return [];
      const ids = list.map((c) => c.id);
      const { data: msgs, error: mErr } = await supabaseAdmin
        .from('messages')
        .select('*')
        .in('conversation_id', ids)
        .order('created_at', { ascending: true });
      if (mErr) throw mErr;
      return list.map((c) => ({
        ...c,
        messages: (msgs ?? []).filter((m) => m.conversation_id === c.id) as DBMessage[],
      }));
    }
    const store = readLocal();
    return store.conversations
      .filter((c) => c.user_id === userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((c) => ({
        ...c,
        messages: store.messages.filter((m) => m.conversation_id === c.id),
      }));
  },

  async saveConversationTurn(input: {
    userId: string;
    agentId: string | null;
    title: string;
    language: string;
    userText: string;
    aiText: string;
  }): Promise<DBConversation> {
    const now = new Date().toISOString();
    const convId = crypto.randomUUID();
    const msgUser: DBMessage = { id: crypto.randomUUID(), conversation_id: convId, sender: 'user', text: input.userText, created_at: now };
    const msgAi: DBMessage = { id: crypto.randomUUID(), conversation_id: convId, sender: 'ai', text: input.aiText, created_at: now };

    if (supabaseAdmin) {
      const { data: conv, error } = await supabaseAdmin
        .from('conversations')
        .insert({
          id: convId,
          user_id: input.userId,
          agent_id: input.agentId,
          title: input.title,
          duration_sec: 14,
          language: input.language,
        })
        .select()
        .single();
      if (error) throw error;
      await supabaseAdmin.from('messages').insert([msgUser, msgAi]);
      return { ...(conv as DBConversation), messages: [msgUser, msgAi] };
    }

    const store = readLocal();
    const conv: DBConversation = {
      id: convId,
      user_id: input.userId,
      agent_id: input.agentId,
      title: input.title,
      duration_sec: 14,
      language: input.language,
      created_at: now,
    };
    store.conversations.unshift(conv);
    store.messages.push(msgUser, msgAi);
    writeLocal(store);
    return { ...conv, messages: [msgUser, msgAi] };
  },

  async getSettings(userId: string): Promise<DBSettings | null> {
    if (supabaseAdmin) {
      const { data, error } = await supabaseAdmin.from('user_settings').select('*').eq('user_id', userId).maybeSingle();
      if (error) throw error;
      return attachSettingsExtra(data as DBSettings | null);
    }
    return attachSettingsExtra(readLocal().settings.find((s) => s.user_id === userId) ?? null);
  },

  async upsertSettings(settings: DBSettings): Promise<DBSettings> {
    const extraMap = readJsonMap<Record<string, { theme?: string; preferred_voice?: string }>>(SETTINGS_EXTRA_PATH, {});
    extraMap[settings.user_id] = {
      theme: settings.theme || 'midnight-neon',
      preferred_voice: settings.preferred_voice || '',
    };
    writeJsonFile(SETTINGS_EXTRA_PATH, extraMap);

    if (supabaseAdmin) {
      let result = await supabaseAdmin
        .from('user_settings')
        .upsert({ ...settings, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
        .select()
        .single();
      if (
        result.error &&
        (result.error.message.toLowerCase().includes('theme') ||
          result.error.message.toLowerCase().includes('preferred_voice'))
      ) {
        const { theme: _t, preferred_voice: _v, ...coreSettings } = settings;
        result = await supabaseAdmin
          .from('user_settings')
          .upsert({ ...coreSettings, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
          .select()
          .single();
      }
      if (result.error) throw result.error;
      return attachSettingsExtra(result.data as DBSettings)!;
    }
    const store = readLocal();
    const idx = store.settings.findIndex((s) => s.user_id === settings.user_id);
    if (idx === -1) store.settings.push(settings);
    else store.settings[idx] = settings;
    writeLocal(store);
    return settings;
  },

  async listRecordings(userId: string): Promise<DBVoiceRecording[]> {
    if (supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from('voice_recordings')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(40);
      if (!error && data) return data as DBVoiceRecording[];
    }
    const all = readJsonMap<DBVoiceRecording[]>(RECORDINGS_PATH, []);
    return all.filter((r) => r.user_id === userId).slice(0, 40);
  },

  async saveRecording(input: Omit<DBVoiceRecording, 'id' | 'created_at'>): Promise<DBVoiceRecording> {
    const rec: DBVoiceRecording = {
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      ...input,
    };
    if (supabaseAdmin) {
      const { data, error } = await supabaseAdmin.from('voice_recordings').insert(rec).select().single();
      if (!error && data) return data as DBVoiceRecording;
    }
    const all = readJsonMap<DBVoiceRecording[]>(RECORDINGS_PATH, []);
    all.unshift(rec);
    writeJsonFile(RECORDINGS_PATH, all.slice(0, 80));
    return rec;
  },

  async createOrder(order: Omit<DBOrder, 'id' | 'created_at'>): Promise<DBOrder> {
    const full: DBOrder = {
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      ...order,
    };
    if (supabaseAdmin) {
      const { data, error } = await supabaseAdmin.from('billing_orders').insert(full).select().single();
      if (error) throw error;
      return data as DBOrder;
    }
    const store = readLocal();
    store.orders.push(full);
    writeLocal(store);
    return full;
  },

  async markOrderPaid(orderId: string, paymentId: string): Promise<DBOrder | null> {
    if (supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from('billing_orders')
        .update({ status: 'paid', payment_id: paymentId })
        .eq('order_id', orderId)
        .select()
        .maybeSingle();
      if (error) throw error;
      return data as DBOrder | null;
    }
    const store = readLocal();
    const idx = store.orders.findIndex((o) => o.order_id === orderId);
    if (idx === -1) return null;
    store.orders[idx] = { ...store.orders[idx], status: 'paid', payment_id: paymentId };
    writeLocal(store);
    return store.orders[idx];
  },
};
