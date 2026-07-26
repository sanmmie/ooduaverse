import React, { useState, useEffect, useRef } from 'react';
import { useToast } from './Toast';

// Extend Window interface for Web Speech API
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export type VoiceLanguage = 'yo-NG' | 'en-US' | 'en-NG';

interface VoiceSearchButtonProps {
  onResult: (text: string) => void;
  onListeningStateChange?: (isListening: boolean) => void;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  compact?: boolean;
}

export const VoiceSearchButton: React.FC<VoiceSearchButtonProps> = ({
  onResult,
  onListeningStateChange,
  className = '',
  size = 'md',
  compact = false
}) => {
  const toast = useToast();
  const [isListening, setIsListening] = useState(false);
  const [language, setLanguage] = useState<VoiceLanguage>('yo-NG');
  const [interimText, setInterimText] = useState('');
  const [isSupported, setIsSupported] = useState(true);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSupported(false);
    }
  }, []);

  useEffect(() => {
    if (onListeningStateChange) {
      onListeningStateChange(isListening);
    }
  }, [isListening, onListeningStateChange]);

  const toggleListening = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      toast.error('Web Speech API is not supported in this browser. Please try Chrome, Edge, or Safari.', 'Voice Search Unsupported');
      return;
    }

    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;

      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = language;

      recognition.onstart = () => {
        setIsListening(true);
        setInterimText('');
        const langLabel = language === 'yo-NG' ? 'Yorùbá (yo-NG)' : 'English (en-US)';
        toast.info(`Listening in ${langLabel}... Speak your query clearly.`, 'Voice Search Active');
      };

      recognition.onresult = (event: any) => {
        let currentTranscript = '';
        let isFinal = false;

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          currentTranscript += transcript;
          if (event.results[i].isFinal) {
            isFinal = true;
          }
        }

        setInterimText(currentTranscript);

        if (isFinal || event.results[0]?.isFinal) {
          const finalText = currentTranscript.trim();
          if (finalText) {
            onResult(finalText);
            const langName = language === 'yo-NG' ? 'Yorùbá' : 'English';
            toast.success(`Voice Recognized (${langName}): "${finalText}"`, 'Àṣàyàn Gbóṣùba');
          }
          setIsListening(false);
        }
      };

      recognition.onerror = (event: any) => {
        setIsListening(false);
        setInterimText('');
        console.warn('Speech recognition error:', event.error);
        if (event.error === 'no-speech') {
          toast.warning('No spoken audio was detected. Please tap the mic and try again.', 'Voice Search');
        } else if (event.error === 'not-allowed' || event.error === 'permission-denied') {
          toast.error('Microphone permission was denied. Please allow microphone access in browser settings.', 'Permission Error');
        } else {
          toast.warning(`Speech recognition issue: ${event.error}`, 'Voice Search');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch (err: any) {
      console.error('Failed to start speech recognition:', err);
      setIsListening(false);
      toast.error('Failed to initialize microphone listener.', 'Voice Search Error');
    }
  };

  const toggleLanguage = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const nextLang: VoiceLanguage = language === 'yo-NG' ? 'en-US' : 'yo-NG';
    setLanguage(nextLang);
    const label = nextLang === 'yo-NG' ? 'Yorùbá (yo-NG)' : 'English (en-US)';
    toast.info(`Voice recognition switched to ${label}`, 'Language Switched');

    // Restart if currently listening
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setTimeout(() => {
        toggleListening(e);
      }, 200);
    }
  };

  const iconSizes = {
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
    lg: 'w-5 h-5'
  };

  const buttonPadding = {
    sm: 'p-1',
    md: 'p-1.5',
    lg: 'p-2'
  };

  return (
    <div className={`relative inline-flex items-center gap-1 ${className}`}>
      {/* Listening pulse backdrop */}
      {isListening && (
        <span className="absolute -inset-1 rounded-full bg-red-500/30 animate-ping pointer-events-none" />
      )}

      {/* Language Selector Pill (unless compact) */}
      {!compact && (
        <button
          type="button"
          onClick={toggleLanguage}
          title={`Click to switch language. Current: ${language === 'yo-NG' ? 'Yorùbá' : 'English'}`}
          className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-theme-main/80 hover:bg-theme-main border border-theme-border text-amber-400 hover:text-amber-300 transition-all cursor-pointer flex items-center gap-0.5 select-none shrink-0"
        >
          <span>{language === 'yo-NG' ? '🇳🇬 YO' : '🌐 EN'}</span>
        </button>
      )}

      {/* Mic Trigger Button */}
      <button
        type="button"
        onClick={toggleListening}
        title={
          !isSupported
            ? 'Web Speech API not supported in this browser'
            : isListening
            ? 'Listening... Click to stop voice search'
            : `Click to voice search in ${language === 'yo-NG' ? 'Yorùbá' : 'English'}`
        }
        className={`relative rounded-xl font-medium transition-all duration-300 flex items-center justify-center shrink-0 cursor-pointer ${
          buttonPadding[size]
        } ${
          isListening
            ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/50 scale-105'
            : 'text-theme-secondary hover:text-amber-400 hover:bg-amber-500/10 active:scale-95'
        } ${!isSupported ? 'opacity-40 cursor-not-allowed' : ''}`}
      >
        {isListening ? (
          // Stop / Active mic pulse icon
          <svg className={iconSizes[size]} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
          </svg>
        ) : (
          // Microphone icon
          <svg className={iconSizes[size]} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
          </svg>
        )}
      </button>

      {/* Floating Interim Transcript Badge when listening */}
      {isListening && (
        <div className="absolute top-full right-0 mt-2 z-50 bg-slate-950/95 border border-amber-500/50 rounded-xl p-2.5 shadow-2xl backdrop-blur-md text-xs w-64 space-y-1.5 animate-fade-in pointer-events-none">
          <div className="flex items-center justify-between text-[10px] font-mono text-amber-400 font-bold uppercase tracking-wider">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping inline-block" />
              Listening ({language === 'yo-NG' ? 'Yorùbá' : 'English'})...
            </span>
            <span className="text-slate-400 font-normal">Web Speech</span>
          </div>
          <p className="text-xs text-white italic min-h-[1.25rem] line-clamp-2">
            {interimText || 'Speak now... (e.g. "Ẹ kú àárọ̀", "Ifá", "Olumo Rock")'}
          </p>
        </div>
      )}
    </div>
  );
};

export default VoiceSearchButton;
