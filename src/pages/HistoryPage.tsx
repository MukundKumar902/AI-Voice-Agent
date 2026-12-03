import React, { useEffect, useState } from 'react';
import { Download, Lock, Pause, Play, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getAuthToken } from '../lib/api';

export const HistoryPage: React.FC = () => {
  const { conversations, user, navigate, showToast, searchQuery } = useApp();
  const [localSearch, setLocalSearch] = useState('');
  const [timeframe, setTimeframe] = useState<'all' | 'today' | 'week'>('all');
  const [selectedId, setSelectedId] = useState(conversations[0]?.id ?? '');
  const [isPlaying, setIsPlaying] = useState(false);
  const [progressSec, setProgressSec] = useState(6);

  const query = (localSearch || searchQuery).toLowerCase().trim();
  const filtered = conversations.filter((c) => {
    const matchesTime = timeframe === 'all' || c.timeframe === timeframe;
    const matchesText = !query || c.title.toLowerCase().includes(query);
    return matchesTime && matchesText;
  });

  const activeConv = filtered.find((c) => c.id === selectedId) ?? filtered[0] ?? conversations[0];

  useEffect(() => {
    if (!isPlaying || !activeConv) return;
    const id = setInterval(() => {
      setProgressSec((prev) => {
        if (prev >= activeConv.durationSec) {
          setIsPlaying(false);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isPlaying, activeConv]);

  const handleExport = async () => {
    if (!activeConv) return;
    if (user.plan !== 'pro') {
      showToast('Transcript export is a Pro feature. Upgrade to unlock!');
      navigate('pricing');
      return;
    }

    let exportText = '';
    const token = getAuthToken();
    if (token) {
      try {
        const res = await fetch(`/api/conversations/${activeConv.id}/export`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) exportText = await res.text();
      } catch {}
    }

    if (!exportText) {
      const content = activeConv.messages
        .map((m) => `[${m.timestamp}] ${m.sender.toUpperCase()}: ${m.text}`)
        .join('\n\n');
      exportText = `${activeConv.title}\n${activeConv.dateLabel}\n\n${content}`;
    }

    const blob = new Blob([exportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeConv.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Transcript exported!');
  };

  return (
    <div className="flex flex-col gap-5 flex-1">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold text-white">Conversation History</h1>
          <p className="text-sm text-[#B4B2DC]">Your past conversations</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#7C7AAE] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search conversations..."
              className="h-[42px] w-[240px] pl-10 pr-3 rounded-xl bg-[#15123A] border border-[#2D2A6E] text-xs text-white placeholder-[#7C7AAE] focus:outline-none focus:border-violet-500"
            />
          </div>

          <select
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value as 'all' | 'today' | 'week')}
            className="h-[42px] px-4 rounded-xl bg-[#15123A] border border-[#2D2A6E] text-xs font-semibold text-white focus:outline-none focus:border-violet-500 cursor-pointer"
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="week">This Week</option>
          </select>
        </div>
      </div>

      {/* Split Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1">
        {/* Left List */}
        <div className="space-y-3.5">
          {filtered.map((conv) => {
            const active = activeConv?.id === conv.id;
            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => {
                  setSelectedId(conv.id);
                  setIsPlaying(false);
                  setProgressSec(0);
                }}
                className={`w-full flex items-center justify-between gap-4 p-4 rounded-2xl border text-left transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#2E236C] to-[#4C1D95] border-violet-500 glow-purple'
                    : 'bg-[#15123A] border-[#2D2A6E] hover:border-violet-500/60'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-violet-500/25 flex items-center justify-center shrink-0">
                    <div className="flex items-center gap-0.5">
                      <span className="w-0.5 h-2.5 bg-cyan-400 rounded-full" />
                      <span className="w-0.5 h-4 bg-indigo-400 rounded-full" />
                      <span className="w-0.5 h-5 bg-violet-400 rounded-full" />
                      <span className="w-0.5 h-3 bg-cyan-400 rounded-full" />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-white truncate">{conv.title}</p>
                    <p className="text-xs text-[#B4B2DC]">{conv.dateLabel}</p>
                  </div>
                </div>

                <span
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                    active ? 'bg-gradient-to-r from-[#8B5CF6] to-[#4F46E5]' : 'bg-[#0F0C2E]'
                  }`}
                >
                  <Play className="w-3.5 h-3.5 text-white fill-white ml-0.5" />
                </span>
              </button>
            );
          })}

          {filtered.length === 0 && (
            <div className="p-8 rounded-2xl bg-[#15123A] border border-[#2D2A6E] text-center text-sm text-[#B4B2DC]">
              No matching conversations found.
            </div>
          )}
        </div>

        {/* Right Detail Transcript */}
        {activeConv && (
          <div className="rounded-[20px] bg-[#15123A] border border-[#2D2A6E] p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center">
                  <div className="flex items-center gap-0.5">
                    <span className="w-0.5 h-3 bg-cyan-400 rounded-full" />
                    <span className="w-0.5 h-5 bg-violet-400 rounded-full" />
                    <span className="w-0.5 h-3.5 bg-cyan-400 rounded-full" />
                  </div>
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-white">{activeConv.title}</h2>
                  <p className="text-xs text-[#B4B2DC]">{activeConv.dateLabel}</p>
                </div>
              </div>

              <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                {activeConv.messages.map((m) =>
                  m.sender === 'user' ? (
                    <div
                      key={m.id}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#0F0C2E]"
                    >
                      <span className="w-7 h-7 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#4F46E5] flex items-center justify-center text-xs font-bold shrink-0">
                        {user.name.charAt(0).toUpperCase()}
                      </span>
                      <p className="text-sm font-medium text-white">{m.text}</p>
                    </div>
                  ) : (
                    <div
                      key={m.id}
                      className="p-4 rounded-2xl bg-gradient-to-br from-[#15123A] to-[#1E1952] border border-violet-500/45 space-y-1.5"
                    >
                      <p className="text-xs font-semibold text-cyan-400">Voice.ai Assistant</p>
                      <p className="text-sm text-white leading-relaxed">{m.text}</p>
                    </div>
                  )
                )}
              </div>
            </div>

            {/* Bottom Audio Player */}
            <div className="flex items-center gap-3.5 px-4 py-3 rounded-2xl bg-[#0F0C2E] border border-[#2D2A6E]">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="w-9 h-9 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#4F46E5] flex items-center justify-center text-white cursor-pointer shrink-0"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>

              <div className="flex-1 flex items-center gap-1.5 h-6">
                {[8, 16, 20, 12, 18, 10, 14, 10, 18, 12, 16, 8, 14, 10].map((h, i, arr) => {
                  const pct = activeConv.durationSec ? progressSec / activeConv.durationSec : 0;
                  const activeBar = i / arr.length <= pct;
                  return (
                    <span
                      key={i}
                      className={`flex-1 rounded-full transition-colors ${
                        activeBar ? 'bg-cyan-400' : 'bg-[#2D2A6E]'
                      }`}
                      style={{ height: `${h}px` }}
                    />
                  );
                })}
              </div>

              <span className="text-xs text-[#B4B2DC] tabular-nums shrink-0">
                0:{progressSec.toString().padStart(2, '0')} / {activeConv.duration}
              </span>

              <button
                type="button"
                onClick={handleExport}
                title={user.plan === 'pro' ? 'Export Transcript (.txt)' : 'Pro Feature: Export Transcript'}
                className="flex items-center gap-1 text-xs font-semibold text-[#B4B2DC] hover:text-cyan-300 cursor-pointer shrink-0"
              >
                {user.plan !== 'pro' && <Lock className="w-3.5 h-3.5 text-amber-400" />}
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
