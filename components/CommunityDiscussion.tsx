import React, { useState, useEffect } from 'react';
import { moderateDiscussionPost } from '../services/geminiService';
import { LoadingSpinner, BrainIcon, SparklesIcon } from './icons/Icons';
import { VoiceSearchButton } from './VoiceSearchButton';
import { fetchDiscussionsFromFirestore, saveDiscussionPostToFirestore } from '../services/firebaseService';

export interface Reply {
  id: string;
  author: string;
  content: string;
  timestamp: string;
}

export interface DiscussionPost {
  id: string;
  author: string;
  category: 'Language' | 'History' | 'Spirituality' | 'Art & Music' | 'General';
  title: string;
  content: string;
  timestamp: string;
  upvotes: number;
  replies: Reply[];
  likedByUser?: boolean;
}

const DEFAULT_POSTS: DiscussionPost[] = [
  {
    id: 'post-1',
    author: 'Adebayo_Akinyemi',
    category: 'Spirituality',
    title: 'Understanding the concept of Ori (Destiny)',
    content: 'In our tradition, Orí is the metaphysical self and destiny. How do we distinguish between "Orí Àpẹrẹ" (the physical head) and "Orí Inú" (the spiritual head/inner consciousness) in daily spiritual practice?',
    timestamp: '2026-07-10T14:30:00Z',
    upvotes: 24,
    replies: [
      {
        id: 'reply-1-1',
        author: 'Babalawo_Ife',
        content: 'Orí Inú is the seat of your personal power and choice. While Orí Àpẹrẹ is the vessel, Orí Inú is what guides your character (Ìwà). Nourishing your character is how you align with your destiny.',
        timestamp: '2026-07-10T16:45:00Z'
      }
    ]
  },
  {
    id: 'post-2',
    author: 'Moremi_Standard',
    category: 'Language',
    title: 'Tips for mastering Yoruba tonal diacritics',
    content: 'I find it challenging to write vowels with correct tones: the acute accent for high tone (á), grave accent for low tone (à), and mid-tone (unmarked). Does anyone have a mnemonic or technique to recognize the pitches while speaking?',
    timestamp: '2026-07-11T09:15:00Z',
    upvotes: 18,
    replies: [
      {
        id: 'reply-2-1',
        author: 'Ede_Lover',
        content: 'Try using musical scale cues: "do" for low (à), "re" for mid (a), and "mi" for high (á). When pronouncing words like "Lọ" (Go - mid tone) and "Lọ́" (be crooked - high tone), you can hum the pitches!',
        timestamp: '2026-07-11T11:20:00Z'
      }
    ]
  },
  {
    id: 'post-3',
    author: 'Heritage_Keeper',
    category: 'History',
    title: 'The 1886 Kiriji War Peace Treaty: Modern Sovereignty Lessons',
    content: "The Kiriji War was the world's longest civil war of its time. The treaty signed in 1886 shows high-level diplomacy among the Yoruba kingdoms. What lessons can modern African governance learn from the peace structure created back then?",
    timestamp: '2026-07-11T12:00:00Z',
    upvotes: 32,
    replies: []
  }
];

const CATEGORIES: DiscussionPost['category'][] = ['General', 'Language', 'History', 'Spirituality', 'Art & Music'];

const CommunityDiscussion: React.FC = () => {
  const [posts, setPosts] = useState<DiscussionPost[]>(() => {
    const saved = localStorage.getItem('ooduaverse_discussion_posts');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return DEFAULT_POSTS;
      }
    }
    return DEFAULT_POSTS;
  });

  const [activeCategory, setActiveCategory] = useState<DiscussionPost['category'] | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);

  // New Post form state
  const [newTitle, setNewTitle] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newCategory, setNewCategory] = useState<DiscussionPost['category']>('General');
  const [newContent, setNewContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [moderationMessage, setModerationMessage] = useState<{ allowed: boolean; text: string } | null>(null);
  const [showNewPostForm, setShowNewPostForm] = useState(false);

  // New Reply state
  const [replyContent, setReplyContent] = useState('');
  const [replyAuthor, setReplyAuthor] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState<string | null>(null);
  const [replyModerationError, setReplyModerationError] = useState<string | null>(null);

  // Save to localStorage & sync to Firestore
  useEffect(() => {
    localStorage.setItem('ooduaverse_discussion_posts', JSON.stringify(posts));
  }, [posts]);

  // Load live discussions from Firestore on mount
  useEffect(() => {
    fetchDiscussionsFromFirestore().then(fsPosts => {
      if (fsPosts && fsPosts.length > 0) {
        setPosts(fsPosts);
      }
    }).catch(err => console.warn('Discussions Firestore fetch error:', err));
  }, []);

  // Handle post upvote
  const handleUpvote = (postId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setPosts(prev =>
      prev.map(p => {
        if (p.id === postId) {
          const liked = !p.likedByUser;
          const updated = {
            ...p,
            upvotes: liked ? p.upvotes + 1 : p.upvotes - 1,
            likedByUser: liked
          };
          saveDiscussionPostToFirestore(updated).catch(err => console.warn('Post upvote firestore error:', err));
          return updated;
        }
        return p;
      })
    );
  };

  // Submit post
  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;

    setIsSubmitting(true);
    setModerationMessage(null);

    const author = newAuthor.trim() || 'Initiate_Seeker';

    try {
      // Moderate content
      const moderationResult = await moderateDiscussionPost(newTitle, newContent, newCategory);

      if (moderationResult.allowed) {
        const newPost: DiscussionPost = {
          id: `post-${Date.now()}`,
          author,
          category: newCategory,
          title: newTitle.trim(),
          content: newContent.trim(),
          timestamp: new Date().toISOString(),
          upvotes: 1,
          replies: [],
          likedByUser: true
        };

        setPosts(prev => [newPost, ...prev]);
        saveDiscussionPostToFirestore(newPost).catch(e => console.warn('Firestore new post error:', e));
        setNewTitle('');
        setNewContent('');
        setNewAuthor('');
        setNewCategory('General');
        setModerationMessage({
          allowed: true,
          text: moderationResult.reason || 'Sovereign system verified and approved your post!'
        });
        setTimeout(() => {
          setShowNewPostForm(false);
          setModerationMessage(null);
        }, 2000);
      } else {
        setModerationMessage({
          allowed: false,
          text: moderationResult.reason || 'Submission flagged by moderation guidelines.'
        });
      }
    } catch (err) {
      console.error(err);
      setModerationMessage({
        allowed: false,
        text: 'Moderation validation offline. Please try again.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit reply
  const handleCreateReply = async (postId: string) => {
    if (!replyContent.trim()) return;

    setIsSubmittingReply(postId);
    setReplyModerationError(null);

    const author = replyAuthor.trim() || 'Initiate_Contributor';

    try {
      const moderationResult = await moderateDiscussionPost(`Reply to thread`, replyContent, 'General');

      if (moderationResult.allowed) {
        const newReply: Reply = {
          id: `reply-${Date.now()}`,
          author,
          content: replyContent.trim(),
          timestamp: new Date().toISOString()
        };

        setPosts(prev =>
          prev.map(p => {
            if (p.id === postId) {
              const updated = {
                ...p,
                replies: [...p.replies, newReply]
              };
              saveDiscussionPostToFirestore(updated).catch(e => console.warn('Firestore reply error:', e));
              return updated;
            }
            return p;
          })
        );

        setReplyContent('');
        setReplyAuthor('');
      } else {
        setReplyModerationError(moderationResult.reason || 'Reply flagged by community guidelines.');
      }
    } catch (err) {
      setReplyModerationError('Safety logic offline. Please try again.');
    } finally {
      setIsSubmittingReply(null);
    }
  };

  const filteredPosts = posts.filter(post => {
    const matchesCategory = activeCategory === 'All' || post.category === activeCategory;
    const matchesSearch =
      post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.author.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div id="community-discussion-root" className="space-y-6">
      {/* Intro Header */}
      <div className="bg-gradient-to-r from-theme-card/80 to-theme-main border border-theme-border rounded-2xl p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 text-theme-accent/5 opacity-10 pointer-events-none">
          <svg className="w-48 h-48" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/>
          </svg>
        </div>

        <div className="max-w-2xl">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-theme-accent/20 text-theme-accent border border-theme-accent/30">
              Ẹgbẹ́ Ìjíròrò
            </span>
            <span className="text-xs text-theme-secondary font-mono flex items-center gap-1">
              🛡️ Moderated by DeltaOS AI
            </span>
          </div>
          <h3 className="text-2xl font-bold font-display text-theme-primary mb-2">Traditional Knowledge Forum</h3>
          <p className="text-sm text-theme-secondary leading-relaxed">
            A sacred gathering space to pose queries, share cultural revelations, and debate aspects of philosophy, language, and custom. Every contribution is instantly scanned by DeltaOS safety protocols to maintain high-quality traditional discourse.
          </p>
        </div>
      </div>

      {/* Main Forum Filters and Action bar */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        {/* Category Pills */}
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <button
            onClick={() => setActiveCategory('All')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all duration-300 cursor-pointer ${
              activeCategory === 'All'
                ? 'bg-theme-accent text-slate-950 font-bold'
                : 'bg-theme-card hover:bg-theme-main text-theme-secondary hover:text-theme-primary border border-theme-border'
            }`}
          >
            All Threads
          </button>
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all duration-300 cursor-pointer ${
                activeCategory === cat
                  ? 'bg-theme-accent text-slate-950 font-bold'
                  : 'bg-theme-card hover:bg-theme-main text-theme-secondary hover:text-theme-primary border border-theme-border'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search & Add buttons */}
        <div className="flex gap-2 w-full sm:w-auto justify-end">
          <div className="relative flex-1 sm:flex-initial">
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full sm:w-64 bg-theme-card border border-theme-border text-xs rounded-xl px-4 py-2.5 pl-9 pr-20 text-theme-primary focus:outline-none focus:border-theme-accent/50 focus:ring-1 focus:ring-theme-accent/30 transition-all duration-300"
            />
            <svg
              className="absolute left-3 top-3 w-3.5 h-3.5 text-slate-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <div className="absolute inset-y-0 right-0 pr-2 flex items-center">
              <VoiceSearchButton
                onResult={(text) => setSearchQuery(text)}
                size="sm"
              />
            </div>
          </div>

          <button
            onClick={() => {
              setShowNewPostForm(!showNewPostForm);
              setModerationMessage(null);
            }}
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-theme-accent text-slate-950 hover:bg-theme-accent/90 flex items-center gap-1.5 transition-all duration-300 shadow-lg shadow-theme-accent/10 cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            <span>Ask Council</span>
          </button>
        </div>
      </div>

      {/* New Post Creator Form Overlay/Accordion */}
      {showNewPostForm && (
        <form onSubmit={handleCreatePost} className="bg-theme-card/60 border border-theme-border rounded-2xl p-6 space-y-4 animate-fade-in relative overflow-hidden">
          {/* Scan overlay when submitting */}
          {isSubmitting && (
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm z-30 flex flex-col justify-center items-center space-y-3">
              <div className="relative">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-theme-accent"></div>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-theme-accent">
                  <BrainIcon />
                </div>
              </div>
              <p className="text-sm font-mono text-theme-accent animate-pulse">DeltaOS Moderation Scan in progress...</p>
              <p className="text-xs text-theme-secondary max-w-xs text-center">Checking semantic relevance, toxicity thresholds, and ancestral alignment guidelines.</p>
            </div>
          )}

          <div className="flex justify-between items-center pb-2 border-b border-theme-border/50">
            <h4 className="font-display font-bold text-theme-primary flex items-center gap-2">
              <SparklesIcon /> Submit Cultural Insight or Inquiry
            </h4>
            <button
              type="button"
              onClick={() => setShowNewPostForm(false)}
              className="text-theme-secondary hover:text-theme-primary transition-colors cursor-pointer"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="post-author" className="block text-xs font-bold text-theme-secondary">Your Handle</label>
              <input
                id="post-author"
                type="text"
                placeholder="e.g. Omowumi_Standard"
                value={newAuthor}
                onChange={e => setNewAuthor(e.target.value)}
                className="w-full bg-theme-main border border-theme-border text-xs rounded-xl px-4 py-2.5 text-theme-primary focus:outline-none focus:border-theme-accent/50 focus:ring-1 focus:ring-theme-accent/30 transition-all"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label htmlFor="post-category" className="block text-xs font-bold text-theme-secondary">Traditional Domain</label>
              <select
                id="post-category"
                value={newCategory}
                onChange={e => setNewCategory(e.target.value as DiscussionPost['category'])}
                className="w-full bg-theme-main border border-theme-border text-xs rounded-xl px-4 py-2.5 text-theme-primary focus:outline-none focus:border-theme-accent/50 focus:ring-1 focus:ring-theme-accent/30 transition-all cursor-pointer"
              >
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat} className="bg-slate-900 text-white">{cat}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="post-title" className="block text-xs font-bold text-theme-secondary">Title / Question</label>
            <input
              id="post-title"
              type="text"
              required
              placeholder="State your question or core insight clearly..."
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              className="w-full bg-theme-main border border-theme-border text-xs rounded-xl px-4 py-2.5 text-theme-primary focus:outline-none focus:border-theme-accent/50 focus:ring-1 focus:ring-theme-accent/30 transition-all"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="post-content" className="block text-xs font-bold text-theme-secondary">Detail / Insight Explanation</label>
            <textarea
              id="post-content"
              required
              rows={4}
              placeholder="Elaborate your thoughts, include cultural keywords, reference traditional works, or detail your linguistic query..."
              value={newContent}
              onChange={e => setNewContent(e.target.value)}
              className="w-full bg-theme-main border border-theme-border text-xs rounded-xl px-4 py-3 text-theme-primary focus:outline-none focus:border-theme-accent/50 focus:ring-1 focus:ring-theme-accent/30 transition-all leading-relaxed"
            />
          </div>

          {moderationMessage && (
            <div className={`p-4 rounded-xl border text-xs flex gap-2 animate-fade-in ${
              moderationMessage.allowed
                ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-950/40 border-rose-500/30 text-rose-300'
            }`}>
              <div className="mt-0.5 text-lg">{moderationMessage.allowed ? '🛡️' : '⚠️'}</div>
              <div>
                <p className="font-bold mb-0.5">{moderationMessage.allowed ? 'Approved by DeltaOS Council' : 'Flagged by DeltaOS Council'}</p>
                <p className="opacity-90">{moderationMessage.text}</p>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowNewPostForm(false);
                setModerationMessage(null);
              }}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold hover:bg-theme-main text-theme-secondary hover:text-theme-primary transition-all cursor-pointer"
            >
              Discard
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-xs font-bold bg-theme-accent text-slate-950 hover:bg-theme-accent/90 transition-all cursor-pointer"
            >
              Verify & Post
            </button>
          </div>
        </form>
      )}

      {/* Discussion Feed list */}
      <div className="space-y-4">
        {filteredPosts.length === 0 ? (
          <div className="flex flex-col items-center justify-center border border-dashed border-theme-border rounded-2xl p-12 text-center bg-theme-card/30">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-12 h-12 text-slate-600 mb-3">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 20.25c4.97 0 9-3.694 9-8.25s-4.03-8.25-9-8.25S3 7.194 3 11.75c0 1.956.735 3.753 1.967 5.174L3.75 20.25l3.906-.977c1.32.617 2.793.977 4.344.977z" />
            </svg>
            <h4 className="font-semibold text-theme-primary mb-1">Silence in the Forest of Wisdom</h4>
            <p className="text-xs text-theme-secondary max-w-sm">No threads matched your search or category filter. Be the first to consult the council and start a traditional topic.</p>
          </div>
        ) : (
          filteredPosts.map(post => {
            const isExpanded = expandedPostId === post.id;
            return (
              <div
                key={post.id}
                onClick={() => setExpandedPostId(isExpanded ? null : post.id)}
                className={`bg-theme-card border transition-all duration-300 rounded-2xl p-5 hover:border-theme-accent/30 cursor-pointer ${
                  isExpanded ? 'ring-1 ring-theme-accent/30 border-theme-accent/40 bg-theme-card/80' : 'border-theme-border'
                }`}
              >
                {/* Post Top bar info */}
                <div className="flex flex-wrap items-center gap-2 justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-theme-main text-theme-accent border border-theme-border/50">
                      {post.category}
                    </span>
                    <span className="text-xs text-theme-secondary font-mono">
                      Posted by <strong className="text-theme-primary">{post.author}</strong>
                    </span>
                  </div>
                  <span className="text-xs text-theme-secondary font-mono">
                    {new Date(post.timestamp).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </span>
                </div>

                {/* Post Body text */}
                <h4 className="text-lg font-bold font-display text-theme-primary mb-2 flex items-center justify-between gap-4">
                  <span>{post.title}</span>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      onClick={(e) => handleUpvote(post.id, e)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono transition-all flex items-center gap-1.5 cursor-pointer ${
                        post.likedByUser
                          ? 'bg-theme-accent text-slate-950 shadow-sm'
                          : 'bg-theme-main border border-theme-border/60 text-theme-secondary hover:text-theme-accent'
                      }`}
                    >
                      <span>👍</span>
                      <span>{post.upvotes}</span>
                    </button>
                  </div>
                </h4>

                <p className="text-theme-secondary text-sm leading-relaxed mb-4 whitespace-pre-line">
                  {isExpanded ? post.content : `${post.content.slice(0, 160)}${post.content.length > 160 ? '...' : ''}`}
                </p>

                {/* Expand / Footer elements */}
                <div className="flex items-center justify-between pt-3 border-t border-theme-border/30 text-xs text-theme-secondary font-mono">
                  <span className="flex items-center gap-1">
                    💬 {post.replies.length} {post.replies.length === 1 ? 'reply' : 'replies'}
                  </span>

                  <span className="text-theme-accent/80 hover:text-theme-accent font-bold flex items-center gap-1">
                    {isExpanded ? (
                      <>
                        <span>Close Thread</span>
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3.5 h-3.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
                        </svg>
                      </>
                    ) : (
                      <>
                        <span>View Discussion</span>
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3.5 h-3.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                        </svg>
                      </>
                    )}
                  </span>
                </div>

                {/* Sub-Thread Section (Expanded replies) */}
                {isExpanded && (
                  <div
                    onClick={(e) => e.stopPropagation()} // Prevent closing thread when clicking replies
                    className="mt-5 pt-5 border-t border-theme-border/50 space-y-4 animate-fade-in cursor-default"
                  >
                    <h5 className="text-xs font-bold text-theme-accent tracking-wider uppercase mb-3">
                      Dialogue & Scholarly Responses
                    </h5>

                    {post.replies.length === 0 ? (
                      <p className="text-xs text-theme-secondary italic py-2">
                        No dialogue has transpired yet. Submit the first scholarly response.
                      </p>
                    ) : (
                      <div className="space-y-3.5 pl-4 border-l border-theme-border/60">
                        {post.replies.map(reply => (
                          <div key={reply.id} className="bg-theme-main/40 border border-theme-border/30 rounded-xl p-4 space-y-1.5">
                            <div className="flex justify-between text-[11px] font-mono text-theme-secondary">
                              <span>
                                Response by <strong className="text-theme-primary">{reply.author}</strong>
                              </span>
                              <span>
                                {new Date(reply.timestamp).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </span>
                            </div>
                            <p className="text-xs text-theme-secondary leading-relaxed whitespace-pre-wrap">
                              {reply.content}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Submit reply form */}
                    <div className="pt-4 border-t border-theme-border/30 space-y-3">
                      <h6 className="text-xs font-bold text-theme-primary">Add Your Contribution</h6>
                      
                      {replyModerationError && (
                        <div className="bg-rose-950/40 border border-rose-500/30 text-rose-300 p-3 rounded-lg text-xs animate-fade-in flex gap-2">
                          <span>⚠️</span>
                          <div>
                            <p className="font-bold">DeltaOS Moderation Flag</p>
                            <p className="opacity-90">{replyModerationError}</p>
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <input
                          type="text"
                          placeholder="Your Handle"
                          value={replyAuthor}
                          onChange={e => setReplyAuthor(e.target.value)}
                          className="w-full bg-theme-main border border-theme-border text-xs rounded-xl px-4 py-2 text-theme-primary focus:outline-none focus:border-theme-accent/50"
                        />
                        <div className="sm:col-span-3 flex gap-2">
                          <input
                            type="text"
                            placeholder="Share an insight or ask a follow-up..."
                            value={replyContent}
                            onChange={e => {
                              setReplyContent(e.target.value);
                              setReplyModerationError(null);
                            }}
                            className="flex-1 bg-theme-main border border-theme-border text-xs rounded-xl px-4 py-2 text-theme-primary focus:outline-none focus:border-theme-accent/50"
                          />
                          <button
                            type="button"
                            disabled={isSubmittingReply !== null}
                            onClick={() => handleCreateReply(post.id)}
                            className="px-4 py-2 rounded-xl text-xs font-bold bg-theme-accent text-slate-950 hover:bg-theme-accent/90 disabled:opacity-50 transition-all flex items-center justify-center gap-1.5 cursor-pointer flex-shrink-0"
                          >
                            {isSubmittingReply === post.id ? (
                              <LoadingSpinner />
                            ) : (
                              <span>Submit</span>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default CommunityDiscussion;
