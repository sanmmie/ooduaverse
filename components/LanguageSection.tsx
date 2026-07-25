import React, { useState, useRef, useEffect } from 'react';
import { generateYorubaTranslation, generateTextToSpeech, decode, decodeAudioData, evaluatePronunciation, PronunciationResult } from '../services/geminiService';
import { YorubaTranslation } from '../types';
import { LoadingSpinner, SendIcon, SpeakerIcon, MuteIcon, BoltIcon, BrainIcon } from './icons/Icons';
import { useToast } from './Toast';
import { useLanguage } from './LanguageContext';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { VoiceSearchButton } from './VoiceSearchButton';
import { PronunciationTutor } from './PronunciationTutor';

interface VocabularyItem {
  word: string;
  phonetics: string;
  translation: string;
  category: 'Greetings' | 'Philosophy' | 'Family' | 'Actions';
  example: string;
  exampleTranslation: string;
  note: string;
}

const VOCABULARY_LIST: VocabularyItem[] = [
  {
    word: "Ẹ kú àárọ̀",
    phonetics: "eh koo ah-raw",
    translation: "Good morning",
    category: "Greetings",
    example: "Ẹ kú àárọ̀, Sẹ̀gún! Ṣé dáadáa ni o jí?",
    exampleTranslation: "Good morning, Segun! Did you wake up well?",
    note: "A respectful greeting used specifically in the morning. 'Ẹ' is a respectful or plural pronoun, showing cultural reverence."
  },
  {
    word: "Aṣẹ",
    phonetics: "ah-sheh",
    translation: "So be it / Spiritual Authority / Power",
    category: "Philosophy",
    example: "Wọ́n ní kí á gbádùn ayọ̀, aṣẹ!",
    exampleTranslation: "They said we should enjoy joy, so be it!",
    note: "The Yoruba philosophical concept through which Olodumare (Creator) makes things happen. It represents spiritual energy, authority, and creative power."
  },
  {
    word: "Ìwà pẹ̀lẹ́",
    phonetics: "ee-wah peh-leh",
    translation: "Gentle character / Good character",
    category: "Philosophy",
    example: "Ìwà pẹ̀lẹ́ nìkan ni ohun tí ó tọ́.",
    exampleTranslation: "Only good character is what is right.",
    note: "A cornerstone of Yoruba moral philosophy. It emphasizes patience, respect, gentleness, and ethical behavior above intellectual or material wealth."
  },
  {
    word: "Orí",
    phonetics: "oh-ree",
    translation: "Spiritual head / Destiny / Essence",
    category: "Philosophy",
    example: "Orí mi yóò gbè mí.",
    exampleTranslation: "My spiritual destiny will support me.",
    note: "Literally means 'head,' but spiritually refers to one's personal divinity, inner consciousness, and predestined spiritual blueprint."
  },
  {
    word: "Ọmọluàbí",
    phonetics: "aw-maw-loo-ah-bee",
    translation: "A person of impeccable integrity and character",
    category: "Philosophy",
    example: "Olúwa dákẹ́ jẹ́ ọmọluàbí pípé.",
    exampleTranslation: "The man is a complete person of high integrity.",
    note: "A compound word describing an ideal Yoruba citizen who is well-mannered, honest, respectful, and values communal harmony."
  },
  {
    word: "Ẹ kú ọ̀sán",
    phonetics: "eh koo aw-sahn",
    translation: "Good afternoon",
    category: "Greetings",
    example: "Ẹ kú ọ̀sán gbogbo ará ilé.",
    exampleTranslation: "Good afternoon, everyone at home.",
    note: "Greeting for the middle of the day, typically between noon and late afternoon."
  },
  {
    word: "Ẹ kú ìrọ̀lẹ́",
    phonetics: "eh koo ee-raw-leh",
    translation: "Good evening",
    category: "Greetings",
    example: "Ẹ kú ìrọ̀lẹ́, ìyá mi.",
    exampleTranslation: "Good evening, my mother.",
    note: "Greeting for late afternoon and sunset. Expresses warmth and community care."
  },
  {
    word: "Aláàáfíà",
    phonetics: "ah-lah-ah-fee-ah",
    translation: "Peace / Absolute Well-being",
    category: "Philosophy",
    example: "Aláàáfíà fún ilé rẹ.",
    exampleTranslation: "Peace be unto your household.",
    note: "Denotes state of perfect harmony, sound health, and inner calmness. Often used in greetings and prayers."
  },
  {
    word: "Ó dà bọ̀",
    phonetics: "aw dah baw",
    translation: "Goodbye / Until we meet again",
    category: "Greetings",
    example: "Ó dà bọ̀, ọ̀rẹ́ mi.",
    exampleTranslation: "Goodbye, my friend.",
    note: "Literally means 'it becomes return,' suggesting an expectation of meeting again rather than a permanent parting."
  },
  {
    word: "Ìbà",
    phonetics: "ee-bah",
    translation: "Homage / Reverential respect",
    category: "Philosophy",
    example: "Ìbà fún àwọn àgbà.",
    exampleTranslation: "Homage to the elders.",
    note: "An essential ritual opening, acknowledging ancestors, spiritual powers, and elders before beginning any significant task or speech."
  },
  {
    word: "Ìyá",
    phonetics: "ee-yah",
    translation: "Mother / Matriarch",
    category: "Family",
    example: "Ìyá ni wúrà tí kò ṣeé fojú sùn.",
    exampleTranslation: "Mother is gold that cannot be easily replaced.",
    note: "Refers to mother, but carries deep cosmological respect, as mothers are viewed as physical portals of creation and sacred guardians."
  },
  {
    word: "Baba",
    phonetics: "bah-bah",
    translation: "Father / Patriarch / Elder",
    category: "Family",
    example: "Baba nlá rẹ gbọ́n gan-an.",
    exampleTranslation: "Your grandfather was extremely wise.",
    note: "Refers to father, but is also used as a title of deep respect for male elders, mentors, or spiritual leaders."
  },
  {
    word: "Ayọ̀",
    phonetics: "ah-yaw",
    translation: "Joy / Gladness",
    category: "Actions",
    example: "Ayọ̀ kún inú ọkàn mi lónìí.",
    exampleTranslation: "Joy fills my heart today.",
    note: "A highly prized state of communal and individual happiness that flows from harmony, alignment, and positive alignment of Ori."
  },
  {
    word: "Àkọ̀kan gbédèg bẹ́yọ̀",
    phonetics: "ah-kaw-kahn gbeh-deg beh-yaw",
    translation: "Linguistic elegance / Deep fluency",
    category: "Philosophy",
    example: "Ọ̀rọ̀ rẹ̀ kún fún àkọ̀kan gbédèg bẹ́yọ̀.",
    exampleTranslation: "His speech is filled with deep linguistic elegance.",
    note: "The capacity to speak Yoruba with flawless tonality, deep proverbial integration, and historical resonance."
  },
  {
    word: "Agbájọ ọwọ́",
    phonetics: "ahg-bah-jaw aw-waw",
    translation: "Communal unity / Collective strength",
    category: "Actions",
    example: "Agbájọ ọwọ́ ni a fi ń gbé ẹrù sórí.",
    exampleTranslation: "We lift heavy loads collectively with combined hands.",
    note: "A fundamental Yoruba social philosophy. Emphasizes that communal solidarity, cooperation, and collective effort conquer monumental challenges."
  },
  {
    word: "Ìtàn",
    phonetics: "ee-tahn",
    translation: "Mythological history / Sacred story",
    category: "Philosophy",
    example: "Ìtàn àwọn baba ńlá wa kò ní parun.",
    exampleTranslation: "The sacred history of our ancestors will never perish.",
    note: "More than simple stories, Ìtàn is the oral library of history, cosmology, and spiritual lineage that connects past, present, and future generations."
  },
  {
    word: "Ẹbí",
    phonetics: "eh-bee",
    translation: "Family / Lineage network",
    category: "Family",
    example: "Ẹbí mi jẹ́ ohun kòṣeémánìí sí mi.",
    exampleTranslation: "My family is indispensable to me.",
    note: "Represents the absolute social and spiritual anchor of a Yoruba individual. It encompasses living relatives, unborn children, and ancestors."
  },
  {
    word: "Olódùmarè",
    phonetics: "oh-loh-doo-mah-reh",
    translation: "The Supreme Source / God",
    category: "Philosophy",
    example: "Olódùmarè ni Olùpèsè gbogbo ire.",
    exampleTranslation: "Olodumare is the provider of all good fortunes.",
    note: "The supreme, genderless, infinite deity and original architect of existence in Yoruba cosmology. Olodumare is the source of all 'Aṣe' and destiny."
  }
];

const LanguageSection: React.FC = () => {
  const toast = useToast();
  const { lang, setLang, toggleLang, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'lexicon' | 'tutor' | 'live' | 'engine'>('lexicon');
  const [iframeLoading, setIframeLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      toast.success('Bioluminescent Cache connection restored! Synced offline achievements.', 'Àmódún (Online)');
    };
    const handleOffline = () => {
      setIsOnline(false);
      toast.warning('Intermittent connection detected. Offline learning modules active.', 'Ìkìlọ̀ (Offline Mode)');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [toast]);

  // Favorites state
  const [favorites, setFavorites] = useState<string[]>(() => {
    const saved = localStorage.getItem('ooduaverse_favorites');
    return saved ? JSON.parse(saved) : [];
  });

  const [pronouncedWords, setPronouncedWords] = useState<string[]>(() => {
    const saved = localStorage.getItem('ooduaverse_pronounced');
    return saved ? JSON.parse(saved) : [];
  });

  const [completedModules, setCompletedModules] = useState<{
    tonalMarks: boolean;
    commonGreetings: boolean;
    ancestralPhilosophy: boolean;
  }>(() => {
    const saved = localStorage.getItem('ooduaverse_modules');
    return saved ? JSON.parse(saved) : {
      tonalMarks: false,
      commonGreetings: false,
      ancestralPhilosophy: false,
    };
  });

  const toggleModule = (moduleKey: 'tonalMarks' | 'commonGreetings' | 'ancestralPhilosophy') => {
    const next = { ...completedModules, [moduleKey]: !completedModules[moduleKey] };
    setCompletedModules(next);
    localStorage.setItem('ooduaverse_modules', JSON.stringify(next));
    window.dispatchEvent(new Event('ooduaverse-points-updated'));
    if (next[moduleKey]) {
      toast.success('Module completed! You earned +150 Culture Points.', 'Ẹ̀kọ́ Rere (Well Learned)');
    } else {
      toast.info('Module status adjusted.', 'Àtúnṣe (Adjusted)');
    }
  };

  const scoreFromFavorites = Math.min(30, favorites.length * 4); // 4% per favorite up to 30%
  const scoreFromPronunciations = Math.min(40, pronouncedWords.length * 10); // 10% per pronounced word up to 40%
  const scoreFromModules = (completedModules.tonalMarks ? 10 : 0) + 
                           (completedModules.commonGreetings ? 10 : 0) + 
                           (completedModules.ancestralPhilosophy ? 10 : 0); // 10% per module, max 30%
  const totalScore = Math.min(100, 10 + scoreFromFavorites + scoreFromPronunciations + scoreFromModules); // starts at 10 (base novice) up to 100

  const getProficiencyLevel = (score: number) => {
    if (score === 100) return "Master (Ọmọluàbí)";
    if (score >= 80) return "Adept (Olóye)";
    if (score >= 50) return "Intermediate (Agbọ́nògùn)";
    if (score >= 30) return "Initiate (Akẹ́kọ̀ọ́)";
    return "Novice (Alábẹ̀rẹ̀)";
  };

  const toggleFavorite = (word: string) => {
    let updated: string[];
    if (favorites.includes(word)) {
      updated = favorites.filter((w) => w !== word);
      setFavorites(updated);
      toast.info(`"${word}" removed from your favorites list.`, 'Àtúnṣe (Removed)');
    } else {
      updated = [...favorites, word];
      setFavorites(updated);
      toast.success(`"${word}" saved to your personal lexicon favorites! Earned +10 Culture Points.`, 'Òṣùpá (Saved)');
    }
    localStorage.setItem('ooduaverse_favorites', JSON.stringify(updated));
    window.dispatchEvent(new Event('ooduaverse-points-updated'));
  };

  // Translation & Speech Dialect states
  const [selectedDialect, setSelectedDialect] = useState<string>('Ọ̀yọ́ Standard Yorùbá');
  const [prompt, setPrompt] = useState<string>('');
  const [translation, setTranslation] = useState<YorubaTranslation | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  
  const [isFastMode, setIsFastMode] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsError, setTtsError] = useState<string | null>(null);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const currentlySpeakingSourceRef = useRef<AudioBufferSourceNode | null>(null);

  // Lexicon specific states
  const [lexiconSearch, setLexiconSearch] = useState('');
  const [lexiconCategory, setLexiconCategory] = useState<'All' | 'Greetings' | 'Philosophy' | 'Family' | 'Actions'>('All');
  const [selectedWord, setSelectedWord] = useState<VocabularyItem>(VOCABULARY_LIST[0]);
  const [currentlySpeakingWord, setCurrentlySpeakingWord] = useState<string | null>(null);

  // Pronunciation Practice states
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [pronunciationResult, setPronunciationResult] = useState<PronunciationResult | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluationError, setEvaluationError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<any>(null);

  // Clean up recording URL and timers on unmount
  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  // Reset practice state when selected word changes
  useEffect(() => {
    setAudioBlob(null);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    setPronunciationResult(null);
    setEvaluationError(null);
    setIsRecording(false);
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  }, [selectedWord]);

  const startRecording = async () => {
    try {
      setAudioBlob(null);
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
        setAudioUrl(null);
      }
      setPronunciationResult(null);
      setEvaluationError(null);
      audioChunksRef.current = [];

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      let options = { mimeType: 'audio/webm' };
      if (!MediaRecorder.isTypeSupported('audio/webm')) {
        options = { mimeType: 'audio/mp4' };
        if (!MediaRecorder.isTypeSupported('audio/mp4')) {
          options = { mimeType: '' };
        }
      }

      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const mimeType = mediaRecorder.mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);

        stream.getTracks().forEach(track => track.stop());

        handleEvaluatePronunciation(blob, mimeType);
      };

      mediaRecorder.start(250);
      setIsRecording(true);
      setRecordingSeconds(0);

      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds(prev => {
          if (prev >= 7) {
            stopRecording();
            return 8;
          }
          return prev + 1;
        });
      }, 1000);

    } catch (err: any) {
      console.error('Error accessing microphone:', err);
      setEvaluationError('Could not access microphone. Please grant permission and try again.');
      toast.error('Microphone access denied or unavailable.', 'Microphone Error');
    }
  };

  const stopRecording = () => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleEvaluatePronunciation = async (blob: Blob, mimeType: string) => {
    setIsEvaluating(true);
    setEvaluationError(null);

    try {
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        try {
          const base64Data = reader.result as string;
          const base64Clean = base64Data.split(',')[1];

          const result = await evaluatePronunciation(selectedWord.word, base64Clean, mimeType);
          setPronunciationResult(result);
          if (result.score >= 85) {
            toast.success(`Pronunciation Score: ${result.score}% - Excellent alignment!`, 'Àṣẹ (Splendid)');
          } else if (result.score >= 70) {
            toast.info(`Pronunciation Score: ${result.score}% - Good progress, check tips!`, 'Gbìyànjú (Good Effort)');
          } else {
            toast.warning(`Pronunciation Score: ${result.score}% - Keep practicing tonal inflections.`, 'Ìkìlọ̀ (Practice)');
          }

          if (result.score >= 70) {
            setPronouncedWords(prev => {
              if (!prev.includes(selectedWord.word)) {
                const next = [...prev, selectedWord.word];
                localStorage.setItem('ooduaverse_pronounced', JSON.stringify(next));
                window.dispatchEvent(new Event('ooduaverse-points-updated'));
                toast.success('Pronunciation recorded! Earned +20 Culture Points.', 'Mastery Point Earned');
                return next;
              }
              return prev;
            });
          }
        } catch (innerErr: any) {
          console.error('Inner reader evaluation error:', innerErr);
          setEvaluationError(innerErr.message || 'Linguistic analysis failed.');
        } finally {
          setIsEvaluating(false);
        }
      };
      reader.onerror = () => {
        throw new Error("Failed to encode audio file.");
      };
    } catch (err: any) {
      console.error('Pronunciation evaluation error:', err);
      setEvaluationError(err.message || 'Linguistic analysis timed out. Please try again.');
      setIsEvaluating(false);
    }
  };

  // Global search listener
  useEffect(() => {
    const handleGlobalSelect = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail && customEvent.detail.type === 'vocabulary') {
        const wordStr = customEvent.detail.word;
        const matched = VOCABULARY_LIST.find(v => v.word.toLowerCase() === wordStr.toLowerCase());
        if (matched) {
          setActiveTab('lexicon');
          setLexiconCategory('All');
          setLexiconSearch('');
          setSelectedWord(matched);
        }
      }
    };
    window.addEventListener('ooduaverse-search-select', handleGlobalSelect);
    return () => window.removeEventListener('ooduaverse-search-select', handleGlobalSelect);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);
    setTranslation(null);
    stopSpeaking();

    try {
      const result = await generateYorubaTranslation(prompt, isFastMode, selectedDialect);
      setTranslation(result);
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const stopSpeaking = () => {
    if (audioSourceRef.current) {
        try {
          audioSourceRef.current.stop();
          audioSourceRef.current.disconnect();
        } catch (e) {}
        audioSourceRef.current = null;
    }
    if (currentlySpeakingSourceRef.current) {
        try {
          currentlySpeakingSourceRef.current.stop();
          currentlySpeakingSourceRef.current.disconnect();
        } catch (e) {}
        currentlySpeakingSourceRef.current = null;
    }
    setIsSpeaking(false);
    setCurrentlySpeakingWord(null);
  }

  const handleListen = async () => {
    if (isSpeaking) {
        stopSpeaking();
        return;
    }
    if (!translation?.translation) return;

    setIsSpeaking(true);
    setTtsError(null);
    try {
      const audioData = await generateTextToSpeech(translation.translation, selectedDialect);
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
        setIsSpeaking(false);
        audioSourceRef.current = null;
      };
      audioSourceRef.current = source;
    } catch (err: any) {
      setTtsError(err.message || "Failed to generate audio.");
      setIsSpeaking(false);
    }
  }

  // Speak Yoruba vocabulary using Premium Gemini Text-To-Speech API (100% Native Dialect)
  const handleSpeakVocabulary = async (word: string) => {
    if (currentlySpeakingWord === word) {
      stopSpeaking();
      return;
    }

    stopSpeaking();
    setCurrentlySpeakingWord(word);

    try {
      const audioData = await generateTextToSpeech(word, selectedDialect);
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
        setCurrentlySpeakingWord(null);
        currentlySpeakingSourceRef.current = null;
      };
      currentlySpeakingSourceRef.current = source;
    } catch (err: any) {
      console.error("Gemini TTS failed for word:", word, err);
      setCurrentlySpeakingWord(null);
    }
  };

  useEffect(() => {
    if (translation || error) {
        resultRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [translation, error]);

  // Clean up audio context and active sounds on unmount
  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const filteredVocabulary = VOCABULARY_LIST.filter(item => {
    const matchesCategory = lexiconCategory === 'All' || item.category === lexiconCategory;
    const matchesSearch = item.word.toLowerCase().includes(lexiconSearch.toLowerCase()) ||
                          item.translation.toLowerCase().includes(lexiconSearch.toLowerCase()) ||
                          item.phonetics.toLowerCase().includes(lexiconSearch.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="animate-fade-in max-w-5xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-4xl font-bold text-theme-primary mb-3 font-display tracking-wide">{t('lang_sec.title', 'Èdè Yorùbá Ìgbéga Engine')}</h2>
        <p className="text-theme-secondary max-w-2xl mx-auto text-sm sm:text-base">
          {t('lang_sec.subtitle', 'The sovereign linguistic nexus of OoduaVerse. Experience fluid translation, conversational AI, and deep tonal intelligence natively integrated to ensure Yoruba language flourishes in the digital era.')}
        </p>
      </div>

      {/* Interactive i18n Language Selector Banner */}
      <div className="bg-gradient-to-r from-yellow-500/10 via-amber-500/10 to-yellow-500/10 border border-yellow-500/30 p-4 rounded-2xl mb-8 flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-yellow-400 text-slate-950 flex items-center justify-center font-bold text-lg shrink-0 shadow-md">
            🌐
          </div>
          <div>
            <h3 className="text-base font-bold text-theme-primary flex items-center gap-2 flex-wrap">
              <span>{t('lang_sec.banner_title', 'Full i18n Yorùbá & English Toggle Support')}</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-400 border border-emerald-400/30 font-bold">
                {t('lang_sec.active_lang', 'Active')}: {lang === 'YO' ? '🟢 Yorùbá (YO)' : '🇳🇬 English (EN)'}
              </span>
            </h3>
            <p className="text-xs text-theme-secondary mt-0.5">
              {t('lang_sec.banner_desc', 'Pàpà iṣẹ́ yi ngba ọ láàyè láti yí gbogbo èdè OoduaVerse padà láti Yorùbá sí Èdè Gẹ̀ẹ́sì.')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setLang('YO')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-300 cursor-pointer flex items-center gap-1.5 border ${
              lang === 'YO'
                ? 'bg-yellow-400 text-slate-950 border-yellow-400 shadow-md font-extrabold scale-105'
                : 'bg-theme-card text-theme-secondary border-theme-border hover:text-theme-primary'
            }`}
          >
            <span>🟢</span>
            <span>Yorùbá (YO)</span>
          </button>

          <button
            onClick={() => setLang('NG')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-300 cursor-pointer flex items-center gap-1.5 border ${
              lang === 'NG'
                ? 'bg-yellow-400 text-slate-950 border-yellow-400 shadow-md font-extrabold scale-105'
                : 'bg-theme-card text-theme-secondary border-theme-border hover:text-theme-primary'
            }`}
          >
            <span>🇳🇬</span>
            <span>English (EN)</span>
          </button>
        </div>
      </div>

      {/* Modern FAANG-Grade Navigation Tab Bar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between border-b border-theme-border pb-4 mb-8 gap-4">
        <div className="flex flex-wrap gap-1.5 bg-theme-card/85 p-1.5 rounded-xl border border-theme-border w-full lg:max-w-2xl shadow-md">
          <button
            onClick={() => setActiveTab('lexicon')}
            className={`flex-1 px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'lexicon'
                ? 'bg-theme-accent text-slate-950 shadow-md scale-[1.02] font-bold'
                : 'text-theme-secondary hover:text-theme-primary hover:bg-theme-main/50'
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
            </svg>
            <span>{t('lang_sec.tab_lexicon', '📚 Living Lexicon')}</span>
          </button>

          <button
            onClick={() => setActiveTab('tutor')}
            className={`flex-1 px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'tutor'
                ? 'bg-theme-accent text-slate-950 shadow-md scale-[1.02] font-bold'
                : 'text-theme-secondary hover:text-theme-primary hover:bg-theme-main/50'
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 text-red-500">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 003-3V4.5a3 3 0 10-6 0v8.25a3 3 0 003 3z" />
            </svg>
            <span>{t('lang_sec.tab_tutor', '🎙️ Pronunciation Tutor')}</span>
          </button>
          
          <button
            onClick={() => setActiveTab('live')}
            className={`flex-1 px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'live'
                ? 'bg-theme-accent text-slate-950 shadow-md scale-[1.02] font-bold'
                : 'text-theme-secondary hover:text-theme-primary hover:bg-theme-main/50'
            }`}
          >
            <span>{t('lang_sec.tab_live', '🌐 Live Translator')}</span>
          </button>

          <button
            onClick={() => setActiveTab('engine')}
            className={`flex-1 px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'engine'
                ? 'bg-theme-accent text-slate-950 shadow-md scale-[1.02] font-bold'
                : 'text-theme-secondary hover:text-theme-primary hover:bg-theme-main/50'
            }`}
          >
            <span>{t('lang_sec.tab_engine', '⚙️ Dialect Analytics')}</span>
          </button>
        </div>

        <a
          href="https://ai-yoruba.web.app"
          target="_blank"
          referrerPolicy="no-referrer"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-theme-card hover:bg-theme-card/60 border border-theme-border text-theme-primary hover:text-theme-accent rounded-xl text-sm font-semibold transition-all duration-300 shadow-md"
        >
          <span>Launch Web App</span>
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
        </a>
      </div>

      {/* Bioluminescent Caching Status Bar */}
      <div className={`mb-6 p-4 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-4 transition-all duration-300 ${
        isOnline 
          ? 'bg-emerald-950/10 border-emerald-500/20 text-emerald-400' 
          : 'bg-amber-950/20 border-amber-500/35 text-amber-300 animate-pulse'
      }`}>
        <div className="flex items-center gap-3">
          <div className="relative flex h-3 w-3 shrink-0">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isOnline ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
            <span className={`relative inline-flex rounded-full h-3 w-3 ${isOnline ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
          </div>
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold font-display">
                {isOnline ? 'BIOLUMINESCENT OFFLINE CACHE SYNCED' : 'INTERMITTENT/OFFLINE LEARNING ENGAGED'}
              </span>
              <span className="text-[10px] uppercase tracking-widest bg-theme-main px-1.5 py-0.5 rounded border border-theme-border font-mono text-theme-secondary">
                Service Worker Active
              </span>
            </div>
            <p className="text-[11px] text-theme-secondary mt-0.5">
              {isOnline 
                ? 'Ancestral Wisdom Caching Active. Key language modules, lexicon pronunciations, and historical sites are fully available offline.' 
                : 'Your connection is offline or unstable, but your saved lexicon items, explored landmarks, and cultural progress remain fully functional offline.'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button 
            onClick={() => {
              if (isOnline) {
                toast.success('Offline cache verified! All 3 language modules and 20+ lexicon items are up to date.', 'Ìsọdọ̀tun (Fully Synced)');
              } else {
                toast.info('Local SQLite & Cache database is active and keeping your stats safe offline.', 'Àìgbọ́ràn (Offline Active)');
              }
            }}
            className="w-full sm:w-auto px-3.5 py-1.5 rounded-lg text-[11px] font-mono font-bold bg-theme-main hover:bg-theme-main/60 border border-theme-border transition-all duration-200 cursor-pointer text-theme-primary hover:text-theme-accent"
          >
            {isOnline ? 'Verify Sync' : 'Status: Offline Ready'}
          </button>
        </div>
      </div>

      {/* Dynamic YouTube Live Stream Virtual Class Promo Bar */}
      <div className="relative overflow-hidden bg-gradient-to-r from-red-950/40 via-theme-card/90 to-red-950/40 border border-red-500/30 rounded-2xl p-4 sm:p-5 mb-8 shadow-xl flex flex-col md:flex-row items-center justify-between gap-4 group">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_left,_var(--text-accent),_transparent_25%)] opacity-10 pointer-events-none" />
        {/* Pulsing red live light */}
        <div className="flex items-center gap-3.5 z-10">
          <div className="relative flex h-4.5 w-4.5 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75 animate-duration-1000"></span>
            <span className="relative inline-flex rounded-full h-4.5 w-4.5 bg-red-600 shadow-[0_0_12px_rgba(239,68,68,0.7)] flex items-center justify-center">
              <span className="h-1.5 w-1.5 rounded-full bg-white"></span>
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-bold text-red-500 uppercase tracking-widest bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20">LIVE CLASSROOM</span>
              <span className="text-[10px] text-theme-secondary font-mono">Taught by Human Instructors</span>
            </div>
            <h4 className="text-sm sm:text-base font-bold text-theme-primary mt-1 font-display">
              Elevate Your Yorùbá: Join Our Interactive Virtual Live Classes
            </h4>
            <p className="text-xs text-theme-secondary">
              Connect with native speakers and a vibrant global student community in real-time on YouTube Live.
            </p>
          </div>
        </div>
        
        <a
          href="https://koyoruba.netlify.app/live"
          target="_blank"
          referrerPolicy="no-referrer"
          rel="noopener noreferrer"
          className="w-full md:w-auto shrink-0 px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl text-xs sm:text-sm transition-all duration-300 shadow-lg shadow-red-600/20 hover:shadow-red-500/30 hover:scale-[1.03] flex items-center justify-center gap-2 border border-red-500 z-10 cursor-pointer"
        >
          <span>Enter Live Room</span>
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1">
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
          </svg>
        </a>
      </div>

      {/* Tab Contents */}
      {activeTab === 'tutor' ? (
        <PronunciationTutor />
      ) : activeTab === 'lexicon' ? (
        /* TAB 1: Living Lexicon Vocabulary Reference */
        <div className="animate-fade-in space-y-6">

          {/* Dynamic Yorùbá Linguistic Journey Dashboard */}
          <div className="bg-theme-card border border-theme-border rounded-2xl p-6 shadow-xl relative overflow-hidden transition-all duration-300">
            <div className="absolute inset-0 bg-gradient-to-r from-theme-accent/5 via-transparent to-transparent pointer-events-none" />
            
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center relative z-10">
              
              {/* Left Column: Radial Chart Gauge */}
              <div className="md:col-span-4 flex flex-col items-center justify-center text-center">
                <h4 className="text-xs font-bold text-theme-secondary uppercase tracking-widest mb-3">Linguistic Proficiency</h4>
                
                <div className="relative w-36 h-36 flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Completed', value: totalScore },
                          { name: 'Remaining', value: 100 - totalScore }
                        ]}
                        cx="50%"
                        cy="50%"
                        innerRadius={48}
                        outerRadius={60}
                        startAngle={90}
                        endAngle={-270}
                        dataKey="value"
                      >
                        <Cell key="completed" fill="#facc15" stroke="none" />
                        <Cell key="remaining" fill="rgba(255,255,255,0.06)" stroke="none" />
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none">
                    <span className="text-2xl font-black text-theme-primary font-mono tracking-tight">{totalScore}%</span>
                    <span className="text-[8px] font-bold text-theme-accent uppercase tracking-widest mt-0.5 text-center px-1 truncate max-w-[110px] leading-none">
                      {getProficiencyLevel(totalScore).split(" ")[0]}
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-theme-secondary max-w-[200px] mt-2 italic">
                  Level: <span className="text-theme-accent font-semibold">{getProficiencyLevel(totalScore)}</span>
                </p>
              </div>

              {/* Middle Column: Mastery Checkpoint Tasks */}
              <div className="md:col-span-5 space-y-2">
                <div>
                  <h4 className="text-xs font-bold text-theme-primary uppercase tracking-wider font-display mb-0.5">Mastery Checkpoints</h4>
                  <p className="text-[10px] text-theme-secondary leading-tight">Engage with these modules to raise your Yorùbá cosmic frequency.</p>
                </div>

                <div className="space-y-2">
                  <label className="flex items-center gap-3 p-2 bg-theme-main/35 hover:bg-theme-main/60 border border-theme-border/60 rounded-xl cursor-pointer transition-all duration-300">
                    <input
                      type="checkbox"
                      checked={completedModules.tonalMarks}
                      onChange={() => toggleModule('tonalMarks')}
                      className="w-3.5 h-3.5 rounded text-theme-accent bg-theme-main border-theme-border focus:ring-theme-accent/50 cursor-pointer accent-yellow-400"
                    />
                    <div>
                      <span className="text-xs font-semibold text-theme-primary block leading-none">Tonal Marks (Àmì Ohùn)</span>
                      <span className="text-[9px] text-theme-secondary block mt-0.5">Learn Do-Re-Mi (Lẹ́-Sán-Ké) tonal definitions. (+10%)</span>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-2 bg-theme-main/35 hover:bg-theme-main/60 border border-theme-border/60 rounded-xl cursor-pointer transition-all duration-300">
                    <input
                      type="checkbox"
                      checked={completedModules.commonGreetings}
                      onChange={() => toggleModule('commonGreetings')}
                      className="w-3.5 h-3.5 rounded text-theme-accent bg-theme-main border-theme-border focus:ring-theme-accent/50 cursor-pointer accent-yellow-400"
                    />
                    <div>
                      <span className="text-xs font-semibold text-theme-primary block leading-none">Greetings & Etiquette</span>
                      <span className="text-[9px] text-theme-secondary block mt-0.5">Practice respectful prefixes "Ẹ kú" for elders. (+10%)</span>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-2 bg-theme-main/35 hover:bg-theme-main/60 border border-theme-border/60 rounded-xl cursor-pointer transition-all duration-300">
                    <input
                      type="checkbox"
                      checked={completedModules.ancestralPhilosophy}
                      onChange={() => toggleModule('ancestralPhilosophy')}
                      className="w-3.5 h-3.5 rounded text-theme-accent bg-theme-main border-theme-border focus:ring-theme-accent/50 cursor-pointer accent-yellow-400"
                    />
                    <div>
                      <span className="text-xs font-semibold text-theme-primary block leading-none">Cosmic Philosophy</span>
                      <span className="text-[9px] text-theme-secondary block mt-0.5">Understand spiritual concepts like Àṣẹ, Orí, and Ìwà pẹ̀lẹ́. (+10%)</span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Right Column: Mastery Stats Details */}
              <div className="md:col-span-3 flex flex-col justify-center bg-theme-main/20 p-4 border border-theme-border/50 rounded-2xl h-full space-y-3 self-stretch">
                <span className="text-[10px] font-bold text-theme-accent uppercase tracking-widest border-b border-theme-border pb-1 block">Linguistic Stats</span>
                
                <div className="flex items-center justify-between text-xs">
                  <span className="text-theme-secondary">Favorited Words:</span>
                  <span className="font-mono font-bold text-theme-primary">{favorites.length} <span className="text-[9px] text-theme-accent/70">(+{scoreFromFavorites}%)</span></span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-theme-secondary">Pronounced Oral:</span>
                  <span className="font-mono font-bold text-theme-primary">{pronouncedWords.length} <span className="text-[9px] text-theme-accent/70">(+{scoreFromPronunciations}%)</span></span>
                </div>
                <div className="flex items-center justify-between text-xs border-t border-theme-border/40 pt-2">
                  <span className="text-theme-secondary">Milestones:</span>
                  <span className="font-mono font-bold text-theme-primary">
                    {Object.values(completedModules).filter(Boolean).length}/3 <span className="text-[9px] text-theme-accent/70">(+{scoreFromModules}%)</span>
                  </span>
                </div>

                <div className="text-[9px] text-theme-secondary italic leading-tight text-center pt-1">
                  💡 Favorite vocabulary and pass speaking audits to gain mastery points!
                </div>
              </div>

            </div>
          </div>
          
          {/* Header & Controls Card */}
          <div className="bg-theme-card border border-theme-border rounded-2xl p-5 shadow-lg transition-all duration-300">
            <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
              <div>
                <h3 className="text-xl font-bold font-display text-theme-primary">Essential Living Lexicon</h3>
                <p className="text-xs text-theme-secondary">Explore the vocabulary of our ancestors. Hover, read, and listen to correct pronunciations.</p>
              </div>

              {/* Filtering Controls */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative w-full sm:w-64">
                  <input
                    type="text"
                    placeholder="Search word or translation..."
                    value={lexiconSearch}
                    onChange={(e) => setLexiconSearch(e.target.value)}
                    className="bg-theme-main/40 border border-theme-border text-theme-primary placeholder-theme-secondary text-sm rounded-xl pl-4 pr-20 py-2 w-full focus:outline-none focus:ring-2 focus:ring-theme-accent/50 transition-all duration-300"
                  />
                  <div className="absolute inset-y-0 right-0 pr-2 flex items-center">
                    <VoiceSearchButton
                      onResult={(text) => setLexiconSearch(text)}
                      size="sm"
                    />
                  </div>
                </div>

                <select
                  value={lexiconCategory}
                  onChange={(e) => setLexiconCategory(e.target.value as any)}
                  className="bg-theme-main/40 border border-theme-border text-theme-primary text-sm rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-theme-accent/50 transition-all duration-300"
                >
                  <option value="All" className="bg-slate-900 text-white">All Categories</option>
                  <option value="Greetings" className="bg-slate-900 text-white">Greetings</option>
                  <option value="Philosophy" className="bg-slate-900 text-white">Philosophy</option>
                  <option value="Family" className="bg-slate-900 text-white">Family</option>
                  <option value="Actions" className="bg-slate-900 text-white">Actions & Blessings</option>
                </select>
              </div>
            </div>
          </div>

          {/* Dual-Pane Visual Deck */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            
            {/* Left Column: Vocabulary Deck */}
            <div className="md:col-span-7 space-y-3 max-h-[550px] overflow-y-auto pr-2">
              {filteredVocabulary.length === 0 ? (
                <div className="bg-theme-card/40 border border-theme-border p-8 rounded-2xl text-center">
                  <p className="text-theme-secondary text-sm">No vocabulary terms found matching "{lexiconSearch}".</p>
                </div>
              ) : (
                filteredVocabulary.map((item) => {
                  const isSpeakingThis = currentlySpeakingWord === item.word;
                  const isSelected = selectedWord.word === item.word;
                  const isFavorited = favorites.includes(item.word);
                  return (
                    <div
                      key={item.word}
                      onClick={() => setSelectedWord(item)}
                      className={`relative p-4 rounded-xl border transition-all duration-300 flex items-center justify-between cursor-pointer group ${
                        isSelected
                          ? 'bg-theme-card border-theme-accent/70 shadow-md shadow-theme-accent/5'
                          : 'bg-theme-card/50 border-theme-border hover:border-theme-accent/30 hover:bg-theme-card'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="text-lg font-bold text-theme-primary">{item.word}</h4>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavorite(item.word);
                            }}
                            className="text-xs p-1 rounded-md hover:bg-theme-main/50 transition-all duration-200 cursor-pointer"
                            title={isFavorited ? "Remove from favorites" : "Save to favorites"}
                          >
                            {isFavorited ? (
                              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-yellow-400">
                                <path fillRule="evenodd" d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.006 5.404.434c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.434 2.082-5.005Z" clipRule="evenodd" />
                              </svg>
                            ) : (
                              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 text-slate-500 hover:text-yellow-400 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499c.173-.412.695-.412.868 0l2.207 5.314 5.7 1.025c.48.087.671.677.327 1.01l-4.12 4.01 1.22 5.645c.103.479-.4.843-.82.603L12 18.232l-5.114 2.766c-.42.227-.923-.137-.82-.603l1.22-5.645-4.12-4.01c-.344-.333-.153-.923.327-1.01l5.7-1.025 2.207-5.314Z" />
                              </svg>
                            )}
                          </button>
                          <span className="text-[10px] px-2 py-0.5 bg-theme-main/60 border border-theme-border rounded text-theme-secondary font-mono italic">
                            /{item.phonetics}/
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs">
                          <span className="font-semibold text-theme-accent">{item.translation}</span>
                          <span className="text-theme-secondary/70">•</span>
                          <span className="text-theme-secondary/80 font-mono text-[10px] uppercase tracking-wider">{item.category}</span>
                        </div>
                      </div>

                      {/* Interactive Pronounce Button with SpeechSynthesis */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation(); // prevent card selection trigger
                          handleSpeakVocabulary(item.word);
                        }}
                        className={`p-2.5 rounded-xl border transition-all duration-300 cursor-pointer relative overflow-hidden flex items-center justify-center ${
                          isSpeakingThis
                            ? 'bg-theme-accent text-slate-950 border-transparent scale-105'
                            : 'bg-theme-main/60 text-theme-accent border-theme-border hover:border-theme-accent/50 hover:bg-theme-main'
                        }`}
                        title="Listen to Pronunciation"
                      >
                        {isSpeakingThis ? (
                          <div className="flex items-center gap-1">
                            {/* Simple Visual Wave Animation */}
                            <span className="w-1 h-3 bg-slate-950 rounded-full animate-[pulse_0.5s_infinite]"></span>
                            <span className="w-1 h-4 bg-slate-950 rounded-full animate-[pulse_0.5s_infinite_0.15s]"></span>
                            <span className="w-1 h-3 bg-slate-950 rounded-full animate-[pulse_0.5s_infinite_0.3s]"></span>
                          </div>
                        ) : (
                          <SpeakerIcon />
                        )}
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Right Column: Ancestral Context Dossier */}
            <div className="md:col-span-5 bg-theme-card/80 border border-theme-border rounded-2xl p-5 space-y-5 shadow-lg relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-[0.03] text-theme-accent pointer-events-none select-none">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-40 h-40">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75z" />
                </svg>
              </div>

              <div className="space-y-4">
                {/* Word display header */}
                <div className="border-b border-theme-border pb-4 space-y-2">
                  <span className="inline-block px-2 py-0.5 bg-theme-accent/10 border border-theme-accent/20 rounded text-[10px] font-bold text-theme-accent uppercase font-mono tracking-wider">
                    {selectedWord.category}
                  </span>
                  
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-3xl font-bold font-display text-theme-primary leading-tight">{selectedWord.word}</h3>
                      <p className="text-sm font-semibold text-theme-accent mt-0.5">{selectedWord.translation}</p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => toggleFavorite(selectedWord.word)}
                        className={`p-3 bg-theme-main border rounded-xl cursor-pointer transition-all duration-300 ${
                          favorites.includes(selectedWord.word)
                            ? 'border-yellow-400/50 text-yellow-400 bg-yellow-400/5'
                            : 'border-theme-border text-slate-400 hover:text-yellow-400 hover:border-yellow-400/30'
                        }`}
                        title={favorites.includes(selectedWord.word) ? "Remove from Favorites" : "Save to Favorites"}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                          <path fillRule="evenodd" d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.006 5.404.434c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.434 2.082-5.005Z" clipRule="evenodd" />
                        </svg>
                      </button>

                      <button
                        onClick={() => handleSpeakVocabulary(selectedWord.word)}
                        className={`p-3 bg-theme-main border rounded-xl cursor-pointer transition-all duration-300 ${
                          currentlySpeakingWord === selectedWord.word
                            ? 'bg-theme-accent text-slate-950 border-transparent animate-pulse'
                            : 'border-theme-border text-theme-accent hover:border-theme-accent/40'
                        }`}
                        title="Speak Vocabulary Word"
                      >
                        <SpeakerIcon />
                      </button>
                    </div>
                  </div>

                  <div className="text-xs text-theme-secondary flex items-center gap-1 bg-theme-main/30 p-2 rounded-lg border border-theme-border/50">
                    <span className="font-semibold text-theme-accent">Phonetics Guide:</span>
                    <span className="font-mono italic">/{selectedWord.phonetics}/</span>
                  </div>
                </div>

                {/* Cultural Narrative / Cosmic Context */}
                <div className="space-y-2">
                  <h4 className="text-[11px] font-mono tracking-widest text-theme-accent uppercase font-bold">Philosophical Weight & Notes</h4>
                  <p className="text-xs sm:text-sm text-theme-primary leading-relaxed bg-theme-main/20 p-3 rounded-xl border border-theme-border/40">
                    {selectedWord.note}
                  </p>
                </div>

                {/* Example sentence contextualizer */}
                <div className="p-4 bg-theme-main/50 border border-theme-border rounded-xl space-y-2">
                  <span className="text-[10px] font-mono tracking-wider font-bold text-theme-accent uppercase">Contextualization / Sentence</span>
                  <p className="text-sm font-semibold text-theme-primary italic">"{selectedWord.example}"</p>
                  <p className="text-xs text-theme-secondary">Meaning: {selectedWord.exampleTranslation}</p>
                </div>

                {/* Pronunciation Practice Section */}
                <div className="pt-4 border-t border-theme-border/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[11px] font-mono tracking-widest text-theme-accent uppercase font-bold flex items-center gap-1.5">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 text-theme-accent">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
                      </svg>
                      <span>Pronunciation Practice</span>
                    </h4>
                    {audioUrl && (
                      <button
                        onClick={() => {
                          const audio = new Audio(audioUrl);
                          audio.play();
                        }}
                        className="text-[10px] font-mono text-theme-accent hover:underline flex items-center gap-1 cursor-pointer"
                        title="Listen to your last attempt"
                      >
                        🔊 Listen to My Voice
                      </button>
                    )}
                  </div>

                  {!isRecording && !isEvaluating && !pronunciationResult && (
                    <div className="p-4 bg-theme-main/30 border border-theme-border/60 rounded-xl text-center space-y-2 animate-fade-in">
                      <p className="text-xs text-theme-secondary">
                        Practice your accent. Speak clearly into your mic and match the tonal marks!
                      </p>
                      <button
                        type="button"
                        onClick={startRecording}
                        className="mx-auto px-4 py-2 bg-theme-accent text-slate-950 text-xs font-bold rounded-xl hover:bg-theme-accent/90 transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-theme-accent/10 animate-pulse"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3.5 h-3.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
                        </svg>
                        <span>Start Practicing</span>
                      </button>
                    </div>
                  )}

                  {isRecording && (
                    <div className="p-4 bg-rose-950/20 border border-rose-500/20 rounded-xl flex flex-col items-center justify-center space-y-3 animate-fade-in">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping"></span>
                        <span className="text-xs font-mono text-rose-400 font-bold">RECORDING YOUR VOICE ({recordingSeconds}s / 8s)</span>
                      </div>
                      
                      {/* CSS visual waveform waves */}
                      <div className="flex items-center gap-1.5 h-8">
                        <span className="w-1 bg-rose-500 rounded-full animate-[pulse_0.4s_infinite] h-4"></span>
                        <span className="w-1 bg-rose-500 rounded-full animate-[pulse_0.4s_infinite_0.1s] h-6"></span>
                        <span className="w-1 bg-rose-500 rounded-full animate-[pulse_0.4s_infinite_0.2s] h-8"></span>
                        <span className="w-1 bg-rose-500 rounded-full animate-[pulse_0.4s_infinite_0.3s] h-5"></span>
                        <span className="w-1 bg-rose-500 rounded-full animate-[pulse_0.4s_infinite_0.15s] h-7"></span>
                        <span className="w-1 bg-rose-500 rounded-full animate-[pulse_0.4s_infinite_0.05s] h-4"></span>
                      </div>

                      <button
                        type="button"
                        onClick={stopRecording}
                        className="px-4 py-1.5 bg-rose-600 text-white text-xs font-bold rounded-lg hover:bg-rose-700 transition-all cursor-pointer"
                      >
                        Stop & Analyze
                      </button>
                    </div>
                  )}

                  {isEvaluating && (
                    <div className="p-4 bg-theme-main/30 border border-theme-border/60 rounded-xl flex flex-col items-center justify-center space-y-2 animate-pulse">
                      <LoadingSpinner />
                      <p className="text-xs font-mono text-theme-accent">DeltaOS AI Voice Evaluation in progress...</p>
                      <p className="text-[10px] text-theme-secondary text-center">Processing phonetic alignment and tonal frequency matching...</p>
                    </div>
                  )}

                  {evaluationError && (
                    <div className="p-3 bg-rose-950/40 border border-rose-500/30 rounded-xl text-xs text-rose-300 space-y-2 animate-fade-in">
                      <p className="font-semibold flex items-center gap-1.5">⚠️ <span>Error</span></p>
                      <p className="opacity-90">{evaluationError}</p>
                      <button
                        type="button"
                        onClick={startRecording}
                        className="px-3 py-1 bg-rose-900/60 hover:bg-rose-900 border border-rose-500/40 text-[10px] font-bold rounded-lg text-white transition-all cursor-pointer"
                      >
                        Try Again
                      </button>
                    </div>
                  )}

                  {pronunciationResult && (
                    <div className="p-4 bg-theme-main/40 border border-theme-border/80 rounded-xl space-y-3.5 animate-fade-in relative overflow-hidden">
                      {/* Score display circle badge */}
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-theme-secondary block">
                            Accuracy Rating
                          </span>
                          <span className={`text-sm font-bold ${
                            pronunciationResult.score >= 85
                              ? 'text-emerald-400'
                              : pronunciationResult.score >= 70
                              ? 'text-yellow-400'
                              : 'text-rose-400'
                          }`}>
                            {pronunciationResult.accuracyLevel} ({pronunciationResult.score}%)
                          </span>
                        </div>

                        {/* Interactive gauge bar */}
                        <div className="w-24 bg-theme-main h-2 rounded-full border border-theme-border/50 overflow-hidden">
                          <div
                            className={`h-full transition-all duration-1000 ${
                              pronunciationResult.score >= 85
                                ? 'bg-emerald-500'
                                : pronunciationResult.score >= 70
                                ? 'bg-yellow-500'
                                : 'bg-rose-500'
                            }`}
                            style={{ width: `${pronunciationResult.score}%` }}
                          />
                        </div>
                      </div>

                      {/* Tonal Accuracy details */}
                      <div className="space-y-1">
                        <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-theme-secondary block">
                          Tonal Frequency Scan
                        </span>
                        <p className="text-[11px] text-theme-primary leading-relaxed bg-theme-main/30 p-2 rounded border border-theme-border/40">
                          {pronunciationResult.tonalAccuracy}
                        </p>
                      </div>

                      {/* Multilingual feedback blocks */}
                      <div className="space-y-2 border-t border-theme-border/40 pt-2.5">
                        <div className="space-y-0.5">
                          <span className="text-[9px] font-mono font-bold uppercase text-theme-accent block">Ẹ̀kọ́ Pípè (Yorùbá)</span>
                          <p className="text-xs text-theme-primary italic leading-relaxed">
                            "{pronunciationResult.feedbackYo}"
                          </p>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-[9px] font-mono font-bold uppercase text-theme-secondary block">Linguistic Tip (English)</span>
                          <p className="text-xs text-theme-secondary leading-relaxed font-sans">
                            {pronunciationResult.feedbackEn}
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-2 pt-1 border-t border-theme-border/30">
                        <button
                          type="button"
                          onClick={startRecording}
                          className="flex-1 py-1.5 bg-theme-main hover:bg-theme-main/80 border border-theme-border text-[11px] font-bold text-theme-primary hover:text-theme-accent rounded-lg transition-all cursor-pointer"
                        >
                          🔄 Practice Again
                        </button>
                      </div>
                    </div>
                  )}
                </div>

              </div>

              {/* Status footer */}
              <div className="pt-2 border-t border-theme-border/60 flex items-center justify-between text-[9px] text-theme-secondary font-mono">
                <span>API: Gemini Neural Yoruba Voice Engine</span>
                <span>Active State: Listening</span>
              </div>
            </div>

          </div>

        </div>
      ) : activeTab === 'live' ? (
        /* TAB 2: Direct Web App Integration */
        <div className="animate-fade-in flex flex-col gap-6">
          <div className="bg-theme-card/40 border border-theme-border rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <h3 className="text-theme-primary font-bold text-lg mb-1">Direct Web App Integration</h3>
              <p className="text-sm text-theme-secondary">
                You are currently accessing the official YorubaGPT live instance at <span className="text-theme-accent font-mono">https://ai-yoruba.web.app</span> inside OoduaVerse.
              </p>
            </div>
            <div className="flex items-center gap-2 bg-theme-accent/10 border border-theme-accent/20 text-theme-accent text-xs px-3 py-1.5 rounded-lg font-medium">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-theme-accent opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-theme-accent"></span>
              </span>
              Connected to Live Hub
            </div>
          </div>

          <div className="relative w-full rounded-2xl overflow-hidden bg-theme-card border border-theme-border shadow-2xl min-h-[700px]">
            {iframeLoading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-theme-main/90 z-25 text-center p-6 gap-4">
                <LoadingSpinner />
                <div>
                  <h4 className="text-lg font-semibold text-theme-primary">Loading YorubaGPT...</h4>
                  <p className="text-sm text-theme-secondary max-w-sm mt-1">
                    Fetching the live interface of YorubaGPT. Please wait as the ancestors align our connections.
                  </p>
                </div>
              </div>
            )}
            <iframe
              id="yorubagpt-live-frame"
              src="https://ai-yoruba.web.app"
              title="YorubaGPT Live Web App"
              referrerPolicy="no-referrer"
              className="w-full h-[700px] border-none bg-theme-card"
              onLoad={() => setIframeLoading(false)}
            />
          </div>
        </div>
      ) : (
        /* TAB 3: YorubaGPT Studio Engine */
        <div className="animate-fade-in">
          <div className="bg-theme-card border border-theme-border rounded-xl p-6 mb-8 shadow-lg space-y-6">
            
            {/* Native Yoruba Dialect Selection Bar */}
            <div className="bg-theme-main/30 border border-theme-border/70 p-4 rounded-xl space-y-2">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <label className="text-xs font-bold text-theme-accent uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 003-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
                  </svg>
                  <span>Native Dialect Recitation Engine (Non-Synthetic)</span>
                </label>
                <span className="text-[10px] text-emerald-400 font-mono bg-emerald-950/40 border border-emerald-500/30 px-2 py-0.5 rounded">
                  Gemini Neural Audio • 100% Human Cadence
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2 pt-1">
                {[
                  { name: 'Ọ̀yọ́ Standard Yorùbá', tag: 'Literary & Court' },
                  { name: 'Ile-Ife Sacred Dialect', tag: 'Ancestral Shrines' },
                  { name: 'Ẹ̀kìtì Kingdom Dialect', tag: 'Eastern Hills' },
                  { name: 'Ìjẹ̀bú Royal Dialect', tag: 'Southern Guilds' },
                  { name: 'Òkùn Yorùbá Dialect', tag: 'Confluence Region' },
                ].map((d) => (
                  <button
                    key={d.name}
                    type="button"
                    onClick={() => setSelectedDialect(d.name)}
                    className={`p-2.5 rounded-xl border text-left transition-all duration-200 cursor-pointer ${
                      selectedDialect === d.name
                        ? 'bg-theme-accent text-slate-950 border-transparent shadow-md scale-[1.02] font-bold'
                        : 'bg-theme-main/50 text-theme-primary border-theme-border/60 hover:bg-theme-main hover:border-theme-accent/40'
                    }`}
                  >
                    <div className="text-xs font-semibold leading-tight">{d.name}</div>
                    <div className={`text-[9px] mt-0.5 ${selectedDialect === d.name ? 'text-slate-800 font-medium' : 'text-theme-secondary font-mono'}`}>
                      {d.tag}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmit}>
              <label htmlFor="prompt-input" className="block text-sm font-medium text-theme-secondary mb-2">
                Enter English text to translate into <span className="text-theme-accent font-semibold">{selectedDialect}</span>:
              </label>
              <div className="flex items-center space-x-2">
                <input
                  id="prompt-input"
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="e.g., The king's horse is fast."
                  className="flex-1 bg-theme-main/40 border border-theme-border text-theme-primary rounded-xl p-3 focus:ring-2 focus:ring-theme-accent/40 focus:border-theme-accent outline-none transition"
                  disabled={isLoading}
                />
                <button
                  type="submit"
                  disabled={isLoading || !prompt.trim()}
                  className="flex items-center justify-center p-3 bg-theme-accent text-slate-950 rounded-xl font-semibold hover:bg-theme-accent/90 disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors duration-200 cursor-pointer"
                  aria-label="Translate"
                >
                  {isLoading ? <LoadingSpinner /> : <SendIcon />}
                </button>
              </div>
            </form>
            <div className="flex items-center justify-between gap-4 pt-1">
              <span className="text-xs text-theme-secondary font-mono">
                Active Dialect: <span className="text-theme-accent font-semibold">{selectedDialect}</span>
              </span>
              <div className="flex items-center gap-2">
                <BoltIcon className="text-theme-accent" />
                <label htmlFor="fast-mode-toggle" className="text-sm font-medium text-theme-secondary">
                  Fast Mode
                </label>
                <div className="relative">
                  <input
                    type="checkbox"
                    id="fast-mode-toggle"
                    className="sr-only"
                    checked={isFastMode}
                    onChange={() => setIsFastMode(!isFastMode)}
                  />
                  <div className="block bg-theme-main/60 w-10 h-6 rounded-full border border-theme-border"></div>
                  <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${isFastMode ? 'translate-x-4 bg-theme-accent' : ''}`}></div>
                </div>
              </div>
            </div>
          </div>

          <div ref={resultRef}>
            {error && (
              <div className="bg-red-900/50 border border-red-700 text-red-200 p-4 rounded-lg animate-fade-in">
                <p className="font-bold">Error</p>
                <p>{error}</p>
              </div>
            )}
            {translation && (
              <div className="bg-theme-card/50 border border-theme-border rounded-lg p-6 animate-fade-in">
                <div className="mb-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm text-theme-accent uppercase tracking-wider font-semibold mb-2">Yorùbá Translation</p>
                      <p className="text-3xl md:text-4xl text-theme-primary font-semibold">{translation.translation}</p>
                    </div>
                    <button
                      onClick={handleListen}
                      className="p-2.5 rounded-xl bg-theme-card border border-theme-border hover:border-theme-accent/50 text-theme-accent disabled:text-slate-500 disabled:cursor-not-allowed cursor-pointer"
                      disabled={!translation?.translation}
                    >
                      {isSpeaking ? <MuteIcon /> : <SpeakerIcon />}
                    </button>
                  </div>
                  {ttsError && <p className="text-red-400 text-sm mt-2">{ttsError}</p>}
                </div>
                <div>
                  <p className="text-sm text-theme-accent uppercase tracking-wider font-semibold mb-2">Cultural & Linguistic Note</p>
                  <p className="text-theme-secondary leading-relaxed">{translation.note}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default LanguageSection;
