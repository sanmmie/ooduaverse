import React, { useState, useEffect, useCallback } from 'react';
import { generateCulturalContent } from '../services/geminiService';
import { LoadingSpinner, BrainIcon } from './icons/Icons';
import YorubaMap from './YorubaMap';
import DigitalArchive from './DigitalArchive';
import CommunityDiscussion from './CommunityDiscussion';
import { HistoricalTimeline } from './HistoricalTimeline';
import { YorubaArtifactCarousel } from './YorubaArtifactCarousel';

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
        <div className="bg-theme-card/90 backdrop-blur-sm border border-theme-border/80 rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-surface hover:border-theme-accent/50 flex flex-col group">
            <div className="overflow-hidden h-48 relative">
              <img src={imageUrl} alt={topic} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" referrerPolicy="no-referrer" />
              <div className="absolute inset-0 bg-gradient-to-t from-theme-card via-transparent to-transparent opacity-80" />
            </div>
            <div className="p-6 flex-1 flex flex-col">
                <h3 className="text-2xl font-bold font-display text-theme-accent mb-3 tracking-wide">{topic}</h3>
                <div className="flex-grow">
                    {isLoading ? (
                        <div className="space-y-3 py-2 animate-pulse">
                            <div className="h-4 bg-theme-main/80 rounded-lg w-full"></div>
                            <div className="h-4 bg-theme-main/80 rounded-lg w-5/6"></div>
                            <div className="h-4 bg-theme-main/80 rounded-lg w-4/6"></div>
                        </div>
                    ) : (
                        <p className="text-theme-secondary leading-relaxed text-sm whitespace-pre-wrap font-medium">{content}</p>
                    )}
                </div>
            </div>
        </div>
    );
};


const CultureSection: React.FC = () => {
    const [isDeepDive, setIsDeepDive] = useState(false);
    const [activeTab, setActiveTab] = useState<'map' | 'timeline' | 'archives' | 'repository' | 'discussion'>('map');

    useEffect(() => {
        const handleGlobalSelect = (e: Event) => {
            const customEvent = e as CustomEvent;
            if (customEvent.detail) {
                if (customEvent.detail.type === 'landmark') {
                    setActiveTab('map');
                } else if (customEvent.detail.type === 'article') {
                    setActiveTab('archives');
                } else if (customEvent.detail.type === 'archive') {
                    setActiveTab('repository');
                }
            }
        };
        window.addEventListener('ooduaverse-search-select', handleGlobalSelect);
        return () => window.removeEventListener('ooduaverse-search-select', handleGlobalSelect);
    }, []);

    return (
    <div className="animate-fade-in space-y-6">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
            <div>
                <h2 className="text-3xl font-bold text-theme-primary mb-1 font-display">Cultural Preservation</h2>
                <p className="text-theme-secondary text-sm max-w-2xl">
                    Journey through the physical, spiritual, and systemic nodes of Yoruba civilization.
                </p>
            </div>

            {/* Custom Tab Toggles with Oodua clay/terracotta support */}
            <div className="flex flex-wrap bg-theme-card border border-theme-border p-1 rounded-xl shadow-md gap-1">
                <button
                    onClick={() => setActiveTab('map')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all duration-300 cursor-pointer ${
                        activeTab === 'map'
                            ? 'bg-theme-accent text-slate-950 font-bold shadow-sm'
                            : 'text-theme-secondary hover:text-theme-primary'
                    }`}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.61c-.38.19-.622.58-.622 1.006v10.43c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z" />
                    </svg>
                    <span>Sacred Geographies</span>
                </button>
                <button
                    onClick={() => setActiveTab('timeline')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all duration-300 cursor-pointer ${
                        activeTab === 'timeline'
                            ? 'bg-theme-accent text-slate-950 font-bold shadow-sm'
                            : 'text-theme-secondary hover:text-theme-primary'
                    }`}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                    </svg>
                    <span>Chronicles of Time</span>
                </button>
                <button
                    onClick={() => setActiveTab('archives')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all duration-300 cursor-pointer ${
                        activeTab === 'archives'
                            ? 'bg-theme-accent text-slate-950 font-bold shadow-sm'
                            : 'text-theme-secondary hover:text-theme-primary'
                    }`}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
                    </svg>
                    <span>The Living Archives</span>
                </button>
                <button
                    onClick={() => setActiveTab('repository')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all duration-300 cursor-pointer ${
                        activeTab === 'repository'
                            ? 'bg-theme-accent text-slate-950 font-bold shadow-sm'
                            : 'text-theme-secondary hover:text-theme-primary'
                    }`}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-.778.099-1.533.284-2.253" />
                    </svg>
                    <span>Digital Repository</span>
                </button>
                <button
                    onClick={() => setActiveTab('discussion')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all duration-300 cursor-pointer ${
                        activeTab === 'discussion'
                            ? 'bg-theme-accent text-slate-950 font-bold shadow-sm'
                            : 'text-theme-secondary hover:text-theme-primary'
                    }`}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
                    </svg>
                    <span>Community Discussion</span>
                </button>
            </div>
        </div>

        {activeTab === 'map' ? (
            /* Tab 1: Interactive Sacred Map Component */
            <div className="animate-fade-in">
                <YorubaMap />
            </div>
        ) : activeTab === 'timeline' ? (
            /* Tab 2: Interactive Historical D3 Timeline */
            <div className="animate-fade-in">
                <HistoricalTimeline />
            </div>
        ) : activeTab === 'archives' ? (
            /* Tab 2: Generative Archives Cards with AI Artifact Carousel */
            <div className="space-y-6 animate-fade-in">
                <YorubaArtifactCarousel />

                <div className="bg-theme-card/50 border border-theme-border rounded-xl p-4 flex items-center justify-between flex-wrap gap-4 transition-all duration-300">
                    <div className='flex items-center gap-3'>
                         <div className="text-theme-accent"><BrainIcon /></div>
                        <div>
                            <h4 className="font-semibold text-theme-primary text-sm sm:text-base">Deep Dive Model</h4>
                            <p className="text-xs text-theme-secondary">Use a highly specialized reasoning model for deeper historical insights (slower response).</p>
                        </div>
                    </div>
                    <label htmlFor="deep-dive-toggle" className="flex items-center cursor-pointer">
                        <div className="relative">
                            <input type="checkbox" id="deep-dive-toggle" className="sr-only" checked={isDeepDive} onChange={() => setIsDeepDive(!isDeepDive)} />
                            <div className="block bg-theme-main/60 w-14 h-8 rounded-full border border-theme-border"></div>
                            <div className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform ${isDeepDive ? 'translate-x-6 bg-theme-accent' : ''}`}></div>
                        </div>
                    </label>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                    <CulturalTopicCard topic="Art & Sculpture" imageUrl="/src/assets/images/ife_terracotta_head_1783900913863.jpg" isDeepDive={isDeepDive} />
                    <CulturalTopicCard topic="Music & Rhythm" imageUrl="/src/assets/images/talking_drum_gangan_1784470098156.jpg" isDeepDive={isDeepDive} />
                    <CulturalTopicCard topic="Folklore & Orature" imageUrl="/src/assets/images/opon_ifa_board_1783900890681.jpg" isDeepDive={isDeepDive} />
                </div>
            </div>
        ) : activeTab === 'repository' ? (
            /* Tab 3: Digital Repository Gallery */
            <div className="animate-fade-in">
                <DigitalArchive />
            </div>
        ) : (
            /* Tab 4: Community Discussion board */
            <div className="animate-fade-in">
                <CommunityDiscussion />
            </div>
        )}
    </div>
  );
};

export default CultureSection;
