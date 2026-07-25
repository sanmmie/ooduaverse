import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { DbUser, DbWallet } from '../services/authMockService';
import { useToast } from './Toast';

export interface AchievementBadge {
  id: string;
  title: string;
  yorubaName: string;
  category: 'learning' | 'identity' | 'heritage' | 'communication';
  icon: string;
  description: string;
  lore: string;
  requirement: string;
  isUnlocked: boolean;
  progressText?: string;
  progressPercent?: number;
  unlockedAt?: string;
}

interface AchievementBadgesProps {
  currentUser: DbUser;
  activeWallet: DbWallet;
}

export const AchievementBadges: React.FC<AchievementBadgesProps> = ({ currentUser, activeWallet }) => {
  const toast = useToast();
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'learning' | 'identity' | 'heritage' | 'communication'>('all');
  const [activeModalBadge, setActiveModalBadge] = useState<AchievementBadge | null>(null);

  // Read Learning Streak from localStorage
  const getStreakData = () => {
    try {
      const saved = localStorage.getItem('ooduaverse_learning_streak_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.currentStreak === 'number') {
          return parsed;
        }
      }
    } catch (e) {}
    return { currentStreak: 3, maxStreak: 5 };
  };

  const streakData = getStreakData();
  const maxStreak = Math.max(streakData.currentStreak || 0, streakData.maxStreak || 0);

  // Check Messenger Draft or sent status
  const hasMessengerInteraction = () => {
    try {
      const savedDraft = localStorage.getItem('ooduaverse_messenger_draft');
      if (savedDraft) return true;
    } catch (e) {}
    return false;
  };

  // Build Badges array
  const badges: AchievementBadge[] = [
    {
      id: 'streak_1',
      title: 'First Steps Scholar',
      yorubaName: 'Àkọ́kọ́ Àkàwé',
      category: 'learning',
      icon: '📜',
      description: 'Logged your first day of cultural lessons in the Yorùbá Academy.',
      lore: 'The longest journey begins with a single step into the ancestral wisdom of Ile-Ife.',
      requirement: 'Achieve a 1-day learning streak',
      isUnlocked: maxStreak >= 1,
      progressText: `${Math.min(maxStreak, 1)} / 1 Day Streak`,
      progressPercent: Math.min(100, Math.round((maxStreak / 1) * 100)),
      unlockedAt: maxStreak >= 1 ? 'Active Ledger Record' : undefined
    },
    {
      id: 'streak_3',
      title: 'Dedicated Scholar',
      yorubaName: 'Olùyọ̀ṣìn',
      category: 'learning',
      icon: '🔥',
      description: 'Maintained a 3-day consecutive learning streak in OoduaVerse.',
      lore: 'Knowledge like fire grows brighter when fed continuously by dedicated seekers of truth.',
      requirement: 'Achieve a 3-day learning streak',
      isUnlocked: maxStreak >= 3,
      progressText: `${Math.min(maxStreak, 3)} / 3 Days Streak`,
      progressPercent: Math.min(100, Math.round((maxStreak / 3) * 100)),
      unlockedAt: maxStreak >= 3 ? 'Active Ledger Record' : undefined
    },
    {
      id: 'streak_7',
      title: 'Sage Scholar',
      yorubaName: 'Ọ̀gbọ́n Òfin',
      category: 'learning',
      icon: '🌟',
      description: 'Reached a full week (7 days) of daily cultural immersion.',
      lore: 'Seven represents completion in ancient cosmology — the mark of an unwavering scholar.',
      requirement: 'Achieve a 7-day learning streak',
      isUnlocked: maxStreak >= 7,
      progressText: `${Math.min(maxStreak, 7)} / 7 Days Streak`,
      progressPercent: Math.min(100, Math.round((maxStreak / 7) * 100)),
      unlockedAt: maxStreak >= 7 ? 'Active Ledger Record' : undefined
    },
    {
      id: 'streak_14',
      title: 'Cultural Master',
      yorubaName: 'Àṣà Master',
      category: 'learning',
      icon: '👑',
      description: 'Sustained 14 consecutive days of deep learning in OoduaVerse.',
      lore: 'A true guardian of Yorùbá heritage whose dedication keeps ancient traditions vibrant.',
      requirement: 'Achieve a 14-day learning streak',
      isUnlocked: maxStreak >= 14,
      progressText: `${Math.min(maxStreak, 14)} / 14 Days Streak`,
      progressPercent: Math.min(100, Math.round((maxStreak / 14) * 100)),
      unlockedAt: maxStreak >= 14 ? 'Active Ledger Record' : undefined
    },
    {
      id: 'passport_bound',
      title: 'Sovereign Citizen',
      yorubaName: 'Akínkanjú',
      category: 'identity',
      icon: '🛡️',
      description: 'Registered a sovereign OoduaID passport with an active O-Coin wallet.',
      lore: 'An authenticated citizen of the digital diaspora with an immutable cryptographic address.',
      requirement: 'Possess an active passport and O-Coin wallet',
      isUnlocked: !!currentUser && !!activeWallet,
      progressText: 'Passport Bound',
      progressPercent: 100,
      unlockedAt: 'DeltaOS Ledger Verified'
    },
    {
      id: 'oriki_generated',
      title: 'Oral Historian',
      yorubaName: 'Arakunrin Oríki',
      category: 'heritage',
      icon: '🎺',
      description: 'Invoked the Gemini AI Oracle to generate and chant your ancestral Oríki praise poem.',
      lore: 'Oríki is the ancestral signature that speaks to the spirit and honors lineage.',
      requirement: 'Generate an Oríki praise poem in Identity Section',
      isUnlocked: !!currentUser?.oriki,
      progressText: currentUser?.oriki ? 'Oríki Chanted & Bound' : 'Not Yet Generated',
      progressPercent: currentUser?.oriki ? 100 : 0,
      unlockedAt: currentUser?.oriki ? 'Oríki Bound' : undefined
    },
    {
      id: 'attire_styled',
      title: 'Royal Weaver',
      yorubaName: 'Aṣọ Ọba',
      category: 'heritage',
      icon: '👘',
      description: 'Styled traditional Yorùbá virtual attire (Agbádá, Iro & Buba, etc.) for your passport.',
      lore: 'Garments woven with sacred colors carry dignity, honor, and royal presence.',
      requirement: 'Generate virtual Yorùbá attire in Identity Section',
      isUnlocked: !!currentUser?.attire,
      progressText: currentUser?.attire ? `${currentUser.attire.category} Modeled` : 'Attire Not Configured',
      progressPercent: currentUser?.attire ? 100 : 0,
      unlockedAt: currentUser?.attire ? 'Attire Bound' : undefined
    },
    {
      id: 'messenger_relayer',
      title: 'Heritage Messenger',
      yorubaName: 'Ìranṣé Relayer',
      category: 'communication',
      icon: '✉️',
      description: 'Dispatched or saved a Yoruba cultural missive in the Messenger Section.',
      lore: 'Carrying missives of goodwill across digital realms like the ancient messengers of Oyo.',
      requirement: 'Compose or dispatch a message in Messenger Section',
      isUnlocked: hasMessengerInteraction(),
      progressText: hasMessengerInteraction() ? 'Missive Drafted / Sent' : 'No Missives Sent',
      progressPercent: hasMessengerInteraction() ? 100 : 0,
      unlockedAt: hasMessengerInteraction() ? 'Messenger Activity Logged' : undefined
    }
  ];

  const unlockedCount = badges.filter(b => b.isUnlocked).length;
  const completionPercentage = Math.round((unlockedCount / badges.length) * 100);

  const filteredBadges = selectedCategory === 'all' 
    ? badges 
    : badges.filter(b => b.category === selectedCategory);

  return (
    <div className="bg-theme-card border border-theme-border rounded-2xl p-6 shadow-xl space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-theme-border/60 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="text-xl font-extrabold text-theme-primary font-display flex items-center gap-2">
              <span>🏆</span>
              <span>Cultural Achievements & Badges</span>
            </h3>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-amber-500/20 text-amber-400 border border-amber-500/30">
              {unlockedCount} / {badges.length} Unlocked
            </span>
          </div>
          <p className="text-xs text-theme-secondary">
            Earn prestigious Yorùbá cultural honors through active daily learning streaks, ancestral Oríki chants, and sovereign passport engagement.
          </p>
        </div>

        {/* Global Progress Bar */}
        <div className="w-full md:w-56 space-y-1.5 shrink-0 bg-theme-main/60 p-3 rounded-xl border border-theme-border/60">
          <div className="flex justify-between text-[11px] font-mono">
            <span className="text-theme-secondary">Cultural Mastery</span>
            <span className="text-amber-400 font-bold">{completionPercentage}%</span>
          </div>
          <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-700">
            <div 
              className="h-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 rounded-full transition-all duration-700 shadow-sm"
              style={{ width: `${completionPercentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* Category Tabs Filter */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all', label: 'All Badges' },
          { key: 'learning', label: '🔥 Learning Streaks' },
          { key: 'identity', label: '🛡️ Sovereign Passport' },
          { key: 'heritage', label: '🎺 Heritage & Arts' },
          { key: 'communication', label: '✉️ Messenger' }
        ].map(cat => (
          <button
            key={cat.key}
            type="button"
            onClick={() => setSelectedCategory(cat.key as any)}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer ${
              selectedCategory === cat.key
                ? 'bg-amber-400 text-slate-950 shadow-md font-bold'
                : 'bg-theme-main/60 text-theme-secondary hover:text-theme-primary border border-theme-border/50'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Badges Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {filteredBadges.map(badge => (
          <div
            key={badge.id}
            onClick={() => {
              setActiveModalBadge(badge);
              if (badge.isUnlocked) {
                toast.info(`Honored Citizen! You hold the ${badge.yorubaName} (${badge.title}) achievement.`, "Badge Inspected");
              }
            }}
            className={`relative p-4 rounded-xl border transition-all duration-300 cursor-pointer flex flex-col justify-between gap-3 ${
              badge.isUnlocked
                ? 'bg-gradient-to-b from-amber-950/20 via-slate-900 to-slate-950 border-amber-500/40 hover:border-amber-400/80 shadow-lg hover:shadow-amber-500/10 hover:-translate-y-1'
                : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700 opacity-65 hover:opacity-85'
            }`}
          >
            {/* Top Bar: Category & Icon */}
            <div className="flex items-start justify-between gap-2">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0 shadow-md ${
                badge.isUnlocked 
                  ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-amber-500/20 ring-2 ring-amber-400/30' 
                  : 'bg-slate-800 text-slate-500 grayscale'
              }`}>
                {badge.icon}
              </div>

              <div className="text-right">
                <span className={`text-[9px] font-mono font-bold tracking-wider uppercase px-2 py-0.5 rounded-full border ${
                  badge.isUnlocked
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}>
                  {badge.isUnlocked ? '✓ Unlocked' : 'Locked'}
                </span>
              </div>
            </div>

            {/* Badge Names & Info */}
            <div className="space-y-1">
              <h4 className="font-extrabold text-sm text-theme-primary leading-tight font-display">
                {badge.title}
              </h4>
              <p className="text-xs font-mono text-amber-400 font-semibold italic">
                {badge.yorubaName}
              </p>
              <p className="text-[11px] text-theme-secondary line-clamp-2 leading-relaxed">
                {badge.description}
              </p>
            </div>

            {/* Progress or Status Bar */}
            <div className="border-t border-theme-border/40 pt-2.5 space-y-1">
              <div className="flex justify-between text-[10px] font-mono">
                <span className="text-theme-secondary truncate max-w-[120px]">{badge.requirement}</span>
                <span className={badge.isUnlocked ? 'text-amber-400 font-bold' : 'text-slate-500'}>
                  {badge.progressText}
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${
                    badge.isUnlocked ? 'bg-amber-400' : 'bg-slate-700'
                  }`}
                  style={{ width: `${badge.progressPercent || 0}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Detail Modal */}
      <AnimatePresence>
        {activeModalBadge && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-amber-500/40 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 text-left relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 -mt-10 -mr-10 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shadow-lg ${
                    activeModalBadge.isUnlocked 
                      ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 ring-2 ring-amber-400/40' 
                      : 'bg-slate-800 text-slate-500'
                  }`}>
                    {activeModalBadge.icon}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white font-display">
                      {activeModalBadge.title}
                    </h3>
                    <p className="text-xs font-mono text-amber-400 font-semibold italic">
                      {activeModalBadge.yorubaName}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveModalBadge(null)}
                  className="text-slate-400 hover:text-white p-1 rounded-lg bg-slate-800 hover:bg-slate-700 transition-all cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3 bg-slate-950/80 p-4 rounded-xl border border-slate-800">
                <p className="text-xs text-slate-300 leading-relaxed">
                  {activeModalBadge.description}
                </p>

                <div className="border-t border-slate-800/80 pt-2">
                  <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider block mb-1">
                    Ancestral Lore & Meaning
                  </span>
                  <p className="text-xs italic text-slate-400 leading-relaxed">
                    "{activeModalBadge.lore}"
                  </p>
                </div>
              </div>

              <div className="flex justify-between items-center text-xs font-mono text-slate-400 border-t border-slate-800 pt-3">
                <span>Unlock Condition:</span>
                <span className="text-amber-400 font-bold">{activeModalBadge.requirement}</span>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModalBadge(null)}
                  className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-mono font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-md"
                >
                  Close Achievement View
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
