
import React, { useState, useRef, useEffect } from 'react';
import { generateYorubaTranslation, generateTextToSpeech, decode, decodeAudioData } from '../services/geminiService';
import { YorubaTranslation } from '../types';
import { LoadingSpinner, SendIcon, SpeakerIcon, MuteIcon, BoltIcon } from './icons/Icons';

const LanguageSection: React.FC = () => {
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


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);
    setTranslation(null);
    stopSpeaking();

    try {
      const result = await generateYorubaTranslation(prompt, isFastMode);
      setTranslation(result);
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const stopSpeaking = () => {
    if (audioSourceRef.current) {
        audioSourceRef.current.stop();
        audioSourceRef.current.disconnect();
        audioSourceRef.current = null;
    }
    setIsSpeaking(false);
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
      const audioData = await generateTextToSpeech(translation.translation);
      if (!audioContextRef.current) {
        // FIX: Cast window to any to allow for webkitAudioContext for older browser compatibility.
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

  useEffect(() => {
    if (translation || error) {
        resultRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [translation, error]);


  return (
    <div className="animate-fade-in max-w-4xl mx-auto">
        <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-white mb-4">Converse with YorubaGPT</h2>
            <p className="text-slate-400">
                Our language is the soul of our culture. Powered by the YorubaLLM-Base and orchestrated by DeltaOS, YorubaGPT ensures tonal precision and contextual understanding in every interaction.
            </p>
        </div>
      
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 mb-8 shadow-lg">
            <form onSubmit={handleSubmit}>
                <label htmlFor="prompt-input" className="block text-sm font-medium text-slate-300 mb-2">Enter English text to translate:</label>
                <div className="flex items-center space-x-2">
                    <input
                        id="prompt-input"
                        type="text"
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder="e.g., The king's horse is fast."
                        className="flex-1 bg-slate-800 border border-slate-700 text-white rounded-md p-3 focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 outline-none transition"
                        disabled={isLoading}
                    />
                    <button
                        type="submit"
                        disabled={isLoading || !prompt.trim()}
                        className="flex items-center justify-center p-3 bg-yellow-400 text-slate-950 rounded-md font-semibold hover:bg-yellow-300 disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors duration-200"
                        aria-label="Translate"
                    >
                        {isLoading ? <LoadingSpinner /> : <SendIcon />}
                    </button>
                </div>
            </form>
             <div className="mt-4 flex items-center justify-end gap-4">
                <div className='flex items-center gap-2'>
                     <BoltIcon className="text-yellow-400"/>
                    <label htmlFor="fast-mode-toggle" className="text-sm font-medium text-slate-300">Fast Mode</label>
                    <div className="relative">
                        <input type="checkbox" id="fast-mode-toggle" className="sr-only" checked={isFastMode} onChange={() => setIsFastMode(!isFastMode)} />
                        <div className="block bg-slate-700 w-10 h-6 rounded-full"></div>
                        <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${isFastMode ? 'translate-x-4 bg-yellow-400' : ''}`}></div>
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
                 <div className="bg-slate-900/50 border border-slate-700 rounded-lg p-6 animate-fade-in">
                    <div className="mb-6">
                        <div className="flex justify-between items-start">
                             <div>
                                <p className="text-sm text-yellow-400 uppercase tracking-wider font-semibold mb-2">Yorùbá Translation</p>
                                <p className="text-3xl md:text-4xl text-white font-semibold">{translation.translation}</p>
                             </div>
                             <button onClick={handleListen} className="p-2 rounded-full bg-slate-700/50 hover:bg-slate-600 text-yellow-400 disabled:text-slate-500 disabled:cursor-not-allowed" disabled={!translation?.translation}>
                                {isSpeaking ? <MuteIcon /> : <SpeakerIcon />}
                             </button>
                        </div>
                         {ttsError && <p className="text-red-400 text-sm mt-2">{ttsError}</p>}
                    </div>
                    <div>
                         <p className="text-sm text-yellow-400 uppercase tracking-wider font-semibold mb-2">Cultural & Linguistic Note</p>
                        <p className="text-slate-300 leading-relaxed">{translation.note}</p>
                    </div>
                </div>
            )}
        </div>
    </div>
  );
};

export default LanguageSection;