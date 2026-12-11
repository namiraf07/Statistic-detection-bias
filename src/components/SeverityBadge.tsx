import React from 'react';
import { Severity } from '../types';

interface SeverityBadgeProps {
  severity: Severity;
  label?: string;
}

export const SeverityBadge: React.FC<SeverityBadgeProps> = ({ severity, label }) => {
  const config: Record<Severity, { bg: string; text: string; icon: string }> = {
    Critical: {
      bg: 'bg-critical-container',
      text: 'text-on-critical-container',
      icon: 'error',
    },
    High: {
      bg: 'bg-high-container',
      text: 'text-on-high-container',
      icon: 'warning',
    },
    Medium: {
      bg: 'bg-medium-container',
      text: 'text-on-medium-container',
      icon: 'info',
    },
    Low: {
      bg: 'bg-low-container',
      text: 'text-on-low-container',
      icon: 'visibility_off',
    },
    Pass: {
      bg: 'bg-pass-container',
      text: 'text-on-pass-container',
      icon: 'check_circle',
    },
  };

  const c = config[severity];

  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label text-label-sm shrink-0 whitespace-nowrap ${c.bg} ${c.text}`}
    >
      <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
        {c.icon}
      </span>
      <span>{label ?? severity}</span>
    </span>
  );
};
