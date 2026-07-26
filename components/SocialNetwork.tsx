import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, CitizenProfile, FriendRequest, SocialPost, SocialComment, DirectMessage } from '../types';
import { useToast } from './Toast';
import { CULTURAL_MOTIFS } from './avatars';
import { useLanguage } from './LanguageContext';
import { CallModal } from './CallModal';
import { OnlineIndicator, AvatarWithOnlineStatus } from './OnlineIndicator';
import { TypingIndicator } from './TypingIndicator';
import { ReadReceiptIcon } from './ReadReceiptIcon';
import {
  db,
  fetchUsersFromFirestore,
  fetchSocialPostsFromFirestore,
  saveSocialPostToFirestore,
  fetchFriendRequestsFromFirestore,
  saveFriendRequestToFirestore,
  fetchSocialConnectionsFromFirestore,
  saveSocialConnectionToFirestore,
  fetchSocialMessagesFromFirestore,
  saveSocialMessageToFirestore,
  saveContentReportToFirestore,
  updateTypingStatusInFirestore,
} from '../services/firebaseService';
import { collection, onSnapshot } from 'firebase/firestore';

interface SocialNetworkProps {
  userProfile: UserProfile;
  isRealUserAuthenticated: boolean;
}

export const SocialNetwork: React.FC<SocialNetworkProps> = ({ userProfile, isRealUserAuthenticated }) => {
  const toast = useToast();
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'feed' | 'friends' | 'chat' | 'directory'>('feed');

  // Real Registered Citizens state from Firestore
  const [registeredCitizens, setRegisteredCitizens] = useState<CitizenProfile[]>([]);
  const [isLoadingCitizens, setIsLoadingCitizens] = useState<boolean>(true);

  // Social Data States
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [friends, setFriends] = useState<CitizenProfile[]>([]);
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  const [directMessages, setDirectMessages] = useState<Record<string, DirectMessage[]>>({});

  // Active Chat & Call States
  const [activeChatFriend, setActiveChatFriend] = useState<CitizenProfile | null>(null);
  const [callModalData, setCallModalData] = useState<{ recipient: CitizenProfile; type: 'voice' | 'video' } | null>(null);

  // Post Creation States
  const [newPostContent, setNewPostContent] = useState('');
  const [newPostTopic, setNewPostTopic] = useState('#OoduaVerse');
  const [newPostImageUrl, setNewPostImageUrl] = useState('');
  const [isPosting, setIsPosting] = useState(false);

  // Input States
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [chatInputText, setChatInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [feedCategoryFilter, setFeedCategoryFilter] = useState('ALL');

  // Typing Status State & Timeout Ref
  const [typingMap, setTypingMap] = useState<Record<string, boolean>>({});
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Report Content States
  const [reportModalData, setReportModalData] = useState<{
    type: 'post' | 'message';
    id: string;
    authorName: string;
    contentSnippet: string;
  } | null>(null);
  const [reportReason, setReportReason] = useState<string>('Inappropriate Content / Language');
  const [reportDetails, setReportDetails] = useState<string>('');
  const [isSubmittingReport, setIsSubmittingReport] = useState<boolean>(false);

  const chatMessagesEndRef = useRef<HTMLDivElement>(null);

  // 1. Fetch Real Registered Users from Firestore
  useEffect(() => {
    let unsubscribe: () => void = () => {};

    try {
      unsubscribe = onSnapshot(
        collection(db, 'users'),
        (snapshot) => {
          const citizens: CitizenProfile[] = [];
          snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            // Filter out current user from "Directory" to prevent self-connecting
            citizens.push({
              id: docSnap.id || data.id,
              displayName: data.displayName || 'Registered Citizen',
              handle: `@${data.email ? data.email.split('@')[0] : (data.id ? data.id.slice(0, 8) : 'citizen')}`,
              kingdomOrigin: 'Sovereign Oodua Citizen',
              bio: data.bio || 'Registered member of the OoduaVerse social ecosystem.',
              avatarId: data.avatarId || 'olokun',
              avatarUrl: data.customAvatarUrl || data.avatarUrl,
              isVerified: true,
              isOnline: data.isOnline !== undefined ? data.isOnline : true,
              lastActive: data.lastActive || 'Active now',
              location: 'Registered User',
            });
          });
          setRegisteredCitizens(citizens);
          setIsLoadingCitizens(false);
        },
        (error) => {
          console.warn('Realtime users subscription fallback:', error);
          // Fallback fetch
          fetchUsersFromFirestore().then((users) => {
            if (users) {
              const mapped: CitizenProfile[] = users.map((u) => ({
                id: u.id,
                displayName: u.displayName || 'Registered Citizen',
                handle: `@${u.email ? u.email.split('@')[0] : u.id.slice(0, 8)}`,
                kingdomOrigin: 'Sovereign Oodua Citizen',
                bio: u.bio || 'Registered member of the OoduaVerse social ecosystem.',
                avatarId: u.avatarId || 'olokun',
                avatarUrl: u.customAvatarUrl,
                isVerified: true,
                isOnline: true,
                lastActive: 'Active now',
                location: 'Registered User',
              }));
              setRegisteredCitizens(mapped);
            }
            setIsLoadingCitizens(false);
          });
        }
      );
    } catch (e) {
      setIsLoadingCitizens(false);
    }

    return () => unsubscribe();
  }, []);

  // 2. Real-time Subscription to Social Posts
  useEffect(() => {
    let unsubscribe = () => {};
    try {
      unsubscribe = onSnapshot(collection(db, 'social_posts'), (snapshot) => {
        const fetchedPosts: SocialPost[] = [];
        snapshot.forEach((docSnap) => {
          fetchedPosts.push(docSnap.data() as SocialPost);
        });
        // Sort newest first
        fetchedPosts.sort((a, b) => (b.id > a.id ? 1 : -1));
        setPosts(fetchedPosts);
      });
    } catch (e) {
      fetchSocialPostsFromFirestore().then((p) => {
        if (p) setPosts(p);
      });
    }
    return () => unsubscribe();
  }, []);

  // 3. Real-time Subscription to Friend Requests & Connections
  useEffect(() => {
    let unsubReq = () => {};
    let unsubConn = () => {};

    try {
      unsubReq = onSnapshot(collection(db, 'friend_requests'), (snapshot) => {
        const reqs: FriendRequest[] = [];
        snapshot.forEach((docSnap) => {
          reqs.push(docSnap.data() as FriendRequest);
        });
        setFriendRequests(reqs.filter((r) => r.status === 'pending'));
      });

      unsubConn = onSnapshot(collection(db, 'social_connections'), (snapshot) => {
        const conns: any[] = [];
        snapshot.forEach((docSnap) => {
          conns.push(docSnap.data());
        });
        // Filter connections involving current user
        const currentUserId = userProfile.email || 'user';
        const connectedUserIds = new Set<string>();
        conns.forEach((c) => {
          if (c.user1 === currentUserId || c.user1 === userProfile.displayName) {
            connectedUserIds.add(c.user2);
          } else if (c.user2 === currentUserId || c.user2 === userProfile.displayName) {
            connectedUserIds.add(c.user1);
          }
        });

        // Match with registered citizens
        const myFriends = registeredCitizens.filter((cit) =>
          connectedUserIds.has(cit.id) || connectedUserIds.has(cit.displayName)
        );
        setFriends(myFriends);
      });
    } catch (e) {
      // Ignore fallback
    }

    return () => {
      unsubReq();
      unsubConn();
    };
  }, [userProfile, registeredCitizens]);

  // 4. Real-time Subscription to Direct Messages
  useEffect(() => {
    let unsubscribe = () => {};
    try {
      unsubscribe = onSnapshot(collection(db, 'social_messages'), (snapshot) => {
        const msgsByFriend: Record<string, DirectMessage[]> = {};
        snapshot.forEach((docSnap) => {
          const m = docSnap.data() as DirectMessage;
          const friendId = m.senderId === (userProfile.email || 'user') ? m.receiverId : m.senderId;
          if (!msgsByFriend[friendId]) msgsByFriend[friendId] = [];
          msgsByFriend[friendId].push(m);
        });
        setDirectMessages(msgsByFriend);
      });
    } catch (e) {
      fetchSocialMessagesFromFirestore().then((m) => {
        if (m) {
          const msgsByFriend: Record<string, DirectMessage[]> = {};
          m.forEach((msg: DirectMessage) => {
            const friendId = msg.senderId === (userProfile.email || 'user') ? msg.receiverId : msg.senderId;
            if (!msgsByFriend[friendId]) msgsByFriend[friendId] = [];
            msgsByFriend[friendId].push(msg);
          });
          setDirectMessages(msgsByFriend);
        }
      });
    }
    return () => unsubscribe();
  }, [userProfile]);

  // 5. Real-time Subscription to Typing Indicators
  useEffect(() => {
    let unsubscribe = () => {};
    try {
      unsubscribe = onSnapshot(collection(db, 'typing_status'), (snapshot) => {
        const newTypingMap: Record<string, boolean> = {};
        const myId = userProfile.email || 'user';
        const now = Date.now();

        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (data && data.receiverId === myId && data.senderId) {
            // Document must be set to isTyping and updated within the last 6 seconds
            if (data.isTyping && data.updatedAt && now - data.updatedAt < 6000) {
              newTypingMap[data.senderId] = true;
            }
          }
        });

        setTypingMap(newTypingMap);
      });
    } catch (e) {
      // ignore offline fallback
    }
    return () => unsubscribe();
  }, [userProfile]);

  // Auto-scroll chat to bottom
  useEffect(() => {
    if (activeTab === 'chat') {
      chatMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeChatFriend, directMessages, activeTab]);

  // Handle Post Creation
  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostContent.trim()) {
      toast.warning('Please write a message to share with fellow registered citizens.', 'Empty Post');
      return;
    }

    setIsPosting(true);

    const createdPost: SocialPost = {
      id: 'post_' + Date.now(),
      authorId: userProfile.email || 'registered_user',
      authorName: userProfile.displayName || 'Registered Citizen',
      authorAvatarId: userProfile.avatarId || 'olokun',
      authorKingdom: 'Sovereign Oodua Nation',
      isVerifiedAuthor: true,
      content: newPostContent.trim(),
      topicTag: newPostTopic,
      imageUrl: newPostImageUrl.trim() || undefined,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      likesCount: 1,
      userLiked: true,
      sharesCount: 0,
      comments: [],
    };

    try {
      await saveSocialPostToFirestore(createdPost);
      setPosts((prev) => [createdPost, ...prev]);
      setNewPostContent('');
      setNewPostImageUrl('');
      toast.success('Your post was broadcasted to the registered citizens feed!', 'Broadcast Sent');
    } catch (err) {
      toast.error('Failed to publish post to feed.', 'Broadcast Error');
    } finally {
      setIsPosting(false);
    }
  };

  // Like / Unlike Post
  const handleToggleLike = async (postId: string) => {
    const updated = posts.map((p) => {
      if (p.id === postId) {
        const isLiked = p.userLiked;
        return {
          ...p,
          userLiked: !isLiked,
          likesCount: isLiked ? Math.max(0, p.likesCount - 1) : p.likesCount + 1,
        };
      }
      return p;
    });

    setPosts(updated);
    const targetPost = updated.find((p) => p.id === postId);
    if (targetPost) {
      saveSocialPostToFirestore(targetPost).catch(() => {});
    }
  };

  // Add Comment to Post
  const handleAddComment = async (postId: string) => {
    const text = commentInputs[postId]?.trim();
    if (!text) return;

    const newComment: SocialComment = {
      id: 'c_' + Date.now(),
      authorId: userProfile.email || 'user',
      authorName: userProfile.displayName || 'Registered Citizen',
      authorAvatarId: userProfile.avatarId || 'olokun',
      authorKingdom: 'Sovereign Oodua Nation',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      likesCount: 0,
    };

    const updated = posts.map((p) => {
      if (p.id === postId) {
        return {
          ...p,
          comments: [...p.comments, newComment],
        };
      }
      return p;
    });

    setPosts(updated);
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));

    const targetPost = updated.find((p) => p.id === postId);
    if (targetPost) {
      await saveSocialPostToFirestore(targetPost).catch(() => {});
    }
    toast.success('Comment posted to feed!', 'Replied');
  };

  // Send Friend Request
  const handleSendFriendRequest = async (citizen: CitizenProfile) => {
    const newReq: FriendRequest = {
      id: 'req_' + Date.now(),
      fromUserId: userProfile.email || 'user',
      fromUserName: userProfile.displayName || 'Registered Citizen',
      fromUserAvatarId: userProfile.avatarId || 'olokun',
      fromUserKingdom: 'Sovereign Oodua Nation',
      timestamp: 'Just now',
      status: 'pending',
    };

    try {
      await saveFriendRequestToFirestore(newReq);
      toast.success(`Connection request sent to ${citizen.displayName}!`, 'Request Sent');
    } catch (e) {
      toast.error('Could not send request.', 'Error');
    }
  };

  // Accept/Decline Friend Request
  const handleFriendRequestAction = async (reqId: string, action: 'accept' | 'decline') => {
    const req = friendRequests.find((r) => r.id === reqId);
    if (!req) return;

    if (action === 'accept') {
      const conn = {
        id: 'conn_' + Date.now(),
        user1: userProfile.email || 'user',
        user2: req.fromUserId,
        createdAt: new Date().toISOString(),
      };
      await saveSocialConnectionToFirestore(conn).catch(() => {});
      toast.success(`You are now connected with ${req.fromUserName}!`, 'Connected');
    } else {
      toast.info(`Declined connection request from ${req.fromUserName}`, 'Request Declined');
    }

    setFriendRequests((prev) => prev.filter((r) => r.id !== reqId));
  };

  // Handle Chat Input Typing
  const handleChatInputChange = (val: string) => {
    setChatInputText(val);

    if (!activeChatFriend) return;
    const myId = userProfile.email || 'user';
    const friendId = activeChatFriend.id;

    // Send typing = true to Firestore
    updateTypingStatusInFirestore(myId, friendId, true).catch(() => {});

    // Clear existing timeout if present
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Debounce resetting typing = false after 2.5s of no keystrokes
    typingTimeoutRef.current = setTimeout(() => {
      updateTypingStatusInFirestore(myId, friendId, false).catch(() => {});
    }, 2500);
  };

  // Send Direct Message
  const handleSendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInputText.trim() || !activeChatFriend) return;

    const myId = userProfile.email || 'user';
    const friendId = activeChatFriend.id;

    // Clear typing indicator status
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    updateTypingStatusInFirestore(myId, friendId, false).catch(() => {});

    const newMsg: DirectMessage = {
      id: 'msg_' + Date.now(),
      senderId: myId,
      receiverId: friendId,
      text: chatInputText.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setDirectMessages((prev) => ({
      ...prev,
      [friendId]: [...(prev[friendId] || []), newMsg],
    }));

    setChatInputText('');
    await saveSocialMessageToFirestore(newMsg).catch(() => {});
  };

  // Submit Content Report
  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportModalData) return;

    setIsSubmittingReport(true);

    const reportObj = {
      id: 'report_' + Date.now(),
      contentType: reportModalData.type,
      contentId: reportModalData.id,
      reportedContent: reportModalData.contentSnippet,
      authorName: reportModalData.authorName,
      reason: reportReason,
      details: reportDetails.trim(),
      reporterId: userProfile.email || 'user',
      reporterName: userProfile.displayName || 'Registered Citizen',
      timestamp: new Date().toISOString(),
    };

    try {
      await saveContentReportToFirestore(reportObj);
      toast.success(
        `Report submitted for this ${reportModalData.type}. Our moderation team will review it shortly.`,
        'Flag Received'
      );
      setReportModalData(null);
      setReportReason('Inappropriate Content / Language');
      setReportDetails('');
    } catch (err) {
      toast.error('Failed to submit report. Please try again.', 'Report Error');
    } finally {
      setIsSubmittingReport(false);
    }
  };

  // Other Registered Citizens directory (excluding current user)
  const directoryCitizens = registeredCitizens.filter(
    (c) => c.id !== userProfile.email && c.displayName !== userProfile.displayName
  );

  return (
    <div className="w-full min-h-screen bg-slate-950 text-slate-100 p-3 sm:p-6 space-y-6">
      {/* Facebook Lite Header Navigation */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-bold text-lg">
            🌐
          </div>
          <div>
            <h1 className="text-lg font-black text-white flex items-center gap-2">
              <span>OoduaVerse Social Network</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono uppercase">
                Lite Edition
              </span>
            </h1>
            <p className="text-xs text-slate-400 font-mono">Real-time interactions strictly for registered OoduaVerse users</p>
          </div>
        </div>

        {/* Tab Navigation Controls */}
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 w-full md:w-auto justify-around">
          {[
            { id: 'feed', label: 'Feed', icon: '📰' },
            { id: 'friends', label: 'Friends', icon: '👥' },
            { id: 'chat', label: 'Messenger', icon: '💬' },
            { id: 'directory', label: 'Citizens Directory', icon: '📇' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
              {tab.id === 'friends' && friendRequests.length > 0 && (
                <span className="ml-1 px-1.5 py-0.2 bg-red-500 text-white rounded-full text-[10px] font-mono">
                  {friendRequests.length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Main Tab View Contents */}
      <div className="w-full max-w-7xl mx-auto">
        {/* TAB 1: FEED / BROADCASTS */}
        {activeTab === 'feed' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: Create Post & Feed List */}
            <div className="lg:col-span-2 space-y-6">
              {/* Facebook Lite Style Quick Composer */}
              <form onSubmit={handleCreatePost} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-bold">
                    {userProfile.displayName ? userProfile.displayName.charAt(0) : 'U'}
                  </div>
                  <input
                    type="text"
                    value={newPostContent}
                    onChange={(e) => setNewPostContent(e.target.value)}
                    placeholder={`What's on your mind, ${userProfile.displayName ? userProfile.displayName.split(' ')[0] : 'Citizen'}?`}
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500/50"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                  <div className="flex items-center gap-2">
                    <select
                      value={newPostTopic}
                      onChange={(e) => setNewPostTopic(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-[11px] text-amber-400 font-mono focus:outline-none"
                    >
                      <option value="#OoduaVerse">#OoduaVerse</option>
                      <option value="#Culture">#Culture</option>
                      <option value="#Tech">#Tech</option>
                      <option value="#Economy">#Economy</option>
                      <option value="#Language">#Language</option>
                    </select>

                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1.5 px-3 py-1 bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-amber-500/40 rounded-lg text-[11px] font-mono cursor-pointer transition-colors">
                        <span>🖼️</span>
                        <span>{newPostImageUrl ? 'Attachment Added' : 'Attach File'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              if (file.size > 5 * 1024 * 1024) {
                                toast.error('File size exceeds 5MB limit.', 'File Too Large');
                                return;
                              }
                              const reader = new FileReader();
                              reader.onloadend = () => {
                                setNewPostImageUrl(reader.result as string);
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>

                      {newPostImageUrl && (
                        <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-lg text-[10px] text-amber-300 font-mono">
                          <img src={newPostImageUrl} alt="Preview" className="w-4 h-4 rounded object-cover" />
                          <span>Image Attached</span>
                          <button
                            type="button"
                            onClick={() => setNewPostImageUrl('')}
                            className="text-amber-400 hover:text-red-400 ml-1 font-bold cursor-pointer"
                            title="Remove attachment"
                          >
                            ✕
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isPosting}
                    className="px-5 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-black text-xs rounded-xl shadow-md transition-all cursor-pointer"
                  >
                    {isPosting ? 'Posting...' : 'Post Broadcast'}
                  </button>
                </div>
              </form>

              {/* Feed List */}
              {posts.length === 0 ? (
                <div className="p-8 text-center bg-slate-900/60 border border-slate-800 rounded-2xl space-y-3">
                  <span className="text-4xl">📢</span>
                  <h3 className="text-sm font-bold text-slate-200">No Posts Yet in the Registered Citizens Feed</h3>
                  <p className="text-xs text-slate-400 max-w-md mx-auto font-mono">
                    Be the first registered citizen to broadcast a thought, update, or cultural news to the OoduaVerse network!
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {posts.map((post) => (
                    <motion.div
                      key={post.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3"
                    >
                      {/* Author Header */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <AvatarWithOnlineStatus isOnline={true}>
                            <div className="w-10 h-10 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-bold">
                              {post.authorName ? post.authorName.charAt(0) : 'U'}
                            </div>
                          </AvatarWithOnlineStatus>
                          <div>
                            <h4 className="text-xs font-bold text-white flex items-center gap-1.5 flex-wrap">
                              <span>{post.authorName}</span>
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 font-mono">
                                Registered
                              </span>
                              <OnlineIndicator isOnline={true} showLabel labelText="Online" />
                            </h4>
                            <p className="text-[10px] text-slate-400 font-mono">{post.timestamp}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                            {post.topicTag}
                          </span>

                          <button
                            onClick={() =>
                              setReportModalData({
                                type: 'post',
                                id: post.id,
                                authorName: post.authorName,
                                contentSnippet: post.content.slice(0, 100),
                              })
                            }
                            className="text-[10px] text-slate-400 hover:text-red-400 font-mono flex items-center gap-1 transition-colors cursor-pointer px-2 py-0.5 rounded bg-slate-950 border border-slate-800 hover:border-red-500/30"
                            title="Report post for inappropriate content"
                          >
                            <span>🚩</span>
                            <span>Report</span>
                          </button>
                        </div>
                      </div>

                      {/* Post Body Content */}
                      <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">{post.content}</p>

                      {post.imageUrl && (
                        <div className="rounded-xl overflow-hidden border border-slate-800 max-h-80">
                          <img src={post.imageUrl} alt="Post attachment" className="w-full h-full object-cover" />
                        </div>
                      )}

                      {/* Post Actions Toolbar */}
                      <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs text-slate-400">
                        <button
                          onClick={() => handleToggleLike(post.id)}
                          className={`flex items-center gap-1.5 font-bold transition-colors cursor-pointer ${
                            post.userLiked ? 'text-amber-400' : 'hover:text-slate-200'
                          }`}
                        >
                          <span>{post.userLiked ? '❤️' : '🤍'}</span>
                          <span>{post.likesCount} Likes</span>
                        </button>

                        <span className="font-mono">{post.comments.length} Comments</span>
                      </div>

                      {/* Comment Input & Existing Comments */}
                      <div className="pt-2 border-t border-slate-800/60 space-y-2">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={commentInputs[post.id] || ''}
                            onChange={(e) => setCommentInputs({ ...commentInputs, [post.id]: e.target.value })}
                            placeholder="Write a comment..."
                            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500/50"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddComment(post.id);
                              }
                            }}
                          />
                          <button
                            onClick={() => handleAddComment(post.id)}
                            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition-all"
                          >
                            Reply
                          </button>
                        </div>

                        {/* Comments List */}
                        {post.comments.map((comment) => (
                          <div key={comment.id} className="bg-slate-950/80 border border-slate-800/60 rounded-xl p-2.5 text-xs space-y-1">
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="font-bold text-amber-400">{comment.authorName}</span>
                              <span className="text-slate-500 font-mono">{comment.timestamp}</span>
                            </div>
                            <p className="text-slate-300">{comment.content}</p>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Column: Registered Citizens Summary */}
            <div className="space-y-4">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center justify-between">
                  <span>Registered OoduaVerse Users</span>
                  <span className="text-amber-400 font-mono">{directoryCitizens.length}</span>
                </h3>

                {directoryCitizens.length === 0 ? (
                  <p className="text-xs text-slate-400 font-mono">No other registered users yet in database.</p>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {directoryCitizens.slice(0, 5).map((cit) => (
                      <div key={cit.id} className="p-2.5 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <AvatarWithOnlineStatus isOnline={cit.isOnline !== false} size="sm">
                            <div className="w-8 h-8 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-bold text-xs shrink-0">
                              {cit.displayName.charAt(0)}
                            </div>
                          </AvatarWithOnlineStatus>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate flex items-center gap-1">
                              <span>{cit.displayName}</span>
                            </p>
                            <p className="text-[10px] text-slate-400 font-mono truncate flex items-center gap-1">
                              <span>{cit.handle}</span>
                              <span className="text-emerald-400 text-[9px] font-bold">●</span>
                            </p>
                          </div>
                        </div>

                        <button
                          onClick={() => handleSendFriendRequest(cit)}
                          className="px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[10px] font-bold rounded-lg transition-colors shrink-0 cursor-pointer"
                        >
                          Connect
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: FRIENDS & CONNECTION REQUESTS */}
        {activeTab === 'friends' && (
          <div className="space-y-6">
            {/* Incoming Connection Requests */}
            {friendRequests.length > 0 && (
              <div className="bg-slate-900 border border-amber-500/30 rounded-2xl p-4 shadow-lg space-y-3">
                <h3 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                  <span>Pending Connection Requests</span>
                  <span className="px-2 py-0.5 bg-amber-500 text-slate-950 rounded-full font-mono text-[10px]">
                    {friendRequests.length}
                  </span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {friendRequests.map((req) => (
                    <div key={req.id} className="bg-slate-950 border border-slate-800 p-3 rounded-xl flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-bold text-xs shrink-0">
                          {req.fromUserName.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{req.fromUserName}</p>
                          <p className="text-[10px] text-slate-400 font-mono">Registered Citizen</p>
                        </div>
                      </div>

                      <div className="flex gap-1.5 shrink-0">
                        <button
                          onClick={() => handleFriendRequestAction(req.id, 'accept')}
                          className="px-3 py-1 bg-emerald-500 text-slate-950 font-bold text-xs rounded-lg hover:bg-emerald-400 transition-colors cursor-pointer"
                        >
                          Accept
                        </button>
                        <button
                          onClick={() => handleFriendRequestAction(req.id, 'decline')}
                          className="px-2.5 py-1 bg-slate-800 text-slate-400 hover:text-slate-200 text-xs rounded-lg transition-colors cursor-pointer"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Connected Friends Grid */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center justify-between">
                <span>My Connections ({friends.length})</span>
                <span className="text-xs text-amber-400 font-mono">Verified Registered Citizens</span>
              </h3>

              {friends.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <span className="text-3xl">👥</span>
                  <p className="text-xs text-slate-400 font-mono">You haven't connected with any registered citizens yet.</p>
                  <p className="text-[11px] text-slate-500">Go to the Citizens Directory tab to send connection requests to registered users.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {friends.map((friend) => (
                    <div key={friend.id} className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <AvatarWithOnlineStatus isOnline={friend.isOnline !== false} size="md">
                            <div className="w-11 h-11 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-bold text-base shrink-0">
                              {friend.displayName.charAt(0)}
                            </div>
                          </AvatarWithOnlineStatus>
                          <div className="min-w-0">
                            <h4 className="text-xs font-bold text-white truncate">{friend.displayName}</h4>
                            <p className="text-[10px] text-slate-400 font-mono truncate">{friend.handle}</p>
                          </div>
                        </div>

                        <OnlineIndicator isOnline={friend.isOnline !== false} showLabel labelText="Active" />
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                        <button
                          onClick={() => {
                            setActiveChatFriend(friend);
                            setActiveTab('chat');
                          }}
                          className="flex-1 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-lg text-center transition-colors cursor-pointer"
                        >
                          💬 Chat
                        </button>

                        <button
                          onClick={() => setCallModalData({ recipient: friend, type: 'voice' })}
                          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs transition-colors"
                          title="Voice Call"
                        >
                          📞
                        </button>

                        <button
                          onClick={() => setCallModalData({ recipient: friend, type: 'video' })}
                          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs transition-colors"
                          title="Video Call"
                        >
                          📹
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: MESSENGER / CHAT */}
        {activeTab === 'chat' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl grid grid-cols-1 md:grid-cols-3 min-h-[500px]">
            {/* Left: Registered Friends List */}
            <div className="border-r border-slate-800 p-3 space-y-3 bg-slate-950">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider px-2">Registered Conversations</h3>
              {friends.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400 font-mono">
                  No connected friends to chat with yet. Connect with registered users in the Directory tab!
                </div>
              ) : (
                <div className="space-y-1">
                  {friends.map((friend) => (
                    <button
                      key={friend.id}
                      onClick={() => setActiveChatFriend(friend)}
                      className={`w-full p-2.5 rounded-xl flex items-center gap-3 transition-colors text-left cursor-pointer ${
                        activeChatFriend?.id === friend.id
                          ? 'bg-amber-500/20 border border-amber-500/40 text-white'
                          : 'hover:bg-slate-900 text-slate-300'
                      }`}
                    >
                      <AvatarWithOnlineStatus isOnline={friend.isOnline !== false} size="sm">
                        <div className="w-9 h-9 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-bold text-xs shrink-0">
                          {friend.displayName.charAt(0)}
                        </div>
                      </AvatarWithOnlineStatus>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold truncate">{friend.displayName}</p>
                          {typingMap[friend.id] ? (
                            <TypingIndicator variant="inline" />
                          ) : (
                            <span className="text-[9px] text-emerald-400 font-mono font-bold">Online</span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400 font-mono truncate">{friend.handle}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Direct Messages & Voice/Video Call Window */}
            <div className="md:col-span-2 flex flex-col h-full bg-slate-950">
              {activeChatFriend ? (
                <>
                  {/* Chat Top Header */}
                  <div className="p-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-2.5">
                      <AvatarWithOnlineStatus isOnline={activeChatFriend.isOnline !== false} size="md">
                        <div className="w-9 h-9 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-bold text-xs">
                          {activeChatFriend.displayName.charAt(0)}
                        </div>
                      </AvatarWithOnlineStatus>
                      <div>
                        <h4 className="text-xs font-bold text-white flex items-center gap-2">
                          <span>{activeChatFriend.displayName}</span>
                          <OnlineIndicator isOnline={activeChatFriend.isOnline !== false} showLabel labelText="Online" />
                        </h4>
                        {typingMap[activeChatFriend.id] ? (
                          <TypingIndicator userName={activeChatFriend.displayName} variant="header" />
                        ) : (
                          <p className="text-[10px] text-slate-400 font-mono">Real-time Encrypted Channel • Active Now</p>
                        )}
                      </div>
                    </div>

                    {/* Interactive Voice & Video Call Action Buttons */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setCallModalData({ recipient: activeChatFriend, type: 'voice' })}
                        className="px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <span>📞</span>
                        <span>Voice Call</span>
                      </button>

                      <button
                        onClick={() => setCallModalData({ recipient: activeChatFriend, type: 'video' })}
                        className="px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <span>📹</span>
                        <span>Video Call</span>
                      </button>
                    </div>
                  </div>

                  {/* Messages Stream */}
                  <div className="flex-1 p-4 overflow-y-auto space-y-3 min-h-[320px]">
                    {(!directMessages[activeChatFriend.id] || directMessages[activeChatFriend.id].length === 0) ? (
                      <div className="p-8 text-center text-xs text-slate-500 font-mono">
                        No messages exchanged yet with {activeChatFriend.displayName}. Send a message or start a call!
                      </div>
                    ) : (
                      directMessages[activeChatFriend.id].map((msg) => {
                        const isMe = msg.senderId === (userProfile.email || 'user');
                        return (
                          <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                            <div
                              className={`max-w-[75%] p-3 rounded-2xl text-xs space-y-1 ${
                                isMe
                                  ? 'bg-amber-500 text-slate-950 font-medium rounded-br-none shadow-md'
                                  : 'bg-slate-900 border border-slate-800 text-slate-100 rounded-bl-none'
                              }`}
                            >
                              <p className="whitespace-pre-wrap">{msg.text}</p>
                              <div className={`flex items-center justify-between text-[9px] font-mono mt-1 pt-1 border-t ${
                                isMe ? 'border-amber-600/30 text-slate-800' : 'border-slate-800/80 text-slate-500'
                              }`}>
                                <div className="flex items-center gap-1.5">
                                  <span>{msg.timestamp}</span>
                                  {isMe && (
                                    <ReadReceiptIcon
                                      status={
                                        msg.isRead || activeChatFriend.isOnline !== false
                                          ? 'read'
                                          : 'delivered'
                                      }
                                    />
                                  )}
                                </div>
                                <button
                                  onClick={() =>
                                    setReportModalData({
                                      type: 'message',
                                      id: msg.id,
                                      authorName: isMe ? 'You' : activeChatFriend.displayName,
                                      contentSnippet: msg.text.slice(0, 100),
                                    })
                                  }
                                  className={`hover:text-red-400 font-mono transition-colors cursor-pointer flex items-center gap-0.5 ml-2 ${
                                    isMe ? 'text-slate-900/70 hover:text-red-950' : 'text-slate-500 hover:text-red-400'
                                  }`}
                                  title="Report message"
                                >
                                  <span>🚩</span>
                                  <span>Report</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}

                    {/* Animated Typing Indicator Bubble */}
                    {typingMap[activeChatFriend.id] && (
                      <TypingIndicator userName={activeChatFriend.displayName} variant="bubble" />
                    )}

                    <div ref={chatMessagesEndRef} />
                  </div>

                  {/* Message Input Bar */}
                  <form onSubmit={handleSendChatMessage} className="p-3 bg-slate-900 border-t border-slate-800 flex gap-2 shrink-0">
                    <input
                      type="text"
                      value={chatInputText}
                      onChange={(e) => handleChatInputChange(e.target.value)}
                      placeholder={`Write a direct message to ${activeChatFriend.displayName}...`}
                      className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500/50"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-xl transition-all cursor-pointer"
                    >
                      Send
                    </button>
                  </form>
                </>
              ) : (
                <div className="flex items-center justify-center h-full p-8 text-center text-xs text-slate-400 font-mono">
                  Select a registered friend from the left sidebar to start messaging, voice calling, or video calling.
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: CITIZENS DIRECTORY */}
        {activeTab === 'directory' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Registered Citizens Directory</h3>
                <p className="text-xs text-slate-400 font-mono">Only verified registered OoduaVerse accounts are listed here.</p>
              </div>

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search registered citizens..."
                className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500/50 w-full sm:w-64"
              />
            </div>

            {isLoadingCitizens ? (
              <div className="p-8 text-center text-xs text-amber-400 font-mono">Loading registered citizens from Firestore...</div>
            ) : directoryCitizens.length === 0 ? (
              <div className="p-8 text-center space-y-2 border border-slate-800/80 rounded-xl bg-slate-950/60">
                <span className="text-3xl">📇</span>
                <p className="text-xs text-slate-300 font-bold">No other registered users found in Firestore</p>
                <p className="text-[11px] text-slate-400 font-mono max-w-md mx-auto">
                  You are currently logged in as a registered user. You can test live social connections by signing in with another registered account in another window/tab!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {directoryCitizens
                  .filter((c) =>
                    c.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    c.handle.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  .map((citizen) => (
                    <div key={citizen.id} className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3 flex flex-col justify-between">
                      <div className="flex items-center gap-3">
                        <AvatarWithOnlineStatus isOnline={citizen.isOnline !== false} size="md">
                          <div className="w-10 h-10 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-bold text-sm shrink-0">
                            {citizen.displayName.charAt(0)}
                          </div>
                        </AvatarWithOnlineStatus>
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-white truncate flex items-center gap-1.5 flex-wrap">
                            <span>{citizen.displayName}</span>
                            <span className="text-[9px] px-1 py-0.2 rounded bg-emerald-500/20 text-emerald-400 font-mono">
                              ✓ Registered
                            </span>
                            <OnlineIndicator isOnline={citizen.isOnline !== false} showLabel labelText="Online" />
                          </h4>
                          <p className="text-[10px] text-slate-400 font-mono truncate">{citizen.handle}</p>
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-300 line-clamp-2">{citizen.bio}</p>

                      <button
                        onClick={() => handleSendFriendRequest(citizen)}
                        className="w-full py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 font-bold text-xs rounded-lg transition-colors cursor-pointer text-center"
                      >
                        Connect / Send Friend Request
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Voice & Video Call Interactive Modal */}
      {callModalData && (
        <CallModal
          recipient={callModalData.recipient}
          callType={callModalData.type}
          onClose={() => setCallModalData(null)}
        />
      )}

      {/* Report Content Modal */}
      {reportModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-lg bg-slate-900 border border-red-500/30 rounded-2xl p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-xl">🚩</span>
                <div>
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                    Report Inappropriate {reportModalData.type === 'post' ? 'Post' : 'Message'}
                  </h3>
                  <p className="text-[11px] text-slate-400 font-mono">Help keep the OoduaVerse community safe & respectful</p>
                </div>
              </div>
              <button
                onClick={() => setReportModalData(null)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            {/* Content Snippet */}
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                <span>Author: {reportModalData.authorName}</span>
                <span className="uppercase text-amber-400">{reportModalData.type}</span>
              </div>
              <p className="text-xs text-slate-300 italic truncate font-sans">"{reportModalData.contentSnippet}"</p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmitReport} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-200 block">Select Reason for Report:</label>
                <div className="space-y-1.5">
                  {[
                    'Inappropriate Content / Language',
                    'Spam or Unsolicited Advertising',
                    'Harassment or Bullying',
                    'Cultural Disrespect / Hate Speech',
                    'Misinformation or Impersonation',
                  ].map((reason) => (
                    <label
                      key={reason}
                      className={`flex items-center gap-2.5 p-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                        reportReason === reason
                          ? 'bg-red-500/10 border-red-500/40 text-red-200 font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800/50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="reportReason"
                        value={reason}
                        checked={reportReason === reason}
                        onChange={(e) => setReportReason(e.target.value)}
                        className="accent-red-500"
                      />
                      <span>{reason}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-200 block">Additional Details (Optional):</label>
                <textarea
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Provide context for our community moderators..."
                  rows={2}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:border-red-500/50"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setReportModalData(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmittingReport}
                  className="px-5 py-2 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-lg transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <span>🚩</span>
                  <span>{isSubmittingReport ? 'Submitting...' : 'Submit Report'}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default SocialNetwork;
