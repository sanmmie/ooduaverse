import React from 'react';
import { motion } from 'motion/react';

interface TypingIndicatorProps {
  userName?: string;
  variant?: 'bubble' | 'inline' | 'header';
  className?: string;
}

export const TypingIndicator: React.FC<TypingIndicatorProps> = ({
  userName = 'User',
  variant = 'bubble',
  className = '',
}) => {
  if (variant === 'header') {
    return (
      <div className={`flex items-center gap-1.5 text-[10px] text-amber-400 font-mono font-medium animate-pulse ${className}`}>
        <span>{userName} is typing</span>
        <span className="flex items-center gap-0.5">
          <span className="w-1 h-1 rounded-full bg-amber-400 animate-bounce [animation-delay:-0.3s]" />
          <span className="w-1 h-1 rounded-full bg-amber-400 animate-bounce [animation-delay:-0.15s]" />
          <span className="w-1 h-1 rounded-full bg-amber-400 animate-bounce" />
        </span>
      </div>
    );
  }

  if (variant === 'inline') {
    return (
      <span className={`inline-flex items-center gap-1 text-[10px] text-amber-400 font-mono italic ${className}`}>
        <span>typing</span>
        <span className="flex items-center gap-0.5">
          <span className="w-1 h-1 rounded-full bg-amber-400 animate-bounce [animation-delay:-0.3s]" />
          <span className="w-1 h-1 rounded-full bg-amber-400 animate-bounce [animation-delay:-0.15s]" />
          <span className="w-1 h-1 rounded-full bg-amber-400 animate-bounce" />
        </span>
      </span>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 6, scale: 0.95 }}
      transition={{ duration: 0.2 }}
      className={`flex items-center gap-2.5 text-xs text-amber-300 font-mono bg-slate-900 border border-slate-800 rounded-2xl rounded-bl-none px-3.5 py-2 w-fit shadow-lg ${className}`}
    >
      <span className="font-semibold text-slate-200">{userName} is typing</span>
      <span className="flex items-center gap-1 py-0.5">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-bounce [animation-delay:-0.3s]" />
        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-bounce [animation-delay:-0.15s]" />
        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-bounce" />
      </span>
    </motion.div>
  );
};
