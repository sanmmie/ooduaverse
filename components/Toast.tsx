import React, { createContext, useContext, useState, useCallback } from 'react';

export type ToastType = 'success' | 'info' | 'warning' | 'error' | 'blessing';

export interface ToastMessage {
  id: string;
  message: string;
  title?: string;
  type: ToastType;
  duration?: number;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType, title?: string, duration?: number) => void;
  success: (message: string, title?: string, duration?: number) => void;
  error: (message: string, title?: string, duration?: number) => void;
  info: (message: string, title?: string, duration?: number) => void;
  warning: (message: string, title?: string, duration?: number) => void;
  blessing: (message: string, title?: string, duration?: number) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info', title?: string, duration = 4000) => {
      const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const newToast: ToastMessage = { id, message, type, title, duration };

      setToasts((prev) => [...prev, newToast]);

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  const success = useCallback((msg: string, title?: string, dur?: number) => showToast(msg, 'success', title || 'Àṣeyọrí (Success)', dur), [showToast]);
  const error = useCallback((msg: string, title?: string, dur?: number) => showToast(msg, 'error', title || 'Àṣìṣe (Error)', dur), [showToast]);
  const info = useCallback((msg: string, title?: string, dur?: number) => showToast(msg, 'info', title || 'Ìfitónilétí (Information)', dur), [showToast]);
  const warning = useCallback((msg: string, title?: string, dur?: number) => showToast(msg, 'warning', title || 'Ìkìlọ̀ (Warning)', dur), [showToast]);
  const blessing = useCallback((msg: string, title?: string, dur?: number) => showToast(msg, 'blessing', title || 'Àṣẹ / Blessing', dur), [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, success, error, info, warning, blessing, removeToast }}>
      {children}
      
      {/* Toast Container Overlay */}
      <div 
        id="toast-notification-container"
        className="fixed bottom-0 right-0 z-50 p-4 md:p-6 w-full md:max-w-md flex flex-col gap-3 pointer-events-none overflow-hidden"
      >
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} onDismiss={removeToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
};

const ToastCard: React.FC<{ toast: ToastMessage; onDismiss: (id: string) => void }> = ({ toast, onDismiss }) => {
  const [isExiting, setIsExiting] = useState(false);

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(() => {
      onDismiss(toast.id);
    }, 300);
  };

  const getToastStyles = (type: ToastType) => {
    switch (type) {
      case 'success':
        return {
          card: 'bg-slate-900 border-emerald-500/40 text-white shadow-emerald-500/5',
          accentBar: 'bg-emerald-500',
          iconContainer: 'bg-emerald-500/10 text-emerald-400',
          title: 'text-emerald-400',
        };
      case 'error':
        return {
          card: 'bg-slate-900 border-red-500/40 text-white shadow-red-500/5',
          accentBar: 'bg-red-500',
          iconContainer: 'bg-red-500/10 text-red-400',
          title: 'text-red-400',
        };
      case 'warning':
        return {
          card: 'bg-slate-900 border-amber-500/40 text-white shadow-amber-500/5',
          accentBar: 'bg-amber-500',
          iconContainer: 'bg-amber-500/10 text-amber-400',
          title: 'text-amber-400',
        };
      case 'blessing':
        return {
          card: 'bg-slate-900 border-yellow-500/50 text-white shadow-yellow-500/10',
          accentBar: 'bg-yellow-500',
          iconContainer: 'bg-yellow-500/20 text-yellow-400 animate-pulse',
          title: 'text-yellow-400 font-display tracking-wide',
        };
      case 'info':
      default:
        return {
          card: 'bg-slate-900 border-sky-500/40 text-white shadow-sky-500/5',
          accentBar: 'bg-sky-500',
          iconContainer: 'bg-sky-500/10 text-sky-400',
          title: 'text-sky-400',
        };
    }
  };

  const styles = getToastStyles(toast.type);

  // Dynamic Icon Renderer
  const renderIcon = (type: ToastType) => {
    switch (type) {
      case 'success':
        return (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        );
      case 'error':
        return (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        );
      case 'warning':
        return (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        );
      case 'blessing':
        return (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-11.314l.707.707m11.314 11.314l.707.707M12 17a5 5 0 100-10 5 5 0 000 10z" />
          </svg>
        );
      case 'info':
      default:
        return (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
    }
  };

  return (
    <div
      className={`group relative pointer-events-auto flex items-stretch rounded-xl border p-4 shadow-xl transition-all duration-300 ${
        styles.card
      } ${
        isExiting 
          ? 'animate-[fadeOut_0.25s_ease-out_forwards] translate-y-2 opacity-0' 
          : 'animate-[slideIn_0.35s_cubic-bezier(0.16,1,0.3,1)_forwards]'
      }`}
      style={{ willChange: 'transform, opacity' }}
    >
      {/* Absolute colored accent bar left side */}
      <div className={`absolute top-0 left-0 bottom-0 w-1.5 rounded-l-xl ${styles.accentBar}`}></div>

      <div className="flex gap-3 items-start pl-1.5 pr-6 w-full">
        {/* Dynamic Icon */}
        <div className={`p-2 rounded-lg shrink-0 flex items-center justify-center ${styles.iconContainer}`}>
          {renderIcon(toast.type)}
        </div>

        {/* Content */}
        <div className="flex-1 space-y-1 py-0.5">
          {toast.title && (
            <h4 className={`text-sm font-bold leading-none ${styles.title}`}>
              {toast.title}
            </h4>
          )}
          <p className="text-xs text-slate-300 leading-relaxed font-medium">
            {toast.message}
          </p>
        </div>
      </div>

      {/* Dismiss Button */}
      <button
        onClick={handleClose}
        className="absolute top-3 right-3 text-slate-500 hover:text-white hover:bg-slate-800/80 p-1 rounded-lg transition-colors duration-200 cursor-pointer"
        aria-label="Dismiss Toast"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
};
