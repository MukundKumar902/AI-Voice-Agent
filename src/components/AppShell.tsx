import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-[100dvh] w-full bg-[#0A0822] text-white flex relative overflow-x-hidden lg:overflow-hidden">
      {/* Ambient background radial glows */}
      <div className="pointer-events-none fixed -top-36 -left-36 w-[560px] h-[560px] rounded-full bg-indigo-600/20 blur-[120px]" />
      <div className="pointer-events-none fixed bottom-0 right-0 w-[520px] h-[520px] rounded-full bg-violet-600/18 blur-[120px]" />
      <div className="pointer-events-none fixed -top-40 left-1/2 w-[420px] h-[420px] rounded-full bg-cyan-500/10 blur-[110px]" />

      <Sidebar open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

      <main className="flex-1 min-w-0 flex flex-col px-4 py-4 sm:px-6 sm:py-5 lg:px-8 lg:py-6 gap-4 sm:gap-5 lg:gap-6 relative z-10 overflow-y-auto lg:max-h-screen">
        <div className="w-full max-w-[1680px] mx-auto flex-1 flex flex-col gap-4 sm:gap-5 lg:gap-6">
          <Topbar onMenuClick={() => setMobileMenuOpen(true)} />
          <div className="flex-1 flex flex-col gap-4 sm:gap-5 lg:gap-6">{children}</div>
        </div>
      </main>
    </div>
  );
};
