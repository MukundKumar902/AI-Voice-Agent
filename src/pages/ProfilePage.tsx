import React, { useRef, useState } from 'react';
import { CheckCircle2, LogOut, Sparkles, Upload, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fileToAvatarDataUrl } from '../data/avatars';
import { PLAN_LIMITS } from '../data/mockData';

export const ProfilePage: React.FC = () => {
  const { user, updateUser, setPlan, agents, navigate, logout, showToast } = useApp();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [bio, setBio] = useState(user.bio);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || '');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleUploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToAvatarDataUrl(file);
      setAvatarUrl(dataUrl);
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      e.target.value = '';
    }
  };

  const isPro = user.plan === 'pro';
  const limits = PLAN_LIMITS[user.plan];

  const minPct = Math.min(100, Math.round((user.voiceMinutesUsed / limits.voiceMinutes) * 100));
  const agentPct = isPro ? 12 : Math.min(100, Math.round((agents.length / limits.maxAgents) * 100));
  const storagePct = Math.min(100, Math.round((user.storageUsedGb / limits.storageGb) * 100));

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateUser({ name: name.trim() || user.name, email: email.trim() || user.email, bio, avatarUrl });
    showToast('Profile information updated!');
  };

  return (
    <div className="flex flex-col gap-6 flex-1">
      <div>
        <h1 className="text-[26px] font-bold text-white">
          {isPro ? 'User Profile — Pro Member' : 'User Profile'}
        </h1>
        <p className="text-sm text-[#B4B2DC]">
          {isPro
            ? 'Your Pro subscription is active. All premium voice & AI features are unlocked!'
            : 'Manage your personal details, subscription plan, and voice usage quota'}
        </p>
      </div>

      {/* Hero Banner */}
      <section
        className={`rounded-[20px] p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 border ${
          isPro
            ? 'bg-gradient-to-r from-[#1A134B] to-[#2E1C6E] border-cyan-400/60'
            : 'bg-gradient-to-r from-[#15123A] to-[#231B5B] border-violet-500/60'
        }`}
      >
        <div className="flex items-center gap-5">
          <div
            className={`w-[74px] h-[74px] rounded-full flex items-center justify-center text-2xl font-bold text-white shrink-0 overflow-hidden ${
              isPro
                ? 'bg-gradient-to-br from-[#8B5CF6] to-[#22D3EE] glow-cyan'
                : 'bg-gradient-to-br from-[#8B5CF6] to-[#4F46E5] glow-purple'
            }`}
          >
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              user.name.charAt(0).toUpperCase()
            )}
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-bold text-white">{user.name}</h2>
            <p className="text-xs text-[#B4B2DC]">
              {user.email} &nbsp;•&nbsp;{' '}
              {isPro ? `Pro Subscription Active until ${user.validUntil}` : 'Windows Desktop Web App'}
            </p>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/50 text-xs font-semibold text-cyan-300">
              {isPro ? <Sparkles className="w-3.5 h-3.5" /> : null}
              <span>{isPro ? 'Pro Plan • Active' : 'Free Plan • Active'}</span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isPro ? (
            <button
              type="button"
              onClick={() => navigate('pricing')}
              className="h-11 px-5 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] hover:border-cyan-400 text-xs font-semibold text-white cursor-pointer transition"
            >
              Compare Plans
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('pricing')}
              className="h-11 px-5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#4F46E5] hover:opacity-95 text-xs font-semibold text-white flex items-center gap-2 glow-purple cursor-pointer transition"
            >
              <Sparkles className="w-4 h-4 text-cyan-200" />
              <span>Upgrade to Pro</span>
            </button>
          )}

          <button
            type="button"
            onClick={logout}
            className="h-11 px-4 rounded-xl bg-[#15123A] border border-[#2D2A6E] hover:border-red-400/70 text-xs font-semibold text-white flex items-center gap-2 cursor-pointer transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </section>

      {/* Bottom 2-column grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1">
        {/* Left: Personal Info OR Unlocked Pro Perks */}
        {isPro ? (
          <div className="rounded-[20px] bg-[#15123A] border border-[#2D2A6E] p-6 space-y-4">
            <h3 className="text-lg font-semibold text-white">Unlocked Pro Features</h3>
            <div className="space-y-3">
              {[
                ['HD Neural Voices', 'Studio-quality English & Hindi voice synthesis unlocked'],
                ['Hands-Free Wake Word', "Say 'Hey Voice.ai' anywhere on your Windows desktop"],
                ['One-Click Export', 'Download transcripts & voice clips as PDF, TXT, or MP3'],
                ['Priority AI Engine', 'Gemini Pro low-latency routing enabled for all agents'],
              ].map(([title, desc]) => (
                <div
                  key={title}
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E]/70"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{title}</p>
                    <p className="text-xs text-[#B4B2DC]">{desc}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/45 text-[11px] font-semibold text-emerald-400 shrink-0">
                    <CheckCircle2 className="w-3 h-3" />
                    Active
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSaveProfile}
            className="rounded-[20px] bg-[#15123A] border border-[#2D2A6E] p-6 flex flex-col justify-between gap-5"
          >
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-white">Personal Information</h3>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#B4B2DC]">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-11 px-4 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] text-sm text-white focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#B4B2DC]">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 px-4 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] text-sm text-white focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#B4B2DC]">Role / Bio</label>
                <input
                  type="text"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full h-11 px-4 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] text-sm text-white focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-[#B4B2DC]">Profile Picture (Optional)</label>
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E]">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#8B5CF6] to-[#4F46E5] flex items-center justify-center text-sm font-bold text-white overflow-hidden shrink-0">
                      {avatarUrl ? (
                        <img src={avatarUrl} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        (name || user.name).charAt(0).toUpperCase()
                      )}
                    </div>
                    <span className="text-xs text-[#B4B2DC]">Upload a photo from your system</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      onChange={handleUploadAvatar}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="h-8 px-3 rounded-lg bg-[#15123A] border border-[#2D2A6E] hover:border-cyan-400 text-xs font-semibold text-cyan-300 inline-flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{avatarUrl ? 'Change' : 'Upload'}</span>
                    </button>
                    {avatarUrl && (
                      <button
                        type="button"
                        onClick={() => setAvatarUrl('')}
                        title="Remove photo"
                        className="h-8 w-8 rounded-lg bg-[#15123A] border border-[#2D2A6E] hover:border-rose-400 text-[#B4B2DC] hover:text-rose-300 inline-flex items-center justify-center cursor-pointer transition"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <button
                type="submit"
                className="h-11 px-5 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E] hover:border-violet-500 text-xs font-semibold text-white cursor-pointer transition"
              >
                Update Profile
              </button>
            </div>
          </form>
        )}

        {/* Right: Usage & Plan Limits */}
        <div className="rounded-[20px] bg-[#15123A] border border-[#2D2A6E] p-6 flex flex-col justify-between gap-5">
          <div className="space-y-5">
            <h3 className="text-lg font-semibold text-white">
              {isPro ? 'Pro Usage & Upgraded Limits' : 'Usage & Plan Limits'}
            </h3>

            {[
              {
                label: isPro ? 'Monthly Voice Minutes (vs 3,500 Free)' : 'Monthly Voice Minutes',
                value: `${user.voiceMinutesUsed.toLocaleString()} / ${limits.voiceMinutes.toLocaleString()} min`,
                pct: minPct,
                bar: 'bg-violet-500',
              },
              {
                label: isPro ? 'Custom AI Agents (vs 5 Free)' : 'Custom AI Agents',
                value: isPro ? `${agents.length} / Unlimited` : `${agents.length} / ${limits.maxAgents} agents`,
                pct: agentPct,
                bar: 'bg-cyan-400',
              },
              {
                label: isPro ? 'Cloud Storage (vs 5 GB Free)' : 'Transcript Cloud Storage',
                value: `${user.storageUsedGb} GB / ${limits.storageGb}.0 GB`,
                pct: storagePct,
                bar: 'bg-sky-400',
              },
            ].map((q) => (
              <div key={q.label} className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-white">{q.label}</span>
                  <span className="font-semibold text-cyan-300">{q.value}</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#0F0C2E] overflow-hidden">
                  <div className={`h-full rounded-full ${q.bar} transition-all duration-500`} style={{ width: `${q.pct}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3 pt-2 border-t border-[#2D2A6E]">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-white">
                {isPro ? 'Billing & Payment Status' : 'Connected Accounts'}
              </p>
              {isPro && (
                <button
                  type="button"
                  onClick={() => setPlan('free')}
                  className="text-[11px] text-[#7C7AAE] hover:text-white underline cursor-pointer"
                >
                  Switch to Free (Demo)
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {isPro ? (
                <>
                  <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/45 text-xs font-semibold text-emerald-400">
                    Razorpay / UPI • Verified
                  </span>
                  <span className="px-3 py-1 rounded-full bg-violet-500/20 border border-violet-500/50 text-xs font-semibold text-violet-200">
                    Auto-Renew: {user.validUntil}
                  </span>
                </>
              ) : (
                <>
                  <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/45 text-xs font-semibold text-emerald-400">
                    Google • Connected
                  </span>
                  <span className="px-3 py-1 rounded-full bg-sky-500/15 border border-sky-500/45 text-xs font-semibold text-sky-300">
                    GitHub • Connected
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
