
import React, { useState } from 'react';
import { PlayIcon, SparklesIcon, LoadingSpinner } from './icons/Icons';
import { generateStudyPlan } from '../services/geminiService';
import Modal from './Modal';

const courses = [
    { title: "Foundations of Ifá Divination", duration: "12 Modules", difficulty: "Beginner", description: "Understand the core principles and odu of the ancient Ifá system." },
    { title: "Yorùbá Tonal Language Mastery", duration: "24 Modules", difficulty: "Intermediate", description: "Master the subtle tonal complexities of the Yorùbá language with AI-driven feedback." },
    { title: "Principles of Aṣẹ in Digital Art", duration: "8 Modules", difficulty: "Advanced", description: "Infuse your digital creations with the Yorùbá concept of spiritual authority and power." },
    { title: "DeltaOS & Web3 Governance", duration: "16 Modules", difficulty: "Expert", description: "Learn to build and govern within the OoduaVerse ecosystem." },
];

interface LearningCardProps {
  course: typeof courses[0];
  onGeneratePlan: () => void;
}

const LearningCard: React.FC<LearningCardProps> = ({ course, onGeneratePlan }) => (
    <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 flex flex-col justify-between transition-all duration-300 hover:border-yellow-500/40 hover:bg-slate-800/50">
        <div>
            <div className="flex justify-between items-baseline mb-3">
                <span className="text-xs font-semibold px-2 py-1 bg-yellow-400/10 text-yellow-400 rounded">{course.difficulty}</span>
                <span className="text-xs text-slate-400">{course.duration}</span>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">{course.title}</h3>
            <p className="text-slate-400 text-sm mb-6">{course.description}</p>
        </div>
        <div className="mt-auto flex flex-col sm:flex-row gap-2">
            <button className="w-full flex items-center justify-center bg-slate-700/80 text-white font-semibold py-2 px-4 rounded-md hover:bg-yellow-400 hover:text-slate-950 transition-colors">
                <PlayIcon />
                <span className="ml-2">Begin Path</span>
            </button>
             <button
                onClick={onGeneratePlan}
                className="w-full flex items-center justify-center bg-yellow-400/10 text-yellow-400 font-semibold py-2 px-4 rounded-md hover:bg-yellow-400/20 transition-colors"
            >
                <SparklesIcon />
                <span className="ml-2">Study Plan</span>
            </button>
        </div>
    </div>
);


const LearningSection: React.FC = () => {
    const [modalState, setModalState] = useState<{
        isOpen: boolean;
        isLoading: boolean;
        title: string;
        content: string;
        error: string | null;
    }>({ isOpen: false, isLoading: false, title: '', content: '', error: null });

    const handleGeneratePlan = async (course: typeof courses[0]) => {
        setModalState({ 
            isOpen: true, 
            isLoading: true, 
            title: `Study Plan: ${course.title}`, 
            content: '',
            error: null 
        });
        try {
            const plan = await generateStudyPlan(course.title, course.description);
            setModalState(s => ({ ...s, isLoading: false, content: plan }));
        } catch (error: any) {
            setModalState(s => ({ ...s, isLoading: false, error: error.message || "Failed to generate study plan." }));
        }
    };

    const closeModal = () => setModalState({ isOpen: false, isLoading: false, title: '', content: '', error: null });

    return (
    <div className="animate-fade-in">
        <h2 className="text-3xl font-bold text-white mb-4">DeltaLearn: The Path of Knowledge</h2>
        <p className="text-slate-400 mb-8 max-w-3xl">
            Engage with dynamic educational experiences tailored to your journey. DeltaLearn serves as a launching pad for new cultural technologies, art forms, and intellectual movements, adapting to your pace and interests.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-6">
            {courses.map(course => (
                <LearningCard key={course.title} course={course} onGeneratePlan={() => handleGeneratePlan(course)} />
            ))}
        </div>
        
        <Modal isOpen={modalState.isOpen} onClose={closeModal} title={modalState.title}>
            {modalState.isLoading ? (
                <div className="flex justify-center items-center p-8">
                    <LoadingSpinner />
                </div>
            ) : modalState.error ? (
                 <div className="bg-red-900/50 border border-red-700 text-red-200 p-4 rounded-lg">
                    <p className="font-bold">Error</p>
                    <p>{modalState.error}</p>
                </div>
            ) : (
                <div 
                    className="prose prose-invert prose-p:text-slate-300 prose-headings:text-yellow-400 whitespace-pre-wrap max-w-none"
                    dangerouslySetInnerHTML={{ __html: modalState.content.replace(/\n/g, '<br />') }} // Simple markdown to html
                />
            )}
        </Modal>
    </div>
  );
};

export default LearningSection;
