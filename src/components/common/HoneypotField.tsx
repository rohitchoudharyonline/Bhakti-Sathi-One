import React from 'react';

interface HoneypotFieldProps {
  value: string;
  onChange: (value: string) => void;
  id?: string;
}

/**
 * Invisible CSS honeypot field to catch automated form spam bots.
 * Uses off-screen positioning (not display:none), aria-hidden, tabIndex=-1,
 * and autoComplete="off" so it stays completely invisible to real users and assistive tech.
 */
export const HoneypotField: React.FC<HoneypotFieldProps> = ({
  value,
  onChange,
  id = 'company-website-field',
}) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none overflow-hidden w-px h-px absolute -left-[9999px] top-auto opacity-0"
    >
      <label htmlFor={id}>Company Website</label>
      <input
        id={id}
        name="company_website"
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />
    </div>
  );
};
