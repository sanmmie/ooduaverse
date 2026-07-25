
import React, { useState, useEffect, useRef } from 'react';
import { Section, UserProfile } from './types';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import { AdvertorialSpace } from './components/AdvertorialSpace';
import Dashboard from './components/Dashboard';
import CultureSection from './components/CultureSection';
import LanguageSection from './components/LanguageSection';
import EconomySection from './components/EconomySection';
import IdentitySection from './components/IdentitySection';
import SocialNetwork from './components/SocialNetwork';
import LearningSection from './components/LearningSection';
import MessengerSection from './components/MessengerSection';
import Chatbot from './components/Chatbot';
import FeedbackModal from './components/FeedbackModal';
import { SessionLockModal } from './components/SessionLockModal';
import { AudioTranscriberModal } from './components/AudioTranscriberModal';
import { CoreSectionGate } from './components/CoreSectionGate';
import { ChatbotIcon, CloseIcon } from './components/icons/Icons';
import { ToastProvider } from './components/Toast';
import { LanguageProvider } from './components/LanguageContext';
import ScrollToTop from './components/ScrollToTop';
import { 
  initializeSovereignDatabase, 
  getDbUsers, 
  getDbWallets, 
  DbUser, 
  DbWallet,
  simulateAuthAndRegister
} from './services/authMockService';
import { initAuth } from './services/gmailService';

import { motion, AnimatePresence } from 'motion/react';

const AppContent: React.FC = () => {
  const [activeSection, setActiveSection] = useState<Section>(Section.DASHBOARD);
  const mainScrollRef = useRef<HTMLElement>(null);
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [isChatbotOpen, setChatbotOpen] = useState(false);
  const [isFeedbackOpen, setFeedbackOpen] = useState(false);
  const [isTranscriberOpen, setTranscriberOpen] = useState(false);
  const [isSessionLocked, setIsSessionLocked] = useState(false);
  const [theme, setTheme] = useState<'navy' | 'terracotta'>(() => {
    return (localStorage.getItem('ooduaverse_theme') as 'navy' | 'terracotta') || 'navy';
  });

  // Track active user ID using authMockService (defaulting to the seeded user)
  const [activeUserId, setActiveUserId] = useState<string>(() => {
    initializeSovereignDatabase();
    const savedId = localStorage.getItem('ov_active_user_id');
    if (savedId) {
      const users = getDbUsers();
      if (users.some(u => u.id === savedId)) {
        return savedId;
      }
    }
    return "adeola-akinwande-uuid";
  });

  const [currentUser, setCurrentUser] = useState<DbUser>(() => {
    initializeSovereignDatabase();
    const users = getDbUsers();
    return users.find(u => u.id === activeUserId) || users[0];
  });

  const [currentWallet, setCurrentWallet] = useState<DbWallet>(() => {
    initializeSovereignDatabase();
    const wallets = getDbWallets();
    return wallets.find(w => w.userId === activeUserId) || wallets[0];
  });

  const [isRealUserAuthenticated, setIsRealUserAuthenticated] = useState<boolean>(false);

  // Keep state synchronized
  const refreshSession = () => {
    const savedId = localStorage.getItem('ov_active_user_id') || "adeola-akinwande-uuid";
    const users = getDbUsers();
    const wallets = getDbWallets();
    const user = users.find(u => u.id === savedId) || users[0];
    const wallet = wallets.find(w => w.userId === savedId) || wallets[0];
    
    setActiveUserId(user.id);
    setCurrentUser(user);
    setCurrentWallet(wallet);
  };

  // Subscribe to Firebase Authentication State
  useEffect(() => {
    const unsubscribe = initAuth(
      (googleUser, _token) => {
        setIsRealUserAuthenticated(true);
        const users = getDbUsers();
        let matchedUser = users.find(u => u.email.toLowerCase() === googleUser.email?.toLowerCase());

        let detectedProvider: 'google' | 'facebook' | 'linkedin' = 'google';
        const firebaseProviderId = googleUser.providerData[0]?.providerId;
        if (firebaseProviderId === 'facebook.com') {
          detectedProvider = 'facebook';
        } else if (firebaseProviderId === 'linkedin.com' || firebaseProviderId?.includes('linkedin')) {
          detectedProvider = 'linkedin';
        }

        if (!matchedUser) {
          // If no matching profile exists in local DB, create one atomically with our ledger-binding engine
          const result = simulateAuthAndRegister({
            provider: detectedProvider,
            providerUserId: googleUser.uid,
            email: googleUser.email || 'citizen@ooduaverse.org',
            displayName: googleUser.displayName || 'Sovereign Citizen',
            avatarId: 'olokun',
            bio: 'Authenticated Sovereign Citizen of the OoduaVerse.'
          });
          matchedUser = result.user;
        } else {
          // Update matched user details if displayName or bio were default guest values
          const rawUsers = JSON.parse(localStorage.getItem('ov_users') || '[]');
          const idx = rawUsers.findIndex((u: any) => u.id === matchedUser!.id);
          if (idx !== -1) {
            let updated = false;
            if (googleUser.displayName && (rawUsers[idx].displayName === 'Guest Explorer' || !rawUsers[idx].displayName)) {
              rawUsers[idx].displayName = googleUser.displayName;
              updated = true;
            }
            if (rawUsers[idx].bio.includes("sign up or sign in")) {
              rawUsers[idx].bio = "Authenticated Sovereign Citizen of the OoduaVerse.";
              updated = true;
            }
            if (updated) {
              localStorage.setItem('ov_users', JSON.stringify(rawUsers));
              matchedUser = rawUsers[idx];
            }
          }
        }

        // Synchronize state with Google/Facebook/LinkedIn Authenticated User
        localStorage.setItem('ov_active_user_id', matchedUser.id);
        setActiveUserId(matchedUser.id);
        setCurrentUser(matchedUser);

        const wallets = getDbWallets();
        const matchedWallet = wallets.find(w => w.userId === matchedUser.id) || wallets[0];
        setCurrentWallet(matchedWallet);
      },
      () => {
        setIsRealUserAuthenticated(false);
        // No Google Session or logged out, keep/fallback to current or default mock session
        const savedId = localStorage.getItem('ov_active_user_id');
        const users = getDbUsers();
        const wallets = getDbWallets();
        const idToUse = savedId && users.some(u => u.id === savedId) ? savedId : "adeola-akinwande-uuid";
        const user = users.find(u => u.id === idToUse) || users[0];
        const wallet = wallets.find(w => w.userId === idToUse) || wallets[0];

        setActiveUserId(user.id);
        setCurrentUser(user);
        setCurrentWallet(wallet);
      }
    );

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('ov_active_user_id', activeUserId);
    const users = getDbUsers();
    const wallets = getDbWallets();
    const user = users.find(u => u.id === activeUserId);
    const wallet = wallets.find(w => w.userId === activeUserId);
    if (user) setCurrentUser(user);
    if (wallet) setCurrentWallet(wallet);
  }, [activeUserId]);

  useEffect(() => {
    localStorage.setItem('ooduaverse_theme', theme);
    const body = document.body;
    if (theme === 'terracotta') {
      body.classList.remove('theme-navy');
      body.classList.add('theme-terracotta');
    } else {
      body.classList.remove('theme-terracotta');
      body.classList.add('theme-navy');
    }
  }, [theme]);

  // Smooth scroll main viewport to top on active section changes
  useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo(0, 0);
    }
  }, [activeSection]);

  // Construct compatible legacy userProfile for sections and header
  const userProfile: UserProfile = {
    displayName: currentUser.displayName,
    bio: currentUser.bio,
    avatarId: currentUser.avatarId,
    customAvatarUrl: currentUser.customAvatarUrl,
    bannerUrl: currentUser.bannerUrl
  };

  const handleAuthenticated = (userId: string) => {
    setIsRealUserAuthenticated(true);
    localStorage.setItem('ov_active_user_id', userId);
    setActiveUserId(userId);
    refreshSession();
  };

  const isGuest = !isRealUserAuthenticated && currentUser.id === "adeola-akinwande-uuid";

  const renderSection = () => {
    const isCoreSection = [
      Section.CULTURE,
      Section.LANGUAGE,
      Section.ECONOMY,
      Section.LEARNING,
      Section.MESSENGER
    ].includes(activeSection);

    if (isGuest && isCoreSection) {
      return (
        <CoreSectionGate 
          section={activeSection} 
          setActiveSection={setActiveSection} 
          onAuthenticated={handleAuthenticated} 
        />
      );
    }

    switch (activeSection) {
      case Section.DASHBOARD:
        return (
          <Dashboard 
            setActiveSection={setActiveSection} 
            userProfile={userProfile}
            isRealUserAuthenticated={isRealUserAuthenticated}
          />
        );
      case Section.SOCIAL:
        return (
          <SocialNetwork 
            userProfile={userProfile}
            isRealUserAuthenticated={isRealUserAuthenticated}
          />
        );
      case Section.CULTURE:
        return <CultureSection />;
      case Section.LANGUAGE:
        return <LanguageSection />;
      case Section.ECONOMY:
        return (
          <EconomySection 
            activeWallet={currentWallet} 
            onTransactionSuccess={refreshSession} 
            isRealUserAuthenticated={isRealUserAuthenticated}
          />
        );
      case Section.IDENTITY:
        return (
          <IdentitySection 
            currentUser={currentUser} 
            activeWallet={currentWallet} 
            onRefreshSession={refreshSession} 
          />
        );
      case Section.LEARNING:
        return <LearningSection />;
      case Section.MESSENGER:
        return <MessengerSection />;
      default:
        return (
          <Dashboard 
            setActiveSection={setActiveSection} 
            userProfile={userProfile}
            isRealUserAuthenticated={isRealUserAuthenticated}
          />
        );
    }
  };

  return (
    <div className={`min-h-screen bg-theme-main flex flex-col md:flex-row theme-${theme} transition-colors duration-300`}>
      <Sidebar activeSection={activeSection} setActiveSection={setActiveSection} isSidebarOpen={isSidebarOpen} setSidebarOpen={setSidebarOpen} onFeedbackOpen={() => setFeedbackOpen(true)} isGuest={isGuest} />
      <div className="flex-1 flex flex-col transition-all duration-300 md:ml-64">
        <Header 
          activeSection={activeSection} 
          setActiveSection={setActiveSection} 
          setSidebarOpen={setSidebarOpen} 
          onFeedbackOpen={() => setFeedbackOpen(true)} 
          onLockSession={() => setIsSessionLocked(true)}
          onOpenTranscriber={() => setTranscriberOpen(true)}
          theme={theme} 
          setTheme={setTheme} 
          userProfile={userProfile} 
          isRealUserAuthenticated={isRealUserAuthenticated}
        />
        <AdvertorialSpace setActiveSection={setActiveSection} />
        <main ref={mainScrollRef} className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto overflow-x-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            >
              {renderSection()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <div className="fixed bottom-6 right-6 z-50">
        <button
          onClick={() => setChatbotOpen(!isChatbotOpen)}
          className="bg-yellow-400 text-slate-950 p-4 rounded-full shadow-lg hover:bg-yellow-300 transition-all duration-300 transform hover:scale-110 flex items-center justify-center cursor-pointer"
          aria-label={isChatbotOpen ? "Close Chatbot" : "Open Chatbot"}
        >
          {isChatbotOpen ? <CloseIcon /> : <ChatbotIcon />}
        </button>
      </div>
      <ScrollToTop scrollContainerRef={mainScrollRef} />
      <Chatbot isOpen={isChatbotOpen} onClose={() => setChatbotOpen(false)} />
      <FeedbackModal isOpen={isFeedbackOpen} onClose={() => setFeedbackOpen(false)} />
      <AudioTranscriberModal isOpen={isTranscriberOpen} onClose={() => setTranscriberOpen(false)} />
      <SessionLockModal
        isLocked={isSessionLocked}
        userDisplayName={userProfile.displayName}
        avatarId={userProfile.avatarId}
        customAvatarUrl={userProfile.customAvatarUrl}
        onUnlock={() => setIsSessionLocked(false)}
        onLock={() => setIsSessionLocked(true)}
        inactivityTimeoutMinutes={3}
      />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <LanguageProvider>
      <ToastProvider>
        <AppContent />
      </ToastProvider>
    </LanguageProvider>
  );
};


export default App;
