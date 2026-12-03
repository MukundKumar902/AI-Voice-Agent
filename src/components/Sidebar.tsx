import React from 'react';
import {
  BarChart3,
  Bot,
  CalendarCheck,
  ChevronDown,
  History,
  LayoutDashboard,
  Mic,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ScreenId } from '../types';
import { VoiceLogo } from './VoiceLogo';

const NAV_ITEMS: { id: ScreenId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'voice', label: 'Voice Assistant', icon: Mic },
  { id: 'appointments', label: 'Appointments', icon: CalendarCheck },
  { id: 'history', label: 'History', icon: History },
  { id: 'agents', label: 'My AI Agents', icon: Bot },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'quality', label: 'Eval & Improve', icon: ShieldCheck },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface SidebarProps {
  open?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ open = false, onClose }) => {
  const { screen, navigate, user } = useApp();
  const effectiveActive: ScreenId = screen === 'pricing' ? 'profile' : screen;

  const handleNav = (id: ScreenId) => {
    navigate(id);
    onClose?.();
  };

  return (
    <>
      {open && (
        <div
          onClick={onClose}
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 lg:static lg:z-auto w-[260px] shrink-0 bg-[#0C0A26]/95 border-r border-[#2D2A6E] flex flex-col justify-between px-5 py-6 select-none overflow-y-auto transition-transform duration-300 ease-out lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="space-y-6">
          <div className="px-1 flex items-center justify-between gap-2">
            <VoiceLogo onClick={() => handleNav('dashboard')} />
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Navigation"
                className="lg:hidden w-8 h-8 rounded-lg bg-[#15123A] border border-[#2D2A6E] flex items-center justify-center text-[#B4B2DC] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <nav className="space-y-1.5">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = effectiveActive === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNav(id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-[#8B5CF6] to-[#4F46E5] text-white font-semibold glow-purple'
                      : 'text-[#B4B2DC] hover:text-white hover:bg-[#15123A] font-medium'
                  }`}
                >
                  <Icon className={`w-[18px] h-[18px] ${isActive ? 'text-cyan-200' : 'text-[#7C7AAE]'}`} />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-4">
          {user.plan === 'free' && (
            <button
              type="button"
              onClick={() => handleNav('pricing')}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600/20 to-cyan-500/15 border border-violet-500/40 hover:border-cyan-400/70 transition cursor-pointer text-left"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-violet-200">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span>Upgrade to Pro</span>
              </div>
              <span className="text-[11px] font-bold text-cyan-300">₹299</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleNav('profile')}
            className={`w-full flex items-center gap-3 p-3 rounded-2xl bg-[#15123A] border transition cursor-pointer text-left ${
              effectiveActive === 'profile' ? 'border-violet-500' : 'border-[#2D2A6E] hover:border-violet-500/60'
            }`}
          >
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#8B5CF6] to-[#EC4899] flex items-center justify-center font-bold text-sm text-white shrink-0 overflow-hidden">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                user.name.charAt(0).toUpperCase()
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">{user.name}</p>
              <p className={`text-xs ${user.plan === 'pro' ? 'text-cyan-300 font-semibold' : 'text-[#7C7AAE]'}`}>
                {user.plan === 'pro' ? 'Pro Plan ✦' : 'Free Plan'}
              </p>
            </div>
            <ChevronDown className="w-4 h-4 text-[#7C7AAE] shrink-0" />
          </button>
        </div>
      </aside>
    </>
  );
};
