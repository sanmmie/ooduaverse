
import React, { useState, useEffect, useCallback } from 'react';
import { generateCulturalContent } from '../services/geminiService';
import { LoadingSpinner } from './icons/Icons';

const CulturalTopicCard: React.FC<{ topic: string; imageUrl: string }> = ({ topic, imageUrl }) => {
    const [content, setContent] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(true);

    const fetchContent = useCallback(async () => {
        setIsLoading(true);
        try {
            const generatedContent = await generateCulturalContent(topic);
            setContent(generatedContent);
        } catch (error) {
            setContent(`Failed to load content for ${topic}.`);
        } finally {
            setIsLoading(false);
        }
    }, [topic]);

    useEffect(() => {
        fetchContent();
    }, [fetchContent]);

    return (
        <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden transition-all duration-300 hover:shadow-2xl hover:shadow-yellow-500/10 hover:border-yellow-500/30">
            <img src={imageUrl} alt={topic} className="w-full h-48 object-cover"/>
            <div className="p-6">
                <h3 className="text-2xl font-bold font-display text-yellow-400 mb-3">{topic}</h3>
                {isLoading ? (
                    <div className="flex justify-center items-center h-24">
                        <LoadingSpinner />
                    </div>
                ) : (
                    <p className="text-slate-300 leading-relaxed">{content}</p>
                )}
            </div>
        </div>
    );
};


const CultureSection: React.FC = () => {
  return (
    <div className="animate-fade-in">
        <h2 className="text-3xl font-bold text-white mb-6">The Living Archives</h2>
        <p className="text-slate-400 mb-8 max-w-3xl">
            Step into the heart of our heritage. Here, history is not static but a vibrant, ever-present force. Explore the art, music, and stories that define us, curated and animated by the intelligence of DeltaOS.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8">
            <CulturalTopicCard topic="Art & Sculpture" imageUrl="https://picsum.photos/seed/yoruba-sculpture/600/400" />
            <CulturalTopicCard topic="Music & Rhythm" imageUrl="https://picsum.photos/seed/yoruba-drums/600/400" />
            <CulturalTopicCard topic="Folklore & Orature" imageUrl="https://picsum.photos/seed/yoruba-story/600/400" />
        </div>
    </div>
  );
};

export default CultureSection;
