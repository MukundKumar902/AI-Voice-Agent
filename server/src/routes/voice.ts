import { Router } from 'express';
import { capabilities, env, PLAN_LIMITS } from '../config/env.js';
import { generateVoiceReply } from '../lib/gemini.js';
import { serializeConversation } from '../lib/serializers.js';
import { db } from '../lib/store.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';

export const voiceRouter = Router();

voiceRouter.post('/chat', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const { prompt, agentId, history, saveTranscript } = req.body ?? {};
    if (!prompt || !String(prompt).trim()) {
      res.status(400).json({ error: 'Prompt text is required.' });
      return;
    }

    const user = await db.findUserById(req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const maxMinutes = PLAN_LIMITS[user.plan].voiceMinutes;
    if (user.voice_minutes_used >= maxMinutes) {
      res.status(403).json({
        error: `Monthly voice quota (${maxMinutes.toLocaleString()} min) reached. Upgrade to Pro for 25,000+ minutes!`,
        upgradeRequired: true,
      });
      return;
    }

    const agents = await db.listAgents(user.id);
    const agent = agents.find((a) => a.id === agentId) ?? agents[0] ?? {
      id: null,
      name: 'Nova Voice Bot',
      personality: 'Friendly & Helpful',
      language: 'English (US)',
      instructions: 'Be helpful and concise.',
    };

    const { reply, model } = await generateVoiceReply({
      prompt: String(prompt).trim(),
      agentName: agent.name,
      personality: agent.personality,
      language: agent.language,
      instructions: agent.instructions,
      plan: user.plan,
      history,
    });

    const updatedUser = await db.updateUser(user.id, {
      voice_minutes_used: user.voice_minutes_used + 2,
    });

    let savedConversation = null;
    if (saveTranscript !== false) {
      const cleanTitle = String(prompt).trim();
      const conv = await db.saveConversationTurn({
        userId: user.id,
        agentId: agent.id ?? null,
        title: cleanTitle.length > 44 ? `${cleanTitle.slice(0, 44)}...` : cleanTitle,
        language: agent.language,
        userText: cleanTitle,
        aiText: reply,
      });
      savedConversation = serializeConversation(conv);
    }

    res.json({
      reply,
      model,
      voiceMinutesUsed: updatedUser?.voice_minutes_used ?? user.voice_minutes_used + 2,
      conversation: savedConversation,
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// Pro HD Neural Voice Synthesis via ElevenLabs (falls back cleanly if key missing or Free plan)
voiceRouter.post('/tts', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const { text } = req.body ?? {};
    if (!text) {
      res.status(400).json({ error: 'Text is required for TTS.' });
      return;
    }

    const user = await db.findUserById(req.auth!.userId);
    if (!user || user.plan !== 'pro') {
      res.status(403).json({
        error: 'HD Neural Voices require Voice.ai Pro. Using standard browser voice instead.',
        upgradeRequired: true,
      });
      return;
    }

    if (!capabilities.elevenLabs) {
      res.status(501).json({ error: 'ELEVENLABS_API_KEY not configured on server.' });
      return;
    }

    const ttsRes = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${env.elevenLabsVoiceId}`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': env.elevenLabsApiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: String(text),
          model_id: 'eleven_multilingual_v2',
        }),
      }
    );

    if (!ttsRes.ok) {
      res.status(502).json({ error: 'Failed to synthesize HD voice from ElevenLabs.' });
      return;
    }

    const audioBuffer = Buffer.from(await ttsRes.arrayBuffer());
    res.setHeader('Content-Type', 'audio/mpeg');
    res.send(audioBuffer);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});
