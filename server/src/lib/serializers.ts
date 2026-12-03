import type { DBAgent, DBConversation, DBSettings, DBUser } from './store.js';

export function serializeUser(u: DBUser) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    bio: u.bio,
    avatarUrl: u.avatar_url || '',
    plan: u.plan,
    memberSince: 'Dec 2026',
    validUntil: u.valid_until,
    voiceMinutesUsed: u.voice_minutes_used,
    storageUsedGb: Number(u.storage_used_gb),
    connectedAccounts: {
      google: Boolean(u.connected_accounts?.google),
      github: Boolean(u.connected_accounts?.github),
    },
  };
}

export function serializeAgent(a: DBAgent) {
  return {
    id: a.id,
    name: a.name,
    personality: a.personality,
    language: a.language,
    instructions: a.instructions,
    voiceStyle: a.voice_style,
    avatarVariant: a.avatar_variant,
  };
}

export function serializeConversation(c: DBConversation) {
  const dt = new Date(c.created_at);
  const diffDays = Math.floor((Date.now() - dt.getTime()) / (1000 * 60 * 60 * 24));
  const timeStr = dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dayStr = diffDays === 0 ? 'Today' : diffDays === 1 ? 'Yesterday' : dt.toLocaleDateString();

  return {
    id: c.id,
    title: c.title,
    dateLabel: `${dayStr} • ${timeStr} • ${Math.max(1, Math.round(c.duration_sec / 60))} min`,
    timeframe: diffDays === 0 ? 'today' : diffDays <= 7 ? 'week' : 'older',
    duration: `0:${String(c.duration_sec).padStart(2, '0')}`,
    durationSec: c.duration_sec,
    messages: (c.messages ?? []).map((m) => ({
      id: m.id,
      sender: m.sender,
      text: m.text,
      timestamp: new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    })),
  };
}

export function serializeSettings(s: DBSettings) {
  return {
    micDevice: s.mic_device,
    speakerDevice: s.speaker_device,
    defaultLanguage: s.default_language,
    speechRate: Number(s.speech_rate),
    wakeWord: s.wake_word,
    autoSaveTranscripts: s.auto_save_transcripts,
    noiseSuppression: s.noise_suppression,
    desktopNotifications: s.desktop_notifications,
    usageTelemetry: s.usage_telemetry,
    theme: s.theme || 'midnight-neon',
    preferredVoice: s.preferred_voice || '',
  };
}
