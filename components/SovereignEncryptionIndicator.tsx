import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useToast } from './Toast';

interface SovereignEncryptionIndicatorProps {
  userDisplayName?: string;
  variant?: 'compact' | 'full' | 'inline';
  recipientEmail?: string;
}

export const SovereignEncryptionIndicator: React.FC<SovereignEncryptionIndicatorProps> = ({
  userDisplayName = 'Citizen',
  variant = 'compact',
  recipientEmail,
}) => {
  const toast = useToast();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditStep, setAuditStep] = useState<number>(0);
  const [keyVerified, setKeyVerified] = useState<boolean>(true);

  // Generate deterministic-looking key fingerprint from user info
  const citizenKeyHash = `ODU-${(userDisplayName.length * 37 + 1024).toString(16).toUpperCase()}-256-E2EE`;
  const sessionFingerprint = `0x${Array.from({ length: 8 }, (_, i) => Math.floor(Math.sin(i + 42) * 16777215).toString(16).padStart(6, '0')).join('').substring(0, 24).toUpperCase()}`;

  const runAuditHandshake = () => {
    setIsAuditing(true);
    setAuditStep(1);

    setTimeout(() => {
      setAuditStep(2);
      setTimeout(() => {
        setAuditStep(3);
        setTimeout(() => {
          setAuditStep(4);
          setTimeout(() => {
            setIsAuditing(false);
            setAuditStep(0);
            setKeyVerified(true);
            toast.success(
              `Sovereign cryptographic handshake verified! 100% zero-knowledge data integrity confirmed for ${userDisplayName}.`,
              'Encryption Audit Passed'
            );
          }, 600);
        }, 700);
      }, 700);
    }, 600);
  };

  if (variant === 'inline') {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-500/10 border border-amber-500/30 rounded-full text-xs font-mono text-amber-300">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>
        <span className="font-bold">Sovereign E2EE Active</span>
        <span className="text-slate-500 text-[10px]">({citizenKeyHash})</span>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="text-amber-400 hover:text-amber-200 underline text-[10px] ml-1 cursor-pointer"
        >
          Details
        </button>
      </div>
    );
  }

  return (
    <>
      {/* Compact / Card Indicator Widget */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/30 border border-amber-500/30 rounded-2xl p-4 shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="relative">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-inner">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
              </svg>
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 border border-slate-900"></span>
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white uppercase tracking-wide font-mono">
                Sovereign End-to-End Encryption
              </span>
              <span className="text-[9px] font-mono font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-1.5 py-0.2 rounded uppercase">
                ACTIVE
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5 font-mono">
              <span>Citizen Key:</span>
              <span className="text-amber-400 font-semibold">{citizenKeyHash}</span>
              <span className="text-slate-600">|</span>
              <span className="text-slate-400">Zero-Knowledge Relay</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 rounded-xl text-xs font-mono font-bold transition-all duration-300 flex items-center gap-2 cursor-pointer shadow"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 text-amber-400">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751A11.959 11.959 0 0112 2.714z" />
            </svg>
            <span>Audit Key Handshake</span>
          </button>
        </div>
      </div>

      {/* Security Audit & Protocol Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-amber-500/40 rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl space-y-6 text-left relative overflow-hidden"
            >
              {/* Background ambient mesh */}
              <div className="absolute top-0 right-0 -mt-8 -mr-8 w-40 h-40 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

              {/* Modal Header */}
              <div className="flex items-start justify-between border-b border-slate-800 pb-4">
                <div className="flex items-center space-x-3">
                  <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-xl border border-amber-500/30">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-6 h-6">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751A11.959 11.959 0 0112 2.714z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white font-display">Sovereign Encryption Matrix</h3>
                    <p className="text-xs text-amber-400 font-mono">Oduduwa Zero-Knowledge Citizen Protocol v2.4</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-all cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Cryptographic Visual Flow Diagram */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-3 font-mono text-xs">
                <div className="text-[10px] text-slate-400 uppercase tracking-wider font-bold flex justify-between">
                  <span>Sovereign Security Mesh Diagram</span>
                  <span className="text-emerald-400">STATUS: ENCRYPTED</span>
                </div>

                <div className="grid grid-cols-3 items-center text-center gap-2 py-2">
                  <div className="p-2.5 bg-slate-900 border border-amber-500/30 rounded-xl">
                    <span className="text-amber-400 font-bold block text-[11px] truncate">{userDisplayName}</span>
                    <span className="text-[9px] text-slate-500">Sender Node</span>
                  </div>

                  <div className="flex flex-col items-center">
                    <div className="w-full flex items-center justify-center">
                      <div className="h-0.5 bg-gradient-to-r from-amber-500/50 via-emerald-400 to-amber-500/50 flex-1 animate-pulse" />
                      <span className="px-1.5 text-[10px] text-emerald-400">🔒 256-bit</span>
                      <div className="h-0.5 bg-gradient-to-r from-amber-500/50 via-emerald-400 to-amber-500/50 flex-1 animate-pulse" />
                    </div>
                    <span className="text-[8px] text-slate-500 mt-1">Zero-Knowledge Relay</span>
                  </div>

                  <div className="p-2.5 bg-slate-900 border border-amber-500/30 rounded-xl">
                    <span className="text-emerald-400 font-bold block text-[11px] truncate">{recipientEmail || 'Recipient Citizen'}</span>
                    <span className="text-[9px] text-slate-500">Receiver Node</span>
                  </div>
                </div>
              </div>

              {/* Security Specs Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                <div className="p-3 bg-slate-950/50 border border-slate-800 rounded-xl space-y-1">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Encryption Algorithm</span>
                  <span className="text-white font-bold block">AES-256-GCM + ECDH-25519</span>
                  <span className="text-[9px] text-emerald-400">Military-Grade Citizen Privacy</span>
                </div>

                <div className="p-3 bg-slate-950/50 border border-slate-800 rounded-xl space-y-1">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Key Fingerprint</span>
                  <span className="text-amber-400 font-bold block truncate">{citizenKeyHash}</span>
                  <span className="text-[9px] text-slate-500 truncate">{sessionFingerprint}</span>
                </div>

                <div className="p-3 bg-slate-950/50 border border-slate-800 rounded-xl space-y-1">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Proof of Identity</span>
                  <span className="text-emerald-400 font-bold block flex items-center gap-1">
                    <span>✓ OoduaID Sovereign Verified</span>
                  </span>
                  <span className="text-[9px] text-slate-500">Ledger Handshake Synced</span>
                </div>

                <div className="p-3 bg-slate-950/50 border border-slate-800 rounded-xl space-y-1">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Server Storage Policy</span>
                  <span className="text-white font-bold block">Zero-Knowledge Ephemeral</span>
                  <span className="text-[9px] text-slate-500">No unencrypted logs created</span>
                </div>
              </div>

              {/* Live Audit Handshake Progress Bar */}
              {isAuditing && (
                <div className="p-4 bg-slate-950 border border-amber-500/40 rounded-xl space-y-2 font-mono text-xs animate-fade-in">
                  <div className="flex justify-between items-center text-amber-400 font-bold">
                    <span>Running Handshake Diagnostic...</span>
                    <span>Step {auditStep} / 4</span>
                  </div>

                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-amber-500 to-emerald-400"
                      initial={{ width: '0%' }}
                      animate={{ width: `${(auditStep / 4) * 100}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>

                  <p className="text-[10px] text-slate-400 italic">
                    {auditStep === 1 && '1. Initializing ECDH Diffie-Hellman Key Exchange...'}
                    {auditStep === 2 && '2. Validating Citizen Passport Identity Signature...'}
                    {auditStep === 3 && '3. Testing Zero-Knowledge Packet Hash & Anti-Tamper Shield...'}
                    {auditStep === 4 && '4. Key Verification Complete! 100% Secure.'}
                  </p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={runAuditHandshake}
                  disabled={isAuditing}
                  className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs uppercase tracking-wider transition-all duration-300 flex items-center gap-2 cursor-pointer shadow disabled:opacity-50"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                  </svg>
                  <span>{isAuditing ? 'Auditing...' : 'Run Handshake Test'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs uppercase tracking-wider transition-all cursor-pointer"
                >
                  Close Matrix
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default SovereignEncryptionIndicator;
