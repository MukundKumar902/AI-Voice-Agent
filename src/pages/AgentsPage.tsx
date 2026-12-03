import React, { useState } from 'react';
import { ArrowRight, Check, Volume2 } from 'lucide-react';
import { RobotAvatarIllustration } from '../components/RobotAvatarIllustration';
import { useApp } from '../context/AppContext';
import { PLAN_LIMITS } from '../data/mockData';
import type { AIAgent } from '../types';

export const AgentsPage: React.FC = () => {
  const { agents, activeAgentId, setActiveAgentId, addAgent, user, navigate, showToast } = useApp();
  const [name, setName] = useState('My Assistant');
  const [personality, setPersonality] = useState('Friendly & Helpful');
  const [language, setLanguage] = useState<'English (US)' | 'Hindi (IN)'>('English (US)');
  const [instructions, setInstructions] = useState(
    'You are a helpful voice assistant for students and developers. Keep answers crisp and friendly.'
  );
  const [voiceStyle, setVoiceStyle] = useState('Crystal Clear');
  const [avatarVariant, setAvatarVariant] = useState<AIAgent['avatarVariant']>('nova');

  const maxAgents = PLAN_LIMITS[user.plan].maxAgents;

  const cycleAvatar = () => {
    const order: AIAgent['avatarVariant'][] = ['nova', 'cyber', 'aura'];
    const idx = order.indexOf(avatarVariant);
    setAvatarVariant(order[(idx + 1) % order.length]);
  };

  const handleTestVoice = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const sample =
        language === 'Hindi (IN)'
          ? `Namaste! Main ${name} hoon, aapka Voice.ai assistant.`
          : `Hi! I am ${name}, configured with ${voiceStyle} voice style.`;
      const u = new SpeechSynthesisUtterance(sample);
      u.lang = language === 'Hindi (IN)' ? 'hi-IN' : 'en-US';
      window.speechSynthesis.speak(u);
    }
    showToast(`Playing ${voiceStyle} voice preview for "${name}"`);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await addAgent({
      name: name.trim() || 'My Assistant',
      personality,
      language,
      instructions,
      voiceStyle,
      avatarVariant,
    });
    if (!res.ok) {
      showToast(res.reason || 'Upgrade to Pro for unlimited agents!');
      navigate('pricing');
    }
  };

  return (
    <div className="flex flex-col gap-5 flex-1">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold text-white">Create Your AI Agent</h1>
          <p className="text-sm text-[#B4B2DC]">Customize your voice assistant as per your needs</p>
        </div>

        <span className="px-3.5 py-1.5 rounded-full bg-violet-500/20 border border-violet-500/50 text-xs font-semibold text-violet-200">
          {agents.length} / {user.plan === 'pro' ? 'Unlimited' : maxAgents} Active Agents
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
        {/* Left Avatar Card */}
        <div className="lg:col-span-4 rounded-[20px] bg-[#15123A] border border-[#2D2A6E] p-7 flex flex-col items-center justify-center text-center gap-4">
          <RobotAvatarIllustration variant={avatarVariant} size={205} />
          <div>
            <h2 className="text-lg font-semibold text-white">{name || 'Nova Voice Bot'}</h2>
            <p className="text-xs font-medium text-cyan-400">AI Assistant Persona • {avatarVariant.toUpperCase()}</p>
          </div>
          <button
            type="button"
            onClick={cycleAvatar}
            className="h-11 px-6 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] hover:border-violet-500 text-xs font-semibold text-white cursor-pointer transition"
          >
            Change Avatar
          </button>

          {/* Saved Agents quick switcher */}
          <div className="w-full pt-3 border-t border-[#2D2A6E] space-y-2 text-left">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7C7AAE]">Saved Agents</p>
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {agents.map((ag) => (
                <button
                  key={ag.id}
                  type="button"
                  onClick={() => setActiveAgentId(ag.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs cursor-pointer transition ${
                    ag.id === activeAgentId
                      ? 'bg-violet-500/25 border border-violet-500/60 text-white font-semibold'
                      : 'bg-[#0F0C2E] text-[#B4B2DC] hover:text-white'
                  }`}
                >
                  <span className="truncate">{ag.name}</span>
                  {ag.id === activeAgentId && <Check className="w-3.5 h-3.5 text-cyan-300 shrink-0" />}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Form Card */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-8 rounded-[20px] bg-[#15123A] border border-[#2D2A6E] p-7 flex flex-col justify-between gap-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-5">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#B4B2DC]">Agent Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-12 px-4 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] text-sm text-white focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#B4B2DC]">Personality</label>
                <select
                  value={personality}
                  onChange={(e) => setPersonality(e.target.value)}
                  className="w-full h-12 px-4 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] text-sm text-white focus:outline-none focus:border-violet-500 cursor-pointer"
                >
                  <option>Friendly & Helpful</option>
                  <option>Technical & Concise</option>
                  <option>Polite & Conversational</option>
                  <option>Creative Brainstormer</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-[#B4B2DC]">Language</label>
                <div className="flex items-center gap-3">
                  {(['English (US)', 'Hindi (IN)'] as const).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setLanguage(lang)}
                      className={`px-4 py-2 rounded-full text-xs font-semibold border cursor-pointer transition ${
                        language === lang
                          ? 'bg-violet-500/25 border-violet-500 text-white'
                          : 'bg-[#0F0C2E] border-[#2D2A6E] text-[#B4B2DC] hover:text-white'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-5">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#B4B2DC]">Instructions</label>
                <textarea
                  rows={5}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  className="w-full p-4 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] text-sm text-white placeholder-[#7C7AAE] focus:outline-none focus:border-violet-500 resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#B4B2DC]">Voice Style</label>
                <select
                  value={voiceStyle}
                  onChange={(e) => setVoiceStyle(e.target.value)}
                  className="w-full h-12 px-4 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] text-sm text-white focus:outline-none focus:border-violet-500 cursor-pointer"
                >
                  <option>Crystal Clear</option>
                  <option>Studio Warm</option>
                  <option>Natural Calm</option>
                  <option>Energetic Pro (HD)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleTestVoice}
              className="h-11 px-5 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] hover:border-violet-500 text-xs font-semibold text-white flex items-center gap-2 cursor-pointer transition"
            >
              <Volume2 className="w-4 h-4 text-cyan-400" />
              <span>Test Voice</span>
            </button>

            <button
              type="submit"
              className="h-11 px-6 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#4F46E5] hover:opacity-95 text-white font-semibold text-sm flex items-center gap-2 glow-purple cursor-pointer transition"
            >
              <span>Save Agent</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
