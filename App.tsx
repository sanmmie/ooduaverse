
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
import { GlobalAuthOnboarding } from './components/GlobalAuthOnboarding';
import { AuthGuard } from './components/AuthGuard';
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
import { saveUserToFirestore, saveWalletToFirestore } from './services/firebaseService';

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

  // Track active user ID using authMockService
  const [activeUserId, setActiveUserId] = useState<string>(() => {
    initializeSovereignDatabase();
    return localStorage.getItem('ov_active_user_id') || "";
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
    const savedId = localStorage.getItem('ov_active_user_id');
    const users = getDbUsers();
    const wallets = getDbWallets();
    const user = users.find(u => u.id === savedId) || users[0];
    const wallet = wallets.find(w => w.userId === savedId) || wallets[0];
    
    if (user) {
      setActiveUserId(user.id);
      setCurrentUser(user);
    }
    if (wallet) {
      setCurrentWallet(wallet);
    }
  };

  // Subscribe to Firebase Authentication State
  useEffect(() => {
    const unsubscribe = initAuth(
      (googleUser, _token) => {
        setIsRealUserAuthenticated(true);
        const users = getDbUsers();
        let matchedUser = users.find(u => u.id === googleUser.uid || u.email.toLowerCase() === googleUser.email?.toLowerCase());

        let detectedProvider: 'google' | 'facebook' | 'linkedin' = 'google';
        const firebaseProviderId = googleUser.providerData[0]?.providerId;
        if (firebaseProviderId === 'facebook.com') {
          detectedProvider = 'facebook';
        } else if (firebaseProviderId === 'linkedin.com' || firebaseProviderId?.includes('linkedin')) {
          detectedProvider = 'linkedin';
        }

        if (!matchedUser) {
          // Create user profile atomically on registration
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
          // Update matched user details if photoURL or displayName are present
          if (googleUser.photoURL && !matchedUser.customAvatarUrl) {
            matchedUser.customAvatarUrl = googleUser.photoURL;
          }
          if (googleUser.displayName && matchedUser.displayName !== googleUser.displayName) {
            matchedUser.displayName = googleUser.displayName;
          }
        }

        // Persist to Firestore
        saveUserToFirestore(matchedUser).catch(e => console.warn('Firestore save user warning:', e));

        const wallets = getDbWallets();
        let matchedWallet = wallets.find(w => w.userId === matchedUser!.id);
        if (!matchedWallet) {
          matchedWallet = wallets[0];
        }
        saveWalletToFirestore(matchedWallet).catch(e => console.warn('Firestore save wallet warning:', e));

        // Synchronize state
        localStorage.setItem('ov_active_user_id', matchedUser.id);
        setActiveUserId(matchedUser.id);
        setCurrentUser(matchedUser);
        setCurrentWallet(matchedWallet);
      },
      () => {
        setIsRealUserAuthenticated(false);
      }
    );

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (activeUserId) {
      localStorage.setItem('ov_active_user_id', activeUserId);
      const users = getDbUsers();
      const wallets = getDbWallets();
      const user = users.find(u => u.id === activeUserId);
      const wallet = wallets.find(w => w.userId === activeUserId);
      if (user) setCurrentUser(user);
      if (wallet) setCurrentWallet(wallet);
    }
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

  // Automatic cleanup function when session lock is activated to protect sensitive data
  useEffect(() => {
    if (isSessionLocked) {
      // 1. Dismiss active modals, drawers, and floating assistants
      setChatbotOpen(false);
      setFeedbackOpen(false);
      setTranscriberOpen(false);
      setSidebarOpen(false);

      // 2. Purge transient session buffers and sensitive temporary state
      try {
        sessionStorage.removeItem('ov_temp_tx_draft');
        sessionStorage.removeItem('ov_chat_draft');
        sessionStorage.removeItem('ov_voice_search_query');
        sessionStorage.removeItem('ov_temp_biometric_stage');
        sessionStorage.removeItem('ov_pending_pin_buffer');

        // Reset any sensitive password / PIN / token input fields in the DOM
        const sensitiveInputs = document.querySelectorAll<HTMLInputElement>(
          'input[type="password"], input[data-sensitive="true"]'
        );
        sensitiveInputs.forEach((input) => {
          input.value = '';
        });
      } catch (err) {
        console.warn('Session lock temporary state cleanup warning:', err);
      }
    }
  }, [isSessionLocked]);

  // Construct compatible userProfile for sections and header
  const userProfile: UserProfile = {
    id: currentUser ? currentUser.id : undefined,
    email: currentUser ? currentUser.email : undefined,
    displayName: currentUser ? currentUser.displayName : 'Sovereign Citizen',
    bio: currentUser ? currentUser.bio : 'Authenticated Citizen of OoduaVerse.',
    avatarId: currentUser ? currentUser.avatarId : 'olokun',
    customAvatarUrl: currentUser ? currentUser.customAvatarUrl : undefined,
    bannerUrl: currentUser ? currentUser.bannerUrl : undefined
  };

  const renderSection = () => {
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
    <div className={`min-h-screen bg-theme-main grid grid-cols-1 md:grid-cols-[16rem_1fr] theme-${theme} transition-colors duration-300 overflow-x-hidden w-full max-w-full`}>
      <Sidebar activeSection={activeSection} setActiveSection={setActiveSection} isSidebarOpen={isSidebarOpen} setSidebarOpen={setSidebarOpen} onFeedbackOpen={() => setFeedbackOpen(true)} />
      <div className="flex flex-col min-w-0 w-full max-w-full overflow-x-hidden min-h-screen">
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
          onSignOut={() => setIsRealUserAuthenticated(false)}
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
              <AuthGuard isRealUserAuthenticated={isRealUserAuthenticated}>
                {renderSection()}
              </AuthGuard>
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
