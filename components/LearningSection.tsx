
import React from 'react';
import { PlayIcon } from './icons/Icons';

const courses = [
    { title: "Foundations of Ifá Divination", duration: "12 Modules", difficulty: "Beginner", description: "Understand the core principles and odu of the ancient Ifá system." },
    { title: "Yorùbá Tonal Language Mastery", duration: "24 Modules", difficulty: "Intermediate", description: "Master the subtle tonal complexities of the Yorùbá language with AI-driven feedback." },
    { title: "Principles of Aṣẹ in Digital Art", duration: "8 Modules", difficulty: "Advanced", description: "Infuse your digital creations with the Yorùbá concept of spiritual authority and power." },
    { title: "DeltaOS & Web3 Governance", duration: "16 Modules", difficulty: "Expert", description: "Learn to build and govern within the OoduaVerse ecosystem." },
];

const LearningCard: React.FC<{ course: typeof courses[0] }> = ({ course }) => (
    <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 flex flex-col justify-between transition-all duration-300 hover:border-yellow-500/40 hover:bg-slate-800/50">
        <div>
            <div className="flex justify-between items-baseline mb-3">
                <span className="text-xs font-semibold px-2 py-1 bg-yellow-400/10 text-yellow-400 rounded">{course.difficulty}</span>
                <span className="text-xs text-slate-400">{course.duration}</span>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">{course.title}</h3>
            <p className="text-slate-400 text-sm mb-6">{course.description}</p>
        </div>
        <button className="w-full flex items-center justify-center mt-auto bg-slate-700/80 text-white font-semibold py-2 px-4 rounded-md hover:bg-yellow-400 hover:text-slate-950 transition-colors">
            <PlayIcon />
            <span className="ml-2">Begin Learning Path</span>
        </button>
    </div>
);


const LearningSection: React.FC = () => {
  return (
    <div className="animate-fade-in">
        <h2 className="text-3xl font-bold text-white mb-4">DeltaLearn: The Path of Knowledge</h2>
        <p className="text-slate-400 mb-8 max-w-3xl">
            Engage with dynamic educational experiences tailored to your journey. DeltaLearn serves as a launching pad for new cultural technologies, art forms, and intellectual movements, adapting to your pace and interests.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-6">
            {courses.map(course => (
                <LearningCard key={course.title} course={course} />
            ))}
        </div>
    </div>
  );
};

export default LearningSection;
