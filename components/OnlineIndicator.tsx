import React from 'react';

interface OnlineIndicatorProps {
  isOnline?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  labelText?: string;
  className?: string;
}

export const OnlineIndicator: React.FC<OnlineIndicatorProps> = ({
  isOnline = true,
  size = 'md',
  showLabel = false,
  labelText,
  className = '',
}) => {
  const dotDimensions =
    size === 'xs'
      ? 'w-2 h-2'
      : size === 'sm'
      ? 'w-2.5 h-2.5'
      : size === 'lg'
      ? 'w-4 h-4'
      : 'w-3 h-3';

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <span className="relative flex items-center justify-center shrink-0">
        <span
          className={`${dotDimensions} rounded-full ${
            isOnline
              ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]'
              : 'bg-slate-500/80'
          }`}
        />
        {isOnline && (
          <span
            className={`absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-75 ${dotDimensions}`}
          />
        )}
      </span>

      {showLabel && (
        <span
          className={`text-[10px] font-mono font-semibold leading-none px-1.5 py-0.5 rounded-full flex items-center gap-1 ${
            isOnline
              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
              : 'bg-slate-800/80 text-slate-400 border border-slate-700/50'
          }`}
        >
          {labelText || (isOnline ? 'Online' : 'Offline')}
        </span>
      )}
    </div>
  );
};

export const AvatarWithOnlineStatus: React.FC<{
  children: React.ReactNode;
  isOnline?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}> = ({ children, isOnline = true, size = 'md', className = '' }) => {
  const dotSize =
    size === 'xs'
      ? 'w-2.5 h-2.5'
      : size === 'sm'
      ? 'w-3 h-3'
      : size === 'lg'
      ? 'w-4 h-4'
      : 'w-3.5 h-3.5';

  return (
    <div className={`relative inline-block shrink-0 ${className}`}>
      {children}
      <span
        className={`absolute -bottom-0.5 -right-0.5 ${dotSize} rounded-full border-2 border-slate-950 z-10 flex items-center justify-center ${
          isOnline
            ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.9)]'
            : 'bg-slate-500'
        }`}
        title={isOnline ? 'Currently Online' : 'Offline'}
      >
        {isOnline && (
          <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-75" />
        )}
      </span>
    </div>
  );
};
