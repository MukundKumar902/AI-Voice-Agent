import { Router } from 'express';
import { capabilities, env, PLAN_LIMITS } from '../config/env.js';
import { generateVoiceReply } from '../lib/gemini.js';
import { serializeConversation } from '../lib/serializers.js';
import { db } from '../lib/store.js';
import { techcareStore } from '../lib/techcareStore.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';

export const voiceRouter = Router();

voiceRouter.post('/chat', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const { prompt, agentId, agentConfig, history, saveTranscript, chaos } = req.body ?? {};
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
    const matchedAgent =
      agents.find((a) => a.id === agentId) ??
      (agentConfig?.name ? agents.find((a) => a.name === agentConfig.name) : undefined);

    const agent = matchedAgent ?? (agentConfig?.instructions
      ? {
          id: null,
          name: String(agentConfig.name || 'Voice.ai Assistant'),
          personality: String(agentConfig.personality || 'Friendly & Helpful'),
          language: String(agentConfig.language || 'English (US)'),
          instructions: String(agentConfig.instructions),
        }
      : agents[0] ?? {
          id: null,
          name: 'Nova Voice Bot',
          personality: 'Friendly & Helpful',
          language: 'English (US)',
          instructions: 'Be helpful, natural, and concise.',
        });

    const result = await generateVoiceReply({
      prompt: String(prompt).trim(),
      agentName: agent.name,
      personality: agent.personality,
      language: agent.language,
      instructions: agent.instructions,
      plan: user.plan,
      history,
      chaos,
    });

    await techcareStore.logTurn({
      prompt: String(prompt).trim(),
      reply: result.reply,
      model: result.model,
      latency_ms: result.latencyMs,
      input_tokens: result.inputTokens,
      output_tokens: result.outputTokens,
      tts_chars: result.ttsChars,
      cost_usd: result.costUsd,
      tools_used: result.toolsUsed,
      resolved: result.resolved,
      escalated: result.escalated,
      failure_reason: result.failureReason,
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
        aiText: result.reply,
      });
      savedConversation = serializeConversation(conv);
    }

    res.json({
      reply: result.reply,
      model: result.model,
      latencyMs: result.latencyMs,
      costUsd: result.costUsd,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      toolsUsed: result.toolsUsed,
      toolTrace: result.toolTrace,
      voiceMinutesUsed: updatedUser?.voice_minutes_used ?? user.voice_minutes_used + 2,
      conversation: savedConversation,
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// Studio Neural Voice Synthesis via ElevenLabs Premade Voices
voiceRouter.post('/tts', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const { text, voiceId } = req.body ?? {};
    if (!text) {
      res.status(400).json({ error: 'Text is required for TTS.' });
      return;
    }

    if (!capabilities.elevenLabs) {
      res.json({ fallback: true, reason: 'ELEVENLABS_API_KEY not configured on server.' });
      return;
    }

    const cleanVoiceId = String(voiceId || env.elevenLabsVoiceId || 'EXAVITQu4vr4xnSDxMaL')
      .replace(/^eleven:/i, '')
      .trim();

    const ttsRes = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(cleanVoiceId)}`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': env.elevenLabsApiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: String(text),
          model_id: 'eleven_multilingual_v2',
          voice_settings: {
            stability: 0.48,
            similarity_boost: 0.78,
          },
        }),
      }
    );

    if (!ttsRes.ok) {
      res.json({ fallback: true, reason: 'ElevenLabs unavailable, using browser natural voice.' });
      return;
    }

    const audioBuffer = Buffer.from(await ttsRes.arrayBuffer());
    res.setHeader('Content-Type', 'audio/mpeg');
    res.send(audioBuffer);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});
