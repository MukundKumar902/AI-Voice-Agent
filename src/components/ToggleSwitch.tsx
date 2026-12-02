import React from 'react';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ checked, onChange }) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`w-[46px] h-[26px] rounded-full p-0.5 transition-all duration-200 cursor-pointer shrink-0 flex items-center ${
        checked
          ? 'bg-gradient-to-r from-[#8B5CF6] to-[#4F46E5] justify-end'
          : 'bg-[#15123A] border border-[#2D2A6E] justify-start'
      }`}
    >
      <span
        className={`w-5 h-5 rounded-full transition-transform ${
          checked ? 'bg-white shadow-sm' : 'bg-[#B4B2DC]'
        }`}
      />
    </button>
  );
};
