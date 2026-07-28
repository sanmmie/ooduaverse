import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { DbWallet, formatLedgerDisplay, getDbLedger, simulateLedgerTransaction } from '../services/authMockService';
import { useToast } from './Toast';
import { saveGoogleWalletPassToFirestore, fetchGoogleWalletPassFromFirestore, GoogleWalletVaultPass } from '../services/firebaseService';

interface GoogleWalletVaultModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeWallet: DbWallet;
  isRealUserAuthenticated: boolean;
  onVaultSuccess?: () => void;
}

export const GoogleWalletVaultModal: React.FC<GoogleWalletVaultModalProps> = ({
  isOpen,
  onClose,
  activeWallet,
  isRealUserAuthenticated,
  onVaultSuccess,
}) => {
  const toast = useToast();
  const [isSavingPass, setIsSavingPass] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isNfcTesting, setIsNfcTesting] = useState(false);
  const [passData, setPassData] = useState<GoogleWalletVaultPass | null>(null);
  const [activeTab, setActiveTab] = useState<'pass' | 'details' | 'nfc'>('pass');

  const numericBalance = parseFloat(activeWallet?.balance || '0');
  const formattedBalance = formatLedgerDisplay(activeWallet?.balance || '0');

  useEffect(() => {
    if (isOpen && activeWallet) {
      loadVaultPass();
    }
  }, [isOpen, activeWallet]);

  const loadVaultPass = async () => {
    const defaultPassKey = `GW-OODUA-${activeWallet.address.substring(2, 12).toUpperCase()}`;
    const defaultPass: GoogleWalletVaultPass = {
      id: `gw-pass-${activeWallet.id}`,
      userId: activeWallet.userId,
      walletAddress: activeWallet.address,
      vaultedBalance: activeWallet.balance,
      passKey: defaultPassKey,
      qrCodeValue: `https://ooduaverse.org/vault?pass=${defaultPassKey}&addr=${activeWallet.address}`,
      barcodeValue: `18309485${Math.abs(activeWallet.address.length * 9923)}`,
      isVaulted: true,
      lastSyncedAt: new Date().toISOString(),
      nfcEnabled: true,
    };

    // Load local storage
    try {
      const stored = localStorage.getItem(`ov_gw_pass_${activeWallet.id}`);
      if (stored) {
        setPassData(JSON.parse(stored));
      } else {
        setPassData(defaultPass);
        localStorage.setItem(`ov_gw_pass_${activeWallet.id}`, JSON.stringify(defaultPass));
      }
    } catch {
      setPassData(defaultPass);
    }

    // Attempt Firestore sync
    fetchGoogleWalletPassFromFirestore(activeWallet.userId).then((fsPass) => {
      if (fsPass) {
        setPassData(fsPass);
        localStorage.setItem(`ov_gw_pass_${activeWallet.id}`, JSON.stringify(fsPass));
      }
    }).catch((err) => console.warn('Firestore fetch GW pass error:', err));
  };

  const handleSaveToGoogleWallet = () => {
    setIsSavingPass(true);
    toast.info('Encrypting 18-decimal O-Coin payload... Communicating with Google Wallet API.', 'Saving Pass');

    setTimeout(() => {
      try {
        if (typeof window !== 'undefined' && 'navigator' in window && 'vibrate' in navigator) {
          try {
            navigator.vibrate([100, 50, 100, 50, 150]);
          } catch {
            /* ignore */
          }
        }

        const updatedPass: GoogleWalletVaultPass = {
          ...(passData || {
            id: `gw-pass-${activeWallet.id}`,
            userId: activeWallet.userId,
            walletAddress: activeWallet.address,
            vaultedBalance: activeWallet.balance,
            passKey: `GW-OODUA-${activeWallet.address.substring(2, 12).toUpperCase()}`,
            qrCodeValue: `https://ooduaverse.org/vault?addr=${activeWallet.address}`,
            barcodeValue: `18309485${Date.now()}`,
            isVaulted: true,
            lastSyncedAt: new Date().toISOString(),
            nfcEnabled: true,
          }),
          vaultedBalance: activeWallet.balance,
          isVaulted: true,
          lastSyncedAt: new Date().toISOString(),
        };

        setPassData(updatedPass);
        localStorage.setItem(`ov_gw_pass_${activeWallet.id}`, JSON.stringify(updatedPass));
        saveGoogleWalletPassToFirestore(updatedPass).catch((e) => console.warn('Firestore GW save error:', e));

        toast.success(
          `O-Coin Vault Pass (${formattedBalance} O-Coin) successfully saved into Google Wallet!`,
          'Google Wallet Vaulted'
        );

        if (onVaultSuccess) onVaultSuccess();
      } catch (err: any) {
        toast.error(`Failed to vault in Google Wallet: ${err.message}`, 'Vault Error');
      } finally {
        setIsSavingPass(false);
      }
    }, 1200);
  };

  const handleSyncLedger = () => {
    setIsSyncing(true);
    toast.info('Checking Sovereign Ledger block hashes...', 'Syncing Wallet');

    setTimeout(() => {
      if (passData) {
        const synced: GoogleWalletVaultPass = {
          ...passData,
          vaultedBalance: activeWallet.balance,
          lastSyncedAt: new Date().toISOString(),
        };
        setPassData(synced);
        localStorage.setItem(`ov_gw_pass_${activeWallet.id}`, JSON.stringify(synced));
        saveGoogleWalletPassToFirestore(synced).catch((e) => console.warn('Firestore GW sync error:', e));
      }
      setIsSyncing(false);
      toast.success('Google Wallet Pass balance updated to match Sovereign Ledger!', 'Pass Synced');
    }, 800);
  };

  const handleTestNfcTap = () => {
    setIsNfcTesting(true);
    toast.info('Hold phone near Ọjà-Ọba NFC Terminal... Simulating Google Wallet contactless wave.', 'NFC Handshake');

    setTimeout(() => {
      try {
        if (numericBalance < 5) {
          toast.error('Insufficient O-Coins to perform 5.00 O-Coin NFC test payment.', 'NFC Underflow');
          setIsNfcTesting(false);
          return;
        }

        const ref = `NFC-OJA-TAP-${Date.now()}`;
        simulateLedgerTransaction({
          walletId: activeWallet.id,
          type: 'DEBIT',
          amount: '5.00',
          reference: ref,
          description: 'Google Wallet Contactless NFC Tap Payment at Ọjà-Ọba Terminal',
        });

        if (typeof window !== 'undefined' && 'navigator' in window && 'vibrate' in navigator) {
          try {
            navigator.vibrate([200, 100, 200]);
          } catch {
            /* ignore */
          }
        }

        toast.success(
          'Contactless NFC Payment Authorized! 5.00 O-Coins debited via Google Wallet pass.',
          'NFC Tap Success'
        );

        if (onVaultSuccess) onVaultSuccess();
      } catch (err: any) {
        toast.error(`NFC transaction rejected: ${err.message}`, 'NFC Failure');
      } finally {
        setIsNfcTesting(false);
      }
    }, 1500);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/90 backdrop-blur-xl animate-fade-in font-mono text-left">
        <motion.div
          initial={{ scale: 0.92, opacity: 0, y: 16 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0, y: 16 }}
          className="bg-slate-900 border border-amber-500/40 rounded-3xl p-5 sm:p-8 max-w-lg w-full shadow-2xl space-y-6 relative overflow-hidden flex flex-col max-h-[92vh]"
        >
          {/* Ambient light glow */}
          <div className="absolute top-0 right-0 -mt-12 -mr-12 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 -mb-12 -ml-12 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Top Modal Navigation Header */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-4 shrink-0">
            <div className="flex items-center space-x-3">
              {/* Google Wallet Icon with 4-color stripe */}
              <div className="relative p-2.5 bg-slate-950 rounded-2xl border border-slate-700 flex items-center justify-center shadow-md">
                <span className="text-xl">💳</span>
                <div className="absolute bottom-0 left-2 right-2 h-1 flex rounded-full overflow-hidden">
                  <span className="w-1/4 bg-blue-500 h-full" />
                  <span className="w-1/4 bg-red-500 h-full" />
                  <span className="w-1/4 bg-yellow-400 h-full" />
                  <span className="w-1/4 bg-green-500 h-full" />
                </div>
              </div>

              <div>
                <h3 className="text-lg font-extrabold text-white font-display flex items-center gap-2">
                  <span>Google Wallet O-Coin Vault</span>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 px-2 py-0.5 rounded-full uppercase font-bold">
                    Vaulted
                  </span>
                </h3>
                <p className="text-[11px] text-slate-400">Sovereign Ledger & DeltaWallet Pass Engine</p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-9 h-9 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl font-bold flex items-center justify-center transition-all cursor-pointer"
              title="Close Modal"
            >
              ✕
            </button>
          </div>

          {/* Tab Selector */}
          <div className="flex bg-slate-950 p-1 rounded-2xl border border-slate-800 text-xs shrink-0">
            <button
              onClick={() => setActiveTab('pass')}
              className={`flex-1 py-2 px-3 rounded-xl font-bold transition-all cursor-pointer ${
                activeTab === 'pass'
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              💳 Google Wallet Pass
            </button>
            <button
              onClick={() => setActiveTab('nfc')}
              className={`flex-1 py-2 px-3 rounded-xl font-bold transition-all cursor-pointer ${
                activeTab === 'nfc'
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              📲 NFC Contactless
            </button>
            <button
              onClick={() => setActiveTab('details')}
              className={`flex-1 py-2 px-3 rounded-xl font-bold transition-all cursor-pointer ${
                activeTab === 'details'
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              🔐 Hash Specs
            </button>
          </div>

          {/* TAB 1: GOOGLE WALLET PASS CARD */}
          {activeTab === 'pass' && (
            <div className="space-y-5 overflow-y-auto pr-1">
              {/* Google Wallet Digital Pass Mock Card */}
              <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 border-2 border-amber-500/40 rounded-3xl p-6 shadow-2xl space-y-5 relative overflow-hidden group">
                {/* Google Wallet 4-color top bar */}
                <div className="absolute top-0 left-0 right-0 h-1.5 flex">
                  <span className="w-1/4 bg-blue-500 h-full" />
                  <span className="w-1/4 bg-red-500 h-full" />
                  <span className="w-1/4 bg-yellow-400 h-full" />
                  <span className="w-1/4 bg-green-500 h-full" />
                </div>

                {/* Card Header */}
                <div className="flex justify-between items-start pt-2">
                  <div className="flex items-center space-x-2">
                    <span className="text-2xl">👑</span>
                    <div>
                      <span className="text-[10px] font-bold text-amber-400 tracking-widest uppercase block">
                        OoduaVerse Sovereign Wealth
                      </span>
                      <h4 className="text-sm font-extrabold text-white font-display">
                        O-Coin Cultural Pass
                      </h4>
                    </div>
                  </div>

                  {/* Google Pay / Wallet Pill */}
                  <div className="bg-slate-900 border border-slate-700 px-3 py-1 rounded-full flex items-center space-x-1.5 text-[10px] text-white font-bold shadow-inner">
                    <span className="text-blue-400 font-black">G</span>
                    <span className="text-slate-300">Wallet</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse ml-1" />
                  </div>
                </div>

                {/* Card Balance Display */}
                <div className="bg-slate-950/80 border border-amber-500/20 rounded-2xl p-4 text-center space-y-1 relative">
                  <span className="text-[10px] text-slate-400 uppercase tracking-widest block font-bold">
                    Vaulted Balance
                  </span>
                  <div className="text-3xl font-black text-amber-400 font-mono tracking-tight">
                    {formattedBalance} <span className="text-xs font-semibold text-yellow-500">o-coin</span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    ≈ ₦{(numericBalance * 385.50).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} NGN (${(numericBalance * 0.25).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD)
                  </div>
                </div>

                {/* Barcode & QR Code Section */}
                <div className="bg-white rounded-2xl p-4 text-slate-950 flex flex-col items-center justify-center space-y-2 shadow-lg">
                  {/* Stylized Barcode SVG */}
                  <div className="w-full flex items-center justify-center gap-1 h-12">
                    {[3,1,2,4,1,3,2,1,4,2,1,3,1,2,4,1,2,3,1,4,2,1,3,2,1,4,1,3,2,1,4,2,1].map((w, i) => (
                      <span key={i} className="bg-slate-950 h-full rounded-sm" style={{ width: `${w * 2}px` }} />
                    ))}
                  </div>
                  <div className="text-[10px] font-mono font-bold tracking-widest text-slate-800">
                    {passData?.barcodeValue || '183094859238421'}
                  </div>
                </div>

                {/* Footer metadata inside Pass */}
                <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono pt-1">
                  <div>
                    <span className="text-slate-500 block text-[9px] uppercase">PASS SERIAL</span>
                    <span className="text-amber-400 font-bold">{passData?.passKey}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-500 block text-[9px] uppercase">SOVEREIGN ADDR</span>
                    <span className="text-slate-300">{activeWallet.address.substring(0, 10)}...</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3 pt-1">
                <button
                  type="button"
                  onClick={handleSaveToGoogleWallet}
                  disabled={isSavingPass}
                  className="w-full py-3.5 px-5 bg-gradient-to-r from-blue-600 via-indigo-600 to-amber-500 hover:from-blue-500 hover:to-amber-400 text-white font-extrabold rounded-2xl text-xs uppercase tracking-wider transition-all shadow-xl hover:scale-[1.01] cursor-pointer disabled:opacity-50 flex items-center justify-center space-x-3"
                >
                  <span className="text-lg">💳</span>
                  <span>{isSavingPass ? 'Saving to Google Wallet...' : 'Save O-Coin Pass to Google Wallet'}</span>
                </button>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleSyncLedger}
                    disabled={isSyncing}
                    className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold rounded-xl text-xs transition-all cursor-pointer border border-slate-700 flex items-center justify-center space-x-2"
                  >
                    <span>🔄</span>
                    <span>{isSyncing ? 'Syncing...' : 'Sync Ledger'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(JSON.stringify(passData || {}));
                      toast.success('Google Wallet Pass JSON token copied!', 'Token Copied');
                    }}
                    className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition-all cursor-pointer border border-slate-700 flex items-center justify-center space-x-2"
                  >
                    <span>📋</span>
                    <span>Copy Token</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: NFC CONTACTLESS PAYMENT */}
          {activeTab === 'nfc' && (
            <div className="space-y-5 overflow-y-auto pr-1">
              <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 text-center space-y-4 relative overflow-hidden">
                <div className="w-20 h-20 mx-auto bg-amber-500/10 border-2 border-amber-500/40 rounded-full flex items-center justify-center text-3xl text-amber-400 relative">
                  <span className={isNfcTesting ? 'animate-ping' : ''}>📶</span>
                </div>

                <div className="space-y-1">
                  <h4 className="text-base font-bold text-white font-display">
                    Ọjà-Ọba NFC Contactless Commerce
                  </h4>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                    Tap your mobile device near any Ọjà-Ọba merchant stall terminal to execute 18-decimal O-Coin transactions instantly via Google Wallet.
                  </p>
                </div>

                <div className="p-3 bg-slate-900 border border-slate-800 rounded-2xl text-xs space-y-2">
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>NFC Antenna Status:</span>
                    <span className="text-emerald-400 font-bold">READY (Active 13.56 MHz)</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Test Tap Amount:</span>
                    <span className="text-yellow-400 font-bold">5.00 O-Coins</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Sovereign Security:</span>
                    <span className="text-slate-300 font-mono">256-bit Tokenized</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleTestNfcTap}
                  disabled={isNfcTesting}
                  className="w-full py-3.5 px-5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-2xl text-xs uppercase tracking-wider transition-all shadow-lg cursor-pointer disabled:opacity-50 flex items-center justify-center space-x-2"
                >
                  <span>📶</span>
                  <span>{isNfcTesting ? 'Communicating with Terminal...' : 'Simulate NFC Contactless Tap (5.00 O-Coin)'}</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: CRYPTOGRAPHIC HASH SPECS */}
          {activeTab === 'details' && (
            <div className="space-y-4 overflow-y-auto pr-1 text-xs">
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3 font-mono">
                <div className="text-amber-400 font-bold border-b border-slate-800 pb-2 flex justify-between items-center">
                  <span>🔐 Google Wallet Cryptographic Spec</span>
                  <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                    ECDSA secp256k1
                  </span>
                </div>

                <div className="space-y-2 text-[11px] text-slate-300">
                  <div>
                    <span className="text-slate-500 block text-[9px] uppercase">Issuer ID</span>
                    <span className="text-white">ooduaverse-sovereign-ledger-v1</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[9px] uppercase">Class ID</span>
                    <span className="text-white">338800000002221948.ocoin_class</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[9px] uppercase">Pass Payload Binding</span>
                    <p className="text-yellow-400 break-all text-[10px] bg-slate-900 p-2 rounded border border-slate-800 mt-1">
                      {passData?.qrCodeValue || 'https://ooduaverse.org/vault'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[9px] uppercase">Last Synced Timestamp</span>
                    <span className="text-slate-400">{passData?.lastSyncedAt ? new Date(passData.lastSyncedAt).toLocaleString() : 'Just now'}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Modal Footer */}
          <div className="border-t border-slate-800 pt-3 flex justify-between items-center text-[10px] text-slate-500 shrink-0">
            <span>Google Wallet API v1 • Sovereign Ledger</span>
            <button
              onClick={onClose}
              className="text-amber-400 font-bold hover:underline cursor-pointer"
            >
              Done
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
