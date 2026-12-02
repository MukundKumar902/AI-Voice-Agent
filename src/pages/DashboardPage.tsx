import React from 'react';
import { ArrowRight, Mic } from 'lucide-react';
import { KPICard } from '../components/KPICard';
import { useApp } from '../context/AppContext';

export const DashboardPage: React.FC = () => {
  const { user, navigate, activities, conversations } = useApp();
  const firstName = user.name.split(' ')[0];

  const badgeTone = {
    success: 'bg-emerald-500/15 border-emerald-500/45 text-emerald-400',
    info: 'bg-sky-500/15 border-sky-500/45 text-sky-400',
    warning: 'bg-amber-500/15 border-amber-500/45 text-amber-400',
  };

  return (
    <div className="flex flex-col gap-6 flex-1">
      {/* Greeting Banner */}
      <section className="rounded-[18px] bg-gradient-to-r from-[#15123A] to-[#1E1952] border border-[#2D2A6E] px-7 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-[26px] font-bold text-white tracking-tight">
            Good Evening, {firstName}!
          </h1>
          <p className="text-sm text-[#B4B2DC]">Your AI voice assistant is ready to help you.</p>
        </div>

        <svg width="280" height="58" viewBox="0 0 300 60" fill="none" className="shrink-0 opacity-90">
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
          value={(1244 + conversations.length).toLocaleString()}
          delta="↑ +12%"
          accentColor="purple"
        />
        <KPICard title="Total Speaking Time" value="48h 32m" delta="↑ +18%" accentColor="cyan" />
        <KPICard title="Success Rate" value="94.8%" delta="↑ +4.2%" accentColor="green" />
        <KPICard title="Avg Response" value="1.2s" delta="↓ -0.1s" accentColor="amber" />
      </section>

      {/* Bottom 2-column grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1">
        {/* Start New Conversation */}
        <div className="rounded-[18px] bg-gradient-to-br from-[#15123A] to-[#1E1952] border border-violet-500/50 p-8 flex flex-col items-center justify-center text-center gap-5">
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
            {activities.slice(0, 4).map((item) => (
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
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
