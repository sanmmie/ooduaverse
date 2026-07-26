import React from 'react';

export type ReadReceiptStatus = 'sent' | 'delivered' | 'read';

interface ReadReceiptIconProps {
  status?: ReadReceiptStatus;
  isRead?: boolean;
  className?: string;
  showTooltip?: boolean;
}

export const ReadReceiptIcon: React.FC<ReadReceiptIconProps> = ({
  status,
  isRead,
  className = '',
  showTooltip = true,
}) => {
  // Determine final status
  const effectiveStatus: ReadReceiptStatus =
    status || (isRead ? 'read' : 'delivered');

  const tooltipText =
    effectiveStatus === 'read'
      ? 'Read by recipient'
      : effectiveStatus === 'delivered'
      ? 'Delivered to citizen'
      : 'Sent to network';

  if (effectiveStatus === 'sent') {
    return (
      <span
        className={`inline-flex items-center text-[11px] text-slate-500 font-mono font-bold select-none ${className}`}
        title={showTooltip ? tooltipText : undefined}
      >
        <svg
          className="w-3.5 h-3.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
        </svg>
      </span>
    );
  }

  if (effectiveStatus === 'delivered') {
    return (
      <span
        className={`inline-flex items-center text-[11px] text-slate-400 font-mono font-bold select-none ${className}`}
        title={showTooltip ? tooltipText : undefined}
      >
        <svg
          className="w-4 h-3.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M2 13l4.5 4.5L15 8" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 13l4.5 4.5L21 8" />
        </svg>
      </span>
    );
  }

  // Read status: Double check with vibrant emerald/blue glow
  return (
    <span
      className={`inline-flex items-center text-[11px] text-emerald-400 font-mono font-extrabold select-none ${className}`}
      title={showTooltip ? tooltipText : undefined}
    >
      <svg
        className="w-4 h-3.5 drop-shadow-[0_0_6px_rgba(52,211,153,0.8)]"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M2 13l4.5 4.5L15 8" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 13l4.5 4.5L21 8" />
      </svg>
    </span>
  );
};
