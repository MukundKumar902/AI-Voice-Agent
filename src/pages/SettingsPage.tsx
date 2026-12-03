import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Mic, Palette, RefreshCw, Volume2 } from 'lucide-react';
import { ToggleSwitch } from '../components/ToggleSwitch';
import { useApp } from '../context/AppContext';
import { ELEVENLABS_PREMADE_VOICES } from '../data/elevenLabsVoices';
import { APP_THEMES } from '../data/mockData';
import {
  requestDesktopNotificationPermission,
  sendDesktopNotification,
} from '../lib/notifications';
import { getSortedVoices, speakWithStudioVoice } from '../lib/voiceSynthesis';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, saveSettingsToServer, showToast, addActivity } = useApp();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [micDevices, setMicDevices] = useState<string[]>([
    'Studio USB Microphone (Default)',
    'Realtek Laptop Array Mic',
    'Bluetooth Headset Mic',
  ]);
  const [speakerDevices, setSpeakerDevices] = useState<string[]>([
    'Realtek High Definition Audio',
    'External Desktop Speakers',
    'Wireless Headphones',
  ]);

  const scanAudioHardware = async (askPermission = false) => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      if (askPermission && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
      }
      const list = await navigator.mediaDevices.enumerateDevices();
      const mics = list
        .filter((d) => d.kind === 'audioinput' && d.label)
        .map((d) => d.label);
      const speakers = list
        .filter((d) => d.kind === 'audiooutput' && d.label)
        .map((d) => d.label);
      if (mics.length) {
        setMicDevices(Array.from(new Set(mics)));
        if (!mics.includes(settings.micDevice)) updateSettings({ micDevice: mics[0] });
      }
      if (speakers.length) {
        setSpeakerDevices(Array.from(new Set(speakers)));
        if (!speakers.includes(settings.speakerDevice)) updateSettings({ speakerDevice: speakers[0] });
      }
      if (askPermission) showToast(`Detected ${mics.length} mic(s) & ${speakers.length} speaker(s)`);
    } catch {
      if (askPermission) showToast('Allow browser microphone permission to detect hardware names.');
    }
  };

  useEffect(() => {
    void scanAudioHardware(false);
  }, []);

  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const langHint = settings.defaultLanguage.toLowerCase().includes('hindi') ? 'hi-IN' : 'en-US';
    const loadVoices = () => setVoices(getSortedVoices(langHint));
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, [settings.defaultLanguage]);

  const handleTestVoice = () => {
    const langHint = settings.defaultLanguage.toLowerCase().includes('hindi') ? 'hi-IN' : 'en-US';
    const sample =
      langHint === 'hi-IN'
        ? 'Namaste! Yeh aapki selected natural Voice.ai awaaz hai.'
        : 'Hello! This is a preview of your selected natural Voice.ai voice.';
    void speakWithStudioVoice(sample, {
      lang: langHint,
      rate: settings.speechRate,
      preferredVoiceURI: settings.preferredVoice,
      speakerDevice: settings.speakerDevice,
    });
    showToast('Playing selected voice preview!');
  };

  const handleToggleDesktopNotifications = async (enabled: boolean) => {
    updateSettings({ desktopNotifications: enabled });
    if (!enabled) {
      showToast('Desktop notifications turned off.');
      return;
    }
    const perm = await requestDesktopNotificationPermission();
    if (perm === 'granted') {
      sendDesktopNotification(
        'Voice.ai Desktop Alerts Active',
        'You will receive real Windows alerts when voice tasks or bookings complete!',
        true
      );
      showToast('Desktop notifications enabled & alert sent!');
    } else if (perm === 'denied') {
      showToast('Browser blocked notifications. Enable notifications in browser site settings.');
    } else {
      showToast('Desktop notifications not supported in this browser.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSettingsToServer();
    addActivity('Updated theme, voice & hardware preferences', 'Saved', 'info');
    showToast('Settings preferences saved to database!');
  };

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-6 flex-1">
      <div>
        <h1 className="text-[26px] font-bold text-white">Settings</h1>
        <p className="text-sm text-[#B4B2DC]">
          Customize app theme, natural voice engine, hardware devices, and real desktop features
        </p>
      </div>

      {/* Theme Selector Bar */}
      <section className="rounded-[20px] bg-[#15123A] border border-[#2D2A6E] p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Palette className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="text-lg font-semibold text-white">App Theme</h2>
              <p className="text-xs text-[#B4B2DC]">
                Includes Light Mode, Dark Mode, Midnight Neon, and accent themes
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#0F0C2E] border border-[#2D2A6E] text-xs font-semibold text-cyan-300">
            {APP_THEMES.find((t) => t.id === settings.theme)?.label ?? 'Midnight Neon'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {APP_THEMES.map((theme) => {
            const active = (settings.theme || 'midnight-neon') === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => {
                  updateSettings({ theme: theme.id });
                  showToast(`Theme switched to ${theme.label}`);
                }}
                className={`flex items-center justify-between gap-2.5 px-3.5 py-3 rounded-xl border text-left cursor-pointer transition ${
                  active
                    ? 'bg-[#0F0C2E] border-cyan-400 ring-2 ring-cyan-400/30 text-white'
                    : 'bg-[#0F0C2E] border-[#2D2A6E] hover:border-violet-400 text-[#B4B2DC] hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-6 h-6 rounded-full border border-white/30 shrink-0"
                    style={{
                      background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`,
                    }}
                  />
                  <span className="text-xs font-semibold truncate">{theme.label}</span>
                </div>
                {active && <Check className="w-3.5 h-3.5 text-cyan-300 shrink-0" />}
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1">
        {/* Audio & Voice Devices */}
        <div className="rounded-[20px] bg-[#15123A] border border-[#2D2A6E] p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-white">Audio & Voice Engine</h2>
            <button
              type="button"
              onClick={() => void scanAudioHardware(true)}
              className="h-8 px-3 rounded-lg bg-[#0F0C2E] border border-[#2D2A6E] hover:border-cyan-400 text-[11px] font-semibold text-cyan-300 inline-flex items-center gap-1.5 cursor-pointer transition"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Detect Devices</span>
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#B4B2DC]">Preferred AI Voice (Change & Test)</label>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <select
                value={settings.preferredVoice || ELEVENLABS_PREMADE_VOICES[0].key}
                onChange={(e) => updateSettings({ preferredVoice: e.target.value })}
                className="w-full sm:flex-1 min-w-0 h-12 px-4 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] text-sm text-white focus:outline-none focus:border-violet-500 cursor-pointer"
              >
                <optgroup label="ElevenLabs Studio Voices (Premade)">
                  {ELEVENLABS_PREMADE_VOICES.map((ev) => (
                    <option key={ev.key} value={ev.key}>
                      {ev.name} — {ev.style} ({ev.gender}, {ev.accent})
                    </option>
                  ))}
                </optgroup>
                {voices.length > 0 && (
                  <optgroup label="Browser Voices (Offline Fallback)">
                    {voices.slice(0, 14).map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name.replace('Microsoft ', '').replace(' Online (Natural)', ' ★')} ({v.lang})
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
              <button
                type="button"
                onClick={handleTestVoice}
                className="w-full sm:w-auto h-12 px-4 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] hover:border-cyan-400 text-xs font-semibold text-cyan-300 inline-flex items-center justify-center gap-1.5 cursor-pointer transition shrink-0"
              >
                <Volume2 className="w-4 h-4" />
                <span>Test Voice</span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#B4B2DC] flex items-center gap-1.5">
              <Mic className="w-3.5 h-3.5 text-cyan-400" />
              <span>Microphone Input</span>
            </label>
            <select
              value={settings.micDevice}
              onChange={(e) => updateSettings({ micDevice: e.target.value })}
              className="w-full h-12 px-4 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] text-sm text-white focus:outline-none focus:border-violet-500 cursor-pointer"
            >
              {!micDevices.includes(settings.micDevice) && (
                <option value={settings.micDevice}>{settings.micDevice}</option>
              )}
              {micDevices.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#B4B2DC]">Speaker Output</label>
            <select
              value={settings.speakerDevice}
              onChange={(e) => updateSettings({ speakerDevice: e.target.value })}
              className="w-full h-12 px-4 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] text-sm text-white focus:outline-none focus:border-violet-500 cursor-pointer"
            >
              {!speakerDevices.includes(settings.speakerDevice) && (
                <option value={settings.speakerDevice}>{settings.speakerDevice}</option>
              )}
              {speakerDevices.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#B4B2DC]">Default Language</label>
            <select
              value={settings.defaultLanguage}
              onChange={(e) => updateSettings({ defaultLanguage: e.target.value })}
              className="w-full h-12 px-4 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] text-sm text-white focus:outline-none focus:border-violet-500 cursor-pointer"
            >
              <option>English (India / US)</option>
              <option>Hindi (India)</option>
              <option>Hinglish (Bilingual)</option>
            </select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-[#B4B2DC]">Speech Rate</label>
              <span className="text-xs font-semibold text-cyan-300">{settings.speechRate.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0.7"
              max="1.5"
              step="0.1"
              value={settings.speechRate}
              onChange={(e) => updateSettings({ speechRate: parseFloat(e.target.value) })}
              className="w-full accent-violet-500 cursor-pointer"
            />
          </div>
        </div>

        {/* AI Engine & Privacy */}
        <div className="rounded-[20px] bg-[#15123A] border border-[#2D2A6E] p-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-white">AI Engine & Privacy</h2>

            <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E]/70">
              <div>
                <p className="text-sm font-medium text-white">Wake Word Detection</p>
                <p className="text-xs text-[#B4B2DC]">
                  Hands-free listener for &apos;Hey Voice.ai&apos; ({settings.wakeWord ? 'Active on Voice Page' : 'Off'})
                </p>
              </div>
              <ToggleSwitch
                checked={settings.wakeWord}
                onChange={(val) => {
                  updateSettings({ wakeWord: val });
                  showToast(val ? "Wake word 'Hey Voice.ai' enabled" : 'Wake word disabled');
                }}
              />
            </div>

            <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E]/70">
              <div>
                <p className="text-sm font-medium text-white">Auto-Save Transcripts & Recordings</p>
                <p className="text-xs text-[#B4B2DC]">Keep searchable text & voice recordings in Database</p>
              </div>
              <ToggleSwitch
                checked={settings.autoSaveTranscripts}
                onChange={(val) => updateSettings({ autoSaveTranscripts: val })}
              />
            </div>

            <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E]/70">
              <div>
                <p className="text-sm font-medium text-white">Noise Suppression</p>
                <p className="text-xs text-[#B4B2DC]">
                  Applies hardware noiseSuppression & echoCancellation on Mic
                </p>
              </div>
              <ToggleSwitch
                checked={settings.noiseSuppression}
                onChange={(val) => updateSettings({ noiseSuppression: val })}
              />
            </div>

            <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E]/70">
              <div>
                <p className="text-sm font-medium text-white">Desktop Notifications</p>
                <p className="text-xs text-[#B4B2DC]">Show real Windows OS alerts for completed voice tasks</p>
              </div>
              <ToggleSwitch
                checked={settings.desktopNotifications}
                onChange={(val) => void handleToggleDesktopNotifications(val)}
              />
            </div>

            <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E]/70">
              <div>
                <p className="text-sm font-medium text-white">Usage Telemetry</p>
                <p className="text-xs text-[#B4B2DC]">
                  {settings.usageTelemetry
                    ? 'Latency & cost diagnostics active for Eval Lab'
                    : 'Diagnostics paused (privacy mode)'}
                </p>
              </div>
              <ToggleSwitch
                checked={settings.usageTelemetry}
                onChange={(val) => updateSettings({ usageTelemetry: val })}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="h-12 px-6 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#4F46E5] hover:opacity-95 text-white font-semibold text-sm flex items-center gap-2 glow-purple cursor-pointer transition"
            >
              <span>Save Preferences</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </form>
  );
};
