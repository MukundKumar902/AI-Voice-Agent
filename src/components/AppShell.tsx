import React from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="min-h-screen w-full bg-[#0A0822] text-white flex relative overflow-hidden">
      {/* Ambient background radial glows */}
      <div className="pointer-events-none fixed -top-36 -left-36 w-[560px] h-[560px] rounded-full bg-indigo-600/20 blur-[120px]" />
      <div className="pointer-events-none fixed bottom-0 right-0 w-[520px] h-[520px] rounded-full bg-violet-600/18 blur-[120px]" />
      <div className="pointer-events-none fixed -top-40 left-1/2 w-[420px] h-[420px] rounded-full bg-cyan-500/10 blur-[110px]" />

      <Sidebar />

      <main className="flex-1 min-w-0 flex flex-col px-8 py-6 gap-6 relative z-10 overflow-y-auto max-h-screen">
        <Topbar />
        <div className="flex-1 flex flex-col gap-6">{children}</div>
      </main>
    </div>
  );
};
