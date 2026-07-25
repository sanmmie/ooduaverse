import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import { LoadingSpinner } from './icons/Icons';
import { useToast } from './Toast';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface FeedbackSubmission {
  id: string;
  type: 'bug' | 'cultural' | 'linguistic' | 'general';
  title: string;
  description: string;
  email: string;
  timestamp: string;
  status: 'Submitted' | 'Reviewed' | 'Implemented';
  upvotes: number;
}

const FeedbackModal: React.FC<FeedbackModalProps> = ({ isOpen, onClose }) => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<'submit' | 'history'>('submit');
  const [type, setType] = useState<'bug' | 'cultural' | 'linguistic' | 'general'>('cultural');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [email, setEmail] = useState('adebowalesanmi@gmail.com'); // Default from metadata
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [submissions, setSubmissions] = useState<FeedbackSubmission[]>([]);

  // Load existing feedback submissions from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('ooduaverse_feedback');
    if (saved) {
      try {
        setSubmissions(JSON.parse(saved));
      } catch (e) {
        console.error('Error parsing feedback history', e);
      }
    } else {
      // Seed initial mock feedback to make the dashboard feel alive and interactive
      const seedData: FeedbackSubmission[] = [
        {
          id: 'fb-1',
          type: 'cultural',
          title: 'Add Odùduwà Lineage Interactive Map',
          description: 'It would be amazing to have an interactive bento-grid or geographical map showing the migration paths and settlements of Oduduwa’s children across Yorùbáland.',
          email: 'adebowalesanmi@gmail.com',
          timestamp: '2026-07-10 14:32',
          status: 'Reviewed',
          upvotes: 24,
        },
        {
          id: 'fb-2',
          type: 'linguistic',
          title: 'Tonal marking fixes in CultureSection',
          description: 'Some names in the Culture section are missing correct sùgbọ́n/àpólà (tonal marks) like "Olorun" instead of "Ọlọ́run". Let’s make sure we maintain absolute tonal precision.',
          email: 'cultural_guard@yorubaland.org',
          timestamp: '2026-07-09 09:15',
          status: 'Implemented',
          upvotes: 42,
        },
      ];
      setSubmissions(seedData);
      localStorage.setItem('ooduaverse_feedback', JSON.stringify(seedData));
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !email.trim()) return;

    setIsSubmitting(true);

    // Simulate sending feedback to DeltaOS core ledger / council
    setTimeout(() => {
      const newSubmission: FeedbackSubmission = {
        id: `fb-${Date.now()}`,
        type,
        title: title.trim(),
        description: description.trim(),
        email: email.trim(),
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
        status: 'Submitted',
        upvotes: 1,
      };

      const updated = [newSubmission, ...submissions];
      setSubmissions(updated);
      localStorage.setItem('ooduaverse_feedback', JSON.stringify(updated));

      setIsSubmitting(false);
      setTitle('');
      setDescription('');
      
      // Determine message and toast style based on category
      let toastTitle = 'Àṣẹ / Blessing Recieved';
      let msg = 'Ẹ ṣé! Feedback submitted successfully. Thank you for contributing to our sovereign ecosystem.';
      
      if (type === 'cultural') {
        toastTitle = 'Àbá Àṣà Recorded';
        msg = 'Ẹ ṣé púpọ̀! Your cultural suggestion has been added to the ancestral ledger.';
        toast.blessing(msg, toastTitle);
      } else if (type === 'bug') {
        toastTitle = 'Ìròyìn Àtúnṣe Filed';
        msg = 'Oore-ọ̀fẹ́! Bug report received. DeltaOS engineers are restoring code balance.';
        toast.warning(msg, toastTitle);
      } else if (type === 'linguistic') {
        toastTitle = 'Àtúnṣe Èdè Logged';
        msg = 'Ẹ ṣé! Your linguistic note is logged. Thank you for maintaining tonal precision.';
        toast.success(msg, toastTitle);
      } else {
        toast.info(msg, 'Feedback Submitted');
      }

      setSuccessMessage(
        type === 'cultural'
          ? 'Ẹ ṣé púpọ̀! Your cultural suggestion has been recorded. The OoduaVerse Council will review it to enrich our digital heritage.'
          : type === 'bug'
          ? 'Oore-ọ̀fẹ́! Bug report received. Our DeltaOS engineers are dispatching digital tools to restore balance to the system.'
          : 'Ẹ ṣé! Feedback submitted successfully. Thank you for contributing to the flourishing of our sovereign ecosystem.'
      );

      // Auto clear success message after 4 seconds
      setTimeout(() => {
        setSuccessMessage('');
        setActiveTab('history');
      }, 4000);
    }, 1500);
  };

  const handleUpvote = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    let subTitle = '';
    const updated = submissions.map((sub) => {
      if (sub.id === id) {
        subTitle = sub.title;
        return { ...sub, upvotes: sub.upvotes + 1 };
      }
      return sub;
    });
    setSubmissions(updated);
    localStorage.setItem('ooduaverse_feedback', JSON.stringify(updated));
    toast.success(`Upvoted: "${subTitle}"`, 'Ẹ ṣé púpọ̀! (+1 Upvote)');
  };

  const getBadgeStyles = (type: string) => {
    switch (type) {
      case 'bug':
        return 'bg-red-400/10 text-red-400 border-red-400/20';
      case 'cultural':
        return 'bg-yellow-400/10 text-yellow-400 border-yellow-400/20';
      case 'linguistic':
        return 'bg-emerald-400/10 text-emerald-400 border-emerald-400/20';
      default:
        return 'bg-sky-400/10 text-sky-400 border-sky-400/20';
    }
  };

  const getStatusStyles = (status: string) => {
    switch (status) {
      case 'Implemented':
        return 'bg-emerald-500/20 text-emerald-400';
      case 'Reviewed':
        return 'bg-yellow-500/20 text-yellow-400';
      default:
        return 'bg-slate-800 text-slate-400';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'bug':
        return 'Ẹ̀rọ Ìròyìn / Bug Report';
      case 'cultural':
        return 'Àbá Àṣà / Cultural Suggestion';
      case 'linguistic':
        return 'Àtúnṣe Èdè / Linguistic Note';
      default:
        return 'Èrò Gbogbogbò / General Feedback';
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Ìfúni lórí Èrò (Ecosystem Feedback)">
      <div className="flex flex-col gap-6">
        <div className="text-center bg-slate-950/40 p-4 rounded-xl border border-slate-800/80">
          <p className="text-xs text-yellow-400/80 tracking-widest font-mono uppercase mb-1">DeltaOS Community Governance</p>
          <h3 className="text-lg font-bold text-white font-display">Shape the Future of OoduaVerse</h3>
          <p className="text-sm text-slate-400 mt-1 max-w-lg mx-auto">
            Your insights ensure our digital kingdom remains pure, culturally resonant, and linguistically precise.
          </p>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-slate-800 pb-px">
          <button
            onClick={() => setActiveTab('submit')}
            className={`flex-1 py-3 text-sm font-semibold border-b-2 transition-all duration-300 ${
              activeTab === 'submit'
                ? 'border-yellow-400 text-yellow-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Iṣẹ́ Titun (Submit Feedback)
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 py-3 text-sm font-semibold border-b-2 transition-all duration-300 relative ${
              activeTab === 'history'
                ? 'border-yellow-400 text-yellow-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Ìtàn Ìgbésẹ̀ (Community Registry)
            {submissions.length > 0 && (
              <span className="ml-2 px-1.5 py-0.5 text-2xs bg-yellow-400/10 text-yellow-400 border border-yellow-400/20 rounded-full font-mono">
                {submissions.length}
              </span>
            )}
          </button>
        </div>

        {/* Success Alert */}
        {successMessage && (
          <div className="bg-emerald-950/40 border border-emerald-500/30 text-emerald-200 p-4 rounded-xl animate-fade-in flex items-start gap-3">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p className="font-bold text-emerald-400">Ẹ kú àmúṣe! (Well done!)</p>
              <p className="text-sm mt-0.5">{successMessage}</p>
            </div>
          </div>
        )}

        {activeTab === 'submit' ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Feedback Type */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Ẹ̀yà Àbá (Feedback Category)
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'cultural', label: 'Cultural' },
                  { id: 'bug', label: 'Report Bug' },
                  { id: 'linguistic', label: 'Linguistic' },
                  { id: 'general', label: 'General' },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setType(cat.id as any)}
                    className={`p-3 text-left rounded-xl border text-sm font-medium transition-all duration-300 ${
                      type === cat.id
                        ? 'bg-yellow-400/10 border-yellow-400 text-yellow-400'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    <div className="font-semibold">{cat.label}</div>
                    <div className="text-3xs text-slate-500 mt-0.5">
                      {cat.id === 'cultural' && 'Suggest heritage/tradition additions'}
                      {cat.id === 'bug' && 'Fix mechanical flaws or layout errors'}
                      {cat.id === 'linguistic' && 'Improve Yorùbá tones & accent spellings'}
                      {cat.id === 'general' && 'General questions and compliments'}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Title */}
            <div>
              <label htmlFor="feedback-title" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Àkòrí Àbá (Title)
              </label>
              <input
                id="feedback-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Missing tonal marks on king list"
                className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 outline-none transition-all duration-300"
              />
            </div>

            {/* Email */}
            <div>
              <label htmlFor="feedback-email" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Àdírẹ́sì Ímélì (Your Email Address)
              </label>
              <input
                id="feedback-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g., debowalesanmi@gmail.com"
                className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 outline-none transition-all duration-300"
              />
            </div>

            {/* Description */}
            <div>
              <label htmlFor="feedback-desc" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Àpèjúwe Àbá (Detailed Explanation)
              </label>
              <textarea
                id="feedback-desc"
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your suggestion or the bug details. Include any steps or translations we should use."
                className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 outline-none transition-all duration-300 resize-none"
              />
            </div>

            {/* Submit Button */}
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 font-semibold rounded-xl text-sm transition-all duration-300"
              >
                Fagilé (Cancel)
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !title.trim() || !description.trim()}
                className="px-6 py-2.5 bg-yellow-400 hover:bg-yellow-300 disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed text-slate-950 font-bold rounded-xl text-sm transition-all duration-300 shadow-lg shadow-yellow-500/10 flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <LoadingSpinner />
                    <span>N gba wọlé...</span>
                  </>
                ) : (
                  <span>Fí ránsẹ́ (Send Feedback)</span>
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4 max-h-[450px] overflow-y-auto pr-2">
            {submissions.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <p>No feedback recorded yet. Be the first to shape the kingdom!</p>
              </div>
            ) : (
              submissions.map((sub) => (
                <div
                  key={sub.id}
                  className="bg-slate-950/60 border border-slate-800/80 hover:border-slate-700/80 p-4 rounded-xl transition-all duration-300 flex flex-col gap-3 group"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-3xs uppercase font-mono tracking-wider border ${getBadgeStyles(sub.type)}`}>
                        {sub.type}
                      </span>
                      <span className={`text-3xs px-2 py-0.5 rounded-full font-semibold ${getStatusStyles(sub.status)}`}>
                        {sub.status}
                      </span>
                    </div>
                    <span className="text-3xs text-slate-500 font-mono">{sub.timestamp}</span>
                  </div>

                  <div>
                    <h4 className="font-bold text-white text-sm group-hover:text-yellow-400 transition-colors duration-300">
                      {sub.title}
                    </h4>
                    <p className="text-xs text-slate-400 leading-relaxed mt-1 whitespace-pre-wrap">
                      {sub.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-900 pt-2 text-3xs text-slate-500">
                    <span className="font-mono">By: {sub.email.replace(/(.{3})(.*)(@.*)/, '$1***$3')}</span>
                    <button
                      onClick={(e) => handleUpvote(sub.id, e)}
                      className="flex items-center gap-1.5 px-2 py-1 bg-slate-900 border border-slate-800 hover:border-yellow-400/30 hover:text-yellow-400 rounded-lg transition-all duration-300"
                    >
                      <span>👍</span>
                      <span className="font-semibold text-slate-400 hover:text-yellow-400 font-mono">{sub.upvotes}</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};

export default FeedbackModal;
