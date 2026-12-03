export interface ElevenLabsVoicePreset {
  id: string;
  key: string; // "eleven:<id>"
  name: string;
  accent: string;
  gender: 'Female' | 'Male' | 'Neutral';
  style: string;
}

export const ELEVENLABS_PREMADE_VOICES: ElevenLabsVoicePreset[] = [
  {
    id: 'EXAVITQu4vr4xnSDxMaL',
    key: 'eleven:EXAVITQu4vr4xnSDxMaL',
    name: 'Sarah',
    accent: 'American',
    gender: 'Female',
    style: 'Warm, Reassuring & Confident',
  },
  {
    id: 'cjVigY5qzO86Huf0OWal',
    key: 'eleven:cjVigY5qzO86Huf0OWal',
    name: 'Eric',
    accent: 'American',
    gender: 'Male',
    style: 'Smooth & Trustworthy',
  },
  {
    id: 'hpp4J3VqNfWAUOO0d1Us',
    key: 'eleven:hpp4J3VqNfWAUOO0d1Us',
    name: 'Bella',
    accent: 'American',
    gender: 'Female',
    style: 'Professional & Bright',
  },
  {
    id: 'CwhRBWXzGAHq8TQ4Fs17',
    key: 'eleven:CwhRBWXzGAHq8TQ4Fs17',
    name: 'Roger',
    accent: 'American',
    gender: 'Male',
    style: 'Casual & Resonant',
  },
  {
    id: 'cgSgspJ2msm6clMCkdW9',
    key: 'eleven:cgSgspJ2msm6clMCkdW9',
    name: 'Jessica',
    accent: 'American',
    gender: 'Female',
    style: 'Playful, Bright & Warm',
  },
  {
    id: 'JBFqnCBsd6RMkjVDRZzb',
    key: 'eleven:JBFqnCBsd6RMkjVDRZzb',
    name: 'George',
    accent: 'British',
    gender: 'Male',
    style: 'Warm Storyteller',
  },
  {
    id: 'Xb7hH8MSUJpSbSDYk0k2',
    key: 'eleven:Xb7hH8MSUJpSbSDYk0k2',
    name: 'Alice',
    accent: 'British',
    gender: 'Female',
    style: 'Clear & Engaging',
  },
  {
    id: 'TX3LPaxmHKxFdv7VOQHJ',
    key: 'eleven:TX3LPaxmHKxFdv7VOQHJ',
    name: 'Liam',
    accent: 'American',
    gender: 'Male',
    style: 'Energetic & Confident',
  },
  {
    id: 'SAz9YHcvj6GT2YYXdXww',
    key: 'eleven:SAz9YHcvj6GT2YYXdXww',
    name: 'River',
    accent: 'American',
    gender: 'Neutral',
    style: 'Relaxed & Calm',
  },
  {
    id: 'XrExE9yKIg1WjnnlVkGX',
    key: 'eleven:XrExE9yKIg1WjnnlVkGX',
    name: 'Matilda',
    accent: 'American',
    gender: 'Female',
    style: 'Knowledgeable & Upbeat',
  },
];

export const DEFAULT_ELEVENLABS_VOICE_KEY = ELEVENLABS_PREMADE_VOICES[0].key;
