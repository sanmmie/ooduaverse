
import React from 'react';
import { Section } from '../types';
import { MenuIcon } from './icons/Icons';

interface HeaderProps {
    activeSection: Section;
    setSidebarOpen: (isOpen: boolean) => void;
}

const Header: React.FC<HeaderProps> = ({ activeSection, setSidebarOpen }) => {
  return (
    <header className="flex items-center justify-between p-4 bg-slate-950/50 backdrop-blur-sm border-b border-slate-800/50 sticky top-0 z-20">
      <div className="flex items-center">
        <button onClick={() => setSidebarOpen(true)} className="md:hidden mr-4 text-slate-400 hover:text-white">
          <MenuIcon />
        </button>
        <h2 className="text-xl font-bold text-white tracking-wide">{activeSection}</h2>
      </div>
      <div className="flex items-center space-x-4">
        <span className="text-sm font-medium text-slate-300 hidden sm:block">Welcome, Adéolá</span>
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-yellow-400 to-orange-600 flex items-center justify-center ring-2 ring-slate-700">
            <img src="https://picsum.photos/seed/yoruba-profile/40/40" alt="User Avatar" className="w-9 h-9 rounded-full" />
        </div>
      </div>
    </header>
  );
};

export default Header;
