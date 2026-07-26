
import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { Section, UserProfile } from '../types';
import { CultureIcon, LanguageIcon, EconomyIcon, IdentityIcon, LearningIcon, SocialIcon } from './icons/Icons';
import ProverbOfTheDay from './ProverbOfTheDay';
import CulturalCalendar from './CulturalCalendar';
import { getAvatarById } from './avatars';
import { generateTextToSpeech, generateYorubaGreeting, decode, decodeAudioData } from '../services/geminiService';
import { useToast } from './Toast';
import { useLanguage } from './LanguageContext';

interface DashboardProps {
    setActiveSection: (section: Section) => void;
    userProfile: UserProfile;
    isRealUserAuthenticated: boolean;
}

const featureCards = [
    {
        section: Section.SOCIAL,
        icon: <SocialIcon />,
        description: "Connect with Oodua citizens via friend requests, direct messaging, and community news feeds.",
        bgClass: "from-amber-500/10 to-yellow-500/10"
    },
    {
        section: Section.CULTURE,
        icon: <CultureIcon />,
        description: "Explore the living library of Yorùbá history, art, and folklore.",
        bgClass: "from-purple-500/10 to-indigo-500/10"
    },
    {
        section: Section.LANGUAGE,
        icon: <LanguageIcon />,
        description: "Converse with AI, master the language, and preserve our voice.",
        bgClass: "from-sky-500/10 to-cyan-500/10"
    },
    {
        section: Section.ECONOMY,
        icon: <EconomyIcon />,
        description: "Join the Ojá-Oba marketplace, a new era of cultural commerce.",
        bgClass: "from-emerald-500/10 to-green-500/10"
    },
    {
        section: Section.IDENTITY,
        icon: <IdentityIcon />,
        description: "Claim your sovereign OoduaID, your key to the digital realm.",
        bgClass: "from-amber-500/10 to-yellow-500/10"
    },
    {
        section: Section.LEARNING,
        icon: <LearningIcon />,
        description: "Engage with adaptive learning paths curated by DeltaLearn.",
        bgClass: "from-rose-500/10 to-pink-500/10"
    }
];

const parentStaggerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.12,
            delayChildren: 0.05
        }
    }
};

const widgetEntranceVariants = {
    hidden: { opacity: 0, y: 24, scale: 0.98 },
    visible: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: {
            duration: 0.5,
            ease: [0.16, 1, 0.3, 1]
        }
    }
};

const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.08,
            delayChildren: 0.05,
        }
    }
};

const cardVariants = {
    hidden: { opacity: 0, y: 20, scale: 0.97 },
    visible: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: {
            duration: 0.4,
            ease: [0.25, 0.1, 0.25, 1]
        }
    }
};

const FeatureCard: React.FC<{
    card: typeof featureCards[0];
    onClick: () => void;
}> = ({ card, onClick }) => {
    const { t } = useLanguage();
    const sectionKey = `Section.${card.section}`;
    const descKey = card.section === Section.SOCIAL ? 'desc.social'
      : card.section === Section.CULTURE ? 'desc.culture'
      : card.section === Section.LANGUAGE ? 'desc.language'
      : card.section === Section.ECONOMY ? 'desc.economy'
      : card.section === Section.IDENTITY ? 'desc.identity'
      : 'desc.learning';

    return (
    <motion.button 
        variants={cardVariants}
        whileHover={{ scale: 1.02, y: -2 }}
        whileTap={{ scale: 0.98 }}
        onClick={onClick} 
        className="group relative p-6 sm:p-7 rounded-2xl bg-theme-card/90 backdrop-blur-sm border border-theme-border/80 hover:border-theme-accent/60 transition-all duration-300 overflow-hidden cursor-pointer w-full text-left flex flex-col h-full shadow-surface hover:shadow-glow-accent"
    >
        <div className={`absolute inset-0 bg-gradient-to-br ${card.bgClass} opacity-40 group-hover:opacity-100 transition-opacity duration-300`}></div>
        <div className="relative z-10 flex flex-col items-start h-full w-full">
            <div className="p-3.5 mb-5 bg-theme-main/60 rounded-xl border border-theme-border/80 text-theme-accent group-hover:scale-105 transition-transform duration-300 shadow-sm">
                {card.icon}
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-theme-primary mb-2 tracking-tight">{t(sectionKey, card.section)}</h3>
            <p className="text-xs sm:text-sm text-theme-secondary text-left flex-grow leading-relaxed font-medium">{t(descKey, card.description)}</p>
            <span className="mt-5 text-xs font-bold text-theme-accent opacity-80 group-hover:opacity-100 group-hover:translate-x-1 transition-all duration-300 flex items-center gap-1">
              <span>{t('btn.explore', 'Explore')}</span>
              <span className="text-sm">➔</span>
            </span>
        </div>
    </motion.button>
);
};


const Dashboard: React.FC<DashboardProps> = ({ setActiveSection, userProfile, isRealUserAuthenticated }) => {
  const activeAvatar = getAvatarById(userProfile.avatarId);
  const toast = useToast();
  const { lang, t } = useLanguage();

  const [isGeneratingGreeting, setIsGeneratingGreeting] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [spokenText, setSpokenText] = useState<string | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const stopSpeaking = () => {
    if (audioSourceRef.current) {
      try {
        audioSourceRef.current.stop();
        audioSourceRef.current.disconnect();
      } catch (e) {
        console.warn(e);
      }
      audioSourceRef.current = null;
    }
    setIsPlayingAudio(false);
  };

  const handleVoiceGreeting = async () => {
    if (isPlayingAudio) {
      stopSpeaking();
      return;
    }

    setIsGeneratingGreeting(true);
    setSpokenText(null);
    toast.info("Connecting to OoduaVerse voice synthesizer node...", "Voice Oracle");
    
    try {
      const hour = new Date().getHours();
      let timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night' = 'morning';
      if (hour >= 12 && hour < 16) timeOfDay = 'afternoon';
      else if (hour >= 16 && hour < 22) timeOfDay = 'evening';
      else if (hour >= 22 || hour < 5) timeOfDay = 'night';

      const displayName = isRealUserAuthenticated ? userProfile.displayName : 'Arìnrìn-àjò';
      
      const text = await generateYorubaGreeting(displayName, !isRealUserAuthenticated, timeOfDay);
      setSpokenText(text);
      
      const audioData = await generateTextToSpeech(text);
      
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      
      const audioBuffer = await decodeAudioData(
        decode(audioData),
        audioContextRef.current,
        24000,
        1
      );
      
      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContextRef.current.destination);
      source.start();
      
      source.onended = () => {
        setIsPlayingAudio(false);
        audioSourceRef.current = null;
      };
      
      audioSourceRef.current = source;
      setIsPlayingAudio(true);
      toast.success("Voice transmission received.", "Ancestor Tonal Synced");
    } catch (error) {
      console.error("Voice greeting failed:", error);
      toast.error("Failed to generate or decode voice transmission.", "Voice Offline");
    } finally {
      setIsGeneratingGreeting(false);
    }
  };

  // Clean up audio on unmount
  useEffect(() => {
    return () => {
      if (audioSourceRef.current) {
        try {
          audioSourceRef.current.stop();
          audioSourceRef.current.disconnect();
        } catch (e) {
          // ignore
        }
      }
    };
  }, []);

  return (
    <motion.div 
      variants={parentStaggerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-8"
    >
        {/* Widget 1: Welcome Banner */}
        <motion.div 
          variants={widgetEntranceVariants}
          className="text-center p-8 sm:p-10 rounded-2xl bg-theme-card/90 border border-theme-border/80 transition-all duration-300 shadow-surface overflow-hidden relative" 
          style={{backgroundImage: 'url(/src/assets/images/adire_banner_pattern_1784470220430.jpg)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundBlendMode: 'overlay'}}
        >
            <div className="bg-theme-main/85 p-8 sm:p-10 rounded-xl transition-all duration-300 backdrop-blur-md border border-theme-border/50">
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-display text-theme-primary mb-3 tracking-wide">
                  {t('dash.welcome_banner', 'Welcome to OoduaVerse - Digital Sovereign Nation')}
                </h1>
                <p className="max-w-3xl mx-auto text-theme-secondary text-sm sm:text-base leading-relaxed font-medium">
                  {t('dash.banner_desc', 'A boundless, living digital realm where the rich tapestry of Yorùbá heritage not only thrives but intelligently evolves. Connect with citizens, master Yorùbá dialects, trade in Ọjà-Ọba, and preserve ancestral wisdom.')}
                </p>
            </div>
        </motion.div>

        {/* Widget 2: Dynamic Citizen Passport / Onboarding Widget */}
        <motion.div 
          variants={widgetEntranceVariants}
          className="p-6 sm:p-8 rounded-2xl bg-theme-card/90 border border-theme-border/80 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden transition-all duration-300 shadow-surface"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-400/5 rounded-full blur-3xl pointer-events-none"></div>
          
          <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left z-10 w-full md:w-auto">
            <div className="relative group">
              {/* Pulsing ring depending on authenticated state */}
              <div className={`absolute -inset-1.5 rounded-full blur opacity-40 transition-all duration-300 group-hover:opacity-75 ${
                isRealUserAuthenticated ? 'bg-emerald-500 animate-pulse' : 'bg-yellow-500 animate-pulse'
              }`}></div>
              
              <div className="relative w-16 h-16 rounded-full bg-slate-900 border-2 border-theme-border flex items-center justify-center shadow-lg transform transition-transform duration-300 hover:scale-105">
                {activeAvatar.render("w-14 h-14")}
              </div>

              {/* Little status badge indicator */}
              <span className={`absolute bottom-0 right-0 block h-4 w-4 rounded-full border-2 border-theme-card shadow-sm ${
                isRealUserAuthenticated ? 'bg-emerald-500' : 'bg-yellow-500 animate-[bounce_1.5s_infinite]'
              }`} />
            </div>

            <div className="flex-grow">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1.5">
                <span className={`text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-full border ${
                  isRealUserAuthenticated 
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                    : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
                }`}>
                  {isRealUserAuthenticated ? 'Verified Citizen' : 'Temporary Guest Session'}
                </span>
                <span className="text-xs text-theme-secondary font-mono">Passport Status</span>
              </div>
              
              <div className="flex items-center gap-3 justify-center sm:justify-start">
                <h2 className="text-xl font-bold text-theme-primary font-display">
                  {userProfile.displayName || 'Guest Explorer'}
                </h2>
                
                {/* 100% Yoruba Toned Microphone / Voice Greeting Trigger */}
                <button
                  onClick={handleVoiceGreeting}
                  disabled={isGeneratingGreeting}
                  className={`relative p-2 rounded-full border transition-all duration-300 flex items-center justify-center cursor-pointer disabled:opacity-50 shadow-sm ${
                    isPlayingAudio
                      ? 'bg-amber-500/20 border-amber-500/50 text-amber-400 animate-pulse'
                      : 'bg-theme-main/80 border-theme-border hover:border-theme-accent/50 text-theme-accent'
                  }`}
                  title="Listen to Yoruba Voice Greeting"
                >
                  {isGeneratingGreeting ? (
                    <svg className="animate-spin h-3.5 w-3.5 text-theme-accent" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  ) : isPlayingAudio ? (
                    <div className="flex gap-0.5 items-center justify-center h-3.5 w-3.5">
                      <span className="w-0.5 h-2.5 bg-amber-400 rounded-full animate-[bounce_0.6s_infinite_100ms]"></span>
                      <span className="w-0.5 h-3.5 bg-amber-400 rounded-full animate-[bounce_0.6s_infinite_300ms]"></span>
                      <span className="w-0.5 h-2 bg-amber-400 rounded-full animate-[bounce_0.6s_infinite_500ms]"></span>
                    </div>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 0 0 6-6v-1.5m-6 7.5a6 6 0 0 1-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 0 1-3-3V4.5a3 3 0 1 1 6 0v8.25a3 3 0 0 1-3 3Z" />
                    </svg>
                  )}
                </button>
              </div>

              <p className="text-sm text-theme-secondary max-w-xl leading-relaxed mt-1">
                {isRealUserAuthenticated 
                  ? `Active citizen session for ${userProfile.displayName}. Your OoduaVerse passport details and DeltaWallet are secure.` 
                  : 'You are currently exploring using a temporary Guest Explorer session. Link your permanent sovereign digital passport to unlock direct ledger tools, O-Coins, and personalized cultural pathways.'}
              </p>

              {/* Dynamic Real-Time Subtitles block */}
              {spokenText && (
                <div className="mt-3 bg-theme-main/60 border border-amber-500/20 rounded-xl p-3 flex gap-2.5 items-start max-w-xl animate-fade-in relative z-20 shadow-sm">
                  <div className="text-[9px] uppercase font-mono font-black text-amber-400 bg-amber-400/10 border border-amber-400/20 px-1.5 py-0.5 rounded shrink-0">
                    Sovereign Voice
                  </div>
                  <p className="text-xs text-theme-primary leading-relaxed font-semibold italic">
                    "{spokenText}"
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="shrink-0 z-10 w-full md:w-auto flex flex-col gap-2 sm:flex-row md:flex-col justify-center">
            {isRealUserAuthenticated ? (
              <>
                <button 
                  onClick={() => setActiveSection(Section.IDENTITY)}
                  className="w-full sm:w-auto px-5 py-2.5 bg-theme-main hover:bg-theme-main/80 border border-theme-border hover:border-theme-accent/50 text-theme-primary font-semibold text-xs rounded-xl transition-all duration-200 cursor-pointer text-center"
                >
                  Manage Passport
                </button>
                <button 
                  onClick={() => setActiveSection(Section.ECONOMY)}
                  className="w-full sm:w-auto px-5 py-2.5 bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-bold text-xs rounded-xl transition-all duration-200 cursor-pointer text-center shadow"
                >
                  Access Wallet Ledger
                </button>
              </>
            ) : (
              <button 
                onClick={() => setActiveSection(Section.IDENTITY)}
                className="w-full md:w-auto px-6 py-3 bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-extrabold text-xs rounded-xl transition-all duration-200 cursor-pointer text-center shadow flex items-center justify-center gap-2 group"
              >
                <span>Claim Sovereign Passport</span>
                <span className="group-hover:translate-x-1 transition-transform duration-200">→</span>
              </button>
            )}
          </div>
        </motion.div>
        
        {/* Widget 3: Proverb of the Day Section */}
        <motion.div variants={widgetEntranceVariants}>
            <ProverbOfTheDay />
        </motion.div>

        {/* Widget 4: Yorùbá Cultural Calendar Section */}
        <motion.div variants={widgetEntranceVariants}>
            <CulturalCalendar />
        </motion.div>
        
        {/* Widget 5: Feature Cards Grid & DeltaOS Core */}
        <motion.div 
            variants={widgetEntranceVariants}
        >
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {featureCards.map(card => (
                  <FeatureCard key={card.section} card={card} onClick={() => setActiveSection(card.section)} />
              ))}
              <motion.div 
                  variants={cardVariants}
                  whileHover={{ scale: 1.02, y: -2 }}
                  className="md:col-span-2 lg:col-span-1 p-6 rounded-xl bg-gradient-to-br from-orange-600/80 to-yellow-500/80 flex flex-col justify-center items-center text-center text-slate-950 shadow-md cursor-default"
              >
                  <h3 className="text-2xl font-bold mb-2">DeltaOS Core</h3>
                  <p className="text-sm font-medium">The logic engine orchestrating our universe. Ensuring security, scalability, and ethical operation with adaptive intelligence.</p>
              </motion.div>
            </motion.div>
        </motion.div>
    </motion.div>
  );
};

export default Dashboard;
