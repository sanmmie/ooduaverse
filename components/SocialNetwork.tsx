import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, CitizenProfile, FriendRequest, SocialPost, SocialComment, DirectMessage } from '../types';
import { useToast } from './Toast';
import { CULTURAL_MOTIFS } from './avatars';
import { useLanguage } from './LanguageContext';

interface SocialNetworkProps {
  userProfile: UserProfile;
  isRealUserAuthenticated: boolean;
}

// Initial pre-populated Yorùbá Citizens
const INITIAL_CITIZENS: CitizenProfile[] = [
  {
    id: 'cit_1',
    displayName: 'Olúwaṣẹun Adébáyọ̀',
    handle: '@seun_ife',
    kingdomOrigin: 'Ile-Ife Kingdom',
    bio: 'Decentralized Heritage Architect & Yorùbá Tech Enthusiast. Preserving Oduduwa lineage.',
    avatarId: 'olokun',
    isVerified: true,
    mutualFriendsCount: 14,
    location: 'Ilé-Ifẹ̀ & London',
  },
  {
    id: 'cit_2',
    displayName: 'Princess Morẹ́mi Ọ̀ṣun',
    handle: '@moremi_royal',
    kingdomOrigin: 'Ọ̀yọ́ Empire',
    bio: 'Royal Cultural Diplomat, Adịrẹ Fashion Curator & O-Coin Staker.',
    avatarId: 'ade',
    isVerified: true,
    mutualFriendsCount: 22,
    location: 'Ọ̀yọ́ Aláàfin & Atlanta',
  },
  {
    id: 'cit_3',
    displayName: 'Kọ́láwọlé Oyèbánjí',
    handle: '@kola_yagba',
    kingdomOrigin: 'Òkùn Nation',
    bio: 'YorubaGPT Language Researcher & Obangogo Hill Historian.',
    avatarId: 'ori',
    isVerified: true,
    mutualFriendsCount: 9,
    location: 'Lokoja & Toronto',
  },
  {
    id: 'cit_4',
    displayName: 'Adébísí Folákẹ́',
    handle: '@bisi_ijebu',
    kingdomOrigin: 'Ìjẹ̀bú Guilds',
    bio: 'Ọjà-Ọba Digital Trader, Goldsmith & Gold O-Coin Liquidity Provider.',
    avatarId: 'opon',
    isVerified: false,
    mutualFriendsCount: 5,
    location: 'Ìjẹ̀bú-Òde & Lagos',
  },
  {
    id: 'cit_5',
    displayName: 'Túndé Ọáláńrewájú',
    handle: '@tunde_ekiti',
    kingdomOrigin: 'Ẹ̀kìtì Kingdom',
    bio: 'Akọ̀wé & Web3 Software Engineer building decentralized Yorùbá vaults.',
    avatarId: 'gangan',
    isVerified: true,
    mutualFriendsCount: 18,
    location: 'Ado-Ẹ̀kìtì & Berlin',
  }
];

// Initial pre-populated News & Posts Feed
const INITIAL_POSTS: SocialPost[] = [
  {
    id: 'post_1',
    authorId: 'cit_1',
    authorName: 'Olúwaṣẹun Adébáyọ̀',
    authorAvatarId: 'olokun',
    authorKingdom: 'Ile-Ife Kingdom',
    isVerifiedAuthor: true,
    content: '🎉 Honored to announce that the 2026 Ile-Ife Ancestral Summit will be hosted on OoduaVerse! Thousands of diaspora Yorùbás are joining in virtual shrines. May Oduduwa guide our path. 👑✨',
    topicTag: '#IfeSummit2026',
    imageUrl: 'https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?auto=format&fit=crop&w=1200&q=80',
    timestamp: '2 hours ago',
    likesCount: 142,
    userLiked: false,
    sharesCount: 38,
    comments: [
      {
        id: 'c1',
        authorId: 'cit_2',
        authorName: 'Princess Morẹ́mi Ọ̀ṣun',
        authorAvatarId: 'ade',
        authorKingdom: 'Ọ̀yọ́ Empire',
        content: 'Ẹ kún fún ọpẹ́! I have secured 100 royal seats for the Ọ̀yọ́ cultural troupe. Ẹ̀ kú oríire!',
        timestamp: '1 hour ago',
        likesCount: 19
      }
    ]
  },
  {
    id: 'post_2',
    authorId: 'cit_3',
    authorName: 'Kọ́láwọlé Oyèbánjí',
    authorAvatarId: 'ori',
    authorKingdom: 'Òkùn Nation',
    isVerifiedAuthor: true,
    content: '📢 BREAKING NEWS: The YorubaGPT Speech Synthesizer can now recite 10,000 ancient Òwe (Proverbs) in 5 distinct regional dialects with 100% human tonal precision! Try it out in the Language section. 🗣️🧠',
    topicTag: '#YorubaGPT',
    timestamp: '5 hours ago',
    likesCount: 98,
    userLiked: true,
    sharesCount: 24,
    comments: [
      {
        id: 'c2',
        authorId: 'cit_5',
        authorName: 'Túndé Ọáláńrewájú',
        authorAvatarId: 'gangan',
        authorKingdom: 'Ẹ̀kìtì Kingdom',
        content: 'Awesome work Kola! The Ẹ̀kìtì dialect accents sound so natural and authentic.',
        timestamp: '3 hours ago',
        likesCount: 12
      }
    ]
  },
  {
    id: 'post_3',
    authorId: 'cit_4',
    authorName: 'Adébísí Folákẹ́',
    authorAvatarId: 'opon',
    authorKingdom: 'Ìjẹ̀bú Guilds',
    isVerifiedAuthor: false,
    content: '🎨 Just published 50 new handcrafted Adịrẹ Eleko Indigo textile digital certificates in Ọjà-Ọba marketplace! Each piece represents centuries of Ìjẹ̀bú craftsmanship. 🧵🪡',
    topicTag: '#AdireCouture',
    imageUrl: 'https://images.unsplash.com/photo-1606744837616-56c9a5c6a6eb?auto=format&fit=crop&w=1200&q=80',
    timestamp: '1 day ago',
    likesCount: 76,
    userLiked: false,
    sharesCount: 15,
    comments: []
  }
];

export const SocialNetwork: React.FC<SocialNetworkProps> = ({ userProfile }) => {
  const toast = useToast();
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'feed' | 'friends' | 'chat' | 'directory'>('feed');

  // Social Data States with LocalStorage Persistence
  const [posts, setPosts] = useState<SocialPost[]>(() => {
    const saved = localStorage.getItem('ov_social_posts');
    return saved ? JSON.parse(saved) : INITIAL_POSTS;
  });

  const [friends, setFriends] = useState<CitizenProfile[]>(() => {
    const saved = localStorage.getItem('ov_friends_list');
    return saved ? JSON.parse(saved) : [INITIAL_CITIZENS[0], INITIAL_CITIZENS[1]];
  });

  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>(() => {
    const saved = localStorage.getItem('ov_friend_requests');
    return saved ? JSON.parse(saved) : [
      {
        id: 'req_1',
        fromUserId: 'cit_3',
        fromUserName: 'Kọ́láwọlé Oyèbánjí',
        fromUserAvatarId: 'ori',
        fromUserKingdom: 'Òkùn Nation',
        timestamp: '10 mins ago',
        status: 'pending'
      },
      {
        id: 'req_2',
        fromUserId: 'cit_4',
        fromUserName: 'Adébísí Folákẹ́',
        fromUserAvatarId: 'opon',
        fromUserKingdom: 'Ìjẹ̀bú Guilds',
        timestamp: '1 hour ago',
        status: 'pending'
      }
    ];
  });

  const [directMessages, setDirectMessages] = useState<Record<string, DirectMessage[]>>(() => {
    const saved = localStorage.getItem('ov_direct_messages');
    return saved ? JSON.parse(saved) : {
      'cit_1': [
        {
          id: 'm1',
          senderId: 'cit_1',
          receiverId: 'user',
          text: 'Ẹ n lẹ́ o! Welcome to Ẹgbẹ́ Oodua! Great to see you in our social network.',
          timestamp: 'Yesterday 14:20'
        },
        {
          id: 'm2',
          senderId: 'user',
          receiverId: 'cit_1',
          text: 'Ẹ ṣe púpọ̀ Olúwaṣẹun! Happy to connect with fellow citizens.',
          timestamp: 'Yesterday 14:25'
        }
      ]
    };
  });

  // Selected Friend for Direct Chat
  const [activeChatFriend, setActiveChatFriend] = useState<CitizenProfile | null>(INITIAL_CITIZENS[0]);

  // Post Creation States
  const [newPostContent, setNewPostContent] = useState('');
  const [newPostTopic, setNewPostTopic] = useState('#OoduaVerse');
  const [newPostImageUrl, setNewPostImageUrl] = useState('');
  const [isPosting, setIsPosting] = useState(false);

  // Comment input state per post
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  // Chat message input state
  const [chatInputText, setChatInputText] = useState('');
  const chatMessagesEndRef = useRef<HTMLDivElement>(null);

  // Search/Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [feedCategoryFilter, setFeedCategoryFilter] = useState('ALL');

  // Save changes to LocalStorage
  useEffect(() => {
    localStorage.setItem('ov_social_posts', JSON.stringify(posts));
  }, [posts]);

  useEffect(() => {
    localStorage.setItem('ov_friends_list', JSON.stringify(friends));
  }, [friends]);

  useEffect(() => {
    localStorage.setItem('ov_friend_requests', JSON.stringify(friendRequests));
  }, [friendRequests]);

  useEffect(() => {
    localStorage.setItem('ov_direct_messages', JSON.stringify(directMessages));
  }, [directMessages]);

  // Auto scroll chat to bottom
  useEffect(() => {
    if (activeTab === 'chat') {
      chatMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeChatFriend, directMessages, activeTab]);

  // Handle Post Creation
  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostContent.trim()) {
      toast.warning('Please write something to share with your fellow citizens.', 'Empty Post');
      return;
    }

    setIsPosting(true);

    const createdPost: SocialPost = {
      id: 'post_' + Date.now(),
      authorId: 'me',
      authorName: userProfile.displayName || 'Sovereign Citizen',
      authorAvatarId: userProfile.avatarId || 'olokun',
      authorKingdom: 'Sovereign Oodua Nation',
      isVerifiedAuthor: true,
      content: newPostContent,
      topicTag: newPostTopic,
      imageUrl: newPostImageUrl.trim() || undefined,
      timestamp: 'Just now',
      likesCount: 1,
      userLiked: true,
      sharesCount: 0,
      comments: []
    };

    setTimeout(() => {
      setPosts([createdPost, ...posts]);
      setNewPostContent('');
      setNewPostImageUrl('');
      setIsPosting(false);
      toast.success('Your post has been broadcasted to the Ẹgbẹ́ feed!', 'Broadcast Sent');

      // Trigger friendly AI Citizen response after 4 seconds
      setTimeout(() => {
        const aiResponseComment: SocialComment = {
          id: 'c_' + Date.now(),
          authorId: 'cit_2',
          authorName: 'Princess Morẹ́mi Ọ̀ṣun',
          authorAvatarId: 'ade',
          authorKingdom: 'Ọ̀yọ́ Empire',
          content: `Ẹ̀ kú àyọ̀! Beautiful broadcast ${userProfile.displayName ? userProfile.displayName.split(' ')[0] : 'Citizen'}. May Oduduwa bless your lineage! 👑✨`,
          timestamp: 'Just now',
          likesCount: 3
        };

        setPosts(prev => prev.map(p => {
          if (p.id === createdPost.id) {
            return {
              ...p,
              comments: [...p.comments, aiResponseComment]
            };
          }
          return p;
        }));
        toast.info('Princess Morẹ́mi commented on your post!', 'New Comment');
      }, 4000);
    }, 600);
  };

  // Like / Unlike Post
  const handleToggleLike = (postId: string) => {
    setPosts(prev => prev.map(p => {
      if (p.id === postId) {
        const isLiked = p.userLiked;
        return {
          ...p,
          userLiked: !isLiked,
          likesCount: isLiked ? p.likesCount - 1 : p.likesCount + 1
        };
      }
      return p;
    }));
  };

  // Add Comment to Post
  const handleAddComment = (postId: string) => {
    const text = commentInputs[postId]?.trim();
    if (!text) return;

    const newComment: SocialComment = {
      id: 'c_' + Date.now(),
      authorId: 'me',
      authorName: userProfile.displayName || 'Sovereign Citizen',
      authorAvatarId: userProfile.avatarId || 'olokun',
      authorKingdom: 'Sovereign Oodua Nation',
      content: text,
      timestamp: 'Just now',
      likesCount: 0
    };

    setPosts(prev => prev.map(p => {
      if (p.id === postId) {
        return {
          ...p,
          comments: [...p.comments, newComment]
        };
      }
      return p;
    }));

    setCommentInputs(prev => ({ ...prev, [postId]: '' }));
    toast.success('Comment posted!', 'Replied');
  };

  // Handle Friend Request Action (Accept or Decline)
  const handleFriendRequestAction = (reqId: string, action: 'accept' | 'decline') => {
    const req = friendRequests.find(r => r.id === reqId);
    if (!req) return;

    if (action === 'accept') {
      const citizenToAdd = INITIAL_CITIZENS.find(c => c.id === req.fromUserId) || {
        id: req.fromUserId,
        displayName: req.fromUserName,
        handle: `@${req.fromUserName.toLowerCase().replace(/\s+/g, '_')}`,
        kingdomOrigin: req.fromUserKingdom,
        bio: 'Citizen of the OoduaVerse social network.',
        avatarId: req.fromUserAvatarId,
        mutualFriendsCount: 3,
        location: 'Yorùbáland'
      };

      if (!friends.some(f => f.id === citizenToAdd.id)) {
        setFriends([...friends, citizenToAdd]);
      }
      toast.success(`You are now friends with ${req.fromUserName}!`, 'Friend Added');
    } else {
      toast.info(`Declined request from ${req.fromUserName}`, 'Request Declined');
    }

    setFriendRequests(prev => prev.filter(r => r.id !== reqId));
  };

  // Send New Friend Request
  const handleSendFriendRequest = (citizen: CitizenProfile) => {
    toast.success(`Friend request sent to ${citizen.displayName}!`, 'Request Sent');
    
    // Simulate auto-accept from AI friend after 3 seconds
    setTimeout(() => {
      if (!friends.some(f => f.id === citizen.id)) {
        setFriends(prev => [...prev, citizen]);
        toast.info(`${citizen.displayName} accepted your friend request!`, 'New Friend');
      }
    }, 3000);
  };

  // Unfriend Citizen
  const handleUnfriend = (citizenId: string, citizenName: string) => {
    setFriends(prev => prev.filter(f => f.id !== citizenId));
    toast.info(`Removed ${citizenName} from your friends list.`, 'Unfriended');
  };

  // Send Direct Message to Friend
  const handleSendDirectMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInputText.trim() || !activeChatFriend) return;

    const friendId = activeChatFriend.id;
    const userMsg: DirectMessage = {
      id: 'msg_' + Date.now(),
      senderId: 'user',
      receiverId: friendId,
      text: chatInputText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: true
    };

    const currentMsgList = directMessages[friendId] || [];
    const updatedList = [...currentMsgList, userMsg];

    setDirectMessages(prev => ({
      ...prev,
      [friendId]: updatedList
    }));

    const textSent = chatInputText;
    setChatInputText('');

    // Simulate direct response from friend
    setTimeout(() => {
      const friendResponses = [
        `Ẹ ṣe púpọ̀! That is wonderful to hear, ${userProfile.displayName ? userProfile.displayName.split(' ')[0] : 'my friend'}.`,
        `Káàbọ̀! I agree completely with your thoughts on OoduaVerse culture.`,
        `Ẹ n lẹ́ o! Let us collaborate on the next YorubaGPT research module!`,
        `May the wisdom of our ancestors guide you! Have you visited the Ọjà-Ọba marketplace today?`
      ];
      const randomReply = friendResponses[Math.floor(Math.random() * friendResponses.length)];

      const friendReplyMsg: DirectMessage = {
        id: 'msg_' + Date.now(),
        senderId: friendId,
        receiverId: 'user',
        text: randomReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isRead: true
      };

      setDirectMessages(prev => ({
        ...prev,
        [friendId]: [...(prev[friendId] || []), friendReplyMsg]
      }));
    }, 2000);
  };

  // Get avatar renderer helper
  const renderAvatar = (avatarId: string, className: string = 'w-10 h-10') => {
    const matched = CULTURAL_MOTIFS.find(a => a.id === avatarId) || CULTURAL_MOTIFS[0];
    return matched.render(className);
  };

  // Filtered Posts
  const filteredPosts = posts.filter(p => {
    const matchesQuery = p.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         p.authorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         p.topicTag.toLowerCase().includes(searchQuery.toLowerCase());
    if (feedCategoryFilter === 'ALL') return matchesQuery;
    if (feedCategoryFilter === 'NEWS') return matchesQuery && p.topicTag.includes('Summit') || p.topicTag.includes('GPT') || p.topicTag.includes('News');
    if (feedCategoryFilter === 'FRIENDS') return matchesQuery && friends.some(f => f.id === p.authorId || p.authorId === 'me');
    return matchesQuery;
  });

  const pendingCount = friendRequests.filter(r => r.status === 'pending').length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      
      {/* Social Network Banner Header */}
      <div className="relative rounded-2xl bg-gradient-to-r from-amber-950/60 via-slate-900 to-slate-900 border border-theme-border/80 p-6 sm:p-8 shadow-xl overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono text-xs font-bold rounded-full uppercase tracking-wider">
                Ẹgbẹ́ Oodua Social Hub
              </span>
              <span className="text-xs text-emerald-400 font-mono flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Live Mesh Network
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-white tracking-wide">
              Connect with Yorùbá Citizens Worldwide
            </h2>
            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              Share news, send friend requests, initiate 1-on-1 direct conversations, and discuss cultural breakthroughs across the royal kingdoms.
            </p>
          </div>

          {/* Quick Stats Pill */}
          <div className="flex items-center gap-3 bg-slate-950/80 border border-slate-800 p-3 rounded-2xl shrink-0">
            <div className="text-center px-3 border-r border-slate-800">
              <div className="text-xl font-bold font-mono text-amber-400">{friends.length}</div>
              <div className="text-[10px] text-slate-400 uppercase font-mono">Friends</div>
            </div>
            <div className="text-center px-3 border-r border-slate-800">
              <div className="text-xl font-bold font-mono text-emerald-400">{pendingCount}</div>
              <div className="text-[10px] text-slate-400 uppercase font-mono">Requests</div>
            </div>
            <div className="text-center px-3">
              <div className="text-xl font-bold font-mono text-yellow-400">{posts.length}</div>
              <div className="text-[10px] text-slate-400 uppercase font-mono">Posts</div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="flex items-center gap-2 mt-6 pt-4 border-t border-slate-800/80 overflow-x-auto no-scrollbar">
          {[
            { id: 'feed', label: t('social.tab_feed', '📰 News & Community Feed'), badge: null },
            { id: 'friends', label: t('social.tab_friends', '👥 Friends Network'), badge: pendingCount > 0 ? pendingCount : null },
            { id: 'chat', label: t('social.tab_chat', '💬 Direct Messenger'), badge: null },
            { id: 'directory', label: t('social.tab_directory', '👑 Citizen Directory'), badge: null },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2.5 rounded-xl font-mono text-xs font-bold transition-all duration-200 cursor-pointer flex items-center gap-2 shrink-0 ${
                activeTab === tab.id
                  ? 'bg-amber-400 text-slate-950 shadow-md font-extrabold'
                  : 'bg-slate-900/80 text-slate-300 border border-slate-800 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span>{tab.label}</span>
              {tab.badge !== null && (
                <span className="w-5 h-5 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center font-sans font-bold">
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: NEWS & COMMUNITY FEED */}
      {activeTab === 'feed' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main Feed Column */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Create Post Card */}
            <div className="bg-theme-card border border-theme-border rounded-2xl p-5 shadow-lg space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-950 border border-amber-500/40 flex items-center justify-center shrink-0">
                  {renderAvatar(userProfile.avatarId || 'olokun', 'w-10 h-10')}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white font-display">
                    {userProfile.displayName || 'Sovereign Citizen'}
                  </h4>
                  <p className="text-[11px] text-amber-400 font-mono">
                    Share news with Ẹgbẹ́ Oodua...
                  </p>
                </div>
              </div>

              <form onSubmit={handleCreatePost} className="space-y-3">
                <textarea
                  value={newPostContent}
                  onChange={(e) => setNewPostContent(e.target.value)}
                  placeholder="What is happening in your royal kingdom or community today? Write in English or Yorùbá..."
                  rows={3}
                  className="w-full bg-theme-main/60 border border-theme-border/80 rounded-xl p-3 text-sm text-theme-primary placeholder-theme-secondary/60 focus:outline-none focus:border-amber-400 transition-colors"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-theme-secondary font-mono uppercase">Topic / Hashtag</label>
                    <select
                      value={newPostTopic}
                      onChange={(e) => setNewPostTopic(e.target.value)}
                      className="w-full mt-1 bg-theme-main border border-theme-border/80 rounded-xl p-2 text-xs text-theme-primary focus:outline-none focus:border-amber-400"
                    >
                      <option value="#OoduaVerse">#OoduaVerse (General)</option>
                      <option value="#IfeSummit2026">#IfeSummit2026 (Kingdom News)</option>
                      <option value="#YorubaGPT">#YorubaGPT (Tech & AI)</option>
                      <option value="#AdireCouture">#AdireCouture (Fashion & Art)</option>
                      <option value="#OCoinEconomy">#OCoinEconomy (Trade & Wealth)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] text-theme-secondary font-mono uppercase">Image URL (Optional)</label>
                    <input
                      type="url"
                      value={newPostImageUrl}
                      onChange={(e) => setNewPostImageUrl(e.target.value)}
                      placeholder="https://images.unsplash.com/..."
                      className="w-full mt-1 bg-theme-main border border-theme-border/80 rounded-xl p-2 text-xs text-theme-primary placeholder-theme-secondary/50 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-theme-border/50">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setNewPostImageUrl('https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?auto=format&fit=crop&w=1200&q=80')}
                      className="text-xs text-amber-400 hover:underline font-mono flex items-center gap-1"
                    >
                      🖼️ Preset Image
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isPosting}
                    className="px-5 py-2 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-mono font-bold text-xs rounded-xl shadow-md transition-all hover:scale-105 cursor-pointer disabled:opacity-50"
                  >
                    {isPosting ? 'Broadcasting...' : 'Broadcast Post ➔'}
                  </button>
                </div>
              </form>
            </div>

            {/* Feed Filters & Search Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-theme-card/80 border border-theme-border p-3 rounded-2xl">
              <div className="flex items-center gap-1 w-full sm:w-auto">
                {['ALL', 'NEWS', 'FRIENDS'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFeedCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all ${
                      feedCategoryFilter === cat
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    {cat === 'ALL' ? 'All Activity' : cat === 'NEWS' ? 'Breaking News' : 'Friends Posts'}
                  </button>
                ))}
              </div>

              <div className="w-full sm:w-64 relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search posts or topics..."
                  className="w-full bg-theme-main border border-theme-border/80 rounded-xl pl-8 pr-3 py-1.5 text-xs text-theme-primary placeholder-theme-secondary/50 focus:outline-none focus:border-amber-400"
                />
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">🔍</span>
              </div>
            </div>

            {/* Posts Feed Stream */}
            <div className="space-y-6">
              {filteredPosts.map((post) => (
                <div
                  key={post.id}
                  className="bg-theme-card border border-theme-border/80 rounded-2xl p-5 shadow-lg space-y-4 hover:border-amber-500/30 transition-all duration-300"
                >
                  {/* Post Header */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-slate-950 border border-slate-700 flex items-center justify-center shrink-0">
                        {renderAvatar(post.authorAvatarId, 'w-10 h-10')}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-sm font-bold text-white font-display">
                            {post.authorName}
                          </h4>
                          {post.isVerifiedAuthor && (
                            <span className="text-emerald-400 text-xs" title="Verified Citizen">
                              ✓
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono">
                          <span>{post.authorKingdom}</span>
                          <span>•</span>
                          <span>{post.timestamp}</span>
                        </div>
                      </div>
                    </div>

                    <span className="text-xs font-mono font-bold text-amber-400 bg-amber-950/40 border border-amber-500/30 px-2.5 py-1 rounded-full">
                      {post.topicTag}
                    </span>
                  </div>

                  {/* Post Content */}
                  <p className="text-sm text-slate-200 leading-relaxed font-sans whitespace-pre-wrap">
                    {post.content}
                  </p>

                  {/* Optional Post Image */}
                  {post.imageUrl && (
                    <div className="rounded-xl overflow-hidden border border-slate-800 shadow-md">
                      <img
                        src={post.imageUrl}
                        alt="Post attachment"
                        className="w-full max-h-96 object-cover hover:scale-[1.01] transition-transform duration-500"
                      />
                    </div>
                  )}

                  {/* Post Reactions & Actions Bar */}
                  <div className="flex items-center justify-between pt-3 border-t border-slate-800/80 text-xs text-slate-400 font-mono">
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => handleToggleLike(post.id)}
                        className={`flex items-center gap-1.5 font-bold transition-all cursor-pointer ${
                          post.userLiked ? 'text-amber-400 scale-105' : 'hover:text-white'
                        }`}
                      >
                        <span>{post.userLiked ? '❤️' : '🤍'}</span>
                        <span>{post.likesCount} Likes</span>
                      </button>

                      <span className="flex items-center gap-1">
                        <span>💬</span>
                        <span>{post.comments.length} Comments</span>
                      </span>

                      <button
                        type="button"
                        onClick={() => {
                          toast.success('Post link copied to clipboard!', 'Shared');
                        }}
                        className="hover:text-white transition-colors cursor-pointer flex items-center gap-1"
                      >
                        <span>🔁</span>
                        <span>{post.sharesCount} Shares</span>
                      </button>
                    </div>
                  </div>

                  {/* Comments Thread Section */}
                  <div className="bg-theme-main/40 border border-theme-border/50 p-3.5 rounded-xl space-y-3">
                    {post.comments.length > 0 && (
                      <div className="space-y-2.5">
                        {post.comments.map((comment) => (
                          <div key={comment.id} className="flex items-start gap-2.5 text-xs bg-slate-900/60 p-2.5 rounded-xl border border-slate-800/60">
                            <div className="w-7 h-7 rounded-full bg-slate-950 border border-slate-700 flex items-center justify-center shrink-0">
                              {renderAvatar(comment.authorAvatarId, 'w-7 h-7')}
                            </div>
                            <div className="flex-1 space-y-0.5">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-amber-300 font-mono">{comment.authorName}</span>
                                <span className="text-[10px] text-slate-500 font-mono">{comment.timestamp}</span>
                              </div>
                              <p className="text-slate-200 text-[12px]">{comment.content}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Add Comment Input */}
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={commentInputs[post.id] || ''}
                        onChange={(e) => setCommentInputs({ ...commentInputs, [post.id]: e.target.value })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleAddComment(post.id);
                        }}
                        placeholder="Write a Yorùbá response or comment..."
                        className="flex-1 bg-theme-main border border-theme-border/80 rounded-xl px-3 py-1.5 text-xs text-theme-primary placeholder-theme-secondary/50 focus:outline-none focus:border-amber-400"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddComment(post.id)}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-400 font-mono font-bold text-xs rounded-xl border border-slate-700 transition-colors cursor-pointer"
                      >
                        Reply
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Sidebar Widget Column */}
          <div className="space-y-6">
            
            {/* Pending Friend Requests Widget */}
            {pendingCount > 0 && (
              <div className="bg-theme-card border border-amber-500/40 rounded-2xl p-5 shadow-lg space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-amber-400 font-display flex items-center gap-2">
                    <span>📩 Incoming Friend Requests</span>
                  </h3>
                  <span className="w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center font-mono">
                    {pendingCount}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {friendRequests.filter(r => r.status === 'pending').map((req) => (
                    <div key={req.id} className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-slate-900 border border-amber-500/30 flex items-center justify-center shrink-0">
                          {renderAvatar(req.fromUserAvatarId, 'w-8 h-8')}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-white">{req.fromUserName}</div>
                          <div className="text-[10px] text-amber-400 font-mono">{req.fromUserKingdom}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleFriendRequestAction(req.id, 'accept')}
                          className="flex-1 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono font-bold text-xs rounded-lg transition-colors cursor-pointer"
                        >
                          Confirm Friend
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFriendRequestAction(req.id, 'decline')}
                          className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-xs rounded-lg transition-colors cursor-pointer"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Trending News & Topics Widget */}
            <div className="bg-theme-card border border-theme-border rounded-2xl p-5 shadow-lg space-y-4">
              <h3 className="text-sm font-bold text-white font-display flex items-center gap-2 border-b border-slate-800 pb-3">
                <span>🔥 Trending OoduaVerse Topics</span>
              </h3>

              <div className="space-y-3 font-mono">
                {[
                  { tag: '#IfeSummit2026', title: 'Ile-Ife Ancestral Summit', posts: '1.2k posts' },
                  { tag: '#YorubaGPT', title: 'Dialect Speech Models', posts: '840 posts' },
                  { tag: '#AdireCouture', title: 'Adịrẹ Textile Certs', posts: '620 posts' },
                  { tag: '#OCoinYields', title: '12.5% Annual Staking Pool', posts: '450 posts' },
                  { tag: '#OranseyMail', title: 'Yorùbá Gmail Relays', posts: '310 posts' }
                ].map((item) => (
                  <div
                    key={item.tag}
                    onClick={() => {
                      setSearchQuery(item.tag);
                      toast.info(`Filtering feed by ${item.tag}`, 'Topic Selected');
                    }}
                    className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-amber-400/50 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-400 group-hover:underline">{item.tag}</span>
                      <span className="text-[10px] text-slate-500">{item.posts}</span>
                    </div>
                    <div className="text-[11px] text-slate-300 font-sans mt-0.5">{item.title}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Suggested Friends Widget */}
            <div className="bg-theme-card border border-theme-border rounded-2xl p-5 shadow-lg space-y-4">
              <h3 className="text-sm font-bold text-white font-display flex items-center justify-between border-b border-slate-800 pb-3">
                <span>✨ Suggested Citizens</span>
                <button
                  type="button"
                  onClick={() => setActiveTab('directory')}
                  className="text-xs text-amber-400 hover:underline font-mono"
                >
                  View All
                </button>
              </h3>

              <div className="space-y-3">
                {INITIAL_CITIZENS.filter(c => !friends.some(f => f.id === c.id)).slice(0, 3).map((cit) => (
                  <div key={cit.id} className="flex items-center justify-between gap-3 p-2.5 bg-slate-950/60 border border-slate-800/80 rounded-xl">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0">
                        {renderAvatar(cit.avatarId, 'w-8 h-8')}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{cit.displayName}</div>
                        <div className="text-[10px] text-amber-400/90 font-mono truncate">{cit.kingdomOrigin}</div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSendFriendRequest(cit)}
                      className="px-2.5 py-1 bg-amber-400 hover:bg-yellow-300 text-slate-950 font-mono font-bold text-[11px] rounded-lg transition-all shrink-0 cursor-pointer"
                    >
                      + Add Friend
                    </button>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* TAB 2: FRIENDS & REQUESTS NETWORK */}
      {activeTab === 'friends' && (
        <div className="space-y-6">
          
          {/* Header Bar */}
          <div className="bg-theme-card border border-theme-border rounded-2xl p-6 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-bold text-white font-display">Your Friends & Connections</h3>
              <p className="text-xs text-slate-300 font-mono mt-1">
                Manage your sovereign friends network, accept incoming requests, and open instant chat sessions.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('directory')}
              className="px-4 py-2 bg-amber-400 text-slate-950 font-mono font-bold text-xs rounded-xl shadow-md hover:bg-yellow-300 transition-all cursor-pointer"
            >
              + Find More Citizens
            </button>
          </div>

          {/* Incoming Requests Section (If Any) */}
          {friendRequests.length > 0 && (
            <div className="bg-theme-card border border-amber-500/40 rounded-2xl p-6 shadow-lg space-y-4">
              <h4 className="text-sm font-bold text-amber-400 font-mono uppercase tracking-wider flex items-center gap-2">
                <span>📩 Pending Friend Requests ({friendRequests.length})</span>
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {friendRequests.map((req) => (
                  <div key={req.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-slate-900 border border-amber-400/40 flex items-center justify-center shrink-0">
                        {renderAvatar(req.fromUserAvatarId, 'w-10 h-10')}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-white">{req.fromUserName}</div>
                        <div className="text-xs text-amber-400 font-mono">{req.fromUserKingdom}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => handleFriendRequestAction(req.id, 'accept')}
                        className="flex-1 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono font-bold text-xs rounded-xl transition-all cursor-pointer"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFriendRequestAction(req.id, 'decline')}
                        className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-xs rounded-xl transition-all cursor-pointer"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active Friends List Grid */}
          <div className="bg-theme-card border border-theme-border rounded-2xl p-6 shadow-lg space-y-4">
            <h4 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
              Connected Friends ({friends.length})
            </h4>

            {friends.length === 0 ? (
              <div className="text-center py-12 text-slate-400 font-mono text-xs">
                No active friends yet. Click "Find More Citizens" to send friend requests!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {friends.map((friend) => (
                  <div
                    key={friend.id}
                    className="p-4 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-3 hover:border-amber-400/40 transition-all duration-300"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0">
                          {renderAvatar(friend.avatarId, 'w-12 h-12')}
                        </div>
                        <div>
                          <div className="text-sm font-bold text-white font-display flex items-center gap-1">
                            <span>{friend.displayName}</span>
                            {friend.isVerified && <span className="text-emerald-400 text-xs">✓</span>}
                          </div>
                          <div className="text-xs text-amber-400 font-mono">{friend.kingdomOrigin}</div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">{friend.location}</div>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                      {friend.bio}
                    </p>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveChatFriend(friend);
                          setActiveTab('chat');
                        }}
                        className="flex-1 py-1.5 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-mono font-bold text-xs rounded-xl shadow-sm transition-all cursor-pointer flex items-center justify-center gap-1"
                      >
                        <span>💬 Direct Chat</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleUnfriend(friend.id, friend.displayName)}
                        className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-red-400 font-mono text-xs rounded-xl border border-slate-800 transition-colors cursor-pointer"
                        title="Unfriend citizen"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: DIRECT MESSENGER CHAT */}
      {activeTab === 'chat' && (
        <div className="bg-theme-card border border-theme-border rounded-2xl overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-3 min-h-[550px]">
          
          {/* Chat Friends List Drawer */}
          <div className="bg-slate-950/90 border-r border-slate-800 p-4 space-y-4">
            <h3 className="text-xs font-bold text-amber-400 font-mono uppercase tracking-wider border-b border-slate-800 pb-2">
              Direct Friends Chat ({friends.length})
            </h3>

            {friends.length === 0 ? (
              <p className="text-xs text-slate-500 font-mono text-center py-6">
                Add friends to start direct chats!
              </p>
            ) : (
              <div className="space-y-1.5">
                {friends.map((friend) => {
                  const isActive = activeChatFriend?.id === friend.id;
                  const friendMsgs = directMessages[friend.id] || [];
                  const lastMsg = friendMsgs[friendMsgs.length - 1];

                  return (
                    <div
                      key={friend.id}
                      onClick={() => setActiveChatFriend(friend)}
                      className={`p-3 rounded-xl cursor-pointer transition-all duration-200 flex items-center gap-3 ${
                        isActive
                          ? 'bg-amber-400/10 border border-amber-400/40 text-white'
                          : 'bg-slate-900/50 hover:bg-slate-900 border border-transparent text-slate-300'
                      }`}
                    >
                      <div className="relative">
                        <div className="w-10 h-10 rounded-full bg-slate-950 border border-slate-700 flex items-center justify-center shrink-0">
                          {renderAvatar(friend.avatarId, 'w-10 h-10')}
                        </div>
                        <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-400 border-2 border-slate-950" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold font-display truncate">{friend.displayName}</span>
                          {lastMsg && <span className="text-[9px] text-slate-500 font-mono">{lastMsg.timestamp}</span>}
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5 font-sans">
                          {lastMsg ? lastMsg.text : 'Start conversation...'}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active Chat Conversation View */}
          <div className="md:col-span-2 flex flex-col bg-slate-900/40">
            {activeChatFriend ? (
              <>
                {/* Chat Header */}
                <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-900 border border-amber-400/40 flex items-center justify-center shrink-0">
                      {renderAvatar(activeChatFriend.avatarId, 'w-10 h-10')}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white font-display flex items-center gap-2">
                        <span>{activeChatFriend.displayName}</span>
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      </div>
                      <div className="text-[10px] text-amber-400 font-mono">{activeChatFriend.kingdomOrigin}</div>
                    </div>
                  </div>

                  <span className="text-xs font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-2.5 py-1 rounded-full">
                    Sovereign Encrypted Chat
                  </span>
                </div>

                {/* Messages Stream */}
                <div className="flex-1 p-4 overflow-y-auto space-y-3 min-h-[350px]">
                  {(!directMessages[activeChatFriend.id] || directMessages[activeChatFriend.id].length === 0) ? (
                    <div className="text-center py-12 space-y-2">
                      <div className="text-3xl">💬</div>
                      <p className="text-xs text-slate-400 font-mono">
                        No messages yet with {activeChatFriend.displayName}. Send a Yorùbá greeting!
                      </p>
                    </div>
                  ) : (
                    directMessages[activeChatFriend.id].map((msg) => {
                      const isMe = msg.senderId === 'user';
                      return (
                        <div
                          key={msg.id}
                          className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[80%] p-3 rounded-2xl text-xs space-y-1 shadow-md ${
                              isMe
                                ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-medium rounded-br-none'
                                : 'bg-slate-800 border border-slate-700 text-slate-100 rounded-bl-none'
                            }`}
                          >
                            <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                            <div className={`text-[9px] font-mono text-right ${isMe ? 'text-slate-800 font-bold' : 'text-slate-400'}`}>
                              {msg.timestamp}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={chatMessagesEndRef} />
                </div>

                {/* Quick Yorùbá Phrases Bar */}
                <div className="p-2 bg-slate-950/80 border-t border-slate-800/80 flex items-center gap-2 overflow-x-auto no-scrollbar">
                  <span className="text-[10px] text-amber-400 font-mono shrink-0 pl-2">Quick Greetings:</span>
                  {[
                    'Ẹ n lẹ́ o! 👋',
                    'Káàbọ̀ ọ̀rẹ́ mi! 👑',
                    'Ẹ ṣe púpọ̀! 🙏',
                    'Ọjọ́ rere o! ☀️',
                    'Ẹ̀ kú abọ̀! ✨'
                  ].map((phrase) => (
                    <button
                      key={phrase}
                      type="button"
                      onClick={() => setChatInputText(prev => prev ? `${prev} ${phrase}` : phrase)}
                      className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700/80 rounded-lg text-[11px] font-mono shrink-0 transition-colors cursor-pointer"
                    >
                      {phrase}
                    </button>
                  ))}
                </div>

                {/* Message Input Box */}
                <form onSubmit={handleSendDirectMessage} className="p-3 bg-slate-950 border-t border-slate-800 flex items-center gap-2">
                  <input
                    type="text"
                    value={chatInputText}
                    onChange={(e) => setChatInputText(e.target.value)}
                    placeholder={`Message ${activeChatFriend.displayName}...`}
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-amber-400 hover:bg-yellow-300 text-slate-950 font-mono font-bold text-xs rounded-xl transition-all cursor-pointer shadow-md"
                  >
                    Send ➔
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-slate-500 font-mono text-xs">
                Select a friend from the left drawer to begin chatting.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: CITIZEN DIRECTORY */}
      {activeTab === 'directory' && (
        <div className="space-y-6">
          <div className="bg-theme-card border border-theme-border rounded-2xl p-6 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-bold text-white font-display">Sovereign Citizen Directory</h3>
              <p className="text-xs text-slate-300 font-mono mt-1">
                Explore verified citizens across Oduduwa royal lineages, connect by friend request, and exchange knowledge.
              </p>
            </div>

            <div className="w-full sm:w-72 relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search citizen name or kingdom..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
              />
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">🔍</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {INITIAL_CITIZENS.filter(c => 
              c.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
              c.kingdomOrigin.toLowerCase().includes(searchQuery.toLowerCase()) ||
              c.bio.toLowerCase().includes(searchQuery.toLowerCase())
            ).map((citizen) => {
              const isAlreadyFriend = friends.some(f => f.id === citizen.id);
              const hasPending = friendRequests.some(r => r.fromUserId === citizen.id);

              return (
                <div
                  key={citizen.id}
                  className="bg-theme-card border border-theme-border rounded-2xl p-6 shadow-lg space-y-4 hover:border-amber-400/40 transition-all duration-300 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-14 h-14 rounded-full bg-slate-950 border-2 border-amber-400/40 flex items-center justify-center shrink-0 shadow-inner">
                          {renderAvatar(citizen.avatarId, 'w-14 h-14')}
                        </div>
                        <div>
                          <h4 className="text-base font-bold text-white font-display flex items-center gap-1.5">
                            <span>{citizen.displayName}</span>
                            {citizen.isVerified && <span className="text-emerald-400 text-xs">✓</span>}
                          </h4>
                          <div className="text-xs text-amber-400 font-mono font-semibold">{citizen.kingdomOrigin}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{citizen.handle}</div>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed font-sans">
                      {citizen.bio}
                    </p>

                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-2 border-t border-slate-800">
                      <span>📍 {citizen.location}</span>
                      <span>👥 {citizen.mutualFriendsCount} Mutual Friends</span>
                    </div>
                  </div>

                  <div className="pt-2">
                    {isAlreadyFriend ? (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveChatFriend(citizen);
                          setActiveTab('chat');
                        }}
                        className="w-full py-2 bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-400 border border-emerald-500/40 font-mono font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1"
                      >
                        ✓ Friends (Open Chat)
                      </button>
                    ) : hasPending ? (
                      <button
                        type="button"
                        disabled
                        className="w-full py-2 bg-slate-900 text-amber-400/80 border border-amber-500/30 font-mono text-xs rounded-xl opacity-80"
                      >
                        ⏳ Friend Request Pending
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSendFriendRequest(citizen)}
                        className="w-full py-2 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-mono font-bold text-xs rounded-xl shadow-md transition-all hover:scale-[1.02] cursor-pointer"
                      >
                        + Send Friend Request
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
};

export default SocialNetwork;
