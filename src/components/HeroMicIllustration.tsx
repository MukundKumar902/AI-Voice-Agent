import React from 'react';

export const HeroMicIllustration: React.FC = () => {
  return (
    <div className="relative flex items-center justify-center w-[220px] h-[185px] sm:w-[320px] sm:h-[270px] select-none">
      <div className="absolute inset-4 rounded-full bg-[radial-gradient(circle,rgba(79,70,229,0.45)_0%,rgba(139,92,246,0.18)_50%,transparent_72%)] blur-xl" />
      <svg
        width="320"
        height="270"
        viewBox="0 0 360 320"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full relative z-10 drop-shadow-[0_0_28px_rgba(34,211,238,0.28)]"
      >
        <ellipse cx="180" cy="272" rx="115" ry="24" fill="#15123A" fillOpacity="0.85" stroke="#22D3EE" strokeWidth="2" />
        <ellipse cx="180" cy="264" rx="82" ry="16" fill="#1E1B4B" fillOpacity="0.92" stroke="#8B5CF6" strokeWidth="2" />
        <rect x="171" y="205" width="18" height="54" rx="6" fill="#4F46E5" stroke="#22D3EE" strokeWidth="1.5" />
        <path
          d="M126 146C126 178 150 205 180 205C210 205 234 178 234 146"
          stroke="#8B5CF6"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <rect x="142" y="42" width="76" height="142" rx="38" fill="#15123A" stroke="#22D3EE" strokeWidth="2.5" />
        <rect x="148" y="48" width="64" height="72" rx="32" fill="#231E5C" />
        <line x1="154" y1="68" x2="206" y2="68" stroke="#8B5CF6" strokeWidth="2" strokeOpacity="0.65" />
        <line x1="150" y1="84" x2="210" y2="84" stroke="#8B5CF6" strokeWidth="2" strokeOpacity="0.65" />
        <line x1="150" y1="100" x2="210" y2="100" stroke="#8B5CF6" strokeWidth="2" strokeOpacity="0.65" />
        <circle cx="180" cy="148" r="10" fill="#8B5CF6" stroke="#22D3EE" strokeWidth="2" />

        {/* Left animated soundwave bars */}
        <rect x="30" y="140" width="4" height="40" rx="2" fill="#22D3EE" fillOpacity="0.75" className="eq-bar" />
        <rect x="44" y="118" width="4" height="84" rx="2" fill="#8B5CF6" fillOpacity="0.9" className="eq-bar" style={{ animationDelay: '0.15s' }} />
        <rect x="58" y="130" width="4" height="60" rx="2" fill="#4F46E5" fillOpacity="0.85" className="eq-bar" style={{ animationDelay: '0.3s' }} />

        {/* Right animated soundwave bars */}
        <rect x="298" y="130" width="4" height="60" rx="2" fill="#4F46E5" fillOpacity="0.85" className="eq-bar" style={{ animationDelay: '0.2s' }} />
        <rect x="312" y="118" width="4" height="84" rx="2" fill="#8B5CF6" fillOpacity="0.9" className="eq-bar" style={{ animationDelay: '0.35s' }} />
        <rect x="326" y="140" width="4" height="40" rx="2" fill="#22D3EE" fillOpacity="0.75" className="eq-bar" style={{ animationDelay: '0.1s' }} />
      </svg>
    </div>
  );
};
