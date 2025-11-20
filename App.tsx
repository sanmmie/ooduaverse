
import React, { useState } from 'react';
import { Section } from './types';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import CultureSection from './components/CultureSection';
import LanguageSection from './components/LanguageSection';
import EconomySection from './components/EconomySection';
import IdentitySection from './components/IdentitySection';
import LearningSection from './components/LearningSection';
import Chatbot from './components/Chatbot';
import { ChatbotIcon, CloseIcon } from './components/icons/Icons';

const App: React.FC = () => {
  const [activeSection, setActiveSection] = useState<Section>(Section.DASHBOARD);
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [isChatbotOpen, setChatbotOpen] = useState(false);

  const renderSection = () => {
    switch (activeSection) {
      case Section.DASHBOARD:
        return <Dashboard setActiveSection={setActiveSection} />;
      case Section.CULTURE:
        return <CultureSection />;
      case Section.LANGUAGE:
        return <LanguageSection />;
      case Section.ECONOMY:
        return <EconomySection />;
      case Section.IDENTITY:
        return <IdentitySection />;
      case Section.LEARNING:
        return <LearningSection />;
      default:
        return <Dashboard setActiveSection={setActiveSection} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col md:flex-row">
      <Sidebar activeSection={activeSection} setActiveSection={setActiveSection} isSidebarOpen={isSidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div className="flex-1 flex flex-col transition-all duration-300 md:ml-64">
        <Header activeSection={activeSection} setSidebarOpen={setSidebarOpen} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {renderSection()}
        </main>
      </div>

      <div className="fixed bottom-6 right-6 z-50">
        <button
          onClick={() => setChatbotOpen(!isChatbotOpen)}
          className="bg-yellow-400 text-slate-950 p-4 rounded-full shadow-lg hover:bg-yellow-300 transition-all duration-300 transform hover:scale-110 flex items-center justify-center"
          aria-label={isChatbotOpen ? "Close Chatbot" : "Open Chatbot"}
        >
          {isChatbotOpen ? <CloseIcon /> : <ChatbotIcon />}
        </button>
      </div>
      <Chatbot isOpen={isChatbotOpen} onClose={() => setChatbotOpen(false)} />
    </div>
  );
};

export default App;
