
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PlayIcon, SparklesIcon, LoadingSpinner } from './icons/Icons';
import { generateStudyPlan } from '../services/geminiService';
import Modal from './Modal';
import { useToast } from './Toast';

export interface Course {
    id: string;
    title: string;
    totalModules: number;
    completedModules: number;
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
    category: string;
    description: string;
    modulesList: { id: string; title: string; completed: boolean }[];
}

const STREAK_STORAGE_KEY = 'ooduaverse_learning_streak_v1';

interface StreakState {
    currentStreak: number;
    maxStreak: number;
    lastActiveDate: string; // YYYY-MM-DD
    activityDates: string[]; // array of YYYY-MM-DD
}

const getFormattedDate = (date: Date): string => {
    return date.toISOString().split('T')[0];
};

const getYesterdayFormatted = (): string => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().split('T')[0];
};

const getInitialStreakState = (): StreakState => {
    try {
        const saved = localStorage.getItem(STREAK_STORAGE_KEY);
        if (saved) {
            const parsed = JSON.parse(saved);
            if (parsed && typeof parsed.currentStreak === 'number') {
                return parsed;
            }
        }
    } catch (e) {}

    // Default warm starting state
    const todayStr = getFormattedDate(new Date());
    const yesterdayStr = getYesterdayFormatted();
    return {
        currentStreak: 3,
        maxStreak: 5,
        lastActiveDate: yesterdayStr,
        activityDates: [yesterdayStr]
    };
};

const INITIAL_COURSES: Course[] = [
    { 
        id: 'c1',
        title: "Yorùbá Tonal Language Mastery", 
        totalModules: 24, 
        completedModules: 16, 
        difficulty: "Intermediate", 
        category: "Linguistics & Phonetics",
        description: "Master the subtle tonal complexities (Dò, Re, Mí) of the Yorùbá language with AI-driven feedback.",
        modulesList: [
            { id: 'm1-1', title: 'Ami Ohun: High, Mid & Low Tone Fundamentals', completed: true },
            { id: 'm1-2', title: 'Vowel Harmony and Nasalization Patterns', completed: true },
            { id: 'm1-3', title: 'Greetings and Social Honorifics (Kú àárọ̀, Ẹ kú alẹ́)', completed: true },
            { id: 'm1-4', title: 'Verbal Inflexion and Tonal Shifts', completed: true },
            { id: 'm1-5', title: 'Idioms and Proverbial Metaphors (Òwe Yorùbá)', completed: false },
            { id: 'm1-6', title: 'Orature & Poetic Recitation Techniques', completed: false }
        ]
    },
    { 
        id: 'c2',
        title: "Foundations of Ifá Divination & Literature", 
        totalModules: 16, 
        completedModules: 10, 
        difficulty: "Beginner", 
        category: "Philosophical & Sacred",
        description: "Understand the core principles, literary corpus, and binary mathematical structure of the 256 Odù Ifá.",
        modulesList: [
            { id: 'm2-1', title: 'Introduction to Ẹ̀tùtù and Sacred Cosmology', completed: true },
            { id: 'm2-2', title: 'The Sixteen Principal Odù (Èjì Ogbe to Òfún Meji)', completed: true },
            { id: 'm2-3', title: 'Opele Chain & Ikin Divination Mathematics', completed: true },
            { id: 'm2-4', title: 'Exegesis and Oral History Decipherment', completed: false }
        ]
    },
    { 
        id: 'c3',
        title: "Principles of Aṣẹ in Digital Art & Media", 
        totalModules: 8, 
        completedModules: 6, 
        difficulty: "Advanced", 
        category: "Creative Technology",
        description: "Infuse your digital creations with the Yorùbá concept of spiritual authority, vitality, and aesthetic resonance.",
        modulesList: [
            { id: 'm3-1', title: 'Ontology of Aṣẹ in Creative Practice', completed: true },
            { id: 'm3-2', title: 'Symbolic Geometry of Sacred Adire Motifs', completed: true },
            { id: 'm3-3', title: 'Generative AI Prompt Engineering for Yoruba Visuals', completed: true },
            { id: 'm3-4', title: 'Immersive Metaverse Shrine Design', completed: false }
        ]
    },
    { 
        id: 'c4',
        title: "DeltaOS & Web3 Sovereign Governance", 
        totalModules: 12, 
        completedModules: 3, 
        difficulty: "Expert", 
        category: "Sovereign Systems",
        description: "Learn to build, deploy smart contracts, and govern decentralized autonomous guilds within OoduaVerse.",
        modulesList: [
            { id: 'm4-1', title: 'O-Coin Fixed-Point Math & Ledger Architecture', completed: true },
            { id: 'm4-2', title: 'Decentralized Identity (DiD) & Clan Verification', completed: true },
            { id: 'm4-3', title: 'Ancestral Treasury Voting & Proposal Execution', completed: false },
            { id: 'm4-4', title: 'DeltaOS Zero-Knowledge Proof Integration', completed: false }
        ]
    },
];

interface CircularProgressProps {
    percentage: number;
    size?: number;
    strokeWidth?: number;
    primaryColor?: string;
    trackColor?: string;
    gradientId?: string;
    showText?: boolean;
    centerText?: string;
    subText?: string;
    animate?: boolean;
}

export const CircularProgress: React.FC<CircularProgressProps> = ({
    percentage,
    size = 72,
    strokeWidth = 7,
    primaryColor = '#f59e0b',
    trackColor = '#1e293b',
    gradientId,
    showText = true,
    centerText,
    subText
}) => {
    const clampedPercentage = Math.min(100, Math.max(0, percentage));
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (clampedPercentage / 100) * circumference;

    const isComplete = clampedPercentage >= 100;
    const activeColor = isComplete ? '#10b981' : primaryColor;

    return (
        <div className="relative inline-flex items-center justify-center shrink-0 select-none">
            <svg width={size} height={size} className="transform -rotate-90">
                {gradientId && (
                    <defs>
                        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor={isComplete ? '#10b981' : '#fbbf24'} />
                            <stop offset="100%" stopColor={isComplete ? '#059669' : '#d97706'} />
                        </linearGradient>
                    </defs>
                )}
                {/* Background Track Circle */}
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke={trackColor}
                    strokeWidth={strokeWidth}
                    fill="transparent"
                />
                {/* Progress Indicator Circle */}
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke={gradientId ? `url(#${gradientId})` : activeColor}
                    strokeWidth={strokeWidth}
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    fill="transparent"
                    style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1), stroke 0.5s ease' }}
                />
            </svg>
            {showText && (
                <div className="absolute flex flex-col items-center justify-center text-center inset-0 pointer-events-none">
                    <span className="text-xs font-mono font-bold text-white leading-none">
                        {centerText !== undefined ? centerText : `${Math.round(clampedPercentage)}%`}
                    </span>
                    {subText && (
                        <span className="text-[9px] text-slate-400 font-mono mt-0.5 uppercase tracking-wider">{subText}</span>
                    )}
                </div>
            )}
        </div>
    );
};

interface LearningCardProps {
    course: Course;
    onGeneratePlan: () => void;
    onToggleModule: (courseId: string, moduleId: string) => void;
}

const LearningCard: React.FC<LearningCardProps> = ({ course, onGeneratePlan, onToggleModule }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const percentage = Math.round((course.completedModules / course.totalModules) * 100);

    return (
        <motion.div 
            layout
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between transition-all duration-300 hover:border-amber-500/40 hover:bg-slate-900 shadow-xl"
        >
            <div>
                <div className="flex justify-between items-start gap-4 mb-4">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-mono font-bold px-2 py-0.5 bg-amber-400/10 text-amber-400 border border-amber-500/20 rounded-md uppercase tracking-wider">
                                {course.difficulty}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                                {course.category}
                            </span>
                        </div>
                        <h3 className="text-lg font-bold text-white group-hover:text-amber-400 transition-colors">
                            {course.title}
                        </h3>
                    </div>

                    {/* Circular SVG Progress Indicator */}
                    <div className="flex flex-col items-center shrink-0">
                        <CircularProgress 
                            percentage={percentage} 
                            size={68} 
                            strokeWidth={6} 
                            gradientId={`grad-${course.id}`}
                            subText="Done"
                        />
                    </div>
                </div>

                <p className="text-slate-400 text-xs leading-relaxed mb-4">{course.description}</p>

                {/* Progress detail bar summary */}
                <div className="flex items-center justify-between text-xs font-mono text-slate-400 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80 mb-4">
                    <span className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${percentage >= 100 ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                        Module Completion:
                    </span>
                    <span className="font-bold text-white">
                        {course.completedModules} / {course.totalModules} Units
                    </span>
                </div>
            </div>

            {/* Interactive Module Checklist Toggle Drawer */}
            <AnimatePresence>
                {isExpanded && (
                    <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden border-t border-slate-800/80 pt-4 mb-4 space-y-2"
                    >
                        <div className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider mb-2">
                            Curriculum Unit Checklist (Click to toggle completed)
                        </div>
                        {course.modulesList.map((m) => (
                            <button
                                key={m.id}
                                type="button"
                                onClick={() => onToggleModule(course.id, m.id)}
                                className={`w-full flex items-center justify-between p-2 rounded-lg text-left text-xs transition-all cursor-pointer ${
                                    m.completed 
                                        ? 'bg-emerald-950/30 border border-emerald-500/30 text-emerald-300' 
                                        : 'bg-slate-950/40 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                                }`}
                            >
                                <span className="flex items-center gap-2 pr-2">
                                    <span className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                                        m.completed ? 'bg-emerald-500 border-emerald-400 text-slate-950' : 'border-slate-700 bg-slate-900'
                                    }`}>
                                        {m.completed && '✓'}
                                    </span>
                                    <span className={m.completed ? 'line-through text-slate-400' : ''}>{m.title}</span>
                                </span>
                                <span className="text-[10px] font-mono shrink-0">
                                    {m.completed ? 'Completed' : 'Pending'}
                                </span>
                            </button>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="mt-auto flex flex-col sm:flex-row gap-2 pt-2">
                <button 
                    type="button"
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="w-full flex items-center justify-center bg-slate-800/80 hover:bg-slate-800 text-white font-mono text-xs font-semibold py-2 px-3 rounded-xl border border-slate-700 transition-all cursor-pointer"
                >
                    <PlayIcon />
                    <span className="ml-1.5">{isExpanded ? 'Hide Modules' : 'View Curriculum'}</span>
                </button>
                <button
                    type="button"
                    onClick={onGeneratePlan}
                    className="w-full flex items-center justify-center bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 font-mono text-xs font-semibold py-2 px-3 rounded-xl border border-amber-500/30 transition-all cursor-pointer"
                >
                    <SparklesIcon />
                    <span className="ml-1.5">AI Study Plan</span>
                </button>
            </div>
        </motion.div>
    );
};


const LearningSection: React.FC = () => {
    const toast = useToast();
    const [coursesList, setCoursesList] = useState<Course[]>(INITIAL_COURSES);
    const [streak, setStreak] = useState<StreakState>(getInitialStreakState);
    const [modalState, setModalState] = useState<{
        isOpen: boolean;
        isLoading: boolean;
        title: string;
        content: string;
        error: string | null;
    }>({ isOpen: false, isLoading: false, title: '', content: '', error: null });

    // Save streak state to localStorage whenever updated
    useEffect(() => {
        try {
            localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(streak));
        } catch (e) {}
    }, [streak]);

    const recordStreakCheckIn = (fromModuleToggle: boolean = false) => {
        const todayStr = getFormattedDate(new Date());
        const yesterdayStr = getYesterdayFormatted();

        if (streak.lastActiveDate === todayStr) {
            if (!fromModuleToggle) {
                toast.info("Aṣẹ! You have already logged your learning activity for today.", "Streak Active");
            }
            return;
        }

        let newStreakCount = streak.currentStreak;
        if (streak.lastActiveDate === yesterdayStr) {
            newStreakCount += 1;
        } else {
            newStreakCount = 1;
        }

        const newMaxStreak = Math.max(streak.maxStreak, newStreakCount);
        const updatedDates = Array.from(new Set([...streak.activityDates, todayStr]));

        const newStreakObj: StreakState = {
            currentStreak: newStreakCount,
            maxStreak: newMaxStreak,
            lastActiveDate: todayStr,
            activityDates: updatedDates
        };

        setStreak(newStreakObj);

        toast.success(
            `🔥 ${newStreakCount}-Day Learning Streak active! Àṣẹ for keeping your cultural knowledge flame burning!`,
            "Streak Extended!"
        );
    };

    const totalModulesCount = coursesList.reduce((acc, c) => acc + c.totalModules, 0);
    const completedModulesCount = coursesList.reduce((acc, c) => acc + c.completedModules, 0);
    const overallPercentage = Math.round((completedModulesCount / totalModulesCount) * 100);

    const handleToggleModule = (courseId: string, moduleId: string) => {
        setCoursesList(prev => prev.map(course => {
            if (course.id !== courseId) return course;
            
            const updatedModules = course.modulesList.map(m => 
                m.id === moduleId ? { ...m, completed: !m.completed } : m
            );
            const newCompletedCount = updatedModules.filter(m => m.completed).length;
            
            // Adjust completed modules count proportional to list length or direct match
            const adjustedCompleted = Math.min(course.totalModules, Math.round((newCompletedCount / updatedModules.length) * course.totalModules));

            const wasItemCompleted = course.modulesList.find(m => m.id === moduleId)?.completed;
            if (!wasItemCompleted) {
                recordStreakCheckIn(true);
                toast.success(`Module marked as complete! Circular progress updated.`, `Aṣẹ Progress`);
            }

            return {
                ...course,
                completedModules: adjustedCompleted,
                modulesList: updatedModules
            };
        }));
    };

    const handleGeneratePlan = async (course: Course) => {
        setModalState({ 
            isOpen: true, 
            isLoading: true, 
            title: `AI Study Plan: ${course.title}`, 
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

    // Compute weekly activity calendar
    const todayStr = getFormattedDate(new Date());
    const isTodayCheckedIn = streak.lastActiveDate === todayStr;

    const now = new Date();
    const currentDayOfWeek = now.getDay();
    const distToMon = currentDayOfWeek === 0 ? -6 : 1 - currentDayOfWeek;
    const monday = new Date(now);
    monday.setDate(now.getDate() + distToMon);

    const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((dayLabel, idx) => {
        const d = new Date(monday);
        d.setDate(monday.getDate() + idx);
        const dateStr = getFormattedDate(d);
        const isActive = streak.activityDates.includes(dateStr) || (dateStr === todayStr && isTodayCheckedIn);
        const isCurrentDay = dateStr === todayStr;
        return {
            label: dayLabel,
            dateStr,
            isActive,
            isCurrentDay
        };
    });

    return (
    <div className="animate-fade-in space-y-8">
        <div>
            <h2 className="text-3xl font-bold text-white mb-2">DeltaLearn: The Path of Knowledge</h2>
            <p className="text-slate-400 text-sm max-w-3xl leading-relaxed">
                Engage with dynamic educational experiences tailored to your journey. DeltaLearn serves as a launching pad for new cultural technologies, language fluency, and intellectual mastery, visualized with real-time circular module progress indicators.
            </p>
        </div>

        {/* Learning Streak Counter Banner */}
        <div className="bg-gradient-to-r from-amber-950/40 via-slate-900 to-slate-900 border border-amber-500/30 rounded-2xl p-6 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 -mt-8 -mr-8 w-40 h-40 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="flex flex-col lg:flex-row items-center justify-between gap-6 relative z-10">
                {/* Left: Flame Counter and Title */}
                <div className="flex items-center gap-5 text-left w-full lg:w-auto">
                    <div className="relative shrink-0 flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-slate-950 font-black text-2xl shadow-lg shadow-amber-500/20">
                        <span className="text-3xl animate-bounce">🔥</span>
                        <div className="absolute -bottom-1 -right-1 bg-slate-950 text-amber-400 border border-amber-500/50 text-[10px] font-mono px-1.5 py-0.5 rounded-md font-bold">
                            {streak.currentStreak}d
                        </div>
                    </div>

                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <h3 className="text-xl font-extrabold text-white">
                                {streak.currentStreak}-Day Learning Streak
                            </h3>
                            <span className="px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider font-bold bg-amber-400/20 text-amber-300 border border-amber-400/30 rounded-full">
                                {streak.currentStreak >= 7 ? 'Sage Scholar' : streak.currentStreak >= 3 ? 'Dedicated Scholar' : 'Novice Scholar'}
                            </span>
                        </div>
                        <p className="text-xs text-slate-400">
                            Personal Best: <span className="text-amber-400 font-mono font-bold">{streak.maxStreak} Days</span>. Log daily lesson engagement to keep your cultural flame burning in OoduaVerse!
                        </p>
                    </div>
                </div>

                {/* Center: 7-Day Weekly Activity Bar */}
                <div className="flex items-center gap-2 bg-slate-950/70 p-3 rounded-xl border border-slate-800/80 shrink-0">
                    {weekDays.map(day => (
                        <div 
                            key={day.dateStr} 
                            className={`flex flex-col items-center gap-1 px-2.5 py-1.5 rounded-lg transition-all ${
                                day.isCurrentDay 
                                    ? 'bg-amber-500/20 border border-amber-500/50 shadow-sm' 
                                    : 'bg-slate-900/60 border border-slate-800/50'
                            }`}
                        >
                            <span className={`text-[10px] font-mono uppercase font-semibold ${day.isCurrentDay ? 'text-amber-400' : 'text-slate-400'}`}>
                                {day.label}
                            </span>
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                                day.isActive 
                                    ? 'bg-amber-500 text-slate-950 font-black shadow-md shadow-amber-500/30' 
                                    : day.isCurrentDay 
                                        ? 'bg-slate-800 text-amber-400 border border-amber-400/40' 
                                        : 'bg-slate-800/50 text-slate-600'
                            }`}>
                                {day.isActive ? '🔥' : '•'}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Right: Daily Check-In Action Button */}
                <button
                    type="button"
                    onClick={() => recordStreakCheckIn(false)}
                    disabled={isTodayCheckedIn}
                    className={`w-full lg:w-auto px-5 py-3 rounded-xl font-mono text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0 shadow-lg ${
                        isTodayCheckedIn 
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 cursor-default' 
                            : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-amber-500/20 hover:scale-[1.02]'
                    }`}
                >
                    {isTodayCheckedIn ? (
                        <>
                            <span className="text-sm">✓</span>
                            <span>Streak Logged Today</span>
                        </>
                    ) : (
                        <>
                            <span className="text-sm">🔥</span>
                            <span>Log Daily Lesson Activity</span>
                        </>
                    )}
                </button>
            </div>
        </div>

        {/* Global Progress Overview Banner with Large SVG Ring */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/40 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl">
            <div className="space-y-2 text-center md:text-left">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-500/20 text-amber-400 text-xs font-mono font-bold uppercase tracking-widest">
                    <span>Linguistic Mastery Dashboard</span>
                </div>
                <h3 className="text-xl font-bold text-white">Overall Linguistic Mastery</h3>
                <p className="text-xs text-slate-400 max-w-lg">
                    Track your total completion across Yorùbá tonal phonetics, sacred literature, digital art, and sovereign governance systems.
                </p>
            </div>

            <div className="flex items-center gap-6 shrink-0 bg-slate-950/60 p-4 rounded-xl border border-slate-800">
                <CircularProgress 
                    percentage={overallPercentage} 
                    size={96} 
                    strokeWidth={8} 
                    gradientId="global-mastery-grad"
                    subText="Overall"
                />
                <div className="space-y-1 font-mono text-left">
                    <div className="text-xs text-slate-400">Total Progress</div>
                    <div className="text-2xl font-bold text-amber-400">{completedModulesCount} / {totalModulesCount}</div>
                    <div className="text-[10px] text-emerald-400 font-semibold uppercase tracking-wider">
                        {overallPercentage}% Completed
                    </div>
                </div>
            </div>
        </div>

        {/* Course Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {coursesList.map(course => (
                <LearningCard 
                    key={course.id} 
                    course={course} 
                    onGeneratePlan={() => handleGeneratePlan(course)}
                    onToggleModule={handleToggleModule}
                />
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
                    className="prose prose-invert prose-p:text-slate-300 prose-headings:text-amber-400 whitespace-pre-wrap max-w-none text-sm leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: modalState.content.replace(/\n/g, '<br />') }}
                />
            )}
        </Modal>
    </div>
  );
};

export default LearningSection;

