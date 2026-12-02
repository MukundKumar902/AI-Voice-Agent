import React, { useState } from 'react';
import { Bell, Search, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Topbar: React.FC = () => {
  const { user, navigate, searchQuery, setSearchQuery, activities } = useApp();
  const [notifOpen, setNotifOpen] = useState(false);

  return (
    <header className="flex items-center justify-between gap-4">
      <div className="relative w-full max-w-[380px]">
        <Search className="w-4 h-4 text-[#7C7AAE] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search anything..."
          className="w-full h-[42px] pl-11 pr-4 rounded-xl bg-[#15123A] border border-[#2D2A6E] text-sm text-white placeholder-[#7C7AAE] focus:outline-none focus:border-violet-500 transition"
        />
      </div>

      <div className="flex items-center gap-3 relative">
        {user.plan === 'pro' && (
          <button
            type="button"
            onClick={() => navigate('pricing')}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-violet-500/20 border border-violet-500/50 text-xs font-semibold text-violet-200 cursor-pointer hover:bg-violet-500/30 transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
            <span>Pro Member</span>
          </button>
        )}

        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-xs font-semibold text-emerald-400">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Online</span>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            aria-label="Notifications"
            className="w-10 h-10 rounded-full bg-[#15123A] border border-[#2D2A6E] hover:border-violet-500 flex items-center justify-center text-[#B4B2DC] hover:text-white transition cursor-pointer relative"
          >
            <Bell className="w-[18px] h-[18px]" />
            <span className="w-2 h-2 rounded-full bg-cyan-400 absolute top-2 right-2.5" />
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-[#15123A] border border-[#2D2A6E] shadow-2xl p-4 z-50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white">Notifications</span>
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  className="text-xs text-[#7C7AAE] hover:text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {activities.slice(0, 4).map((act) => (
                  <div key={act.id} className="p-2.5 rounded-xl bg-[#0F0C2E] border border-[#2D2A6E]/60">
                    <p className="text-xs font-medium text-white">{act.title}</p>
                    <p className="text-[11px] text-[#7C7AAE] mt-0.5">{act.time}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate('profile')}
          title="View Profile"
          className="w-10 h-10 rounded-full bg-gradient-to-br from-[#8B5CF6] to-[#4F46E5] flex items-center justify-center font-bold text-sm text-white cursor-pointer hover:ring-2 hover:ring-cyan-400/60 transition"
        >
          {user.name.charAt(0).toUpperCase()}
        </button>
      </div>
    </header>
  );
};
