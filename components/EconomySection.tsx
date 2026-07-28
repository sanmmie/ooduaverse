import React, { useState, useEffect, useRef } from 'react';
import { OjaItem } from '../types';
import { WalletIcon } from './icons/Icons';
import { WalletTrendChart } from './WalletTrendChart';
import { motion } from 'motion/react';
import { 
  DbWallet, 
  simulateLedgerTransaction, 
  formatLedgerDisplay, 
  TransactionStepLog,
  validateLedgerIntegrity
} from '../services/authMockService';
import { useToast } from './Toast';
import { googleSignIn, facebookSignIn, linkedinSignIn } from '../services/gmailService';
import { HapticGestureConfirmationModal, PendingTransaction } from './HapticGestureConfirmationModal';
import { CurrencyConverter, FIAT_CURRENCIES } from './CurrencyConverter';
import { TransactionHistory } from './TransactionHistory';
import { PriceAlertModal } from './PriceAlertModal';
import { OjaObaCityStateModal } from './OjaObaCityStateModal';
import { CityStateCuratorWizardModal } from './CityStateCuratorWizardModal';
import { GoogleWalletVaultModal } from './GoogleWalletVaultModal';

interface EconomySectionProps {
  activeWallet: DbWallet;
  onTransactionSuccess: () => void;
  isRealUserAuthenticated: boolean;
}

const ojaItems: OjaItem[] = [
  { id: 1, name: "Bronze Head of an Ooni", artist: "Ife Artistry Guild", price: 150.50, imageUrl: "/src/assets/images/ori_olokun_bronze_1783900878520.jpg" },
  { id: 2, name: "Adire Eleko Tapestry", artist: "Abeokuta Weavers", price: 75.25, imageUrl: "/src/assets/images/adire_eleko_fabric_1784470086700.jpg" },
  { id: 3, name: "Digital Talking Drum NFT", artist: "Oyo Beats Collective", price: 250.00, imageUrl: "/src/assets/images/talking_drum_gangan_1784470098156.jpg" },
  { id: 4, name: "Ifa Divination Oracle (AR)", artist: "Orunmila Innovations", price: 320.75, imageUrl: "/src/assets/images/opon_ifa_board_1783900890681.jpg" },
];

const calculateCulturePoints = (): {
  total: number;
  modulesPoints: number;
  landmarksPoints: number;
  pronouncedPoints: number;
  favoritesPoints: number;
  visitedCount: number;
  modulesCount: number;
} => {
  let modulesPoints = 0;
  let landmarksPoints = 0;
  let pronouncedPoints = 0;
  let favoritesPoints = 0;
  let visitedCount = 0;
  let modulesCount = 0;

  try {
    const modulesSaved = localStorage.getItem('ooduaverse_modules');
    if (modulesSaved) {
      const parsed = JSON.parse(modulesSaved);
      modulesCount = Object.values(parsed).filter(Boolean).length;
      modulesPoints = modulesCount * 150;
    }

    const landmarksSaved = localStorage.getItem('ooduaverse_visited_landmarks');
    if (landmarksSaved) {
      const parsed = JSON.parse(landmarksSaved);
      visitedCount = parsed.length;
      landmarksPoints = visitedCount * 50;
    }

    const pronouncedSaved = localStorage.getItem('ooduaverse_pronounced');
    if (pronouncedSaved) {
      const parsed = JSON.parse(pronouncedSaved);
      pronouncedPoints = Math.min(200, parsed.length * 20);
    }

    const favoritesSaved = localStorage.getItem('ooduaverse_favorites');
    if (favoritesSaved) {
      const parsed = JSON.parse(favoritesSaved);
      favoritesPoints = Math.min(150, parsed.length * 10);
    }
  } catch (e) {
    console.error("Error reading points from localStorage", e);
  }

  const total = modulesPoints + landmarksPoints + pronouncedPoints + favoritesPoints;

  return {
    total,
    modulesPoints,
    landmarksPoints,
    pronouncedPoints,
    favoritesPoints,
    visitedCount,
    modulesCount,
  };
};

const getCultureRank = (points: number): { title: string; desc: string; icon: string; nextLevel: number | null } => {
  if (points >= 600) {
    return { title: 'Master (Ọmọluàbí)', desc: 'Preeminent guardian of the Yoruba cosmic order.', icon: '👑', nextLevel: null };
  }
  if (points >= 300) {
    return { title: 'Adept (Olóye)', desc: 'Highly aligned explorer of Yoruba lineages and sacred files.', icon: '🏵️', nextLevel: 600 };
  }
  if (points >= 150) {
    return { title: 'Initiate (Akẹ́kọ̀ọ́)', desc: 'Diligent apprentice learning the sacred tonal protocols.', icon: '🏹', nextLevel: 300 };
  }
  return { title: 'Novice (Alábẹ̀rẹ̀)', desc: 'Newly awakened voyager of the OoduaVerse.', icon: '🌱', nextLevel: 150 };
};

const EconomySection: React.FC<EconomySectionProps> = ({ activeWallet, onTransactionSuccess, isRealUserAuthenticated }) => {
  const toast = useToast();
  const [isMinting, setIsMinting] = useState(false);
  const [isAcquiringId, setIsAcquiringId] = useState<number | null>(null);
  const [ledgerLogs, setLedgerLogs] = useState<TransactionStepLog[]>([]);
  const [isAuthenticating, setIsAuthenticating] = useState<'google' | 'facebook' | 'linkedin' | null>(null);
  
  const [pointsData, setPointsData] = useState(() => calculateCulturePoints());
  const [isShimmering, setIsShimmering] = useState(false);
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditResult, setAuditResult] = useState<{ isValid: boolean; details: string } | null>(null);
  const [pendingTx, setPendingTx] = useState<PendingTransaction | null>(null);
  const [displayCurrencyCode, setDisplayCurrencyCode] = useState<string>('OODUA');
  const [txRefreshKey, setTxRefreshKey] = useState<number>(0);
  const [isPriceAlertModalOpen, setIsPriceAlertModalOpen] = useState<boolean>(false);
  const [isOjaObaModalOpen, setIsOjaObaModalOpen] = useState<boolean>(false);
  const [isCuratorWizardOpen, setIsCuratorWizardOpen] = useState<boolean>(false);
  const [isGoogleWalletModalOpen, setIsGoogleWalletModalOpen] = useState<boolean>(false);

  const handleGoogleWalletVaultUnlock = () => {
    toast.info("Vaulting 18-decimal O-Coin into Google Wallet & Sovereign Ledger... Unlocking session.", "Google Wallet Vaulting");
    setTimeout(() => {
      try {
        if (typeof window !== 'undefined' && 'navigator' in window && 'vibrate' in navigator) {
          try { navigator.vibrate([100, 50, 150]); } catch {}
        }
        toast.success("O-Coin successfully vaulted in Google Wallet! Sovereign Ledger & DeltaWallet Unlocked.", "Google Wallet Unlocked");
        onTransactionSuccess();
      } catch (err: any) {
        toast.error(`Vaulting error: ${err.message}`, "Vault Failed");
      }
    }, 900);
  };

  const selectedFiat = FIAT_CURRENCIES.find((f) => f.code === displayCurrencyCode);
  const numericWalletBalance = parseFloat(activeWallet.balance) || 0;

  const getFormattedWalletDisplay = () => {
    if (displayCurrencyCode === 'OODUA' || !selectedFiat) {
      return {
        primary: `${formatLedgerDisplay(activeWallet.balance, 2)} o-coin`,
        secondary: `≈ ₦${(numericWalletBalance * 385.50).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} NGN ($${(numericWalletBalance * 0.25).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD)`
      };
    }

    const convertedVal = (numericWalletBalance * selectedFiat.ratePerOCoin).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

    return {
      primary: `${selectedFiat.symbol}${convertedVal} ${selectedFiat.code}`,
      secondary: `≈ ${formatLedgerDisplay(activeWallet.balance, 2)} o-coin (Native)`
    };
  };

  const prevBalanceRef = useRef<string | null>(null);
  const prevPointsRef = useRef<number | null>(null);

  const handleAuditLedger = () => {
    setIsAuditing(true);
    toast.info("Running complete cryptographic integrity audit on ledger hash-chain...", "Ledger Audit");
    
    setTimeout(() => {
      try {
        const result = validateLedgerIntegrity();
        setAuditResult(result);
        if (result.isValid) {
          toast.success(result.details, "Ledger Integrity Verified");
        } else {
          toast.error(result.details, "Ledger Integrity Mismatch");
        }
      } catch (err: any) {
        toast.error("Audit encountered an error: " + err.message, "Audit Failure");
      } finally {
        setIsAuditing(false);
      }
    }, 1200);
  };

  useEffect(() => {
    let triggered = false;

    // Trigger on wallet balance updates
    if (prevBalanceRef.current !== null && prevBalanceRef.current !== activeWallet.balance) {
      triggered = true;
    }
    // Trigger on culture points updates
    if (prevPointsRef.current !== null && prevPointsRef.current !== pointsData.total) {
      triggered = true;
    }

    prevBalanceRef.current = activeWallet.balance;
    prevPointsRef.current = pointsData.total;

    if (triggered) {
      setIsShimmering(true);
      const timer = setTimeout(() => {
        setIsShimmering(false);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [activeWallet.balance, pointsData.total]);

  useEffect(() => {
    const handlePointsUpdated = () => {
      setPointsData(calculateCulturePoints());
    };
    window.addEventListener('ooduaverse-points-updated', handlePointsUpdated);
    return () => window.removeEventListener('ooduaverse-points-updated', handlePointsUpdated);
  }, []);

  const handleOAuthSignIn = async (provider: 'google' | 'facebook' | 'linkedin') => {
    setIsAuthenticating(provider);
    const capitalized = provider.charAt(0).toUpperCase() + provider.slice(1);
    toast.info(`Connecting to ${capitalized} Identity Hub... Opening secure popup.`, "Secure Handshake");
    try {
      let result;
      if (provider === 'google') {
        result = await googleSignIn();
      } else if (provider === 'facebook') {
        result = await facebookSignIn();
      } else if (provider === 'linkedin') {
        result = await linkedinSignIn();
      }
      
      if (result) {
        toast.success(`Successfully authenticated via ${capitalized}! Your sovereign passport and DeltaWallet have been unlocked.`, "Identity Verified");
        onTransactionSuccess();
      }
    } catch (err: any) {
      console.error(err);
      toast.error(`Authentication aborted or failed: ${err.message}`, "Verification Failed");
    } finally {
      setIsAuthenticating(null);
    }
  };

  if (!isRealUserAuthenticated) {
    return (
      <div className="animate-fade-in flex flex-col items-center justify-center py-12 px-4 max-w-2xl mx-auto space-y-8">
        <div className="bg-slate-900/85 border border-yellow-500/20 rounded-3xl p-8 md:p-10 text-center shadow-2xl relative overflow-hidden backdrop-blur-md">
          {/* Ambient light glow in the background */}
          <div className="absolute -top-24 -left-24 w-48 h-48 rounded-full bg-yellow-500/10 blur-3xl pointer-events-none"></div>
          <div className="absolute -bottom-24 -right-24 w-48 h-48 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none"></div>

          {/* Secure Padlock Icon with radiating pulses */}
          <div className="relative mb-6 inline-flex">
            <span className="absolute inset-0 rounded-full bg-yellow-400/10 animate-ping opacity-75"></span>
            <div className="p-5 bg-gradient-to-br from-yellow-400/20 to-amber-500/10 rounded-full border border-yellow-500/30 text-yellow-400 relative">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
              </svg>
            </div>
          </div>

          <h2 className="text-2xl md:text-3xl font-black tracking-wide text-white mb-3 font-display">
            Sovereign Ledger & DeltaWallet Locked
          </h2>
          <p className="text-slate-400 text-sm leading-relaxed max-w-md mx-auto mb-8">
            To preserve the integrity of the 18-decimal <span className="text-yellow-400 font-semibold font-mono">O-Coin</span> cultural wealth protocol and access the decentralized Ojá-Oba Marketplace, citizens must verify their sovereign identity via a secure OAuth credentials handshake.
          </p>

          {/* Core OAuth & Google Wallet Pass Stack */}
          <div className="space-y-4 max-w-sm mx-auto">
            {/* Google Wallet O-Coin Vault Button */}
            <div className="p-4 bg-gradient-to-r from-blue-950/60 via-slate-900 to-indigo-950/60 border-2 border-blue-500/40 rounded-2xl text-left space-y-2 relative overflow-hidden shadow-xl">
              <div className="absolute top-0 left-0 right-0 h-1 flex">
                <span className="w-1/4 bg-blue-500 h-full" />
                <span className="w-1/4 bg-red-500 h-full" />
                <span className="w-1/4 bg-yellow-400 h-full" />
                <span className="w-1/4 bg-green-500 h-full" />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="text-xl">💳</span>
                  <div>
                    <span className="text-xs font-bold text-white font-display block">Google Wallet Vault</span>
                    <span className="text-[10px] text-blue-300 font-mono">Vault O-Coin & Unlock Session</span>
                  </div>
                </div>
                <span className="text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded font-bold uppercase">
                  NFC Enabled
                </span>
              </div>

              <button
                type="button"
                onClick={handleGoogleWalletVaultUnlock}
                className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-amber-500 hover:from-blue-500 hover:to-amber-400 text-white font-extrabold rounded-xl text-xs uppercase tracking-wider transition-all shadow-lg cursor-pointer flex items-center justify-center space-x-2"
              >
                <span>💳</span>
                <span>Vault O-Coin & Express Unlock</span>
              </button>
            </div>

            <div className="text-[11px] text-slate-500 font-mono text-center">or verify via Sovereign Identity Passport</div>

            {/* Google OAuth Button */}
            <button
              onClick={() => handleOAuthSignIn('google')}
              disabled={isAuthenticating !== null}
              className="w-full flex items-center justify-between px-5 py-3.5 bg-slate-800 hover:bg-slate-750 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 border border-slate-700/50 hover:border-slate-600 disabled:opacity-50 cursor-pointer shadow-lg hover:shadow-xl group"
            >
              <div className="flex items-center space-x-3">
                <svg className="w-4 h-4 group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
                  <path
                    fill="#EA4335"
                    d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.136 4.114-3.51 0-6.355-2.845-6.355-6.355s2.845-6.355 6.355-6.355c1.614 0 3.084.606 4.212 1.597l3.053-3.053C19.102 2.373 15.932 1 12.24 1A10.24 10.24 0 002 11.24a10.24 10.24 0 0010.24 10.24c5.795 0 10.24-4.114 10.24-10.24 0-.648-.057-1.277-.164-1.887H12.24z"
                  />
                </svg>
                <span>Google Passport</span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono">
                {isAuthenticating === 'google' ? 'Connecting...' : 'Secure'}
              </span>
            </button>

            {/* Facebook OAuth Button */}
            <button
              onClick={() => handleOAuthSignIn('facebook')}
              disabled={isAuthenticating !== null}
              className="w-full flex items-center justify-between px-5 py-3.5 bg-blue-950/40 hover:bg-blue-900/30 text-blue-200 hover:text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 border border-blue-900/30 hover:border-blue-700/50 disabled:opacity-50 cursor-pointer shadow-lg hover:shadow-xl group"
            >
              <div className="flex items-center space-x-3">
                <svg className="w-4 h-4 group-hover:scale-110 transition-transform" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z" />
                </svg>
                <span>Facebook Passport</span>
              </div>
              <span className="text-[10px] text-blue-500/80 font-mono">
                {isAuthenticating === 'facebook' ? 'Connecting...' : 'Secure'}
              </span>
            </button>

            {/* LinkedIn OAuth Button */}
            <button
              onClick={() => handleOAuthSignIn('linkedin')}
              disabled={isAuthenticating !== null}
              className="w-full flex items-center justify-between px-5 py-3.5 bg-cyan-950/40 hover:bg-cyan-900/30 text-cyan-200 hover:text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 border border-cyan-900/30 hover:border-cyan-700/50 disabled:opacity-50 cursor-pointer shadow-lg hover:shadow-xl group"
            >
              <div className="flex items-center space-x-3">
                <svg className="w-4 h-4 group-hover:scale-110 transition-transform" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                </svg>
                <span>LinkedIn Passport</span>
              </div>
              <span className="text-[10px] text-cyan-500/80 font-mono">
                {isAuthenticating === 'linkedin' ? 'Connecting...' : 'Secure'}
              </span>
            </button>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-800 flex items-center justify-center space-x-4 text-[10px] text-slate-500 font-mono">
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              DeltaOS Core Secure
            </span>
            <span>•</span>
            <span>256-bit ECDSA Encrypted</span>
          </div>
        </div>
      </div>
    );
  }

  // Mint standard dividend via gesture verification
  const executeMintDividend = () => {
    setIsMinting(true);
    toast.info("Transmitting verified signature to DeltaOS engine... Executing secure atomic MINT transaction.", "Minting Dividend");

    setTimeout(() => {
      try {
        const reference = `MINT-DIVIDEND-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
        const result = simulateLedgerTransaction({
          walletId: activeWallet.id,
          type: "MINT",
          amount: "150.00",
          reference,
          description: "Daily Citizen Cultural Dividend claimed successfully"
        });

        setLedgerLogs(result.logs);
        setTxRefreshKey((prev) => prev + 1);
        onTransactionSuccess();
        toast.success("Successfully minted 150.00 O-Coins to your wallet!", "Dividend Claimed");
      } catch (err: any) {
        toast.error("Transaction failed: " + err.message, "Ledger Error");
      } finally {
        setIsMinting(false);
      }
    }, 800);
  };

  const handleMintDividend = () => {
    setPendingTx({
      type: 'MINT',
      title: 'Daily Citizen Cultural Dividend',
      amount: '150.00',
      walletAddress: activeWallet.address,
      onExecute: executeMintDividend,
    });
  };

  // Acquire artifact item via gesture verification
  const executeAcquireItem = (item: OjaItem) => {
    setIsAcquiringId(item.id);
    toast.info(`Executing DeltaOS atomic block for "${item.name}"... Updating ledger balance.`, "Executing Purchase");

    setTimeout(() => {
      try {
        const reference = `PURCHASE-${item.id}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
        const result = simulateLedgerTransaction({
          walletId: activeWallet.id,
          type: "DEBIT",
          amount: item.price.toString(),
          reference,
          description: `Acquired cultural marketplace asset: ${item.name}`
        });

        setLedgerLogs(result.logs);
        setTxRefreshKey((prev) => prev + 1);
        onTransactionSuccess();
        toast.success(`Success! You have acquired "${item.name}". 18-decimal balance updated.`, "Artifact Acquired");
      } catch (err: any) {
        toast.error("Purchase rejected: " + err.message, "Insufficient Funds");
      } finally {
        setIsAcquiringId(null);
      }
    }, 800);
  };

  const handleAcquireItem = (item: OjaItem) => {
    setPendingTx({
      type: 'PURCHASE',
      title: item.name,
      amount: item.price.toFixed(2),
      recipientOrAsset: item.artist,
      walletAddress: activeWallet.address,
      onExecute: () => executeAcquireItem(item),
    });
  };

  return (
    <div className="animate-fade-in space-y-8 text-theme-primary">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-6 mb-2">
        <div>
          <h2 className="text-3xl font-bold text-white mb-2">Ojá-Oba Marketplace</h2>
          <p className="text-slate-400 max-w-2xl text-sm">
            A thriving, decentralized marketplace fostering indigenous entrepreneurship and cultural commerce, backed by the high-precision, 18-decimal O-Coin protocol.
          </p>
        </div>
        
        {/* Dynamic Wallet & Culture Points Components */}
        <div className="flex flex-wrap gap-4 items-center">
          {/* Dynamic Wallet Component */}
          <motion.div
            animate={
              isShimmering
                ? {
                    borderColor: '#eab308',
                    boxShadow: '0 0 25px rgba(234, 179, 8, 0.45)',
                    scale: 1.02,
                  }
                : {
                    borderColor: '#334155',
                    boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
                    scale: 1.0,
                  }
            }
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            className="bg-slate-900 border rounded-2xl p-5 flex items-center space-x-4 shrink-0 relative overflow-hidden"
          >
            {/* Diagonal shimmer sheen overlay */}
            {isShimmering && (
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '100%' }}
                transition={{ duration: 1.2, ease: 'easeInOut' }}
                className="absolute inset-0 bg-gradient-to-r from-transparent via-yellow-400/20 to-transparent -skew-x-12 pointer-events-none"
              />
            )}

            <div className={`p-3 bg-yellow-400/10 rounded-xl text-yellow-400 transition-all duration-500 ${isShimmering ? 'scale-110 rotate-6' : ''}`}>
              <WalletIcon />
            </div>
            <div>
              <div className="flex items-center justify-between gap-3 border-b border-slate-800/80 pb-1.5 mb-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-400 font-mono">DeltaWallet Balance</span>
                  <span className={`inline-block w-1.5 h-1.5 rounded-full transition-all duration-500 ${isShimmering ? 'bg-yellow-400 animate-ping' : 'bg-emerald-500 animate-pulse'}`}></span>
                </div>

                {/* Currency Switcher Dropdown & Price Alert Trigger */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsPriceAlertModalOpen(true)}
                    className="flex items-center gap-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold transition-all cursor-pointer shadow-sm"
                    title="Configure Real-Time Price Threshold Alerts"
                  >
                    <span>🔔</span>
                    <span>Alerts</span>
                  </button>

                  <div className="flex items-center gap-1 bg-slate-950 border border-amber-500/30 px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold text-amber-300">
                    <span className="text-slate-500 text-[9px]">FC:</span>
                    <select
                      value={displayCurrencyCode}
                      onChange={(e) => {
                        setDisplayCurrencyCode(e.target.value);
                        const cur = FIAT_CURRENCIES.find((f) => f.code === e.target.value);
                        toast.info(`Switched display currency to ${cur ? cur.name : 'O-Coin'}`, "Currency Updated");
                      }}
                      className="bg-transparent text-amber-300 font-bold focus:outline-none cursor-pointer text-[10px]"
                    >
                      <option value="OODUA" className="bg-slate-900 text-amber-400">👑 O-Coin (Native)</option>
                      {FIAT_CURRENCIES.map((f) => (
                        <option key={f.code} value={f.code} className="bg-slate-900 text-white">
                          {f.flag} {f.code} ({f.symbol})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <p className={`text-2xl font-black tracking-wide transition-all duration-500 ${isShimmering ? 'text-yellow-400 scale-[1.02] origin-left' : 'text-white'}`}>
                {getFormattedWalletDisplay().primary}
              </p>

              <div className="flex flex-col gap-0.5 mt-0.5">
                <span className="text-[10px] text-slate-400 font-mono block">
                  {getFormattedWalletDisplay().secondary}
                </span>
                <span className="text-[9px] text-slate-500 font-mono block uppercase tracking-wider" title={activeWallet.address}>
                  ADDR: {activeWallet.address.substring(0, 10)}...{activeWallet.address.substring(activeWallet.address.length - 8)}
                </span>
              </div>
            </div>
          </motion.div>

          {/* Culture Points Component */}
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 flex items-center space-x-4 shadow-xl shrink-0 min-w-[240px]">
            <div className="p-3 bg-amber-400/10 rounded-xl text-amber-400 text-xl">
              <span>{getCultureRank(pointsData.total).icon}</span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-400 font-mono font-bold">Culture Points</span>
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
              </div>
              <p className="text-2xl font-black text-amber-400 tracking-wide">
                {pointsData.total}{' '}
                <span className="text-xs font-mono text-slate-500 uppercase">PTS</span>
              </p>
              <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider" title={getCultureRank(pointsData.total).desc}>
                {getCultureRank(pointsData.total).title}
              </span>
            </div>
          </div>

          {/* Google Wallet O-Coin Vault Card */}
          <div className="bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 border border-blue-500/40 rounded-2xl p-5 flex items-center justify-between space-x-4 shadow-2xl shrink-0 min-w-[260px] relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 flex">
              <span className="w-1/4 bg-blue-500 h-full" />
              <span className="w-1/4 bg-red-500 h-full" />
              <span className="w-1/4 bg-yellow-400 h-full" />
              <span className="w-1/4 bg-green-500 h-full" />
            </div>

            <div className="flex items-center space-x-3">
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xl font-bold flex items-center justify-center">
                💳
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-white font-mono font-extrabold">Google Wallet Vault</span>
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                </div>
                <p className="text-sm font-extrabold text-amber-400 tracking-wide font-mono">
                  Vaulted O-Coin Pass
                </p>
                <span className="text-[10px] text-slate-400 block font-mono">
                  NFC Contactless Ready
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsGoogleWalletModalOpen(true)}
              className="px-3.5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold rounded-xl text-xs uppercase tracking-wider transition-all shadow-lg hover:scale-105 cursor-pointer shrink-0"
            >
              Vault Pass ↗
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COLUMN: Marketplace Items Grid */}
        <div className="lg:col-span-8 space-y-6">
          {/* Sovereign Oja-Oba City-State Network Banner */}
          <div className="p-5 bg-gradient-to-br from-amber-500/15 via-amber-500/5 to-slate-900 border-2 border-amber-500/30 rounded-3xl shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative overflow-hidden">
            <div className="space-y-1 z-10">
              <span className="text-[10px] font-mono text-amber-400 font-extrabold uppercase tracking-widest block">
                🏛️ Sovereign City-State Trade Network
              </span>
              <h3 className="text-xl font-black font-display text-white">
                Ọjà-Ọba City-State Markets & Merchant Onboarding
              </h3>
              <p className="text-xs text-slate-300 max-w-xl leading-relaxed">
                Explore local Ọjà-Ọba marketplaces across Ìbàdàn, Ilé-Ifẹ̀, Abẹ́òkúta, Isale Eko, Ado-Èkìtì, Akúrẹ́, Ìsẹ́yìn, and Ìlorin. Onboard local artisan stalls and trade verified Yoruba commodities.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0 z-10">
              <button
                onClick={() => setIsOjaObaModalOpen(true)}
                className="px-4 py-2.5 bg-theme-accent hover:bg-amber-300 text-slate-950 font-black rounded-2xl text-xs uppercase tracking-wider transition-all shadow-lg hover:scale-105 cursor-pointer flex items-center justify-center gap-2"
              >
                <span>🛍️ Launch Ọjà-Ọba</span>
                <span>↗</span>
              </button>

              <button
                onClick={() => setIsCuratorWizardOpen(true)}
                className="px-4 py-2.5 bg-slate-900/90 hover:bg-slate-950 text-amber-400 border border-amber-500/50 font-black rounded-2xl text-xs uppercase tracking-wider transition-all shadow-md hover:scale-105 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>🏛️ Curator Wizard</span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono font-bold tracking-widest text-theme-accent uppercase">
              Available Yoruba Heritage Assets
            </h3>
            
            {/* Mint action for quick funding testing */}
            <button
              onClick={handleMintDividend}
              disabled={isMinting}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-yellow-400/10 hover:bg-yellow-400 text-yellow-400 hover:text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer border border-yellow-400/20 disabled:opacity-50"
              title="Claim Citizen Dividend (+150.00 O-Coins)"
            >
              {isMinting ? (
                <span>Minting...</span>
              ) : (
                <>
                  <span>Claim Daily Dividend (+150.00)</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {ojaItems.map((item) => {
              const isAcquiring = isAcquiringId === item.id;
              return (
                <div key={item.id} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden group transition-all duration-300 hover:shadow-2xl hover:shadow-theme-accent/5 hover:-translate-y-1">
                  <div className="relative h-52 overflow-hidden">
                    <img 
                      src={item.imageUrl} 
                      alt={item.name} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                    />
                    <div className="absolute top-3 right-3 bg-slate-950/80 backdrop-blur-md px-2.5 py-1 rounded-lg border border-slate-800 text-[10px] font-mono font-bold text-theme-accent uppercase">
                      VERIFIABLE ASSET
                    </div>
                  </div>
                  
                  <div className="p-5 space-y-3">
                    <div>
                      <h3 className="text-lg font-bold text-white truncate font-display">{item.name}</h3>
                      <p className="text-xs text-slate-400">by {item.artist}</p>
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t border-slate-800/60">
                      <div>
                        <span className="text-[9px] font-mono text-slate-500 uppercase block leading-none">Cost Value</span>
                        <p className="text-xl font-bold text-yellow-400">
                          {item.price.toFixed(2)}{' '}
                          <span className="text-xs font-normal text-yellow-500/80">o-coin</span>
                        </p>
                        {selectedFiat && (
                          <span className="text-[10px] text-amber-400/90 font-mono block">
                            ≈ {selectedFiat.symbol}{(item.price * selectedFiat.ratePerOCoin).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {selectedFiat.code}
                          </span>
                        )}
                      </div>

                      <button 
                        onClick={() => handleAcquireItem(item)}
                        disabled={isAcquiringId !== null}
                        className="bg-slate-800 hover:bg-theme-accent text-white hover:text-slate-950 px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer disabled:opacity-50"
                      >
                        {isAcquiring ? "ACQUIRING..." : "ACQUIRE"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: Ledger Logs & BigInt Debugging Console */}
        <div className="lg:col-span-4 space-y-6">
          {/* Cultural Progress & Achievements Breakdown */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-850 rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h4 className="font-display font-bold text-white text-sm flex items-center gap-2">
                <span>🏵️</span> Yoruba Cultural Progress
              </h4>
              <span className="text-[10px] bg-amber-500/10 text-amber-400 font-mono font-bold px-2 py-0.5 rounded-full border border-amber-500/20">
                {getCultureRank(pointsData.total).title.split(' ')[0]}
              </span>
            </div>

            <div className="space-y-3">
              {/* Rank Description */}
              <p className="text-xs text-slate-400 italic">
                "{getCultureRank(pointsData.total).desc}"
              </p>

              {/* Progress to next level */}
              {getCultureRank(pointsData.total).nextLevel ? (
                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between text-[10px] font-mono text-slate-400">
                    <span>NEXT TIER: {getCultureRank(pointsData.total).nextLevel} PTS</span>
                    <span>{Math.round((pointsData.total / getCultureRank(pointsData.total).nextLevel!) * 100)}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-amber-400 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, (pointsData.total / getCultureRank(pointsData.total).nextLevel!) * 100)}%` }}
                    />
                  </div>
                </div>
              ) : (
                <div className="text-[10px] text-amber-400 font-mono py-1">
                  🌟 MAX LEVEL REACHED! Preeminent Sage.
                </div>
              )}

              {/* Breakdown Grid */}
              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800/80">
                  <span className="text-[10px] text-slate-500 font-mono block uppercase">Modules</span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-sm font-bold text-slate-200">{pointsData.modulesCount}/3</span>
                    <span className="text-[9px] text-amber-500 font-mono">+{pointsData.modulesPoints} XP</span>
                  </div>
                </div>

                <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800/80">
                  <span className="text-[10px] text-slate-500 font-mono block uppercase">Sacred Sites</span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-sm font-bold text-slate-200">{pointsData.visitedCount} explored</span>
                    <span className="text-[9px] text-amber-500 font-mono">+{pointsData.landmarksPoints} XP</span>
                  </div>
                </div>

                <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800/80 col-span-2">
                  <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono uppercase mb-1">
                    <span>Oral Speaking & Favorites</span>
                    <span className="text-amber-500">+{pointsData.pronouncedPoints + pointsData.favoritesPoints} XP</span>
                  </div>
                  <div className="text-[11px] text-slate-400 flex justify-between">
                    <span>🗣️ Pronounced: {Math.round(pointsData.pronouncedPoints / 20)} words</span>
                    <span>⭐ Favorites: {Math.round(pointsData.favoritesPoints / 10)} words</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Fiat Currency Simulator */}
          <CurrencyConverter walletBalance={activeWallet.balance} />

          {/* Scrollable Transaction History Card */}
          <TransactionHistory
            walletId={activeWallet.id}
            selectedFiat={selectedFiat}
            refreshKey={txRefreshKey}
          />

          <WalletTrendChart activeWallet={activeWallet} />

          <div className="bg-black/95 rounded-2xl border border-yellow-500/30 overflow-hidden shadow-2xl font-mono text-xs">
            <div className="bg-slate-900 px-4 py-3 flex justify-between items-center border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-400"></span>
                <span className="text-theme-accent text-[10px] font-bold uppercase tracking-wider">DeltaOS Ledger & BigInt Trace</span>
              </div>
              <button
                onClick={handleAuditLedger}
                disabled={isAuditing}
                className="px-2.5 py-1 text-[10px] bg-yellow-400/10 hover:bg-yellow-400 text-yellow-400 hover:text-slate-950 font-bold uppercase tracking-wide rounded-lg border border-yellow-400/20 transition-all cursor-pointer disabled:opacity-50"
              >
                {isAuditing ? "Auditing..." : "Audit Ledger"}
              </button>
            </div>

            {/* Real-time Crypto Audit result card */}
            {auditResult && (
              <div className={`p-4 mx-4 mt-4 rounded-xl border flex flex-col space-y-1.5 transition-all ${
                auditResult.isValid 
                  ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-400' 
                  : 'bg-rose-950/20 border-rose-500/30 text-rose-400'
              }`}>
                <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px]">
                  <span className={`w-2.5 h-2.5 rounded-full ${auditResult.isValid ? 'bg-emerald-400' : 'bg-rose-400'}`}></span>
                  <span>Ledger Integrity: {auditResult.isValid ? "VERIFIED & UNTAMPERED" : "COMPROMISED"}</span>
                </div>
                <p className="text-[10px] text-slate-300 leading-relaxed text-justify">{auditResult.details}</p>
              </div>
            )}
            
            <div className="p-4 space-y-3.5 max-h-[420px] overflow-y-auto leading-relaxed text-[11px]">
              <div className="text-cyan-400 font-bold border-b border-slate-800 pb-1.5 uppercase">
                ⚙ 18-Decimal Fixed-Point Math:
              </div>
              <div className="text-slate-300 space-y-1">
                <p>O-Coin balances utilize explicit <span className="text-theme-accent">NUMERIC(36,18)</span> database representations to completely eliminate floating-point precision loss.</p>
                <div className="p-2.5 bg-slate-900 rounded border border-slate-800 text-[10px]">
                  <span className="text-slate-500 block">// Shifting 18 positions via BigInt:</span>
                  <p className="text-emerald-400">1.000000000000000000 O-Coin</p>
                  <p className="text-slate-400">== 1000000000000000000 BigInt units</p>
                </div>
              </div>

              <div className="text-amber-400 font-bold border-b border-slate-800 pb-1 pb-1.5 uppercase mt-3">
                🗂 DDL & Transaction Stack Logs:
              </div>

              {ledgerLogs.length === 0 ? (
                <div className="text-slate-500 italic text-[10px]">
                  {`-- Ledger logs are idle...`} <br/>
                  {`-- Click "Claim Daily Dividend" or purchase a heritage asset to view the double-entry transaction lifecycle.`}
                </div>
              ) : (
                ledgerLogs.map((log, i) => (
                  <div key={i} className="space-y-0.5 border-b border-slate-900/60 pb-1.5 last:border-0 last:pb-0">
                    <div className="flex justify-between text-[9px] text-slate-500">
                      <span>[{log.timestamp}] OPERATION TRACE</span>
                      <span className={`font-bold ${
                        log.status === 'SUCCESS' ? 'text-emerald-400' : log.status === 'ERROR' ? 'text-red-400' : 'text-cyan-400'
                      }`}>
                        {log.status}
                      </span>
                    </div>
                    <div className="text-yellow-400 font-semibold">{log.command}</div>
                    <div className="text-slate-300 leading-normal">{log.details}</div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quick Informative Card */}
          <div className="bg-theme-card/60 border border-theme-border p-5 rounded-2xl space-y-3 text-xs leading-relaxed">
            <span className="text-[10px] font-mono font-bold tracking-widest text-theme-accent uppercase block">
              Idempotence & Double Submit Protection
            </span>
            <p className="text-theme-secondary text-justify">
              Each marketplace transaction binds a unique cryptography hash into the <span className="font-mono text-white text-[11px]">reference</span> column. If a malicious client tries to submit the same transaction twice, the unique Postgres index immediately aborts the block with a <span className="font-mono text-red-400 text-[11px]">23505 Unique Violation</span> error, rolling back all balance changes.
            </p>
          </div>
        </div>

      </div>

      {/* Haptic Symbolic Gesture Confirmation Modal */}
      <HapticGestureConfirmationModal
        pendingTx={pendingTx}
        onClose={() => setPendingTx(null)}
      />

      {/* Price Threshold Alerts Modal */}
      <PriceAlertModal
        isOpen={isPriceAlertModalOpen}
        onClose={() => setIsPriceAlertModalOpen(false)}
        walletBalance={activeWallet.balance}
      />

      {/* City-State Oja-Oba Modal */}
      <OjaObaCityStateModal
        isOpen={isOjaObaModalOpen}
        onClose={() => setIsOjaObaModalOpen(false)}
        activeWallet={activeWallet}
        onTransactionSuccess={onTransactionSuccess}
      />

      {/* Curator Onboarding Wizard Modal */}
      <CityStateCuratorWizardModal
        isOpen={isCuratorWizardOpen}
        onClose={() => setIsCuratorWizardOpen(false)}
        onCityStateSaved={() => {
          setIsOjaObaModalOpen(true);
        }}
      />

      {/* Google Wallet Vault Modal */}
      <GoogleWalletVaultModal
        isOpen={isGoogleWalletModalOpen}
        onClose={() => setIsGoogleWalletModalOpen(false)}
        activeWallet={activeWallet}
        isRealUserAuthenticated={isRealUserAuthenticated}
        onVaultSuccess={onTransactionSuccess}
      />
    </div>
  );
};

export default EconomySection;
