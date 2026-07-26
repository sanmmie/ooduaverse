import React, { useState } from 'react';
import { googleSignIn, facebookSignIn } from '../services/gmailService';
import { useToast } from './Toast';
import { motion } from 'motion/react';

interface GlobalAuthOnboardingProps {
  onSuccess?: () => void;
}

export const GlobalAuthOnboarding: React.FC<GlobalAuthOnboardingProps> = ({ onSuccess }) => {
  const toast = useToast();
  const [loadingProvider, setLoadingProvider] = useState<'google' | 'facebook' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSignIn = async (provider: 'google' | 'facebook') => {
    setLoadingProvider(provider);
    setErrorMessage(null);
    const providerName = provider === 'google' ? 'Google' : 'Facebook';

    toast.info(`Opening ${providerName} Authentication popup...`, `${providerName} Sign-In`);

    try {
      let result = null;
      if (provider === 'google') {
        result = await googleSignIn();
      } else if (provider === 'facebook') {
        result = await facebookSignIn();
      }

      if (result && result.user) {
        toast.success(
          `Welcome to OoduaVerse, ${result.user.displayName || 'Sovereign Citizen'}!`,
          "Authentication Successful"
        );
        if (onSuccess) onSuccess();
      }
    } catch (err: any) {
      console.warn(`${providerName} auth error:`, err);
      const msg = err?.message || `Failed to authenticate with ${providerName}. Please try again.`;
      
      // Clean error messaging for popup blocked or closed
      if (err?.code === 'auth/popup-closed-by-user') {
        setErrorMessage(`Sign-in popup was closed before completing. Click again to retry.`);
      } else if (err?.code === 'auth/popup-blocked') {
        setErrorMessage(`Browser popup was blocked. Please allow popups for this app and try again.`);
      } else {
        setErrorMessage(msg);
      }
      
      toast.error(`Authentication with ${providerName} was not completed.`, "Sign-In Required");
    } finally {
      setLoadingProvider(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/90 backdrop-blur-xl animate-fade-in overflow-y-auto">
      {/* Ambient background blur elements */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-md bg-slate-900 border border-amber-500/30 rounded-2xl p-6 sm:p-8 shadow-2xl text-slate-100 overflow-hidden"
      >
        {/* Subtle top ornament line */}
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600" />

        {/* Header Icon */}
        <div className="text-center space-y-3 mb-6">
          <div className="relative inline-block">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-inner">
              <span className="text-3xl">🇳🇬</span>
            </div>
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-slate-900 flex items-center justify-center text-[10px] text-slate-950 font-bold">
              ✓
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black font-display text-white tracking-wide">
            OoduaVerse
          </h1>
          <p className="text-xs text-amber-400 font-mono font-bold uppercase tracking-wider">
            Sovereign Identity Gateway
          </p>
          <p className="text-xs text-slate-300 leading-relaxed max-w-sm mx-auto">
            Welcome! To access the OoduaVerse cultural ecosystem, please sign in or register with your Google or Facebook account.
          </p>
        </div>

        {/* Error Alert Box if any */}
        {errorMessage && (
          <div className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-medium leading-relaxed flex items-start gap-2">
            <span className="shrink-0 text-base">⚠️</span>
            <div className="flex-1">
              <span className="font-bold block">Authentication Notice</span>
              <span>{errorMessage}</span>
            </div>
          </div>
        )}

        {/* Auth Provider Action Buttons */}
        <div className="space-y-3.5 mb-6">
          {/* Google Sign In Button */}
          <button
            id="btn-google-global-auth"
            onClick={() => handleSignIn('google')}
            disabled={loadingProvider !== null}
            className="w-full py-3.5 px-4 bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-3 cursor-pointer shadow-lg hover:shadow-xl hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
          >
            {loadingProvider === 'google' ? (
              <div className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4 text-slate-900" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>Connecting to Google...</span>
              </div>
            ) : (
              <>
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>Continue with Google</span>
              </>
            )}
          </button>

          {/* Facebook Sign In Button */}
          <button
            id="btn-facebook-global-auth"
            onClick={() => handleSignIn('facebook')}
            disabled={loadingProvider !== null}
            className="w-full py-3.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-3 cursor-pointer shadow-lg hover:shadow-xl hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
          >
            {loadingProvider === 'facebook' ? (
              <div className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>Connecting to Facebook...</span>
              </div>
            ) : (
              <>
                <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
                <span>Continue with Facebook</span>
              </>
            )}
          </button>
        </div>

        {/* Feature Security Footer */}
        <div className="pt-4 border-t border-slate-800 text-center space-y-2">
          <p className="text-[10px] text-slate-400 font-mono">
            🛡️ Authentic Firebase Authentication & Ledger Binding
          </p>
          <p className="text-[10px] text-amber-400/80 italic">
            "Sovereignty begins with authentic identity."
          </p>
        </div>
      </motion.div>
    </div>
  );
};
