import React, { useState, useEffect, useRef } from 'react';
import { generateYorubaProverb, generateTextToSpeech, decode, decodeAudioData } from '../services/geminiService';
import { YorubaProverb } from '../types';
import { SpeakerIcon, MuteIcon, LoadingSpinner } from './icons/Icons';
import { useToast } from './Toast';

const ProverbOfTheDay: React.FC = () => {
  const toast = useToast();
  const [proverb, setProverb] = useState<YorubaProverb | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const fetchProverb = async () => {
    setLoading(true);
    setError(null);
    stopSpeaking();
    try {
      const data = await generateYorubaProverb();
      setProverb(data);
    } catch (err: any) {
      setError(err.message || "Failed to load proverb of the day.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProverb();
    return () => {
      stopSpeaking();
    };
  }, []);

  const stopSpeaking = () => {
    if (audioSourceRef.current) {
      try {
        audioSourceRef.current.stop();
        audioSourceRef.current.disconnect();
      } catch (e) {
        // already stopped
      }
      audioSourceRef.current = null;
    }
    setIsSpeaking(false);
  };

  const handleListen = async () => {
    if (isSpeaking) {
      stopSpeaking();
      return;
    }
    if (!proverb?.proverb) return;

    setIsSpeaking(true);
    try {
      const audioData = await generateTextToSpeech(proverb.proverb);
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
      console.error("Gemini TTS failed for proverb:", err);
      toast.error("Unable to load native audio recitation. Please check network connection.", "Voice Connection");
      setIsSpeaking(false);
    }
  };

  return (
    <div className="w-full bg-theme-card border border-theme-border rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden transition-all duration-300 hover:border-amber-500/30">
      {/* Visual background accents reflecting traditional Yoruba architecture pattern */}
      <div className="absolute top-0 right-0 p-8 opacity-[0.02] text-amber-500 pointer-events-none select-none">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-48 h-48">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v18M3 12h18M5.25 5.25l13.5 13.5M18.75 5.25l-13.5 13.5" />
        </svg>
      </div>

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-4 flex-1">
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 bg-amber-500/10 border border-amber-500/20 text-amber-500 text-xs font-bold rounded-lg uppercase tracking-wider font-mono">
              Proverb of the Day • Òwe Ònìí
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse"></span>
          </div>

          {loading ? (
            <div className="space-y-4 py-2 animate-pulse w-full">
              {/* Proverb text skeleton */}
              <div className="space-y-2">
                <div className="h-7 bg-theme-main/60 rounded-lg w-11/12"></div>
                <div className="h-7 bg-theme-main/60 rounded-lg w-8/12"></div>
              </div>
              
              {/* Phonetics skeleton */}
              <div className="h-4 bg-theme-main/60 rounded-md w-1/3"></div>
              
              {/* Translation/Meaning skeleton */}
              <div className="pt-4 border-t border-theme-border/50 space-y-3">
                <div className="h-5 bg-theme-main/60 rounded-md w-3/4"></div>
                <div className="bg-theme-main/30 p-4 rounded-xl border border-theme-border/20 space-y-2">
                  <div className="h-3 bg-theme-main/60 rounded-md w-1/4"></div>
                  <div className="h-3 bg-theme-main/60 rounded-md w-full"></div>
                  <div className="h-3 bg-theme-main/60 rounded-md w-5/6"></div>
                </div>
              </div>
            </div>
          ) : error ? (
            <div className="py-2">
              <p className="text-sm text-red-400">Failed to load proverb. Click below to retry.</p>
            </div>
          ) : proverb ? (
            <div className="space-y-3 animate-fade-in">
              <h2 className="text-2xl sm:text-3xl font-bold font-display text-theme-primary leading-snug tracking-tight">
                "{proverb.proverb}"
              </h2>
              
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-theme-secondary">
                <span className="font-semibold text-amber-500 font-mono">Phonetics:</span>
                <span className="italic font-mono bg-theme-main/40 px-2 py-0.5 rounded border border-theme-border/50">
                  /{proverb.phonetics}/
                </span>
              </div>

              <div className="pt-2 border-t border-theme-border/50">
                <p className="text-sm sm:text-base font-semibold text-theme-primary">
                  {proverb.translation}
                </p>
                <p className="text-xs sm:text-sm text-theme-secondary mt-2 leading-relaxed bg-amber-500/[0.02] p-3 rounded-xl border border-theme-border/30">
                  <span className="font-semibold text-amber-500 block text-xs uppercase tracking-wider mb-1 font-mono">Cosmic Wisdom</span>
                  {proverb.meaning}
                </p>
              </div>
            </div>
          ) : null}
        </div>

        {/* Control Buttons */}
        <div className="flex md:flex-col gap-3 shrink-0">
          <button
            onClick={handleListen}
            disabled={loading || !proverb}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-300 cursor-pointer ${
              isSpeaking
                ? 'bg-amber-500 text-slate-950 shadow-md font-bold'
                : 'bg-theme-main text-theme-accent border border-theme-border hover:border-amber-500/40 hover:bg-theme-card'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
            title="Listen to Proverb"
          >
            {isSpeaking ? (
              <>
                <MuteIcon />
                <span>Mute</span>
              </>
            ) : (
              <>
                <SpeakerIcon />
                <span>Listen</span>
              </>
            )}
          </button>

          <button
            onClick={fetchProverb}
            disabled={loading}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-theme-main/60 hover:bg-theme-main text-theme-secondary hover:text-theme-primary border border-theme-border hover:border-theme-border rounded-xl text-xs sm:text-sm font-semibold transition-all duration-300 cursor-pointer disabled:opacity-50"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
            </svg>
            <span>Discover Another</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProverbOfTheDay;
