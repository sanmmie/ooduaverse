
import React, { useState, useEffect, useCallback } from 'react';
import { generateCulturalContent } from '../services/geminiService';
import { LoadingSpinner, BrainIcon } from './icons/Icons';

interface CulturalTopicCardProps {
    topic: string;
    imageUrl: string;
    isDeepDive: boolean;
}

const CulturalTopicCard: React.FC<CulturalTopicCardProps> = ({ topic, imageUrl, isDeepDive }) => {
    const [content, setContent] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(true);

    const fetchContent = useCallback(async () => {
        setIsLoading(true);
        try {
            const generatedContent = await generateCulturalContent(topic, isDeepDive);
            setContent(generatedContent);
        } catch (error) {
            setContent(`Failed to load content for ${topic}.`);
        } finally {
            setIsLoading(false);
        }
    }, [topic, isDeepDive]);

    useEffect(() => {
        fetchContent();
    }, [fetchContent]);

    return (
        <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden transition-all duration-300 hover:shadow-2xl hover:shadow-yellow-500/10 hover:border-yellow-500/30 flex flex-col">
            <img src={imageUrl} alt={topic} className="w-full h-48 object-cover"/>
            <div className="p-6 flex-1 flex flex-col">
                <h3 className="text-2xl font-bold font-display text-yellow-400 mb-3">{topic}</h3>
                <div className="flex-grow">
                    {isLoading ? (
                        <div className="flex justify-center items-center h-24">
                            <LoadingSpinner />
                        </div>
                    ) : (
                        <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">{content}</p>
                    )}
                </div>
            </div>
        </div>
    );
};


const CultureSection: React.FC = () => {
    const [isDeepDive, setIsDeepDive] = useState(false);

    return (
    <div className="animate-fade-in">
        <h2 className="text-3xl font-bold text-white mb-6">The Living Archives</h2>
        <p className="text-slate-400 mb-6 max-w-3xl">
            Step into the heart of our heritage. Here, history is not static but a vibrant, ever-present force. Explore the art, music, and stories that define us, curated and animated by the intelligence of DeltaOS.
        </p>
        
        <div className="bg-slate-900/50 border border-slate-800 rounded-lg p-4 mb-8 flex items-center justify-between flex-wrap gap-4">
            <div className='flex items-center gap-3'>
                 <div className="text-yellow-400"><BrainIcon /></div>
                <div>
                    <h4 className="font-semibold text-white">Deep Dive Mode</h4>
                    <p className="text-sm text-slate-400">Use a more advanced model for deeper insights (slower response).</p>
                </div>
            </div>
            <label htmlFor="deep-dive-toggle" className="flex items-center cursor-pointer">
                <div className="relative">
                    <input type="checkbox" id="deep-dive-toggle" className="sr-only" checked={isDeepDive} onChange={() => setIsDeepDive(!isDeepDive)} />
                    <div className="block bg-slate-700 w-14 h-8 rounded-full"></div>
                    <div className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform ${isDeepDive ? 'translate-x-6 bg-yellow-400' : ''}`}></div>
                </div>
            </label>
        </div>


        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8">
            <CulturalTopicCard topic="Art & Sculpture" imageUrl="https://picsum.photos/seed/yoruba-sculpture/600/400" isDeepDive={isDeepDive} />
            <CulturalTopicCard topic="Music & Rhythm" imageUrl="https://picsum.photos/seed/yoruba-drums/600/400" isDeepDive={isDeepDive} />
            <CulturalTopicCard topic="Folklore & Orature" imageUrl="https://picsum.photos/seed/yoruba-story/600/400" isDeepDive={isDeepDive} />
        </div>
    </div>
  );
};

export default CultureSection;
