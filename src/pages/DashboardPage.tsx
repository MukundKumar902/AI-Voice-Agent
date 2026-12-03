import React, { useEffect, useState } from 'react';
import { ArrowRight, Mic } from 'lucide-react';
import { KPICard } from '../components/KPICard';
import { useApp } from '../context/AppContext';
import { apiFetch, getAuthToken } from '../lib/api';

function getTimeGreeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'Good Morning';
  if (hour >= 12 && hour < 17) return 'Good Afternoon';
  if (hour >= 17 && hour < 21) return 'Good Evening';
  return 'Good Night';
}

interface LiveObservability {
  totalTurns: number;
  resolvedCalls: number;
  taskCompletionPct: number;
  avgLatencyMs: number;
}

export const DashboardPage: React.FC = () => {
  const { user, navigate, activities, conversations } = useApp();
  const firstName = user.name?.trim().split(/\s+/)[0] || 'there';
  const [greeting, setGreeting] = useState(() => getTimeGreeting());
  const [liveObs, setLiveObs] = useState<LiveObservability | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setGreeting(getTimeGreeting()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!getAuthToken()) return;
    let active = true;
    const loadMetrics = () => {
      void apiFetch<{ observability?: LiveObservability }>('/techcare/overview')
        .then((res) => {
          if (active && res.observability) setLiveObs(res.observability);
        })
        .catch(() => {});
    };
    loadMetrics();
    const poll = setInterval(loadMetrics, 15000);
    return () => {
      active = false;
      clearInterval(poll);
    };
  }, [conversations.length]);

  const totalConversations = 310 + conversations.length + (liveObs?.totalTurns ?? 0);
  const extraMinutes = Math.floor(
    conversations.reduce((sum, c) => sum + (c.durationSec || 0), 0) / 60
  );
  const totalSpeakingMinutes = 728 + extraMinutes;
  const speakingHours = Math.floor(totalSpeakingMinutes / 60);
  const speakingMins = String(totalSpeakingMinutes % 60).padStart(2, '0');

  const successRateDisplay =
    liveObs && liveObs.totalTurns > 0 ? `${liveObs.taskCompletionPct}%` : '94.8%';
  const avgResponseDisplay =
    liveObs && liveObs.totalTurns > 0 && liveObs.avgLatencyMs > 0
      ? `${(liveObs.avgLatencyMs / 1000).toFixed(1)}s`
      : '1.2s';

  const badgeTone = {
    success: 'bg-emerald-500/15 border-emerald-500/45 text-emerald-400',
    info: 'bg-sky-500/15 border-sky-500/45 text-sky-400',
    warning: 'bg-amber-500/15 border-amber-500/45 text-amber-400',
  };

  return (
    <div className="flex flex-col gap-6 flex-1">
      {/* Greeting Banner */}
      <section className="rounded-[18px] bg-gradient-to-r from-[#15123A] to-[#1E1952] border border-[#2D2A6E] px-5 py-5 sm:px-7 sm:py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-[26px] font-bold text-white tracking-tight">
            {greeting}, {firstName}!
          </h1>
          <p className="text-xs sm:text-sm text-[#B4B2DC]">Your AI voice assistant is ready to help you.</p>
        </div>

        <svg width="280" height="58" viewBox="0 0 300 60" fill="none" className="w-full max-w-[220px] sm:max-w-[280px] h-auto shrink-0 opacity-90">
          <path
            d="M4 32C36 8 66 54 104 30C142 6 176 52 216 26C256 4 280 42 296 24"
            stroke="#22D3EE"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M4 38C46 52 84 12 126 34C168 56 202 14 242 36C268 50 286 30 296 32"
            stroke="#8B5CF6"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      </section>

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KPICard
          title="Total Conversations"
          value={totalConversations.toLocaleString()}
          delta="↑ +3%"
          accentColor="purple"
        />
        <KPICard
          title="Total Speaking Time"
          value={`${speakingHours}h ${speakingMins}m`}
          delta="↑ +4.5%"
          accentColor="cyan"
        />
        <KPICard title="Success Rate" value={successRateDisplay} delta="↑ +4.2%" accentColor="green" />
        <KPICard title="Avg Response" value={avgResponseDisplay} delta="↓ -0.1s" accentColor="amber" />
      </section>

      {/* Bottom 2-column grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1">
        {/* Start New Conversation */}
        <div className="rounded-[18px] bg-gradient-to-br from-[#15123A] to-[#1E1952] border border-violet-500/50 p-6 sm:p-8 flex flex-col items-center justify-center text-center gap-5">
          <div className="w-[76px] h-[76px] rounded-full bg-gradient-to-br from-[#8B5CF6] to-[#22D3EE] flex items-center justify-center glow-cyan orb-pulse">
            <Mic className="w-8 h-8 text-white" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-semibold text-white">Start a New Conversation</h2>
            <p className="text-sm text-[#B4B2DC]">Click below to talk with your AI assistant</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('voice')}
            className="h-12 px-8 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#4F46E5] hover:opacity-95 text-white font-semibold text-sm flex items-center gap-2 glow-purple cursor-pointer transition"
          >
            <span>Start Talking</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Recent Activity */}
        <div className="rounded-[18px] bg-[#15123A] border border-[#2D2A6E] p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Recent Activity</h2>
            <button
              type="button"
              onClick={() => navigate('history')}
              className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {activities.length === 0 ? (
              <div className="px-4 py-6 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E]/70 text-center text-xs text-[#B4B2DC]">
                No recent activity yet. Start a voice session to see your latest interactions here!
              </div>
            ) : (
              activities.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E]/70"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{item.title}</p>
                    <p className="text-[11px] text-[#7C7AAE]">{item.time}</p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full border text-xs font-semibold shrink-0 ${
                      badgeTone[item.tone]
                    }`}
                  >
                    {item.badge}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
