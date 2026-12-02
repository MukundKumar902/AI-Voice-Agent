import React from 'react';

interface VoiceLogoProps {
  onClick?: () => void;
  size?: 'sm' | 'md';
}

export const VoiceLogo: React.FC<VoiceLogoProps> = ({ onClick, size = 'md' }) => {
  const iconSize = size === 'sm' ? 28 : 34;
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-3 text-left focus:outline-none cursor-pointer group"
    >
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 transition-transform duration-200 group-hover:scale-105"
      >
        <rect x="2" y="13" width="3.5" height="10" rx="1.75" fill="#22D3EE" />
        <rect x="8.5" y="7" width="3.5" height="22" rx="1.75" fill="#6366F1" />
        <rect x="15" y="3" width="4" height="30" rx="2" fill="#8B5CF6" />
        <rect x="22" y="8" width="3.5" height="20" rx="1.75" fill="#A855F7" />
        <rect x="28.5" y="12" width="3.5" height="12" rx="1.75" fill="#EC4899" />
      </svg>
      <span className={`${size === 'sm' ? 'text-xl' : 'text-[23px]'} font-extrabold tracking-tight text-white`}>
        Voice<span className="text-cyan-400">.ai</span>
      </span>
    </button>
  );
};
