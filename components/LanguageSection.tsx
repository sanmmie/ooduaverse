
import React, { useState, useRef, useEffect } from 'react';
import { generateYorubaTranslation } from '../services/geminiService';
import { YorubaTranslation } from '../types';
import { LoadingSpinner, SendIcon } from './icons/Icons';

const LanguageSection: React.FC = () => {
  const [prompt, setPrompt] = useState<string>('');
  const [translation, setTranslation] = useState<YorubaTranslation | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);
    setTranslation(null);

    try {
      const result = await generateYorubaTranslation(prompt);
      setTranslation(result);
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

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
                    >
                        {isLoading ? <LoadingSpinner /> : <SendIcon />}
                    </button>
                </div>
            </form>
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
                        <p className="text-sm text-yellow-400 uppercase tracking-wider font-semibold mb-2">Yorùbá Translation</p>
                        <p className="text-3xl md:text-4xl text-white font-semibold">{translation.translation}</p>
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
