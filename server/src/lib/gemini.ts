import { GoogleGenAI } from '@google/genai';
import { env, capabilities } from '../config/env.js';

export interface GeminiTurnInput {
  prompt: string;
  agentName: string;
  personality: string;
  language: string;
  instructions: string;
  plan: 'free' | 'pro';
  history?: { sender: 'user' | 'ai'; text: string }[];
}

export async function generateVoiceReply(input: GeminiTurnInput): Promise<{ reply: string; model: string }> {
  const candidates =
    input.plan === 'pro'
      ? ['gemini-pro-latest', 'gemini-3-flash-preview', 'gemini-flash-latest']
      : ['gemini-flash-latest', 'gemini-3-flash-preview', 'gemini-2.5-flash-lite'];

  if (!capabilities.gemini) {
    const isHindi = input.language.toLowerCase().includes('hindi');
    const demoReply = isHindi
      ? `Namaste! Main ${input.agentName} hoon (${input.personality}). Aapne pucha: "${input.prompt}". (Demo mode chal raha hai — live Gemini AI replies ke liye .env me GEMINI_API_KEY add karein.)`
      : `I'm ${input.agentName} (${input.personality}). Here's my response to "${input.prompt}": your Voice.ai backend is connected! Add GEMINI_API_KEY in .env to enable live Gemini responses.`;
    return { reply: demoReply, model: `${candidates[0]} (demo)` };
  }

  const ai = new GoogleGenAI({ apiKey: env.geminiApiKey });
  const systemPrompt = [
    `You are ${input.agentName}, an intelligent Voice.ai assistant on Windows desktop.`,
    `Personality: ${input.personality}.`,
    `Preferred Language: ${input.language}.`,
    `Custom Instructions: ${input.instructions}`,
    `Keep replies clear, conversational, and concise enough to be spoken aloud cleanly.`,
  ].join('\n');

  const contextLines = (input.history ?? [])
    .slice(-6)
    .map((m) => `${m.sender === 'user' ? 'User' : input.agentName}: ${m.text}`)
    .join('\n');

  const fullPrompt = contextLines ? `${contextLines}\nUser: ${input.prompt}` : input.prompt;

  let lastErr: unknown = null;
  for (const model of candidates) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: fullPrompt,
        config: {
          systemInstruction: systemPrompt,
          temperature: 0.7,
        },
      });
      const text = response.text?.trim();
      if (text) return { reply: text, model };
    } catch (err) {
      lastErr = err;
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error('Gemini API request failed across all candidate models.');
}
