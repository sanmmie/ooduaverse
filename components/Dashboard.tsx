
import React from 'react';
import { Section } from '../types';
import { CultureIcon, LanguageIcon, EconomyIcon, IdentityIcon, LearningIcon } from './icons/Icons';

interface DashboardProps {
    setActiveSection: (section: Section) => void;
}

const featureCards = [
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

const FeatureCard: React.FC<{
    card: typeof featureCards[0];
    onClick: () => void;
}> = ({ card, onClick }) => (
    <button onClick={onClick} className={`group relative p-6 rounded-xl bg-slate-900 border border-slate-800 hover:border-yellow-400/50 transition-all duration-300 overflow-hidden`}>
        <div className={`absolute inset-0 bg-gradient-to-br ${card.bgClass} opacity-50 group-hover:opacity-100 transition-opacity duration-300`}></div>
        <div className="relative z-10 flex flex-col items-start h-full">
            <div className="p-3 mb-4 bg-slate-800/50 rounded-lg border border-slate-700 text-yellow-400">
                {card.icon}
            </div>
            <h3 className="text-lg font-bold text-white mb-2">{card.section}</h3>
            <p className="text-sm text-slate-400 text-left flex-grow">{card.description}</p>
            <span className="mt-4 text-xs font-semibold text-yellow-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300">Enter Nexus →</span>
        </div>
    </button>
);


const Dashboard: React.FC<DashboardProps> = ({ setActiveSection }) => {
  return (
    <div className="animate-fade-in">
        <div className="text-center p-8 mb-8 rounded-lg bg-slate-900 border border-slate-800" style={{backgroundImage: 'url(https://picsum.photos/seed/yoruba-pattern/1200/400)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundBlendMode: 'overlay'}}>
            <div className="bg-slate-950/70 p-8 rounded-lg">
                <h1 className="text-5xl font-display text-white mb-2">Welcome to the OoduaVerse</h1>
                <p className="max-w-3xl mx-auto text-slate-300">
                    A boundless, living digital realm where the rich tapestry of Yorùbá heritage not only thrives but intelligently evolves. This is a nexus of identity, knowledge, and prosperity for the global diaspora and beyond.
                </p>
            </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featureCards.map(card => (
                <FeatureCard key={card.section} card={card} onClick={() => setActiveSection(card.section)} />
            ))}
             <div className="md:col-span-2 lg:col-span-1 p-6 rounded-xl bg-gradient-to-br from-orange-600/80 to-yellow-500/80 flex flex-col justify-center items-center text-center text-slate-950">
                <h3 className="text-2xl font-bold mb-2">DeltaOS Core</h3>
                <p className="text-sm font-medium">The logic engine orchestrating our universe. Ensuring security, scalability, and ethical operation with adaptive intelligence.</p>
            </div>
        </div>
    </div>
  );
};

export default Dashboard;
