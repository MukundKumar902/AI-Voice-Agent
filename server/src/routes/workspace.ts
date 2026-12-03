import { Router } from 'express';
import { PLAN_LIMITS } from '../config/env.js';
import {
  serializeAgent,
  serializeConversation,
  serializeSettings,
  serializeUser,
} from '../lib/serializers.js';
import { db } from '../lib/store.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';

export const workspaceRouter = Router();
workspaceRouter.use(requireAuth);

// Conversations
workspaceRouter.get('/conversations', async (req: AuthedRequest, res) => {
  try {
    const convs = await db.listConversations(req.auth!.userId);
    res.json({ conversations: convs.map(serializeConversation) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

workspaceRouter.get('/conversations/:id/export', async (req: AuthedRequest, res) => {
  try {
    const user = await db.findUserById(req.auth!.userId);
    if (!user || user.plan !== 'pro') {
      res.status(403).json({
        error: 'Transcript export is a Pro feature. Upgrade to Pro to download!',
        upgradeRequired: true,
      });
      return;
    }
    const convs = await db.listConversations(user.id);
    const conv = convs.find((c) => c.id === req.params.id);
    if (!conv) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }
    const text = (conv.messages ?? [])
      .map((m) => `[${m.created_at}] ${m.sender.toUpperCase()}: ${m.text}`)
      .join('\n\n');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(`${conv.title}\n\n${text}`);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// AI Agents
workspaceRouter.get('/agents', async (req: AuthedRequest, res) => {
  try {
    const agents = await db.listAgents(req.auth!.userId);
    res.json({ agents: agents.map(serializeAgent) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

workspaceRouter.post('/agents', async (req: AuthedRequest, res) => {
  try {
    const user = await db.findUserById(req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const existing = await db.listAgents(user.id);
    const maxAgents = PLAN_LIMITS[user.plan].maxAgents;
    if (existing.length >= maxAgents) {
      res.status(403).json({
        error: `Free Plan allows up to ${maxAgents} AI agents. Upgrade to Pro for unlimited agents!`,
        upgradeRequired: true,
      });
      return;
    }

    const { name, personality, language, instructions, voiceStyle, avatarVariant } = req.body ?? {};
    const created = await db.createAgent({
      user_id: user.id,
      name: String(name || 'My Assistant'),
      personality: String(personality || 'Friendly & Helpful'),
      language: language === 'Hindi (IN)' ? 'Hindi (IN)' : 'English (US)',
      instructions: String(instructions || 'You are a helpful AI assistant.'),
      voice_style: String(voiceStyle || 'Crystal Clear'),
      avatar_variant: ['nova', 'cyber', 'aura', 'pulse'].includes(avatarVariant) ? avatarVariant : 'nova',
    });

    res.status(201).json({ agent: serializeAgent(created) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

workspaceRouter.delete('/agents/:id', async (req: AuthedRequest, res) => {
  try {
    await db.deleteAgent(req.auth!.userId, String(req.params.id));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// Analytics
workspaceRouter.get('/analytics', async (req: AuthedRequest, res) => {
  try {
    const range = String(req.query.range || '7D');
    const convs = await db.listConversations(req.auth!.userId);
    const totalCalls = 310 + convs.length;

    const hindiCount = convs.filter((c) => c.language.toLowerCase().includes('hindi')).length;
    const total = Math.max(1, convs.length);
    const hindiPct = convs.length > 2 ? Math.max(20, Math.min(80, Math.round((hindiCount / total) * 100))) : 35;

    const seriesByRange: Record<string, { day: string; calls: number }[]> = {
      '7D': [
        { day: 'Mon', calls: 30 },
        { day: 'Tue', calls: 85 },
        { day: 'Wed', calls: 73 },
        { day: 'Thu', calls: 155 },
        { day: 'Fri', calls: 135 },
        { day: 'Sat', calls: 300 },
        { day: 'Sun', calls: 245 + convs.length },
      ],
      '30D': [
        { day: 'Wk 1', calls: 210 },
        { day: 'Wk 2', calls: 280 },
        { day: 'Wk 3', calls: 365 },
        { day: 'Wk 4', calls: 473 + convs.length },
      ],
      '90D': [
        { day: 'Oct', calls: 600 },
        { day: 'Nov', calls: 913 },
        { day: 'Dec', calls: 1205 + convs.length },
      ],
    };

    res.json({
      kpis: {
        totalCalls: range === '7D' ? totalCalls : range === '30D' ? 1328 + convs.length : 3723 + convs.length,
        avgDuration: '2.5 min',
        satisfaction: '95%',
        tasksCompleted: '92%',
      },
      series: seriesByRange[range] ?? seriesByRange['7D'],
      languageUsage: [
        { name: 'English', value: 100 - hindiPct, color: '#8B5CF6' },
        { name: 'Hindi', value: hindiPct, color: '#22D3EE' },
      ],
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// Profile
workspaceRouter.patch('/profile', async (req: AuthedRequest, res) => {
  try {
    const { name, email, bio, avatarUrl } = req.body ?? {};
    const updated = await db.updateUser(req.auth!.userId, {
      ...(name ? { name: String(name).trim() } : {}),
      ...(email ? { email: String(email).toLowerCase().trim() } : {}),
      ...(bio !== undefined ? { bio: String(bio) } : {}),
      ...(avatarUrl !== undefined ? { avatar_url: String(avatarUrl) } : {}),
    });
    if (!updated) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ user: serializeUser(updated) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// Settings
workspaceRouter.get('/settings', async (req: AuthedRequest, res) => {
  try {
    const s = await db.getSettings(req.auth!.userId);
    res.json({ settings: s ? serializeSettings(s) : null });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

workspaceRouter.put('/settings', async (req: AuthedRequest, res) => {
  try {
    const b = req.body ?? {};
    const saved = await db.upsertSettings({
      user_id: req.auth!.userId,
      mic_device: String(b.micDevice || 'Studio USB Microphone (Default)'),
      speaker_device: String(b.speakerDevice || 'Realtek High Definition Audio'),
      default_language: String(b.defaultLanguage || 'English (India / US)'),
      speech_rate: Number(b.speechRate || 1.0),
      wake_word: Boolean(b.wakeWord),
      auto_save_transcripts: Boolean(b.autoSaveTranscripts),
      noise_suppression: Boolean(b.noiseSuppression),
      desktop_notifications: Boolean(b.desktopNotifications),
      usage_telemetry: Boolean(b.usageTelemetry),
      theme: String(b.theme || 'midnight-neon'),
      preferred_voice: String(b.preferredVoice || ''),
    });
    res.json({ settings: serializeSettings(saved) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// Voice Recordings (stored in DB per user)
workspaceRouter.get('/recordings', async (req: AuthedRequest, res) => {
  try {
    const rows = await db.listRecordings(req.auth!.userId);
    res.json({
      recordings: rows.map((r) => ({
        id: r.id,
        conversationId: r.conversation_id,
        title: r.title,
        audioDataUrl: r.audio_data_url,
        durationSec: r.duration_sec,
        createdAt: r.created_at,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

workspaceRouter.post('/recordings', async (req: AuthedRequest, res) => {
  try {
    const { conversationId, title, audioDataUrl, durationSec } = req.body ?? {};
    if (!audioDataUrl || typeof audioDataUrl !== 'string') {
      res.status(400).json({ error: 'audioDataUrl is required.' });
      return;
    }
    const saved = await db.saveRecording({
      user_id: req.auth!.userId,
      conversation_id: conversationId ? String(conversationId) : null,
      title: String(title || 'Voice Recording').slice(0, 80),
      audio_data_url: audioDataUrl,
      duration_sec: Math.max(1, Math.round(Number(durationSec || 3))),
    });
    res.status(201).json({
      recording: {
        id: saved.id,
        conversationId: saved.conversation_id,
        title: saved.title,
        audioDataUrl: saved.audio_data_url,
        durationSec: saved.duration_sec,
        createdAt: saved.created_at,
      },
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});
