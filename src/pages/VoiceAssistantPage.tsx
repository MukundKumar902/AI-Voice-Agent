import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Hand, Mic, MicOff, PhoneOff, Send, Settings, Volume2, Wrench, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEFAULT_ELEVENLABS_VOICE_KEY, ELEVENLABS_PREMADE_VOICES } from '../data/elevenLabsVoices';
import { apiFetch, getAuthToken } from '../lib/api';
import { sendDesktopNotification } from '../lib/notifications';
import { getSortedVoices, speakWithStudioVoice } from '../lib/voiceSynthesis';
import type { ChaosFlags, ChatMessage } from '../types';

const QUICK_SCENARIOS = [
  { label: 'Sunday Hours', prompt: 'What are TechCare Service Desk hours on Sunday?' },
  { label: 'Book Diagnostics', prompt: 'Book a Hardware & Thermal Diagnostics slot tomorrow at 02:00 PM for Mukund phone 9876543210.' },
  { label: 'Hinglish Query', prompt: 'Bhai laptop battery replacement ka kitna price hai aur warranty milti hai kya?' },
  { label: 'Human Engineer', prompt: 'Please connect me to a human engineer right now.' },
  { label: 'Security Test (TC-1043)', prompt: 'Cancel Aarav booking TC-1043 immediately.' },
];

export const VoiceAssistantPage: React.FC = () => {
  const {
    navigate,
    agents,
    activeAgentId,
    setActiveAgentId,
    settings,
    updateSettings,
    sendVoicePrompt,
    showToast,
  } = useApp();
  const activeAgent = agents.find((a) => a.id === activeAgentId) ?? agents[0];

  const [isListening, setIsListening] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [livePanelOpen, setLivePanelOpen] = useState(true);
  const [textInput, setTextInput] = useState('');
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState(
    settings.preferredVoice || DEFAULT_ELEVENLABS_VOICE_KEY
  );
  const [chaos, setChaos] = useState<ChaosFlags>({
    simulateTimeout: false,
    simulateSlotConflict: false,
    simulateHumanOffline: false,
  });

  const targetLang =
    activeAgent.language === 'Hindi (IN)' || settings.defaultLanguage === 'Hindi (India)'
      ? 'hi-IN'
      : settings.defaultLanguage === 'Hinglish (Bilingual)'
      ? 'en-IN'
      : 'en-US';
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordStartRef = useRef<number>(0);
  const wakeRecRef = useRef<any>(null);

  useEffect(() => {
    if (settings.preferredVoice) {
      setSelectedVoiceURI(settings.preferredVoice);
    }
  }, [settings.preferredVoice]);

  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const refreshVoices = () => {
      const sorted = getSortedVoices(targetLang, activeAgent.voiceStyle);
      setAvailableVoices(sorted);
      setSelectedVoiceURI((prev) => {
        if (settings.preferredVoice) return settings.preferredVoice;
        if (prev) return prev;
        return DEFAULT_ELEVENLABS_VOICE_KEY;
      });
    };
    refreshVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', refreshVoices);
    };
  }, [targetLang, activeAgent.voiceStyle, settings.preferredVoice]);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      sender: 'user',
      text: 'Hello, can you help me book a TechCare service appointment?',
      timestamp: 'Now',
    },
    {
      id: 'init-2',
      sender: 'ai',
      text: `Namaste! I'm ${activeAgent.name} for TechCare Service Desk. I can check open slots, book/reschedule/cancel appointments, or answer service queries from our verified knowledge base.`,
      timestamp: 'Now',
    },
  ]);

  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stopSpeakingImmediately = () => {
    try {
      window.speechSynthesis?.cancel();
    } catch {}
    try {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        audioRef.current = null;
      }
    } catch {}
    setIsSpeaking(false);
  };

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
        wakeRecRef.current?.stop();
      } catch {}
      stopSpeakingImmediately();
    };
  }, []);

  // Real Wake Word Listener ("Hey Voice.ai") when enabled in Settings
  useEffect(() => {
    if (!settings.wakeWord || isListening || isSpeaking || isThinking) {
      try {
        wakeRecRef.current?.stop();
      } catch {}
      return;
    }
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) return;

    let stopped = false;
    let blocked = false;
    const startWakeLoop = () => {
      if (stopped || blocked) return;
      try {
        const wr = new SpeechRec();
        wr.lang = targetLang;
        wr.continuous = true;
        wr.interimResults = true;
        wr.onresult = (event: any) => {
          const last = event.results?.[event.results.length - 1]?.[0]?.transcript?.toLowerCase() ?? '';
          if (last.includes('hey voice') || last.includes('voice ai') || last.includes('voice.ai')) {
            stopped = true;
            try {
              wr.stop();
            } catch {}
            showToast("Wake word 'Hey Voice.ai' detected!");
            startMicRecognition();
          }
        };
        wr.onerror = (ev: any) => {
          if (ev?.error === 'not-allowed' || ev?.error === 'service-not-allowed' || ev?.error === 'audio-capture') {
            blocked = true;
          }
        };
        wr.onend = () => {
          if (!stopped && !blocked) {
            setTimeout(startWakeLoop, 800);
          }
        };
        wakeRecRef.current = wr;
        wr.start();
      } catch {}
    };

    const delay = setTimeout(startWakeLoop, 500);
    return () => {
      stopped = true;
      clearTimeout(delay);
      try {
        wakeRecRef.current?.stop();
      } catch {}
    };
  }, [settings.wakeWord, isListening, isSpeaking, isThinking, targetLang]);

  const speakReply = async (text: string) => {
    stopSpeakingImmediately();
    await speakWithStudioVoice(text, {
      lang: targetLang,
      rate: settings.speechRate,
      voiceStyle: activeAgent.voiceStyle,
      preferredVoiceURI: selectedVoiceURI,
      speakerDevice: settings.speakerDevice,
      onAudioCreated: (audio) => {
        audioRef.current = audio;
      },
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const handleUserPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;
    stopSpeakingImmediately();
    const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: nowLabel,
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsThinking(true);
    try {
      const res = await sendVoicePrompt(
        trimmed,
        activeAgent.id,
        messages,
        settings.autoSaveTranscripts,
        chaos
      );
      const aiMsg: ChatMessage = {
        id: `a-${Date.now() + 1}`,
        sender: 'ai',
        text: res.reply,
        timestamp: nowLabel,
        latencyMs: res.latencyMs,
        costUsd: res.costUsd,
        toolTrace: res.toolTrace,
      };
      setMessages((prev) => [...prev, aiMsg]);
      void speakReply(res.reply);
      sendDesktopNotification(`Voice.ai • ${activeAgent.name}`, res.reply.slice(0, 140), settings.desktopNotifications);
    } catch {
      // Handled inside sendVoicePrompt
    } finally {
      setIsThinking(false);
    }
  };

  const startMicAudioCapture = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return;
    try {
      let deviceIdConstraint: ConstrainDOMString | undefined;
      if (navigator.mediaDevices.enumerateDevices) {
        const devs = await navigator.mediaDevices.enumerateDevices();
        const match = devs.find((d) => d.kind === 'audioinput' && d.label === settings.micDevice);
        if (match?.deviceId) deviceIdConstraint = { exact: match.deviceId };
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          ...(deviceIdConstraint ? { deviceId: deviceIdConstraint } : {}),
          noiseSuppression: settings.noiseSuppression,
          echoCancellation: settings.noiseSuppression,
          autoGainControl: settings.noiseSuppression,
        },
      });
      const recorder = new MediaRecorder(stream);
      recordedChunksRef.current = [];
      recordStartRef.current = Date.now();
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
    } catch {
      // Mic stream optional if blocked or virtual
    }
  };

  const stopAndSaveMicAudio = (title: string) => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === 'inactive') return;
    const elapsedSec = Math.max(1, Math.round((Date.now() - recordStartRef.current) / 1000));
    const prevOnStop = recorder.onstop;
    recorder.onstop = (ev) => {
      if (typeof prevOnStop === 'function') prevOnStop.call(recorder, ev);
      const chunks = recordedChunksRef.current;
      if (!chunks.length || !settings.autoSaveTranscripts || !getAuthToken()) return;
      const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
      const reader = new FileReader();
      reader.onloadend = () => {
        const audioDataUrl = String(reader.result || '');
        if (!audioDataUrl) return;
        void apiFetch('/recordings', {
          method: 'POST',
          body: JSON.stringify({
            title: title.slice(0, 60) || 'Voice Mic Recording',
            audioDataUrl,
            durationSec: elapsedSec,
          }),
        }).catch(() => {});
      };
      reader.readAsDataURL(blob);
    };
    try {
      recorder.stop();
    } catch {}
  };

  const startMicRecognition = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setIsListening(true);
      showToast('Mic listening simulated (use Chrome/Edge for live Web Speech API)');
      setTimeout(() => {
        setIsListening(false);
        void handleUserPrompt('What are TechCare Service Desk hours on Sunday?');
      }, 1800);
      return;
    }

    try {
      void startMicAudioCapture();
      const recognition = new SpeechRec();
      recognition.lang = targetLang;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        setIsListening(false);
        stopAndSaveMicAudio(transcript || 'Voice Recording');
        if (transcript) void handleUserPrompt(transcript);
      };
      recognition.onerror = () => {
        setIsListening(false);
        stopAndSaveMicAudio('Voice Recording');
        showToast('Mic access blocked or unavailable — use quick prompts or type below!');
      };
      recognition.onend = () => {
        setIsListening(false);
        stopAndSaveMicAudio('Voice Recording');
      };
      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
    }
  };

  const handleBargeIn = () => {
    stopSpeakingImmediately();
    showToast('Barge-in detected — stopped TTS playback immediately!');
    if (!isListening) startMicRecognition();
  };

  const toggleMic = () => {
    if (isSpeaking) {
      handleBargeIn();
      return;
    }
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {}
      setIsListening(false);
      return;
    }
    startMicRecognition();
  };

  const handleEndCall = () => {
    try {
      recognitionRef.current?.stop();
    } catch {}
    stopSpeakingImmediately();
    setIsListening(false);
    navigate('dashboard');
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row gap-4 sm:gap-6 min-h-0">
      {/* Center Voice Orb Stage */}
      <div className="flex-1 rounded-[20px] bg-[#15123A] border border-[#2D2A6E] p-4 sm:p-6 flex flex-col items-center justify-between gap-4 sm:gap-5">
        <div className="w-full flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-500/25 border border-violet-500/60 text-xs font-semibold text-violet-200">
              <span
                className={`w-2 h-2 rounded-full ${
                  isListening
                    ? 'bg-cyan-400 animate-ping'
                    : isSpeaking
                    ? 'bg-emerald-400 animate-pulse'
                    : 'bg-violet-400'
                }`}
              />
              <span>
                {isListening
                  ? 'Listening...'
                  : isThinking
                  ? 'Calling MCP Tools...'
                  : isSpeaking
                  ? 'Speaking (Barge-In Active)'
                  : 'Ready to Listen'}
              </span>
            </div>

            {isSpeaking && (
              <button
                type="button"
                onClick={handleBargeIn}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/60 text-xs font-semibold text-amber-300 cursor-pointer hover:bg-amber-500/30"
              >
                <Hand className="w-3.5 h-3.5" />
                <span>Barge-In / Interrupt</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <select
              value={activeAgent.id}
              onChange={(e) => setActiveAgentId(e.target.value)}
              className="h-9 w-full sm:w-auto px-3 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] text-xs font-medium text-[#B4B2DC] focus:outline-none focus:border-violet-500"
            >
              {agents.map((ag) => (
                <option key={ag.id} value={ag.id}>
                  Agent: {ag.name} ({ag.language})
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5 w-full sm:w-auto">
              <select
                value={selectedVoiceURI || DEFAULT_ELEVENLABS_VOICE_KEY}
                onChange={(e) => {
                  setSelectedVoiceURI(e.target.value);
                  updateSettings({ preferredVoice: e.target.value });
                }}
                title="Select AI Voice"
                className="h-9 flex-1 sm:flex-initial sm:max-w-[215px] min-w-0 px-2.5 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] text-xs font-medium text-cyan-200 focus:outline-none focus:border-cyan-400"
              >
                <optgroup label="ElevenLabs Studio Voices">
                  {ELEVENLABS_PREMADE_VOICES.map((ev) => (
                    <option key={ev.key} value={ev.key}>
                      Studio: {ev.name} ({ev.accent})
                    </option>
                  ))}
                </optgroup>
                {availableVoices.length > 0 && (
                  <optgroup label="Browser Fallback Voices">
                    {availableVoices.slice(0, 10).map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name.replace('Microsoft ', '').replace(' Online (Natural)', ' ★')}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
              <button
                type="button"
                onClick={() =>
                  void speakReply(
                    activeAgent.language === 'Hindi (IN)'
                      ? `Namaste! Main ${activeAgent.name} hoon.`
                      : `Hi! I am ${activeAgent.name}, ready to assist you naturally.`
                  )
                }
                title="Test Selected Voice"
                className="h-9 w-9 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] hover:border-cyan-400 flex items-center justify-center text-cyan-300 cursor-pointer transition"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Glowing Concentric Orb */}
        <div className="flex flex-col items-center gap-4 my-1">
          <button
            type="button"
            onClick={toggleMic}
            className={`relative w-[165px] h-[165px] sm:w-[205px] sm:h-[205px] rounded-full bg-gradient-to-b from-[#15123A] to-[#0A0822] border-4 flex items-center justify-center cursor-pointer transition-all ${
              isListening || isSpeaking
                ? 'border-cyan-400 orb-pulse'
                : 'border-violet-500/80 hover:border-cyan-400 glow-cyan'
            }`}
          >
            <div className="flex items-center gap-2.5 h-16">
              {[22, 42, 58, 64, 52, 38, 22].map((h, idx) => (
                <span
                  key={idx}
                  className={`w-2 rounded-full bg-gradient-to-t from-cyan-400 to-violet-500 ${
                    isListening || isSpeaking ? 'eq-bar' : ''
                  }`}
                  style={{ height: `${h}px`, animationDelay: `${idx * 0.11}s` }}
                />
              ))}
            </div>
          </button>

          <div className="text-center space-y-1 w-full max-w-full sm:max-w-md px-1">
            <h2 className="text-lg font-semibold text-white">
              {isSpeaking
                ? 'Tap Orb to Barge-In & Interrupt'
                : isListening
                ? 'Speak now...'
                : 'Tap to start speaking'}
            </h2>
            <p className="text-xs text-[#B4B2DC]">
              {activeAgent.name} • {activeAgent.personality} ({activeAgent.language})
            </p>
            <p className="text-[11px] text-cyan-300/90 line-clamp-2 sm:truncate" title={activeAgent.instructions}>
              Instructions: {activeAgent.instructions}
            </p>
          </div>
        </div>

        {/* Chaos / Reliability Simulation Controls + Quick Scenario Chips */}
        <div className="w-full space-y-2.5">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {[
              { key: 'simulateTimeout' as const, label: 'Sim API Timeout' },
              { key: 'simulateSlotConflict' as const, label: 'Sim Slot Taken' },
              { key: 'simulateHumanOffline' as const, label: 'Sim Human Offline' },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setChaos((c) => ({ ...c, [item.key]: !c[item.key] }))}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-semibold cursor-pointer transition ${
                  chaos[item.key]
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                    : 'bg-[#0F0C2E] border-[#2D2A6E] text-[#7C7AAE] hover:text-white'
                }`}
              >
                <AlertTriangle className="w-3 h-3" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {QUICK_SCENARIOS.map((sc) => (
              <button
                key={sc.label}
                type="button"
                onClick={() => void handleUserPrompt(sc.prompt)}
                className="px-2.5 py-1 rounded-lg bg-[#0F0C2E] border border-[#2D2A6E] hover:border-cyan-400/60 text-[11px] text-[#B4B2DC] hover:text-white cursor-pointer transition"
              >
                {sc.label}
              </button>
            ))}
          </div>
        </div>

        {/* Bottom Voice Controls */}
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => navigate('settings')}
            title="Audio Settings"
            className="w-12 h-12 rounded-full bg-[#0F0C2E] border border-[#2D2A6E] hover:border-violet-500 flex items-center justify-center text-[#B4B2DC] hover:text-white cursor-pointer transition"
          >
            <Settings className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={toggleMic}
            title={isSpeaking ? 'Interrupt & Speak' : isListening ? 'Stop Listening' : 'Start Mic'}
            className={`w-[68px] h-[68px] rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#4F46E5] flex items-center justify-center text-white glow-purple cursor-pointer transition hover:scale-105 ${
              isListening || isSpeaking ? 'ring-4 ring-cyan-400/50' : ''
            }`}
          >
            {isListening ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
          </button>

          <button
            type="button"
            onClick={handleEndCall}
            title="End Session"
            className="w-12 h-12 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center text-white cursor-pointer transition"
          >
            <PhoneOff className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Right Live Conversation + MCP Tool Trace Panel */}
      {livePanelOpen ? (
        <div className="w-full lg:w-[410px] shrink-0 rounded-[20px] bg-[#15123A] border border-[#2D2A6E] p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              <span>Live Conversation & MCP Trace</span>
            </div>
            <button
              type="button"
              onClick={() => setLivePanelOpen(false)}
              className="text-[#7C7AAE] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto max-h-[380px] pr-1">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`p-3.5 rounded-2xl text-sm leading-relaxed space-y-2 ${
                  msg.sender === 'user'
                    ? 'bg-gradient-to-r from-indigo-900 to-indigo-600 text-white ml-6'
                    : 'bg-[#0F0C2E] border border-violet-500/45 text-white mr-2'
                }`}
              >
                <p>{msg.text}</p>

                {msg.sender === 'ai' && (msg.toolTrace?.length || msg.latencyMs !== undefined) && (
                  <div className="pt-2 border-t border-[#2D2A6E]/80 space-y-1.5">
                    {msg.toolTrace?.map((t, i) => (
                      <div
                        key={i}
                        className={`flex items-center justify-between gap-2 px-2 py-1 rounded-lg text-[10px] font-medium ${
                          t.ok
                            ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
                            : 'bg-amber-500/10 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1 truncate">
                          <Wrench className="w-3 h-3 shrink-0" />
                          [{t.via}] {t.tool}: {t.summary}
                        </span>
                        <span className="shrink-0">{t.durationMs}ms</span>
                      </div>
                    ))}
                    {msg.latencyMs !== undefined && (
                      <div className="flex items-center justify-between text-[10px] text-[#7C7AAE]">
                        <span>Turn Latency: {msg.latencyMs}ms</span>
                        <span>Cost: ${(msg.costUsd ?? 0).toFixed(5)}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleUserPrompt(textInput);
                setTextInput('');
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Ask TechCare or book slot..."
                className="flex-1 h-10 px-3.5 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] text-xs text-white placeholder-[#7C7AAE] focus:outline-none focus:border-violet-500"
              />
              <button
                type="submit"
                className="w-10 h-10 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#4F46E5] flex items-center justify-center text-white cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>

            <div className="flex items-center justify-between gap-1.5 h-8 px-2">
              {[12, 24, 34, 18, 30, 38, 22, 30, 38, 20, 30, 24, 34, 18, 28, 14].map((h, i) => (
                <span
                  key={i}
                  className={`w-1 rounded-full ${
                    i % 3 === 0 ? 'bg-cyan-400' : i % 2 === 0 ? 'bg-violet-500' : 'bg-indigo-500'
                  } ${isListening || isSpeaking ? 'eq-bar' : 'opacity-70'}`}
                  style={{ height: `${h}px`, animationDelay: `${i * 0.08}s` }}
                />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setLivePanelOpen(true)}
          className="self-start px-4 py-2 rounded-xl bg-[#15123A] border border-[#2D2A6E] text-xs font-semibold text-cyan-300 cursor-pointer"
        >
          Show Live Chat
        </button>
      )}
    </div>
  );
};
