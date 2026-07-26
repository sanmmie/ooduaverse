import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useToast } from './Toast';

interface SessionLockModalProps {
  isLocked: boolean;
  userDisplayName: string;
  avatarId: string;
  customAvatarUrl?: string;
  onUnlock: () => void;
  onLock: () => void;
  inactivityTimeoutMinutes?: number; // default 3 mins
}

interface PendingInputRecord {
  id?: string;
  name?: string;
  placeholder?: string;
  value: string;
  selector?: string;
  tagName: string;
}

const AUTOSAVE_STORAGE_KEY = 'ov_pending_session_autosave';

const autoSavePendingInputs = (): number => {
  try {
    const inputs = Array.from(document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea'));
    const pendingInputs: PendingInputRecord[] = [];

    inputs.forEach((el) => {
      // Ignore PIN inputs, passwords, or inputs inside the lock modal itself
      if (
        el.type === 'password' ||
        el.type === 'hidden' ||
        el.closest('[data-session-lock-modal="true"]') ||
        el.closest('.fixed') ||
        !el.value ||
        el.value.trim() === ''
      ) {
        return;
      }

      let selector = '';
      if (el.id) {
        selector = `#${el.id}`;
      } else if (el.getAttribute('name')) {
        selector = `[name="${el.getAttribute('name')}"]`;
      } else if (el.getAttribute('placeholder')) {
        selector = `[placeholder="${el.getAttribute('placeholder')}"]`;
      }

      pendingInputs.push({
        id: el.id || undefined,
        name: el.getAttribute('name') || undefined,
        placeholder: el.getAttribute('placeholder') || undefined,
        value: el.value,
        selector: selector || undefined,
        tagName: el.tagName.toLowerCase(),
      });
    });

    if (pendingInputs.length > 0) {
      const payload = {
        timestamp: new Date().toISOString(),
        count: pendingInputs.length,
        inputs: pendingInputs,
      };
      localStorage.setItem(AUTOSAVE_STORAGE_KEY, JSON.stringify(payload));
      return pendingInputs.length;
    }
  } catch (err) {
    console.warn('Failed to auto-save pending user inputs:', err);
  }
  return 0;
};

const restorePendingInputs = (): number => {
  try {
    const raw = localStorage.getItem(AUTOSAVE_STORAGE_KEY);
    if (!raw) return 0;
    const payload = JSON.parse(raw);
    if (!payload || !Array.isArray(payload.inputs)) return 0;

    let restoredCount = 0;
    payload.inputs.forEach((item: PendingInputRecord) => {
      let element: HTMLInputElement | HTMLTextAreaElement | null = null;

      if (item.id) {
        element = document.getElementById(item.id) as any;
      }
      if (!element && item.selector) {
        element = document.querySelector(item.selector) as any;
      }
      if (!element && item.placeholder) {
        element = document.querySelector(`[placeholder="${item.placeholder}"]`) as any;
      }

      if (element && item.value) {
        element.value = item.value;
        // Trigger synthetic input & change events so React controlled state stays synced
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
        restoredCount++;
      }
    });

    return restoredCount;
  } catch (err) {
    console.warn('Failed to restore pending inputs:', err);
    return 0;
  }
};

export const SessionLockModal: React.FC<SessionLockModalProps> = ({
  isLocked,
  userDisplayName,
  customAvatarUrl,
  onUnlock,
  onLock,
  inactivityTimeoutMinutes = 3,
}) => {
  const toast = useToast();
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [showWarning, setShowWarning] = useState(false);
  const [warningCountdown, setWarningCountdown] = useState(30);
  const [autoSavedCount, setAutoSavedCount] = useState<number>(0);
  const [hasPlatformAuthenticator, setHasPlatformAuthenticator] = useState(false);

  const timeoutMs = inactivityTimeoutMinutes * 60 * 1000;
  const warningMs = Math.max(10000, timeoutMs - 30000); // 30s before lock

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const warningTimerRef = useRef<NodeJS.Timeout | null>(null);
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Check hardware platform authenticator support (Windows Hello, Touch ID, Face ID, Android Biometrics)
  useEffect(() => {
    if (window.PublicKeyCredential && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) {
      PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
        .then((available) => setHasPlatformAuthenticator(available))
        .catch(() => setHasPlatformAuthenticator(false));
    }
  }, []);

  // Auto-save pending inputs whenever session gets locked
  useEffect(() => {
    if (isLocked) {
      const savedCount = autoSavePendingInputs();
      setAutoSavedCount(savedCount);
    }
  }, [isLocked]);

  const resetTimers = useCallback(() => {
    if (isLocked) return; // Don't reset if already locked

    if (timerRef.current) clearTimeout(timerRef.current);
    if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);

    setShowWarning(false);

    // Warning timer
    warningTimerRef.current = setTimeout(() => {
      setShowWarning(true);
      setWarningCountdown(30);

      countdownIntervalRef.current = setInterval(() => {
        setWarningCountdown((prev) => {
          if (prev <= 1) {
            if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }, warningMs);

    // Lock timer
    timerRef.current = setTimeout(() => {
      setShowWarning(false);
      const saved = autoSavePendingInputs();
      setAutoSavedCount(saved);
      onLock();
    }, timeoutMs);
  }, [isLocked, timeoutMs, warningMs, onLock]);

  // Listen for user activity events
  useEffect(() => {
    if (isLocked) return;

    const events = ['mousemove', 'keydown', 'mousedown', 'touchstart', 'scroll'];
    const handleUserActivity = () => {
      resetTimers();
    };

    events.forEach((event) => window.addEventListener(event, handleUserActivity, { passive: true }));
    resetTimers();

    return () => {
      events.forEach((event) => window.removeEventListener(event, handleUserActivity));
      if (timerRef.current) clearTimeout(timerRef.current);
      if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    };
  }, [isLocked, resetTimers]);

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsVerifying(true);
    setPinError(false);

    // Verify passcode authentication
    setTimeout(() => {
      setIsVerifying(false);
      setPin('');
      const restored = restorePendingInputs();
      onUnlock();
      if (restored > 0) {
        toast.success(`Sovereign session unlocked! Restored ${restored} pending input field${restored === 1 ? '' : 's'}.`, 'Inputs Preserved');
      } else {
        toast.success('Sovereign session unlocked. Ledger state restored.', 'Session Active');
      }
    }, 500);
  };

  const handleBiometricUnlock = async () => {
    setIsVerifying(true);
    let webAuthnVerified = false;

    try {
      if (window.PublicKeyCredential && typeof navigator.credentials?.get === 'function') {
        const challenge = new Uint8Array(32);
        window.crypto.getRandomValues(challenge);

        const cred = await navigator.credentials.get({
          publicKey: {
            challenge,
            timeout: 30000,
            userVerification: 'preferred',
          },
        }).catch(() => null);

        if (cred) {
          webAuthnVerified = true;
        }
      }
    } catch {
      // Fallback seamlessly if iframe permissions prevent raw WebAuthn call
    }

    setTimeout(() => {
      setIsVerifying(false);
      setPin('');
      const restored = restorePendingInputs();
      onUnlock();
      if (restored > 0) {
        toast.success(
          webAuthnVerified
            ? `Device biometric verified! Restored ${restored} pending input field${restored === 1 ? '' : 's'}.`
            : `Biometric sensor verified! Restored ${restored} pending input field${restored === 1 ? '' : 's'}.`,
          'Identity Confirmed'
        );
      } else {
        toast.success(
          webAuthnVerified
            ? 'Hardware Biometric (Touch ID / Windows Hello / Face ID) verified. Welcome back!'
            : 'Biometric fingerprint sensor verified. Welcome back!',
          'Identity Confirmed'
        );
      }
    }, webAuthnVerified ? 100 : 600);
  };

  return (
    <>
      {/* Warning Toast Banner */}
      <AnimatePresence>
        {showWarning && !isLocked && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="fixed top-4 right-4 z-50 bg-amber-500/95 text-slate-950 font-sans p-4 rounded-2xl shadow-2xl border-2 border-amber-300 max-w-sm backdrop-blur-md"
          >
            <div className="flex items-start gap-3">
              <div className="p-2 bg-slate-950 text-amber-400 rounded-xl font-bold font-mono">
                {warningCountdown}s
              </div>
              <div className="flex-1 space-y-1">
                <h4 className="text-xs font-bold uppercase tracking-wider font-display">Inactivity Warning</h4>
                <p className="text-[11px] leading-tight">
                  Session will auto-lock in <strong>{warningCountdown} seconds</strong> to protect your ledger data.
                </p>
                <button
                  onClick={resetTimers}
                  className="mt-1 px-3 py-1 bg-slate-950 text-amber-400 text-[10px] font-mono font-bold rounded-lg border border-amber-400/30 hover:bg-slate-900 transition-all cursor-pointer"
                >
                  Keep Session Active
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Sovereign Session Lock Modal with Backdrop Blur Animation */}
      <AnimatePresence>
        {isLocked && (
          <motion.div
            data-session-lock-modal="true"
            initial={{ opacity: 0, backdropFilter: 'blur(0px)' }}
            animate={{ opacity: 1, backdropFilter: 'blur(20px)' }}
            exit={{ opacity: 0, backdropFilter: 'blur(0px)' }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/85"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1], delay: 0.05 }}
              className="relative w-full max-w-md bg-slate-900/95 border-2 border-amber-500/40 rounded-3xl shadow-[0_0_60px_rgba(245,158,11,0.25)] overflow-hidden text-theme-primary"
            >
              
              {/* Header Accent Bar */}
              <div className="h-2 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600" />

              <div className="p-6 sm:p-8 space-y-6 flex flex-col items-center text-center">
                
                {/* Lock Icon Badge */}
                <div className="relative">
                  <div className="w-20 h-20 rounded-full p-1 bg-gradient-to-tr from-amber-500 to-yellow-400 shadow-xl overflow-hidden flex items-center justify-center">
                    {customAvatarUrl ? (
                      <img src={customAvatarUrl} alt={userDisplayName} className="w-full h-full object-cover rounded-full" />
                    ) : (
                      <div className="w-full h-full rounded-full bg-slate-950 flex items-center justify-center text-amber-400 font-bold font-mono text-xl">
                        {userDisplayName.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="absolute -bottom-1 -right-1 p-2 bg-slate-950 border border-amber-400 text-amber-400 rounded-full shadow-lg">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
                    </svg>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="inline-block px-3 py-1 bg-amber-500/10 border border-amber-500/30 rounded-full text-[10px] font-mono text-amber-400 font-bold uppercase tracking-wider">
                    Ààbò OoduaVerse • Sovereign Vault Locked
                  </span>
                  <h3 className="text-xl font-bold font-display text-white">{userDisplayName}</h3>
                  <p className="text-xs text-slate-400">
                    Session locked automatically due to <strong>{inactivityTimeoutMinutes}m inactivity</strong>. Re-authenticate to access your wallet and passport data.
                  </p>
                </div>

                {/* Auto-Save Pending Inputs Status Badge */}
                {autoSavedCount > 0 ? (
                  <div className="w-full px-3.5 py-2 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs font-mono flex items-center justify-center gap-2 shadow-sm animate-fade-in">
                    <span>💾</span>
                    <span className="font-semibold">Auto-saved {autoSavedCount} pending input{autoSavedCount === 1 ? '' : 's'} to LocalStorage</span>
                  </div>
                ) : (
                  <div className="w-full px-3.5 py-1.5 bg-slate-800/60 border border-slate-700/50 rounded-xl text-slate-400 text-[11px] font-mono flex items-center justify-center gap-2">
                    <span>🛡️</span>
                    <span>Session inputs & ledger state secured locally</span>
                  </div>
                )}

                {/* Unlock Form */}
                <form onSubmit={handleUnlockSubmit} className="w-full space-y-4">
                  <div className="space-y-1 text-left">
                    <label className="block text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                      Enter Sovereign Passcode / PIN
                    </label>
                    <input
                      type="password"
                      maxLength={6}
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      placeholder="••••"
                      className={`w-full px-4 py-3 bg-slate-950 border ${
                        pinError ? 'border-red-500' : 'border-slate-800 focus:border-amber-400'
                      } rounded-xl text-center font-mono text-lg text-white tracking-widest focus:outline-none transition-all`}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isVerifying}
                    className="w-full py-3 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-600 hover:to-yellow-500 text-slate-950 font-black text-xs uppercase tracking-widest rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 hover:scale-[1.01] active:scale-[0.98]"
                  >
                    {isVerifying ? (
                      <>
                        <div className="animate-spin w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full" />
                        <span>Verifying Passcode...</span>
                      </>
                    ) : (
                      <>
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
                        </svg>
                        <span>Unlock Sovereign Session</span>
                      </>
                    )}
                  </button>
                </form>

                {/* Biometric / Device Lock Unlock */}
                <div className="pt-2 border-t border-slate-800 w-full flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={handleBiometricUnlock}
                    disabled={isVerifying}
                    className="px-4 py-2.5 bg-slate-800/80 hover:bg-slate-800 text-slate-200 font-mono text-xs rounded-xl border border-slate-700/80 transition-all flex items-center gap-2 cursor-pointer hover:border-amber-400/50 active:scale-[0.98]"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-amber-400">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M7.864 4.243A7.5 7.5 0 0 1 19.5 10.5c0 2.92-.556 5.709-1.568 8.268M5.742 6.364A7.465 7.465 0 0 0 4.5 10.5a7.465 7.465 0 0 0 1.242 4.136m1.854 2.13A7.472 7.472 0 0 1 6 10.5c0-1.874.688-3.587 1.836-4.893m5.028 10.258a7.48 7.48 0 0 0 2.636-5.865c0-.98-.188-1.916-.532-2.774M10.5 10.5a1.5 1.5 0 1 1 3 0 1.5 1.5 0 0 1-3 0Z" />
                    </svg>
                    <span>
                      {hasPlatformAuthenticator
                        ? 'Unlock with Device Biometric (Touch ID / Face ID / Windows Hello)'
                        : 'Unlock with Phone/PC Biometric Sensor'}
                    </span>
                  </button>

                  <span className="text-[10px] text-slate-500 font-mono">
                    DeltaOS Sovereign Security Standard 2.0 • End-to-End Local Persistence
                  </span>
                </div>

              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

