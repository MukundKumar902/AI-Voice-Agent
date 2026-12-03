import { DEFAULT_ELEVENLABS_VOICE_KEY } from '../data/elevenLabsVoices';
import { getAuthToken } from './api';

export function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/[*_`#>~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function scoreVoice(voice: SpeechSynthesisVoice, targetLang: string, voiceStyle?: string): number {
  const name = voice.name.toLowerCase();
  const lang = voice.lang.toLowerCase();
  const wantHindi = targetLang.toLowerCase().startsWith('hi');
  let score = 0;

  if (wantHindi) {
    if (lang.startsWith('hi')) score += 120;
    else if (lang.includes('in')) score += 60;
  } else {
    if (lang === 'en-in' || lang === 'en-us' || lang === 'en-gb') score += 90;
    else if (lang.startsWith('en')) score += 70;
  }

  if (name.includes('natural') || name.includes('neural')) score += 150;
  if (name.includes('online')) score += 80;
  if (name.includes('google')) score += 95;
  if (
    name.includes('neerja') ||
    name.includes('swara') ||
    name.includes('aria') ||
    name.includes('jenny') ||
    name.includes('samantha') ||
    name.includes('rishi')
  ) {
    score += 45;
  }

  if (voiceStyle === 'Studio Warm' && (name.includes('aria') || name.includes('jenny') || name.includes('uk english female'))) {
    score += 20;
  }
  if (voiceStyle === 'Natural Calm' && (name.includes('neerja') || name.includes('swara') || name.includes('samantha'))) {
    score += 20;
  }

  if (
    (name.includes('david') || name.includes('zira') || name.includes('mark') || name.includes('espeak')) &&
    !name.includes('natural') &&
    !name.includes('online')
  ) {
    score -= 70;
  }

  if (!voice.localService) score += 15;
  return score;
}

export function getSortedVoices(targetLang: string, voiceStyle?: string): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  return [...voices].sort((a, b) => scoreVoice(b, targetLang, voiceStyle) - scoreVoice(a, targetLang, voiceStyle));
}

export function pickNaturalVoice(
  targetLang: string,
  voiceStyle?: string,
  preferredVoiceURI?: string
): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  if (preferredVoiceURI && !preferredVoiceURI.startsWith('eleven:')) {
    const exact = voices.find((v) => v.voiceURI === preferredVoiceURI);
    if (exact) return exact;
  }

  const sorted = [...voices].sort(
    (a, b) => scoreVoice(b, targetLang, voiceStyle) - scoreVoice(a, targetLang, voiceStyle)
  );
  return sorted[0] ?? null;
}

export function speakWithNaturalVoice(
  rawText: string,
  opts: {
    lang: string;
    rate?: number;
    voiceStyle?: string;
    preferredVoiceURI?: string;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  }
) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    opts.onEnd?.();
    return;
  }
  const cleaned = cleanTextForSpeech(rawText);
  if (!cleaned) {
    opts.onEnd?.();
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(cleaned);
    const chosen = pickNaturalVoice(opts.lang, opts.voiceStyle, opts.preferredVoiceURI);
    if (chosen) {
      utter.voice = chosen;
      utter.lang = chosen.lang;
    } else {
      utter.lang = opts.lang;
    }

    const baseRate = opts.rate ?? 1.0;
    utter.rate = Math.max(0.85, Math.min(1.25, baseRate));
    utter.pitch = opts.voiceStyle === 'Studio Warm' ? 1.03 : opts.voiceStyle === 'Natural Calm' ? 0.98 : 1.01;

    utter.onstart = () => opts.onStart?.();
    utter.onend = () => opts.onEnd?.();
    utter.onerror = () => opts.onError?.();

    opts.onStart?.();
    window.speechSynthesis.speak(utter);
  } catch {
    opts.onError?.();
  }
}

export async function speakWithStudioVoice(
  rawText: string,
  opts: {
    lang: string;
    rate?: number;
    voiceStyle?: string;
    preferredVoiceURI?: string;
    speakerDevice?: string;
    onAudioCreated?: (audio: HTMLAudioElement) => void;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  }
): Promise<void> {
  const cleaned = cleanTextForSpeech(rawText);
  if (!cleaned) {
    opts.onEnd?.();
    return;
  }

  const chosenKey = opts.preferredVoiceURI || DEFAULT_ELEVENLABS_VOICE_KEY;
  const token = getAuthToken();

  if (chosenKey.startsWith('eleven:') && token) {
    const voiceId = chosenKey.replace(/^eleven:/, '');
    try {
      const res = await fetch('/api/voice/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ text: cleaned, voiceId }),
      });

      if (res.ok && res.headers.get('content-type')?.includes('audio')) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.playbackRate = Math.max(0.75, Math.min(1.4, opts.rate ?? 1.0));
        if (
          opts.speakerDevice &&
          typeof (audio as any).setSinkId === 'function' &&
          navigator.mediaDevices?.enumerateDevices
        ) {
          try {
            const devs = await navigator.mediaDevices.enumerateDevices();
            const out = devs.find((d) => d.kind === 'audiooutput' && d.label === opts.speakerDevice);
            if (out?.deviceId) await (audio as any).setSinkId(out.deviceId);
          } catch {}
        }
        opts.onAudioCreated?.(audio);
        opts.onStart?.();
        audio.onended = () => {
          opts.onEnd?.();
          URL.revokeObjectURL(url);
        };
        audio.onerror = () => {
          opts.onError?.();
          URL.revokeObjectURL(url);
        };
        await audio.play();
        return;
      }
    } catch {
      // Fall back gracefully to natural browser voice
    }
  }

  speakWithNaturalVoice(cleaned, opts);
}
