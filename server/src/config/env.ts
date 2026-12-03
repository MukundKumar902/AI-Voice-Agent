import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

export const env = {
  port: Number(process.env.PORT || 4000),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET || 'voice-ai-dev-secret-change-in-prod',
  supabaseUrl: process.env.SUPABASE_URL?.trim() || '',
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY?.trim() || '',
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '',
  geminiApiKey: process.env.GEMINI_API_KEY?.trim() || '',
  razorpayKeyId: process.env.RAZORPAY_KEY_ID?.trim() || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET?.trim() || '',
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || '',
  elevenLabsApiKey: process.env.ELEVENLABS_API_KEY?.trim() || '',
  elevenLabsVoiceId: process.env.ELEVENLABS_VOICE_ID?.trim() || 'EXAVITQu4vr4xnSDxMaL',
};

export const capabilities = {
  supabase: Boolean(env.supabaseUrl && env.supabaseServiceKey),
  gemini: Boolean(env.geminiApiKey),
  razorpay: Boolean(env.razorpayKeyId && env.razorpayKeySecret),
  elevenLabs: Boolean(env.elevenLabsApiKey),
};

export const PLAN_LIMITS = {
  free: { voiceMinutes: 3500, maxAgents: 5, storageGb: 5 },
  pro: { voiceMinutes: 25000, maxAgents: 999, storageGb: 50 },
} as const;
