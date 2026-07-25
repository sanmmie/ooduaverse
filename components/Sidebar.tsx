
import React from 'react';
import { Section } from '../types';
import { CultureIcon, LanguageIcon, EconomyIcon, IdentityIcon, LearningIcon, DashboardIcon, CloseIcon, MailIcon, SocialIcon } from './icons/Icons';
import { useLanguage } from './LanguageContext';

interface SidebarProps {
  activeSection: Section;
  setActiveSection: (section: Section) => void;
  isSidebarOpen: boolean;
  setSidebarOpen: (isOpen: boolean) => void;
  onFeedbackOpen: () => void;
  isGuest?: boolean;
}

const navItems = [
  { section: Section.DASHBOARD, icon: <DashboardIcon /> },
  { section: Section.SOCIAL, icon: <SocialIcon /> },
  { section: Section.CULTURE, icon: <CultureIcon /> },
  { section: Section.LANGUAGE, icon: <LanguageIcon /> },
  { section: Section.ECONOMY, icon: <EconomyIcon /> },
  { section: Section.IDENTITY, icon: <IdentityIcon /> },
  { section: Section.LEARNING, icon: <LearningIcon /> },
  { section: Section.MESSENGER, icon: <MailIcon /> },
];

const NavItem: React.FC<{
    // FIX: Changed JSX.Element to React.ReactElement to resolve "Cannot find namespace 'JSX'" error.
    item: { section: Section; icon: React.ReactElement };
    isActive: boolean;
    isLocked?: boolean;
    onClick: () => void;
}> = ({ item, isActive, isLocked, onClick }) => {
    const { t } = useLanguage();
    return (
    <li>
        <button
            onClick={onClick}
            className={`group relative flex items-center justify-between w-full p-3 my-1 rounded-lg transition-all duration-300 cursor-pointer overflow-hidden border border-transparent ${
                isActive
                ? 'bg-theme-accent text-slate-950 shadow-[0_0_20px_rgba(250,204,21,0.45)] font-semibold border-theme-accent/30'
                : 'text-theme-secondary hover:bg-theme-accent/5 hover:text-theme-accent hover:shadow-[0_0_15px_rgba(250,204,21,0.2)] hover:border-theme-accent/25'
            }`}
        >
            {/* Bioluminescent soft glowing orb sliding into view on hover */}
            {!isActive && (
              <span className="absolute -left-12 top-1/2 -translate-y-1/2 w-24 h-24 bg-theme-accent/10 rounded-full blur-xl group-hover:left-[-10px] transition-all duration-500 pointer-events-none" />
            )}

            <div className="flex items-center min-w-0 relative z-10">
                <span className={`w-6 h-6 shrink-0 transition-transform duration-300 group-hover:scale-110 ${isActive ? 'text-slate-950' : 'text-theme-accent/75 group-hover:text-theme-accent animate-pulse-subtle'}`}>
                    {item.icon}
                </span>
                <span className="ml-4 font-medium text-left truncate">{t(`Section.${item.section}`, item.section)}</span>
            </div>
            {isLocked && (
                <span 
                  className={`text-[10px] font-mono leading-none px-1 py-0.5 rounded ml-1.5 shrink-0 select-none relative z-10 ${
                    isActive ? 'text-slate-950 opacity-80' : 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20'
                  }`}
                  title="Guest Lock"
                >
                  🔒
                </span>
            )}
        </button>
    </li>
);
};

const Sidebar: React.FC<SidebarProps> = ({ activeSection, setActiveSection, isSidebarOpen, setSidebarOpen, onFeedbackOpen, isGuest }) => {
  const { lang, toggleLang, t } = useLanguage();

  const handleNavItemClick = (section: Section) => {
    setActiveSection(section);
    if(window.innerWidth < 768) { // md breakpoint
        setSidebarOpen(false);
    }
  }

  const coreSections = [
    Section.CULTURE,
    Section.LANGUAGE,
    Section.ECONOMY,
    Section.LEARNING,
    Section.MESSENGER
  ];

  return (
    <>
      <div
        className={`fixed inset-0 bg-black/60 z-30 md:hidden transition-opacity duration-300 ${isSidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setSidebarOpen(false)}
      ></div>
      <aside className={`fixed top-0 left-0 h-full w-64 bg-theme-sidebar/95 backdrop-blur-lg border-r border-theme-border p-4 flex flex-col z-40 transform transition-transform duration-300 md:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between mb-6">
            <div className="text-center w-full">
                <h1 className="text-3xl font-display text-theme-primary transition-colors duration-300">OoduaVerse</h1>
                <p className="text-xs text-theme-accent/80 tracking-wider font-mono mt-0.5">{t('sidebar.tagline', 'Powered by DeltaOS')}</p>
            </div>
            <button onClick={() => setSidebarOpen(false)} className="md:hidden text-theme-secondary hover:text-theme-primary">
                <CloseIcon />
            </button>
        </div>
        <nav className="flex-1 overflow-y-auto pr-1 custom-scrollbar">
          <ul>
            {navItems.map((item) => {
              const isLocked = isGuest && coreSections.includes(item.section);
              return (
                <NavItem 
                  key={item.section}
                  item={item}
                  isActive={activeSection === item.section}
                  isLocked={isLocked}
                  onClick={() => handleNavItemClick(item.section)}
                />
              );
            })}
          </ul>
        </nav>
        <div className="mt-auto pt-4 border-t border-theme-border text-center text-xs text-theme-secondary">
            {/* Quick i18n Language Toggle Button */}
            <button
              onClick={toggleLang}
              className="w-full mb-2.5 py-2 px-3 bg-theme-card hover:bg-yellow-400 hover:text-slate-950 text-theme-primary font-bold rounded-xl transition-all duration-300 border border-theme-border flex items-center justify-between gap-2 shadow-sm cursor-pointer group"
              title="Toggle interface language"
            >
              <div className="flex items-center gap-2">
                <span className="text-sm">{lang === 'YO' ? '🟢' : '🇳🇬'}</span>
                <span className="font-mono text-[11px] font-bold">{t('sidebar.language_toggle', 'Language / Èdè')}</span>
              </div>
              <span className="text-[11px] font-bold text-theme-accent group-hover:text-slate-950 px-2 py-0.5 rounded bg-theme-main/50 group-hover:bg-slate-950/10">
                {lang === 'YO' ? 'Yorùbá' : 'English'}
              </span>
            </button>

            <button
                onClick={onFeedbackOpen}
                className="w-full mb-3.5 py-2 px-3 bg-theme-card/60 hover:bg-theme-accent hover:text-slate-950 text-theme-primary font-semibold rounded-xl transition-all duration-300 border border-theme-border flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
                </svg>
                <span>{t('sidebar.report', 'Report & Suggest')}</span>
            </button>
            <p className="mb-1">{t('sidebar.copyright', `© ${new Date().getFullYear()} OoduaVerse Initiative.`)}</p>
            <p className="text-[11px] text-theme-secondary/80">{t('sidebar.ingenuity', 'A testament to Yorùbá ingenuity.')}</p>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;