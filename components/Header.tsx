
import React from 'react';
import { Section, UserProfile } from '../types';
import { MenuIcon } from './icons/Icons';
import HeaderSearch from './HeaderSearch';
import { getAvatarById } from './avatars';
import { AmbientSoundController } from './AmbientSoundController';
import { useLanguage } from './LanguageContext';

interface HeaderProps {
    activeSection: Section;
    setActiveSection: (section: Section) => void;
    setSidebarOpen: (isOpen: boolean) => void;
    onFeedbackOpen: () => void;
    onLockSession?: () => void;
    onOpenTranscriber?: () => void;
    theme: 'navy' | 'terracotta';
    setTheme: (theme: 'navy' | 'terracotta') => void;
    userProfile: UserProfile;
    isRealUserAuthenticated: boolean;
}

const Header: React.FC<HeaderProps> = ({ activeSection, setActiveSection, setSidebarOpen, onFeedbackOpen, onLockSession, onOpenTranscriber, theme, setTheme, userProfile, isRealUserAuthenticated }) => {
  const { lang, toggleLang, t } = useLanguage();
  const firstName = userProfile.displayName.split(' ')[0];
  const selectedAvatar = getAvatarById(userProfile.avatarId);

  return (
    <header className="flex items-center justify-between p-4 bg-theme-header backdrop-blur-sm border-b border-theme-border sticky top-0 z-20 transition-all duration-300 gap-4">
      <div className="flex items-center shrink-0">
        <button onClick={() => setSidebarOpen(true)} className="md:hidden mr-3 text-theme-secondary hover:text-theme-primary">
          <MenuIcon />
        </button>
        <h2 className="text-lg sm:text-xl font-bold text-theme-primary tracking-wide font-display">
          {t(`Section.${activeSection}`, activeSection)}
        </h2>
      </div>

      {/* Global Search Component */}
      <div className="flex-1 max-w-xs sm:max-w-md mx-auto hidden sm:block">
        <HeaderSearch setActiveSection={setActiveSection} />
      </div>

      <div className="flex items-center space-x-3 shrink-0">
        {/* Mobile Search - Show input on mobile maybe or just rely on search bar wrapper */}
        <div className="sm:hidden max-w-[120px]">
          <HeaderSearch setActiveSection={setActiveSection} />
        </div>

        {/* Global i18n Language Toggle Button */}
        <button
          onClick={toggleLang}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-theme-card hover:bg-yellow-400 hover:text-slate-950 border border-theme-border hover:border-transparent text-theme-primary rounded-xl text-xs font-bold transition-all duration-300 cursor-pointer shadow-sm group shrink-0"
          title={lang === 'YO' ? "Switch entire interface to English" : "Yí gbogbo èdè sí Yorùbá (Switch to Yorùbá)"}
        >
          <span className="text-sm">{lang === 'YO' ? '🟢' : '🇳🇬'}</span>
          <span className="font-mono text-[11px] group-hover:text-slate-950 font-bold">
            {lang === 'YO' ? 'YO' : 'EN'}
          </span>
          <span className="hidden md:inline text-[10px] text-theme-accent group-hover:text-slate-950 font-semibold">
            {lang === 'YO' ? 'Yorùbá' : 'English'}
          </span>
          <span className="text-[10px] opacity-70 group-hover:opacity-100 font-sans">⇄</span>
        </button>

        {/* Ambient traditional percussion synthesizers */}
        <AmbientSoundController />

        {/* Gemini 3.5 Flash Audio Transcriber Button */}
        {onOpenTranscriber && (
          <button
            onClick={onOpenTranscriber}
            className="p-1.5 bg-theme-card hover:bg-theme-accent hover:text-slate-950 border border-theme-border text-theme-accent rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center gap-1"
            title="Transcribe Spoken Speech with Gemini 3.5 Flash"
          >
            <span>🎙️</span>
            <span className="hidden xl:inline font-mono text-[11px]">{t('header.audio_ai', 'Audio AI')}</span>
          </button>
        )}

        {/* Premium Theme Selector */}
        <div className="flex items-center bg-theme-card/60 border border-theme-border p-1 rounded-xl transition-all duration-300">
          <button
            onClick={() => setTheme('navy')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all duration-300 cursor-pointer ${
              theme === 'navy'
                ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20 shadow-inner'
                : 'text-theme-secondary hover:text-theme-primary border border-transparent'
            }`}
            title="Deep-Space Navy Theme"
          >
            <span className="w-2 h-2 rounded-full bg-blue-500"></span>
            <span className="hidden lg:inline text-[11px]">{t('header.navy_theme', 'Navy')}</span>
          </button>
          <button
            onClick={() => setTheme('terracotta')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all duration-300 cursor-pointer ${
              theme === 'terracotta'
                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-inner'
                : 'text-theme-secondary hover:text-theme-primary border border-transparent'
            }`}
            title="Traditional Oodua Terracotta Theme"
          >
            <span className="w-2 h-2 rounded-full bg-amber-600"></span>
            <span className="hidden lg:inline text-[11px]">{t('header.terracotta_theme', 'Oodua Clay')}</span>
          </button>
        </div>

        <button
          onClick={onFeedbackOpen}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-theme-card hover:bg-yellow-400 hover:text-slate-950 border border-theme-border hover:border-transparent text-theme-primary rounded-lg text-xs font-semibold transition-all duration-300 cursor-pointer"
          title="Send Feedback"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
          </svg>
          <span className="hidden sm:inline">{t('header.feedback', 'Feedback')}</span>
        </button>

        {/* Lock Vault Session Button */}
        {onLockSession && (
          <button
            onClick={onLockSession}
            className="p-1.5 bg-theme-card hover:bg-amber-500 hover:text-slate-950 border border-theme-border hover:border-amber-400 text-amber-400 rounded-lg text-xs font-semibold transition-all duration-300 cursor-pointer flex items-center justify-center"
            title="Lock Session Now (Sovereign Vault)"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
            </svg>
          </button>
        )}
        {/* Clickable User Profile Pill */}
        <button
          onClick={() => setActiveSection(Section.IDENTITY)}
          className={`flex items-center gap-2.5 px-3 py-1.5 rounded-xl transition-all duration-300 cursor-pointer group shadow-sm border ${
            isRealUserAuthenticated
              ? 'bg-theme-card hover:bg-theme-card/90 border-emerald-500/30 hover:border-emerald-400/60'
              : 'bg-theme-card hover:bg-theme-card/90 border-theme-border hover:border-yellow-400/60'
          }`}
          title={
            isRealUserAuthenticated
              ? `Signed in as ${userProfile.displayName}. Click to view Sovereign Identity Passport.`
              : "Click to Sign In, Sign Up, or create your Sovereign Passport"
          }
        >
          <div className="text-right hidden sm:block">
            <div className="text-xs font-bold text-theme-primary group-hover:text-yellow-400 transition-colors flex items-center justify-end gap-1 font-display">
              <span>
                {isRealUserAuthenticated
                  ? `${t('header.welcome_citizen', 'Welcome, Citizen')}: ${firstName}`
                  : t('header.welcome_guest', 'Welcome, Guest')}
              </span>
            </div>
            <div className="text-[10px] font-mono flex items-center justify-end gap-1 mt-0.5">
              {isRealUserAuthenticated ? (
                <span className="text-emerald-400 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {t('header.verified', 'OoduaID Verified')}
                </span>
              ) : (
                <span className="text-yellow-400/90 font-medium group-hover:underline flex items-center gap-0.5">
                  {t('header.signin', 'Sign In / Sign Up')}
                  <span className="text-[9px] group-hover:translate-x-0.5 transition-transform">➔</span>
                </span>
              )}
            </div>
          </div>

          <div 
            className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 group-hover:scale-105 shrink-0 overflow-hidden ${
              isRealUserAuthenticated ? 'group-hover:ring-2 group-hover:ring-emerald-400/60' : 'group-hover:ring-2 group-hover:ring-yellow-400/60'
            }`} 
            title={userProfile.customAvatarUrl ? `${userProfile.displayName}'s Camera Photo Avatar` : `${selectedAvatar.name}: ${selectedAvatar.meaning}`}
          >
            {userProfile.customAvatarUrl ? (
              <img
                src={userProfile.customAvatarUrl}
                alt={userProfile.displayName}
                className="w-full h-full object-cover rounded-full"
              />
            ) : (
              selectedAvatar.render("w-9 h-9")
            )}
            {isRealUserAuthenticated && (
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-slate-950 z-10" />
            )}
          </div>
        </button>
      </div>
    </header>
  );
};

export default Header;
