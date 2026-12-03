import React from 'react';

interface RobotAvatarProps {
  variant?: 'nova' | 'cyber' | 'aura' | 'pulse';
  size?: number;
}

export const RobotAvatarIllustration: React.FC<RobotAvatarProps> = ({ variant = 'nova', size = 200 }) => {
  const eyeColor =
    variant === 'cyber'
      ? '#A855F7'
      : variant === 'aura'
      ? '#34D399'
      : variant === 'pulse'
      ? '#FB7185'
      : '#22D3EE';
  const rimGlow =
    variant === 'cyber'
      ? 'rgba(168,85,247,0.42)'
      : variant === 'aura'
      ? 'rgba(52,211,153,0.38)'
      : variant === 'pulse'
      ? 'rgba(251,113,133,0.42)'
      : 'rgba(34,211,238,0.38)';

  return (
    <div
      className="relative flex items-center justify-center select-none transition-all duration-300"
      style={{ width: size, height: size }}
    >
      <div
        className="absolute inset-2 rounded-full blur-2xl transition-all duration-300"
        style={{ background: `radial-gradient(circle, ${rimGlow} 0%, transparent 70%)` }}
      />
      <svg
        width={size}
        height={size}
        viewBox="0 0 240 240"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 transition-all duration-300"
      >
        <rect x="74" y="168" width="92" height="56" rx="28" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" />
        <rect x="102" y="152" width="36" height="24" rx="8" fill="#334155" stroke={eyeColor} strokeWidth="2" />
        <rect x="44" y="84" width="16" height="44" rx="8" fill="#334155" stroke={eyeColor} strokeWidth="2" />
        <rect x="180" y="84" width="16" height="44" rx="8" fill="#334155" stroke={eyeColor} strokeWidth="2" />
        <rect x="56" y="48" width="128" height="108" rx="44" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
        <rect x="70" y="72" width="100" height="66" rx="24" fill="#0B1120" stroke={eyeColor} strokeWidth="2" />
        <circle cx="98" cy="105" r="11" stroke={eyeColor} strokeWidth="4.5" />
        <circle cx="142" cy="105" r="11" stroke={eyeColor} strokeWidth="4.5" />
        <path d="M106 124C114 130 126 130 134 124" stroke={eyeColor} strokeWidth="3" strokeLinecap="round" />
        <rect x="100" y="42" width="40" height="10" rx="5" fill="#94A3B8" stroke={eyeColor} strokeWidth="1.5" />
      </svg>
    </div>
  );
};
