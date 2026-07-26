import React, { createContext, useContext, useState, useEffect } from 'react';

export type LanguageMode = 'YO' | 'NG'; // YO = Yorùbá (Default), NG = English / Nigerian English

interface LanguageContextType {
  lang: LanguageMode;
  setLang: (mode: LanguageMode) => void;
  toggleLang: () => void;
  t: (key: string, fallback?: string, params?: Record<string, string | number>) => string;
  isYoruba: boolean;
  isEnglish: boolean;
  getLocaleName: () => string;
}

// Extensive dictionary for App-wide Yorùbá (YO) <-> English (NG) translations
const TRANSLATIONS: Record<string, { YO: string; NG: string }> = {
  // Navigation & Sections
  'Section.DASHBOARD': { YO: 'Àwòrán Gbẹ̀gbẹ́ (Dashboard)', NG: 'Dashboard' },
  'Section.SOCIAL': { YO: 'Ẹgbẹ́ Ọ̀rẹ́ (Social Network)', NG: 'Social Network' },
  'Section.CULTURE': { YO: 'Àṣà àti Ìṣẹ̀ǹbáyé', NG: 'Cultural Preservation' },
  'Section.LANGUAGE': { YO: 'Èdè Yorùbá Ìgbéga', NG: 'Linguistic Flourishing' },
  'Section.ECONOMY': { YO: 'Ọrọ̀ Ajé àti Ọ̀jà-Ọba', NG: 'Economic Empowerment' },
  'Section.IDENTITY': { YO: 'Àpólà Ìdánimọ̀ Oodua', NG: 'Sovereign Identity' },
  'Section.MESSENGER': { YO: 'Ìranṣé Àkọsílẹ̀ (Messenger)', NG: 'Gmail Messenger' },
  'Section.LEARNING': { YO: 'Ìkọ́ni Èdè àti Ìtàn', NG: 'Learning Academy' },

  // Search Bar & Search Menu
  'search.placeholder': { YO: 'Ṣàwárí fún ọ̀rọ̀, ilé-ìṣẹ̀ǹbáyé, àti àkọsílẹ̀...', NG: 'Search vocabulary, shrines, archives...' },
  'search.title': { YO: 'Àkọọ́lẹ̀ Ìmọ̀ OoduaVerse', NG: 'OoduaVerse Knowledge Index' },
  'search.no_results': { YO: 'Kò sí àbájáde kankan fún', NG: 'No results found for' },
  'search.category.vocabulary': { YO: 'Ọ̀rọ̀ Aṣàyàn', NG: 'Lexicon Word' },
  'search.category.landmark': { YO: 'Agbègbè Mímọ́', NG: 'Sacred Site' },
  'search.category.article': { YO: 'Àkọsílẹ̀ Alààyè', NG: 'Living Archive' },
  'search.category.calendar': { YO: 'Kàlẹ́ńdà Àṣà', NG: 'Cultural Calendar' },
  'search.category.archive': { YO: 'Àkọsílẹ̀ Ọba', NG: 'Sovereign Record' },

  // Header & Profile
  'header.welcome_citizen': { YO: 'Ẹ kú àbọ̀, Ọmọluàbí', NG: 'Welcome, Citizen' },
  'header.welcome_guest': { YO: 'Ẹ kú àbọ̀, Àlejò', NG: 'Welcome, Guest' },
  'header.verified': { YO: 'Ọmọ Oodua Ti A Fọwọ́sí', NG: 'OoduaID Verified' },
  'header.signin': { YO: 'Wọlé / Inúnibíi Àkọọ́lẹ̀', NG: 'Sign In / Sign Up' },
  'header.feedback': { YO: 'Àmọ̀ràn', NG: 'Feedback' },
  'header.lang_yo': { YO: '🟢 YO (Yorùbá)', NG: '🟢 YO (Yorùbá)' },
  'header.lang_ng': { YO: '🇳🇬 EN (English)', NG: '🇳🇬 EN (English)' },
  'header.switch_lang': { YO: 'Yí Èdè Ṣe (Toggle Language)', NG: 'Switch Language (i18n)' },
  'header.audio_ai': { YO: '🎙️ Ohùn AI', NG: '🎙️ Audio AI' },
  'header.navy_theme': { YO: 'Navy', NG: 'Navy' },
  'header.terracotta_theme': { YO: 'Oodua Clay', NG: 'Oodua Clay' },
  'header.lock_session': { YO: 'Tì Ákáùntì', NG: 'Lock Session' },

  // Sidebar & Footer
  'sidebar.tagline': { YO: 'Agbára DeltaOS', NG: 'Powered by DeltaOS' },
  'sidebar.report': { YO: 'Ìròyìn & Àmọ̀ràn', NG: 'Report & Suggest' },
  'sidebar.copyright': { YO: '© OoduaVerse Initiative.', NG: '© OoduaVerse Initiative.' },
  'sidebar.ingenuity': { YO: 'Àfihàn ọgbọ́n àti àṣà Yorùbá.', NG: 'A testament to Yorùbá ingenuity.' },
  'sidebar.language_toggle': { YO: 'Èdè / Language', NG: 'Language / Èdè' },

  // Dashboard Cards & Widgets
  'dash.proverb_title': { YO: 'Òwe Ọjọ́ Oní', NG: 'Proverb of the Day' },
  'dash.calendar_title': { YO: 'Kàlẹ́ńdà Àṣà Yorùbá', NG: 'Yorùbá Cultural Calendar' },
  'dash.map_title': { YO: 'Abo Map Èdè àti Ilẹ̀ Yorùbá', NG: 'Yorùbá Ancestral Map' },
  'dash.quick_actions': { YO: 'Àwọn Ìgbésẹ̀ Kánkán', NG: 'Quick Actions' },
  'dash.welcome_banner': { YO: 'Ẹ Kú Àbọ̀ sí OoduaVerse - Ilẹ̀ Ọmọ Oodua', NG: 'Welcome to OoduaVerse - Digital Sovereign Nation' },
  'dash.banner_desc': { YO: 'Pàdé àwọn ọ̀rẹ́, kọ́ èdè Yorùbá, tà ni Ọ̀jà-Ọba, kí o sì tọ́jú àṣà àwọn baba ńlá wa.', NG: 'Connect with citizens, master Yorùbá dialects, trade in Ọjà-Ọba, and preserve ancestral wisdom.' },
  'dash.voice_greeting': { YO: 'Ẹ̀rọ Ohùn Àgbà', NG: 'Voice Greeting' },
  'dash.stop_speech': { YO: 'Dá a dúró', NG: 'Stop Speech' },
  'dash.badges_title': { YO: 'Àwọn Bájì Àṣeyọrí', NG: 'Achievement Badges' },
  'dash.recent_activity': { YO: 'Àwọn Ìgbésẹ̀ Ìyára Níṣe', NG: 'Recent Platform Activity' },

  // Feature Card Descriptions
  'desc.social': { YO: 'Sumpọ̀ pẹ̀lú àwọn ọmọ Oodua nígbà gbogbo nípasẹ̀ àwọn ọ̀rẹ́, ìranṣé, àti ìròyìn ẹ̀gbẹ́.', NG: 'Connect with Oodua citizens via friend requests, direct messaging, and community news feeds.' },
  'desc.culture': { YO: 'Ṣàwárí àwọn ìtàn, àwọn àwòrán, àti àwọn ohun ìṣẹ̀ǹbáyé Ilẹ̀ Yorùbá.', NG: 'Explore the living library of Yorùbá history, art, and folklore.' },
  'desc.language': { YO: 'Kọ́ èdè Yorùbá pẹ̀lú AI, gbọ́ àwọn ohùn gbogbo agbègbè, kí o sì sọ èdè Yorùbá dáradára.', NG: 'Master Yorùbá dialects with AI phonetic tutors, speech models, and real-time translators.' },
  'desc.economy': { YO: 'Ra àti tà ní Ọ̀jà-Ọba, lo O-Coin, kí o sì pa àkọsílẹ̀ ọrọ̀ ajé mọ́.', NG: 'Trade handcrafted goods in Ọjà-Ọba, stake O-Coin, and participate in sovereign commerce.' },
  'desc.identity': { YO: 'Fi orúkọ rẹ sílẹ̀ fún Pásípọ́ọ̀tì Ìdánimọ̀ Oodua, O-Coin wallet, àti àwọn ẹ̀tọ́ ọmọ Ìbílẹ̀.', NG: 'Register your Sovereign Passport, bind O-Coin wallet, and manage multi-provider logins.' },
  'desc.messenger': { YO: 'Sumpọ̀ Gmail rẹ pẹ̀lú àwọn àkọsílẹ̀ èdè Yorùbá láti fi ẹ̀mí àti orin ranṣẹ́.', NG: 'Connect your Gmail account using secure relays to send Yorùbá formatted messages.' },
  'desc.learning': { YO: 'Kọ́ èdè Yorùbá, ìtàn, àti àwòran pẹ̀lú àwọn ìbéèrè àti bájì àṣeyọrí.', NG: 'Engage with adaptive learning paths, grammar quizzes, and cultural history.' },

  // Language Section
  'lang_sec.title': { YO: 'Èdè Yorùbá Ìgbéga Engine', NG: 'Linguistic Flourishing Engine' },
  'lang_sec.subtitle': { YO: 'Ìkọ́ni Èdè Yorùbá, Áírọ̀ Ohùn AI & Túmọ̀ Èdè Ìgbèyẹ̀wò', NG: 'AI Pronunciation, Dialect Lexicon & Real-Time Voice Translators' },
  'lang_sec.banner_title': { YO: 'I18n Yorùbá & English Language Toggle', NG: 'Full i18n Language Toggle Support' },
  'lang_sec.banner_desc': { YO: 'Pàpà iṣẹ́ yi ngba ọ láàyè láti yí gbogbo èdè OoduaVerse padà láti Yorùbá sí Èdè Gẹ̀ẹ́sì.', NG: 'Toggle the entire platform interface between Yorùbá (YO) and English (EN) dynamically.' },
  'lang_sec.active_lang': { YO: 'Èdè Tí Ó Ń Ṣiṣẹ́ Lọ́wọ́lọ́wọ́', NG: 'Currently Active Language' },
  'lang_sec.tab_lexicon': { YO: '📚 Ọ̀rọ̀ Aṣàyàn (Lexicon)', NG: '📚 Lexicon Dictionary' },
  'lang_sec.tab_tutor': { YO: '🎙️ Ìkọ́ni Ohùn AI (Tutor)', NG: '🎙️ AI Pronunciation Tutor' },
  'lang_sec.tab_live': { YO: '🌐 Ìgbéyẹ̀wò Ìtúmọ̀', NG: '🌐 Live Voice Translator' },
  'lang_sec.tab_engine': { YO: '⚙️ Dialect Analytics', NG: '⚙️ Dialect Analytics' },

  // Culture Section
  'culture.title': { YO: 'Àṣà àti Ìṣẹ̀ǹbáyé Yorùbá', NG: 'Cultural Preservation & Living Heritage' },
  'culture.tab_timeline': { YO: '⏳ Ìtàn Àgbáyé (Timeline)', NG: '⏳ Historical Timeline' },
  'culture.tab_archive': { YO: '📜 Àkọsílẹ̀ Ọba (Archive)', NG: '📜 Living Archive' },
  'culture.tab_shrines': { YO: '🏛️ Agbègbè Mímọ́ (Shrines)', NG: '🏛️ Sacred Shrines & Landmarks' },
  'culture.tab_artifacts': { YO: '🏺 Ohun Ìṣẹ̀ǹbáyé (Artifacts)', NG: '🏺 Cultural Artifacts' },

  // Economy Section
  'economy.title': { YO: 'Ọrọ̀ Ajé àti Ọ̀jà-Ọba', NG: 'Economic Empowerment & Marketplace' },
  'economy.wallet_title': { YO: 'Àpò Owó O-Coin', NG: 'O-Coin Sovereign Wallet' },
  'economy.stalls_title': { YO: 'Àwọn Ọ̀jà Stalls', NG: 'Marketplace Vendor Stalls' },

  // Identity Section
  'identity.title': { YO: 'Àpólà Ìdánimọ̀ Oodua Passport', NG: 'Sovereign Identity Passport' },
  'identity.passport_id': { YO: 'Nọ́mbà Pásípọ́ọ̀tì OoduaID', NG: 'OoduaID Passport Serial' },

  // Social Network
  'social.banner_title': { YO: 'Sumpọ̀ pẹ̀lú àwọn Ọmọ Oodua lágbàáyé', NG: 'Connect with Yorùbá Citizens Worldwide' },
  'social.tab_feed': { YO: '📰 Àwòrán Ìròyìn & Ẹgbẹ́', NG: '📰 News & Community Feed' },
  'social.tab_friends': { YO: '👥 Ọ̀rẹ́ Network', NG: '👥 Friends Network' },
  'social.tab_chat': { YO: '💬 Ìranṣé Kánkán', NG: '💬 Direct Messenger' },
  'social.tab_directory': { YO: '👑 Àkọsílẹ̀ Ọmọ Ìbílẹ̀', NG: '👑 Citizen Directory' },
  'social.broadcast_btn': { YO: 'Fi Ìròyìn Ranṣẹ́ ➔', NG: 'Broadcast Post ➔' },
  'social.add_friend': { YO: '+ Fi Ọ̀rẹ́ Kún Un', NG: '+ Add Friend' },

  // Learning Section
  'learning.title': { YO: 'Ìkọ́ni Èdè àti Ìtàn', NG: 'Learning Academy & Quizzes' },

  // Common Buttons & Labels
  'btn.explore': { YO: 'Ṣàwárí ➔', NG: 'Explore ➔' },
  'btn.connect': { YO: 'Sumpọ̀ ➔', NG: 'Connect ➔' },
  'btn.learn': { YO: 'Kọ́ Èdè ➔', NG: 'Learn ➔' },
  'btn.trade': { YO: 'Tà / Ra ➔', NG: 'Trade ➔' },
  'btn.passport': { YO: 'Pásípọ́ọ̀tì ➔', NG: 'Passport ➔' },
  'btn.close': { YO: 'Pá a de', NG: 'Close' },
  'btn.cancel': { YO: 'Fagilé', NG: 'Cancel' },
  'btn.save': { YO: 'Fipamọ́', NG: 'Save' },
  'btn.submit': { YO: 'Fi Ranṣẹ́', NG: 'Submit' },
  'btn.search': { YO: 'Ṣàwárí', NG: 'Search' },
  'btn.back': { YO: 'Padasẹ́', NG: 'Back' },
  'btn.next': { YO: 'Mura síi', NG: 'Next' },
  'btn.toggle_to_english': { YO: 'Yí sí Èdè Gẹ̀ẹ́sì (Switch to English)', NG: 'Switch to English' },
  'btn.toggle_to_yoruba': { YO: 'Yí sí Èdè Yorùbá (Switch to Yorùbá)', NG: 'Yí sí Èdè Yorùbá' }
};

const LanguageContext = createContext<LanguageContextType>({
  lang: 'YO',
  setLang: () => {},
  toggleLang: () => {},
  t: (key: string, fallback?: string) => fallback || key,
  isYoruba: true,
  isEnglish: false,
  getLocaleName: () => 'Yorùbá',
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Core Yorùbá language is DEFAULT as strictly requested
  const [lang, setLangState] = useState<LanguageMode>(() => {
    const saved = localStorage.getItem('ov_lang');
    return (saved === 'NG' || saved === 'YO') ? saved : 'YO';
  });

  const setLang = (mode: LanguageMode) => {
    setLangState(mode);
    localStorage.setItem('ov_lang', mode);
  };

  const toggleLang = () => {
    const nextMode = lang === 'YO' ? 'NG' : 'YO';
    setLang(nextMode);
  };

  const t = (key: string, fallback?: string, params?: Record<string, string | number>): string => {
    const entry = TRANSLATIONS[key];
    let result = key;

    if (entry) {
      result = entry[lang] || entry['YO'] || fallback || key;
    } else {
      result = fallback || key;
    }

    if (params) {
      Object.entries(params).forEach(([paramKey, paramVal]) => {
        result = result.replace(new RegExp(`{\\s*${paramKey}\\s*}`, 'g'), String(paramVal));
      });
    }

    return result;
  };

  useEffect(() => {
    // Set document attribute for language accessibility and strictly enforce no browser auto-translation
    document.documentElement.lang = lang === 'YO' ? 'yo' : 'en-NG';
    document.documentElement.setAttribute('translate', 'no');
    if (!document.documentElement.classList.contains('notranslate')) {
      document.documentElement.classList.add('notranslate');
    }
  }, [lang]);

  const isYoruba = lang === 'YO';
  const isEnglish = lang === 'NG';

  const getLocaleName = (): string => {
    return lang === 'YO' ? 'Yorùbá' : 'English';
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t, isYoruba, isEnglish, getLocaleName }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);

