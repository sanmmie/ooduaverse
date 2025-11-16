
import React from 'react';
import { Section } from '../types';
import { CultureIcon, LanguageIcon, EconomyIcon, IdentityIcon, LearningIcon, DashboardIcon, CloseIcon } from './icons/Icons';

interface SidebarProps {
  activeSection: Section;
  setActiveSection: (section: Section) => void;
  isSidebarOpen: boolean;
  setSidebarOpen: (isOpen: boolean) => void;
}

const navItems = [
  { section: Section.DASHBOARD, icon: <DashboardIcon /> },
  { section: Section.CULTURE, icon: <CultureIcon /> },
  { section: Section.LANGUAGE, icon: <LanguageIcon /> },
  { section: Section.ECONOMY, icon: <EconomyIcon /> },
  { section: Section.IDENTITY, icon: <IdentityIcon /> },
  { section: Section.LEARNING, icon: <LearningIcon /> },
];

const NavItem: React.FC<{
    // FIX: Changed JSX.Element to React.ReactElement to resolve "Cannot find namespace 'JSX'" error.
    item: { section: Section; icon: React.ReactElement };
    isActive: boolean;
    onClick: () => void;
}> = ({ item, isActive, onClick }) => (
    <li>
        <button
            onClick={onClick}
            className={`flex items-center w-full p-3 my-1 rounded-lg transition-all duration-200 ${
                isActive
                ? 'bg-yellow-400 text-slate-950 shadow-lg'
                : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
            }`}
        >
            <span className="w-6 h-6">{item.icon}</span>
            <span className="ml-4 font-medium">{item.section}</span>
        </button>
    </li>
);

const Sidebar: React.FC<SidebarProps> = ({ activeSection, setActiveSection, isSidebarOpen, setSidebarOpen }) => {

  const handleNavItemClick = (section: Section) => {
    setActiveSection(section);
    if(window.innerWidth < 768) { // md breakpoint
        setSidebarOpen(false);
    }
  }

  return (
    <>
      <div
        className={`fixed inset-0 bg-black/60 z-30 md:hidden transition-opacity duration-300 ${isSidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setSidebarOpen(false)}
      ></div>
      <aside className={`fixed top-0 left-0 h-full w-64 bg-slate-900/95 backdrop-blur-lg border-r border-slate-700/50 p-4 flex flex-col z-40 transform transition-transform duration-300 md:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between mb-8">
            <div className="text-center">
                <h1 className="text-3xl font-display text-white">OoduaVerse</h1>
                <p className="text-xs text-yellow-400/80 tracking-wider">Powered by DeltaOS</p>
            </div>
            <button onClick={() => setSidebarOpen(false)} className="md:hidden text-slate-400 hover:text-white">
                <CloseIcon />
            </button>
        </div>
        <nav className="flex-1">
          <ul>
            {navItems.map((item) => (
              <NavItem 
                key={item.section}
                item={item}
                isActive={activeSection === item.section}
                onClick={() => handleNavItemClick(item.section)}
              />
            ))}
          </ul>
        </nav>
        <div className="mt-auto text-center text-xs text-slate-500">
            <p>&copy; {new Date().getFullYear()} OoduaVerse Initiative.</p>
            <p>A testament to Yorùbá ingenuity.</p>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;