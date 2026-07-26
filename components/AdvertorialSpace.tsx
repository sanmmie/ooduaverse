import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Section } from '../types';

export interface AdvertItem {
  id: string;
  sponsorName: string;
  sponsorLogo: string;
  badgeTag: string;
  title: string;
  description: string;
  ctaText: string;
  targetSection: Section;
  gradientBg: string;
  accentColor: string;
}

const ADVERTS: AdvertItem[] = [
  {
    id: 'ocoin_vaults',
    sponsorName: 'DeltaOS Financial Network',
    sponsorLogo: '💰',
    badgeTag: 'PARTNER ADVERTORIAL',
    title: 'Earn 12.5% Yield on O-Coin Vaults',
    description: 'Lock your O-Coin reserves into decentralized Yorùbá trade pools. Earn quarterly yield backed by smart contracts.',
    ctaText: 'Explore Economy',
    targetSection: Section.ECONOMY,
    gradientBg: 'from-amber-950/40 via-slate-900 to-slate-900',
    accentColor: 'border-amber-500/40 text-amber-400'
  },
  {
    id: 'yorubagpt_pro',
    sponsorName: 'Oodua AI Research Labs',
    sponsorLogo: '🤖',
    badgeTag: 'SPONSORED TECH',
    title: 'YorubaGPT Neural Audio Synthesizer',
    description: 'Experience instant Yorùbá speech synthesis and dialect translation across 12 royal kingdoms.',
    ctaText: 'Start Learning',
    targetSection: Section.LANGUAGE,
    gradientBg: 'from-blue-950/40 via-slate-900 to-slate-900',
    accentColor: 'border-blue-500/40 text-blue-400'
  },
  {
    id: 'ife_summit',
    sponsorName: 'Ile-Ife Cultural Foundation',
    sponsorLogo: '👑',
    badgeTag: 'GLOBAL EVENT',
    title: 'Ile-Ife Ancestral Summit 2026',
    description: 'Join thousands of diaspora citizens in sacred digital shrines. Claim your holographic festival seat.',
    ctaText: 'View Culture',
    targetSection: Section.CULTURE,
    gradientBg: 'from-purple-950/40 via-slate-900 to-slate-900',
    accentColor: 'border-purple-500/40 text-purple-400'
  },
  {
    id: 'oransey_mail',
    sponsorName: 'Òranṣé Relayer Network',
    sponsorLogo: '✉️',
    badgeTag: 'PROMOTION',
    title: 'Òranṣé Encrypted Gmail Invitations',
    description: 'Send custom Yorùbá heritage certificates and wedding invitations with real-time Gmail delivery.',
    ctaText: 'Launch Messenger',
    targetSection: Section.MESSENGER,
    gradientBg: 'from-emerald-950/40 via-slate-900 to-slate-900',
    accentColor: 'border-emerald-500/40 text-emerald-400'
  }
];

interface AdvertorialSpaceProps {
  setActiveSection: (section: Section) => void;
  compact?: boolean;
}

export const AdvertorialSpace: React.FC<AdvertorialSpaceProps> = ({ setActiveSection, compact = false }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  useEffect(() => {
    if (isPaused || isMinimized) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % ADVERTS.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [isPaused, isMinimized]);

  const activeAd = ADVERTS[currentIndex];

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % ADVERTS.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + ADVERTS.length) % ADVERTS.length);
  };

  if (isMinimized) {
    return (
      <div className="bg-slate-950/80 border-b border-amber-500/30 px-4 py-1.5 flex items-center justify-between text-xs font-mono">
        <div className="flex items-center gap-2">
          <span className="text-amber-400 animate-pulse">📢</span>
          <span className="text-slate-300 font-semibold">
            Sponsored Advertorial: <span className="text-amber-300">{activeAd.title}</span>
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveSection(activeAd.targetSection)}
            className="text-amber-400 hover:underline font-bold text-[11px]"
          >
            {activeAd.ctaText} →
          </button>
          <button
            type="button"
            onClick={() => setIsMinimized(false)}
            className="text-slate-400 hover:text-white px-2 py-0.5 rounded bg-slate-800 text-[10px]"
          >
            Expand Ads
          </button>
        </div>
      </div>
    );
  }

  return (
    <div 
      className={`relative bg-gradient-to-r ${activeAd.gradientBg} border-b border-theme-border/80 shadow-md transition-all duration-500 overflow-hidden ${
        compact ? 'p-2.5 sm:p-3' : 'p-3.5 sm:p-4'
      }`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-3 relative z-10">
        
        {/* Left Side: Tag & Sponsor info */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-slate-950/80 border border-slate-700/80 flex items-center justify-center text-lg shrink-0 shadow-inner">
            {activeAd.sponsorLogo}
          </div>

          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-[9px] font-mono font-bold tracking-widest uppercase px-2 py-0.5 rounded-full border bg-slate-950/80 ${activeAd.accentColor}`}>
                {activeAd.badgeTag}
              </span>
              <span className="text-[10px] text-slate-400 font-mono truncate">
                by {activeAd.sponsorName}
              </span>
            </div>

            <h4 className="text-xs sm:text-sm font-bold text-white font-display truncate">
              {activeAd.title}
            </h4>

            {!compact && (
              <p className="text-[11px] text-slate-300 line-clamp-1 leading-tight hidden lg:block">
                {activeAd.description}
              </p>
            )}
          </div>
        </div>

        {/* Right Side: CTA Button, Navigation Controls, and Minimize */}
        <div className="flex items-center gap-3 shrink-0 self-end md:self-center w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 border-slate-800/60 pt-2 md:pt-0">
          {/* Slide Indicator Dots */}
          <div className="flex items-center gap-1.5">
            {ADVERTS.map((ad, idx) => (
              <button
                key={ad.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  currentIndex === idx ? 'w-5 bg-amber-400' : 'w-1.5 bg-slate-700 hover:bg-slate-500'
                }`}
                title={ad.sponsorName}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              className="w-6 h-6 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-slate-300 flex items-center justify-center text-xs transition-all cursor-pointer"
              title="Previous Advert"
            >
              ‹
            </button>

            <button
              type="button"
              onClick={() => setActiveSection(activeAd.targetSection)}
              className="px-3.5 py-1.5 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-mono font-bold text-xs rounded-xl shadow-md transition-all hover:scale-105 cursor-pointer flex items-center gap-1.5"
            >
              <span>{activeAd.ctaText}</span>
              <span className="text-[10px]">➔</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="w-6 h-6 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-slate-300 flex items-center justify-center text-xs transition-all cursor-pointer"
              title="Next Advert"
            >
              ›
            </button>

            <button
              type="button"
              onClick={() => setIsMinimized(true)}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800/80 text-xs transition-all cursor-pointer ml-1"
              title="Minimize Advert Space"
            >
              ✕
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
