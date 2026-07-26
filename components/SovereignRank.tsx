import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { DbUser, DbWallet } from '../services/authMockService';
import { useToast } from './Toast';

export interface RankTier {
  id: string;
  tierNumber: number;
  title: string;
  yorubaTitle: string;
  icon: string;
  minXp: number;
  maxXp: number;
  colorHex: string;
  gradientCss: string;
  description: string;
  perks: string[];
}

export const SOVEREIGN_RANKS: RankTier[] = [
  {
    id: 'tier_1',
    tierNumber: 1,
    title: 'Returned Citizen',
    yorubaTitle: 'Ọmọ Oodua',
    icon: '🌱',
    minXp: 0,
    maxXp: 149,
    colorHex: '#34d399',
    gradientCss: 'from-emerald-950 via-slate-900 to-slate-950',
    description: 'A newly welcomed citizen of the digital diaspora laying roots in Ile-Ife.',
    perks: ['Basic OoduaID Passport', 'Access to Public Social Feed', 'O-Coin Wallet Creation']
  },
  {
    id: 'tier_2',
    tierNumber: 2,
    title: 'Cultural Guardian',
    yorubaTitle: 'Olúṣọ́',
    icon: '🔥',
    minXp: 150,
    maxXp: 349,
    colorHex: '#f59e0b',
    gradientCss: 'from-amber-950 via-slate-900 to-slate-950',
    description: 'An active contributor safeguarding traditional knowledge and participating in daily learning streaks.',
    perks: ['Custom Oríki Praise Chants', 'Direct Messaging Privileges', 'Marketplace Stall Browsing']
  },
  {
    id: 'tier_3',
    tierNumber: 3,
    title: 'Valiant Warrior',
    yorubaTitle: 'Akogun',
    icon: '🛡️',
    minXp: 350,
    maxXp: 599,
    colorHex: '#eab308',
    gradientCss: 'from-yellow-950 via-slate-900 to-slate-950',
    description: 'A dedicated champion of OoduaVerse who actively broadcasts, trades, and communicates across kingdoms.',
    perks: ['Royal Attire Customization', 'City-State Curator Wizard Access', 'High-Security Encryption Badge']
  },
  {
    id: 'tier_4',
    tierNumber: 4,
    title: 'Sovereign Elder',
    yorubaTitle: 'Olóyè',
    icon: '⚜️',
    minXp: 600,
    maxXp: 999,
    colorHex: '#a855f7',
    gradientCss: 'from-purple-950 via-slate-900 to-slate-950',
    description: 'A respected leader whose contributions guide community discussions and economic trade volume.',
    perks: ['Sovereign Passport PDF Issuance', 'Priority Oracle AI Queries', 'Moderation Reporting Power']
  },
  {
    id: 'tier_5',
    tierNumber: 5,
    title: 'Pioneer Leader',
    yorubaTitle: 'Àṣíwájú',
    icon: '👑',
    minXp: 1000,
    maxXp: 99999,
    colorHex: '#f43f5e',
    gradientCss: 'from-rose-950 via-amber-950 to-slate-950',
    description: 'The pinnacle of cultural mastery and community contribution in OoduaVerse.',
    perks: ['Pioneer Crown Badge', 'Custom City-State Landmarker', 'Lifetime Royalty Recognition']
  }
];

interface SovereignRankProps {
  currentUser: DbUser;
  activeWallet: DbWallet;
}

export const SovereignRank: React.FC<SovereignRankProps> = ({ currentUser, activeWallet }) => {
  const toast = useToast();
  const [selectedRankModal, setSelectedRankModal] = useState<RankTier | null>(null);

  // Helper to read learning streak
  const getStreakCount = () => {
    try {
      const saved = localStorage.getItem('ooduaverse_learning_streak_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.currentStreak === 'number') {
          return parsed.currentStreak;
        }
      }
    } catch (e) {}
    return 3;
  };

  // Helper to count messenger activity
  const getMessengerActivityCount = () => {
    try {
      const savedSent = localStorage.getItem('ooduaverse_sent_messages');
      if (savedSent) {
        const parsed = JSON.parse(savedSent);
        if (Array.isArray(parsed)) return parsed.length;
      }
    } catch (e) {}
    return 1;
  };

  const streak = getStreakCount();
  const msgCount = getMessengerActivityCount();
  const walletBalance = activeWallet?.balanceInOCoin || 250;
  const hasOriki = !!currentUser?.oriki;
  const hasAttire = !!currentUser?.attire;

  // Calculate Sovereign Contribution Points (XP)
  const streakPoints = streak * 30;
  const messengerPoints = msgCount * 25;
  const heritagePoints = (hasOriki ? 100 : 0) + (hasAttire ? 100 : 0) + 50; // base passport bound
  const economicPoints = Math.min(300, Math.floor(walletBalance / 2));
  const totalXp = streakPoints + messengerPoints + heritagePoints + economicPoints;

  // Find Current Rank Tier
  const currentRank = SOVEREIGN_RANKS.find(
    (r) => totalXp >= r.minXp && totalXp <= r.maxXp
  ) || SOVEREIGN_RANKS[0];

  const nextRankIndex = SOVEREIGN_RANKS.findIndex((r) => r.id === currentRank.id) + 1;
  const nextRank = SOVEREIGN_RANKS[nextRankIndex] || null;

  // Calculate progress percent to next rank
  let rankProgress = 100;
  if (nextRank) {
    const range = nextRank.minXp - currentRank.minXp;
    const progressInCurrent = totalXp - currentRank.minXp;
    rankProgress = Math.min(100, Math.max(0, Math.round((progressInCurrent / range) * 100)));
  }

  return (
    <div className="bg-theme-card border border-theme-border rounded-2xl p-6 shadow-2xl space-y-6 text-left relative overflow-hidden">
      {/* Background Accent Glow */}
      <div className="absolute top-0 right-0 -mt-12 -mr-12 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header Bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-theme-border/60 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{currentRank.icon}</span>
            <h3 className="text-xl font-extrabold text-theme-primary font-display">
              Sovereign Rank: {currentRank.title}
            </h3>
            <span
              className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black uppercase tracking-widest border"
              style={{
                color: currentRank.colorHex,
                borderColor: `${currentRank.colorHex}50`,
                backgroundColor: `${currentRank.colorHex}15`
              }}
            >
              {currentRank.yorubaTitle}
            </span>
          </div>
          <p className="text-xs text-theme-secondary max-w-xl">
            Dynamic citizenship rank calculated from your daily learning streaks, cultural contributions, messenger missives, and O-Coin ledger activity.
          </p>
        </div>

        {/* Total XP Badge */}
        <div className="px-4 py-2.5 bg-slate-950 border border-amber-500/30 rounded-xl text-center shrink-0 shadow-inner">
          <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider block">
            Contribution Score
          </span>
          <span className="text-2xl font-black font-display text-white tracking-wider">
            {totalXp} <span className="text-xs font-mono text-amber-400">XP</span>
          </span>
        </div>
      </div>

      {/* Rank Progress Bar & Next Level Target */}
      <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap justify-between items-center text-xs font-mono">
          <span className="text-slate-300 font-bold flex items-center gap-1.5">
            <span>Tier {currentRank.tierNumber}: {currentRank.title} ({currentRank.yorubaTitle})</span>
          </span>
          {nextRank ? (
            <span className="text-amber-400 font-semibold">
              Next Rank: {nextRank.title} ({nextRank.minXp - totalXp} XP Needed)
            </span>
          ) : (
            <span className="text-rose-400 font-bold">✨ Pinnacle Rank Achieved</span>
          )}
        </div>

        {/* Progress Track */}
        <div className="w-full h-3 bg-slate-900 rounded-full overflow-hidden p-0.5 border border-slate-800 relative">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 transition-all duration-700 shadow-md"
            style={{ width: `${rankProgress}%` }}
          />
        </div>

        <div className="flex justify-between text-[10px] font-mono text-slate-500">
          <span>{currentRank.minXp} XP</span>
          <span>{rankProgress}% Progress</span>
          <span>{nextRank ? `${nextRank.minXp} XP` : 'MAX'}</span>
        </div>
      </div>

      {/* Contribution Breakdown Badges */}
      <div>
        <h4 className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider mb-3">
          Sovereign Activity Pillars
        </h4>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* Pillar 1: Learning Streaks */}
          <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl space-y-1 text-center">
            <span className="text-xl">📜</span>
            <div className="text-xs font-bold text-white">Linguistic Scholar</div>
            <div className="text-[10px] font-mono text-amber-400 font-bold">{streak} Days ({streakPoints} XP)</div>
          </div>

          {/* Pillar 2: Messenger Activity */}
          <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl space-y-1 text-center">
            <span className="text-xl">✉️</span>
            <div className="text-xs font-bold text-white">Heritage Messenger</div>
            <div className="text-[10px] font-mono text-amber-400 font-bold">{msgCount} Missives ({messengerPoints} XP)</div>
          </div>

          {/* Pillar 3: Ancestral Heritage */}
          <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl space-y-1 text-center">
            <span className="text-xl">🎺</span>
            <div className="text-xs font-bold text-white">Ancestral Lore</div>
            <div className="text-[10px] font-mono text-amber-400 font-bold">
              {hasOriki && hasAttire ? 'Full Bound' : 'Partial'} ({heritagePoints} XP)
            </div>
          </div>

          {/* Pillar 4: Economic Ledger */}
          <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl space-y-1 text-center">
            <span className="text-xl">💰</span>
            <div className="text-xs font-bold text-white">O-Coin Vault</div>
            <div className="text-[10px] font-mono text-amber-400 font-bold">{walletBalance} Ọ-Coin ({economicPoints} XP)</div>
          </div>
        </div>
      </div>

      {/* Rank Hierarchy Badges Grid */}
      <div>
        <h4 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider mb-3">
          Sovereign Rank Hierarchy & Badges
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
          {SOVEREIGN_RANKS.map((rank) => {
            const isCurrent = rank.id === currentRank.id;
            const isUnlocked = totalXp >= rank.minXp;

            return (
              <button
                key={rank.id}
                type="button"
                onClick={() => setSelectedRankModal(rank)}
                className={`p-3 rounded-xl border text-center transition-all cursor-pointer space-y-1 relative ${
                  isCurrent
                    ? 'bg-gradient-to-b from-amber-500/20 via-slate-900 to-slate-950 border-amber-400 shadow-lg ring-1 ring-amber-400/50'
                    : isUnlocked
                    ? 'bg-slate-900/60 border-slate-700 hover:border-slate-500'
                    : 'bg-slate-950/40 border-slate-800 opacity-50 grayscale hover:opacity-75'
                }`}
              >
                {isCurrent && (
                  <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-amber-400 text-slate-950 text-[8px] font-mono font-black px-1.5 py-0.2 rounded uppercase">
                    ACTIVE
                  </span>
                )}
                <div className="text-2xl pt-1">{rank.icon}</div>
                <div className="text-xs font-bold text-white truncate">{rank.title}</div>
                <div className="text-[10px] font-mono italic text-amber-400">{rank.yorubaTitle}</div>
                <div className="text-[9px] font-mono text-slate-500">{rank.minXp}+ XP</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Rank Modal */}
      <AnimatePresence>
        {selectedRankModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-amber-500/40 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 text-left relative overflow-hidden"
            >
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <span className="text-4xl">{selectedRankModal.icon}</span>
                  <div>
                    <h3 className="text-lg font-bold text-white font-display">
                      Tier {selectedRankModal.tierNumber}: {selectedRankModal.title}
                    </h3>
                    <p className="text-xs font-mono text-amber-400 font-semibold italic">
                      {selectedRankModal.yorubaTitle} Honorific
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedRankModal(null)}
                  className="p-1 text-slate-400 hover:text-white rounded bg-slate-800"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3 bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs">
                <p className="text-slate-300 leading-relaxed">
                  {selectedRankModal.description}
                </p>

                <div className="border-t border-slate-800 pt-2 space-y-1">
                  <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider block">
                    Sovereign Privileges & Perks:
                  </span>
                  {selectedRankModal.perks.map((perk, idx) => (
                    <div key={idx} className="flex items-center gap-1.5 text-slate-400">
                      <span className="text-emerald-400">✓</span>
                      <span>{perk}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-between items-center text-xs font-mono border-t border-slate-800 pt-3">
                <span className="text-slate-400">Threshold:</span>
                <span className="text-amber-400 font-bold">{selectedRankModal.minXp} Contribution XP</span>
              </div>

              <button
                onClick={() => setSelectedRankModal(null)}
                className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono font-bold text-xs uppercase rounded-xl transition-all cursor-pointer"
              >
                Close Rank Inspector
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
