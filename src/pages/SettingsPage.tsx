import React from 'react';
import { ArrowRight } from 'lucide-react';
import { ToggleSwitch } from '../components/ToggleSwitch';
import { useApp } from '../context/AppContext';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, saveSettingsToServer, showToast, addActivity } = useApp();

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSettingsToServer();
    addActivity('Updated audio & privacy preferences', 'Saved', 'info');
    showToast('Settings preferences saved!');
  };

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-6 flex-1">
      <div>
        <h1 className="text-[26px] font-bold text-white">Settings</h1>
        <p className="text-sm text-[#B4B2DC]">
          Configure audio hardware, AI voice engine, and privacy preferences
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1">
        {/* Audio & Voice Devices */}
        <div className="rounded-[20px] bg-[#15123A] border border-[#2D2A6E] p-6 space-y-5">
          <h2 className="text-lg font-semibold text-white">Audio & Voice Devices</h2>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#B4B2DC]">Microphone Input</label>
            <select
              value={settings.micDevice}
              onChange={(e) => updateSettings({ micDevice: e.target.value })}
              className="w-full h-12 px-4 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] text-sm text-white focus:outline-none focus:border-violet-500 cursor-pointer"
            >
              <option>Studio USB Microphone (Default)</option>
              <option>Realtek Laptop Array Mic</option>
              <option>Bluetooth Headset Mic</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#B4B2DC]">Speaker Output</label>
            <select
              value={settings.speakerDevice}
              onChange={(e) => updateSettings({ speakerDevice: e.target.value })}
              className="w-full h-12 px-4 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] text-sm text-white focus:outline-none focus:border-violet-500 cursor-pointer"
            >
              <option>Realtek High Definition Audio</option>
              <option>External Desktop Speakers</option>
              <option>Wireless Headphones</option>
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

            {[
              {
                key: 'wakeWord' as const,
                title: 'Wake Word Detection',
                desc: "Activate hands-free by saying 'Hey Voice.ai'",
              },
              {
                key: 'autoSaveTranscripts' as const,
                title: 'Auto-Save Transcripts',
                desc: 'Keep searchable text & audio in History',
              },
              {
                key: 'noiseSuppression' as const,
                title: 'Noise Suppression',
                desc: 'Filter background fan & keyboard noise on PC',
              },
              {
                key: 'desktopNotifications' as const,
                title: 'Desktop Notifications',
                desc: 'Show Windows alerts for completed tasks',
              },
              {
                key: 'usageTelemetry' as const,
                title: 'Usage Telemetry',
                desc: 'Share anonymous diagnostics to improve latency',
              },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E]/70"
              >
                <div>
                  <p className="text-sm font-medium text-white">{item.title}</p>
                  <p className="text-xs text-[#B4B2DC]">{item.desc}</p>
                </div>
                <ToggleSwitch
                  checked={settings[item.key]}
                  onChange={(val) => updateSettings({ [item.key]: val })}
                />
              </div>
            ))}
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
