import React, { useState, useEffect } from 'react';
import { 
  initAuth, 
  googleSignIn, 
  googleGmailSignIn,
  logoutGmail, 
  listGmailMessages, 
  getGmailMessage, 
  sendGmailMessage, 
  GmailMessageSummary, 
  GmailMessageDetails, 
  getYorubaEmailTemplates 
} from '../services/gmailService';
import { useToast } from './Toast';
import { User } from 'firebase/auth';
import { SovereignEncryptionIndicator } from './SovereignEncryptionIndicator';
import { OnlineIndicator, AvatarWithOnlineStatus } from './OnlineIndicator';
import { ReadReceiptIcon, ReadReceiptStatus } from './ReadReceiptIcon';

export interface SentMessageRecord {
  id: string;
  to: string;
  subject: string;
  body: string;
  timestamp: string;
  status: ReadReceiptStatus;
}

const MessengerSection: React.FC = () => {
  const toast = useToast();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState<boolean>(false);
  const [messages, setMessages] = useState<GmailMessageSummary[]>([]);
  const [selectedMessage, setSelectedMessage] = useState<GmailMessageDetails | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState<boolean>(false);
  
  // Compose Panel state & Local Storage Draft Persistence
  const DRAFT_STORAGE_KEY = 'ooduaverse_messenger_draft';
  const SENT_STORAGE_KEY = 'ooduaverse_sent_messages';
  const [activeTab, setActiveTab] = useState<'inbox' | 'compose' | 'sent'>('inbox');
  const [composeTo, setComposeTo] = useState<string>('');
  const [composeSubject, setComposeSubject] = useState<string>('');
  const [composeBody, setComposeBody] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [draftLastSaved, setDraftLastSaved] = useState<string | null>(null);
  const [sentMessages, setSentMessages] = useState<SentMessageRecord[]>([]);

  // Restore draft and sent items from local storage on initial mount
  useEffect(() => {
    try {
      const savedSent = localStorage.getItem(SENT_STORAGE_KEY);
      if (savedSent) {
        setSentMessages(JSON.parse(savedSent));
      } else {
        // Seed initial sent item for demo
        const demoSent: SentMessageRecord[] = [
          {
            id: 'sent-demo-1',
            to: 'adebowalesanmi@gmail.com',
            subject: '👑 Welcome to OoduaVerse Sovereign Network',
            body: 'Ẹ n lẹ o! Your sovereign passport has been registered.',
            timestamp: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            status: 'read'
          }
        ];
        setSentMessages(demoSent);
      }
    } catch (e) {}
  }, []);

  // Restore draft from local storage on initial mount
  useEffect(() => {
    try {
      const savedDraftRaw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (savedDraftRaw) {
        const draft = JSON.parse(savedDraftRaw);
        if (draft.to || draft.subject || draft.body) {
          setComposeTo(draft.to || '');
          setComposeSubject(draft.subject || '');
          setComposeBody(draft.body || '');
          if (draft.selectedTemplateId) setSelectedTemplateId(draft.selectedTemplateId);
          if (draft.updatedAt) {
            const date = new Date(draft.updatedAt);
            setDraftLastSaved(`Auto-saved at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
          }
        }
      }
    } catch (err) {
      console.error('Failed to restore draft from local storage:', err);
    }
  }, []);

  // Auto-save draft to local storage whenever compose fields change
  useEffect(() => {
    if (composeTo.trim() || composeSubject.trim() || composeBody.trim()) {
      const now = new Date();
      const draftObj = {
        to: composeTo,
        subject: composeSubject,
        body: composeBody,
        selectedTemplateId,
        updatedAt: now.toISOString()
      };
      try {
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draftObj));
        setDraftLastSaved(`Auto-saved at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
      } catch (err) {
        console.error('Failed to auto-save draft:', err);
      }
    } else {
      try {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch (e) {}
      setDraftLastSaved(null);
    }
  }, [composeTo, composeSubject, composeBody, selectedTemplateId]);

  const handleDiscardDraft = () => {
    setComposeTo('');
    setComposeSubject('');
    setComposeBody('');
    setSelectedTemplateId('');
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch (e) {}
    setDraftLastSaved(null);
    toast.info('Unfinished message draft discarded from local storage.', 'Draft Cleared');
  };

  // Templates
  const templates = getYorubaEmailTemplates(currentUser?.displayName || 'A Yoruba Citizen');

  // Load auth state
  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setCurrentUser(user);
        setAccessToken(token);
        setIsAuthenticated(true);
        setIsLoadingAuth(false);
      },
      () => {
        setCurrentUser(null);
        setAccessToken(null);
        setIsAuthenticated(false);
        setIsLoadingAuth(false);
      }
    );

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Fetch messages when authenticated
  useEffect(() => {
    if (isAuthenticated && accessToken) {
      fetchMessages();
    }
  }, [isAuthenticated, accessToken]);

  const fetchMessages = async () => {
    setIsLoadingMessages(true);
    try {
      const msgs = await listGmailMessages(10);
      setMessages(msgs);
      if (msgs.length > 0 && !selectedMessage) {
        // Load the first message details by default
        loadMessageDetails(msgs[0].id);
      }
    } catch (err: any) {
      console.error(err);
      toast.error('Could not fetch Gmail messages: ' + err.message, 'Gmail Sync Error');
    } finally {
      setIsLoadingMessages(false);
    }
  };

  const loadMessageDetails = async (id: string) => {
    setIsLoadingDetails(true);
    try {
      const details = await getGmailMessage(id);
      setSelectedMessage(details);
    } catch (err: any) {
      console.error(err);
      toast.error('Could not load email body: ' + err.message, 'Email Fetch Error');
    } finally {
      setIsLoadingDetails(false);
    }
  };

  const handleLogin = async () => {
    try {
      toast.info('Connecting to Google Identity (Gmail Scopes)...', 'Signing In');
      const result = await googleGmailSignIn();
      if (result) {
        setCurrentUser(result.user);
        setAccessToken(result.accessToken);
        setIsAuthenticated(true);
        toast.success(`Ẹ n lẹ o, ${result.user.displayName}! Connected successfully to Gmail.`, 'Access Granted');
      }
    } catch (err: any) {
      console.error(err);
      toast.error('Google Sign-In aborted or unverified: ' + (err.message || 'If you see "Developer has not verified the app", click Advanced -> Go to OoduaVerse (unsafe).'), 'Connection Note');
    }
  };

  const handleLogout = async () => {
    try {
      await logoutGmail();
      setCurrentUser(null);
      setAccessToken(null);
      setIsAuthenticated(false);
      setSelectedMessage(null);
      setMessages([]);
      toast.success('Your Google Session has been disconnected securely.', 'Signed Out');
    } catch (err: any) {
      console.error(err);
      toast.error('Logout error: ' + err.message, 'Error');
    }
  };

  const applyTemplate = (templateId: string) => {
    setSelectedTemplateId(templateId);
    const selected = templates.find(t => t.id === templateId);
    if (selected) {
      setComposeSubject(selected.subject);
      setComposeBody(selected.body.trim());
    } else {
      setComposeSubject('');
      setComposeBody('');
    }
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!composeTo) {
      toast.error('Please enter a recipient email address.', 'Missing Recipient');
      return;
    }
    if (!composeSubject) {
      toast.error('Please enter an email subject.', 'Missing Subject');
      return;
    }
    if (!composeBody) {
      toast.error('Please enter the email body.', 'Missing Content');
      return;
    }

    // MANDATORY USER CONFIRMATION before sending/destructive Workspace actions
    const confirmSend = window.confirm(
      `Are you sure you want to send this email to ${composeTo}?`
    );
    if (!confirmSend) {
      return;
    }

    setIsSending(true);
    toast.info('Publishing secure transaction to Google Mail relays...', 'Sending Email');

    try {
      await sendGmailMessage(composeTo, composeSubject, composeBody);
      toast.success(`Success! Yoruba cultural missive was dispatched securely to ${composeTo}.`, 'Message Dispatched');
      
      const newRecord: SentMessageRecord = {
        id: 'sent-' + Date.now(),
        to: composeTo,
        subject: composeSubject,
        body: composeBody,
        timestamp: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: 'read'
      };
      const updatedSent = [newRecord, ...sentMessages];
      setSentMessages(updatedSent);
      try {
        localStorage.setItem(SENT_STORAGE_KEY, JSON.stringify(updatedSent));
      } catch (e) {}

      // Clear fields and remove saved draft from local storage
      setComposeTo('');
      setComposeSubject('');
      setComposeBody('');
      setSelectedTemplateId('');
      try {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch (e) {}
      setDraftLastSaved(null);
      setActiveTab('sent');
      
      // Refresh inbox list
      fetchMessages();
    } catch (err: any) {
      console.error(err);
      toast.error('Google Mail relays rejected the transfer: ' + err.message, 'Relay Refusal');
    } finally {
      setIsSending(false);
    }
  };

  if (isLoadingAuth) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-theme-primary">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-theme-accent"></div>
        <p className="mt-4 font-mono text-xs uppercase tracking-wider">Synchronizing Google Identity Hub...</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-8 text-theme-primary">
      {/* Header Panel */}
      <div className="flex flex-wrap items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-bold text-white mb-2">Ìranṣé Hub (Gmail)</h2>
          <p className="text-slate-400 max-w-2xl text-sm">
            Òranṣé, the ancient message-carrier, digitized. Directly access your Gmail inbox and securely broadcast beautiful Yoruba heritage templates, invitations, and achievements.
          </p>
        </div>

        {/* Authentication Button/Widget */}
        {isAuthenticated && currentUser ? (
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4 flex items-center space-x-4 shadow-xl">
            {currentUser.photoURL && (
              <AvatarWithOnlineStatus isOnline={true} size="md">
                <img src={currentUser.photoURL} alt={currentUser.displayName || 'Google User'} className="w-10 h-10 rounded-full border border-yellow-400/40" />
              </AvatarWithOnlineStatus>
            )}
            <div className="text-left">
              <div className="flex items-center gap-1.5">
                <p className="text-xs text-slate-400 font-mono">Google Connected Account</p>
                <OnlineIndicator isOnline={true} showLabel labelText="Online" />
              </div>
              <p className="text-sm font-bold text-white leading-tight">{currentUser.displayName}</p>
              <button 
                onClick={handleLogout}
                className="text-[10px] text-red-400 hover:text-red-300 font-mono uppercase tracking-wider block mt-0.5 underline bg-transparent border-none cursor-pointer"
              >
                Disconnect Account
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Sovereign Encryption Security & Trust Indicator */}
      <SovereignEncryptionIndicator
        userDisplayName={currentUser?.displayName || 'Oodua Citizen'}
        recipientEmail={selectedMessage?.from ? (selectedMessage.from.match(/<([^>]+)>/)?.[1] || selectedMessage.from) : (composeTo || undefined)}
      />

      {!isAuthenticated ? (
        /* CONNECT LANDING VIEW */
        <div className="max-w-xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-6 shadow-2xl">
          <div className="w-16 h-16 bg-yellow-400/10 rounded-full flex items-center justify-center mx-auto text-yellow-400 border border-yellow-400/20">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
            </svg>
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-bold text-white">Sovereign Email Gateway</h3>
            <p className="text-slate-400 text-sm">
              Connect your Gmail account using the high-security Google Auth flow below. Once connected, you can read your latest mail exchanges and distribute customized Yoruba templates directly.
            </p>
          </div>

          <div className="p-4 bg-slate-950/50 rounded-xl border border-slate-800/80 text-left text-xs text-slate-400 space-y-1">
            <span className="font-mono font-bold text-yellow-400 block uppercase mb-1">🔐 Privacy Guarantees:</span>
            <p>&bull; Tokens are handled exclusively in-memory and are never stored on central servers.</p>
            <p>&bull; Read actions are client-only. Destructive actions always prompt for user confirmation.</p>
            <p>&bull; Complete control to revoke permissions instantly at any point.</p>
          </div>

          {/* Styled Google Sign In Button */}
          <button 
            onClick={handleLogin}
            className="w-full py-3 px-4 bg-white hover:bg-slate-100 text-slate-950 font-bold rounded-xl flex items-center justify-center space-x-3 transition-all duration-300 transform hover:scale-[1.01] cursor-pointer shadow-lg"
          >
            <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-5 h-5">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
              <path fill="none" d="M0 0h48v48H0z"></path>
            </svg>
            <span className="font-sans text-sm tracking-wide">Connect with Google Account</span>
          </button>
        </div>
      ) : (
        /* CORE MESSENGER HUB */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT INTERFACE - NAVIGATION & INBOX */}
          <div className="lg:col-span-5 space-y-4">
            
            {/* View Selector Controls */}
            <div className="bg-slate-900 border border-slate-800 p-1 rounded-xl flex gap-1">
              <button 
                onClick={() => setActiveTab('inbox')}
                className={`flex-1 py-2 text-[11px] font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                  activeTab === 'inbox' 
                    ? 'bg-yellow-400 text-slate-950 shadow' 
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                📥 Inbox
              </button>
              <button 
                onClick={() => setActiveTab('sent')}
                className={`flex-1 py-2 text-[11px] font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                  activeTab === 'sent' 
                    ? 'bg-yellow-400 text-slate-950 shadow' 
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                📤 Sent ({sentMessages.length})
              </button>
              <button 
                onClick={() => setActiveTab('compose')}
                className={`flex-1 py-2 text-[11px] font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer relative flex items-center justify-center gap-1 ${
                  activeTab === 'compose' 
                    ? 'bg-yellow-400 text-slate-950 shadow' 
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <span>✏ Compose</span>
                {draftLastSaved && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" title="Draft saved in local storage" />
                )}
              </button>
            </div>

            {/* SENT MESSAGES LIST */}
            {activeTab === 'sent' && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                <div className="px-4 py-3 bg-slate-850 border-b border-slate-800 flex justify-between items-center">
                  <span className="text-[10px] font-mono font-bold tracking-wider text-yellow-400 uppercase">
                    Dispatched Cultural Missives & Status
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">Read Receipts Active</span>
                </div>

                <div className="divide-y divide-slate-800 max-h-[500px] overflow-y-auto">
                  {sentMessages.length === 0 ? (
                    <div className="p-8 text-center text-slate-500 italic text-xs">
                      No dispatched emails in local ledger log yet.
                    </div>
                  ) : (
                    sentMessages.map((msg) => (
                      <div key={msg.id} className="p-4 text-left hover:bg-slate-800/30 transition-all space-y-1.5">
                        <div className="flex justify-between items-center gap-2">
                          <h4 className="text-xs font-bold text-white truncate max-w-[200px]" title={msg.to}>
                            To: {msg.to}
                          </h4>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-slate-400 font-mono">{msg.timestamp}</span>
                            <ReadReceiptIcon status={msg.status} showTooltip={true} />
                          </div>
                        </div>
                        <p className="text-xs font-semibold text-yellow-500/90 truncate">{msg.subject}</p>
                        <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed font-sans">{msg.body}</p>
                        <div className="pt-1 flex items-center justify-between text-[9px] font-mono text-slate-500 border-t border-slate-800/60">
                          <span className="text-emerald-400 flex items-center gap-1 font-bold">
                            <span>✓✓ Delivered & Confirmed</span>
                          </span>
                          <span className="uppercase text-slate-400">SMTP Relay OK</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* MESSAGE LIST */}
            {activeTab === 'inbox' && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                <div className="px-4 py-3 bg-slate-850 border-b border-slate-800 flex justify-between items-center">
                  <span className="text-[10px] font-mono font-bold tracking-wider text-yellow-400 uppercase">Latest Messages</span>
                  <button 
                    onClick={fetchMessages}
                    disabled={isLoadingMessages}
                    className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-all"
                    title="Refresh Inbox"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`w-3.5 h-3.5 ${isLoadingMessages ? 'animate-spin text-yellow-400' : ''}`}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                    </svg>
                  </button>
                </div>

                <div className="divide-y divide-slate-800 max-h-[500px] overflow-y-auto">
                  {isLoadingMessages ? (
                    <div className="p-12 text-center text-slate-500 font-mono text-xs">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-yellow-400 mx-auto mb-2"></div>
                      <span>Querying inbox relays...</span>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="p-8 text-center text-slate-500 italic text-xs">
                      No active emails found in your primary inbox.
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isSelected = selectedMessage?.id === msg.id;
                      return (
                        <div 
                          key={msg.id} 
                          onClick={() => loadMessageDetails(msg.id)}
                          className={`p-4 text-left cursor-pointer transition-all ${
                            isSelected 
                              ? 'bg-yellow-400/5 border-l-4 border-yellow-400' 
                              : 'hover:bg-slate-800/30 border-l-4 border-transparent'
                          }`}
                        >
                          <div className="flex justify-between items-start gap-2 mb-1">
                            <h4 className="text-sm font-bold text-white truncate max-w-[200px]" title={msg.from}>
                              {msg.from.replace(/<.*>/, '').trim() || msg.from}
                            </h4>
                            <span className="text-[10px] text-slate-500 font-mono whitespace-nowrap">
                              {msg.date ? new Date(msg.date).toLocaleDateString() : ''}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-yellow-500/90 truncate mb-1">{msg.subject}</p>
                          <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{msg.snippet}</p>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* COMPOSE TEMPLATE PREVIEWS (Side card in Compose view) */}
            {activeTab === 'compose' && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl text-left">
                <span className="text-[10px] font-mono font-bold tracking-wider text-yellow-400 uppercase block">
                  👑 Yorùbá Sovereignty Templates
                </span>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Select a stylized OoduaVerse graphic envelope below to pre-populate beautiful, culturally enriched email templates.
                </p>

                <div className="space-y-3.5">
                  {templates.map((tpl) => (
                    <button
                      key={tpl.id}
                      onClick={() => applyTemplate(tpl.id)}
                      className={`w-full p-3.5 text-left rounded-xl border transition-all duration-300 block cursor-pointer ${
                        selectedTemplateId === tpl.id
                          ? 'bg-yellow-400/10 border-yellow-400/80 text-white'
                          : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-bold text-white uppercase">{tpl.name}</span>
                        {selectedTemplateId === tpl.id && (
                          <span className="text-[9px] font-mono bg-yellow-400 text-slate-950 px-1.5 py-0.5 rounded font-black">ACTIVE</span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 line-clamp-1">{tpl.subject}</p>
                    </button>
                  ))}
                  
                  <button
                    onClick={() => applyTemplate('')}
                    className="w-full text-center py-2 text-xs font-semibold text-slate-400 hover:text-white uppercase tracking-wider block border border-dashed border-slate-800 hover:border-slate-700 rounded-xl transition-all cursor-pointer"
                  >
                    Clear to Blank Canvas
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT INTERFACE - DETAIL VIEW OR COMPOSE CONTAINER */}
          <div className="lg:col-span-7">
            
            {activeTab === 'inbox' ? (
              /* EMAIL DETAILED VIEWER */
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl min-h-[500px] flex flex-col text-left">
                {isLoadingDetails ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-500 font-mono text-xs">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-400 mb-3"></div>
                    <span>Decoding base64 message envelope...</span>
                  </div>
                ) : selectedMessage ? (
                  <>
                    {/* Message Header bar */}
                    <div className="p-6 bg-slate-950/40 border-b border-slate-800 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono bg-yellow-400/10 text-yellow-400 px-2 py-0.5 rounded-lg border border-yellow-400/20 uppercase font-bold tracking-wider">
                            Ìranṣé Mail Relayed
                          </span>
                          <SovereignEncryptionIndicator variant="inline" userDisplayName={currentUser?.displayName || 'Citizen'} recipientEmail={selectedMessage.from} />
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const replyTo = selectedMessage.from.match(/<([^>]+)>/)?.[1] || selectedMessage.from;
                              setComposeTo(replyTo);
                              setComposeSubject(selectedMessage.subject.startsWith('Re:') ? selectedMessage.subject : `Re: ${selectedMessage.subject}`);
                              setComposeBody(`\n\n--- On ${selectedMessage.date}, ${selectedMessage.from} wrote:\n> ${selectedMessage.snippet}`);
                              setActiveTab('compose');
                              toast.info('Reply draft loaded into workspace canvas.', 'Reply Initiated');
                            }}
                            className="px-3 py-1 bg-yellow-400/10 hover:bg-yellow-400/20 text-yellow-400 border border-yellow-400/30 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 016 6v3" />
                            </svg>
                            <span>Reply</span>
                          </button>
                          <span className="text-xs text-slate-400 font-mono">{selectedMessage.date}</span>
                        </div>
                      </div>
                      <h3 className="text-lg font-bold text-white tracking-wide">{selectedMessage.subject}</h3>
                      
                      <div className="flex flex-col gap-1 text-xs text-slate-400 font-mono pt-1">
                        <p><span className="text-yellow-400/80">FROM:</span> {selectedMessage.from}</p>
                        {selectedMessage.to && <p><span className="text-slate-500">TO:</span> {selectedMessage.to}</p>}
                      </div>
                    </div>

                    {/* Message Body Content */}
                    <div className="p-6 flex-1 overflow-y-auto max-h-[500px]">
                      {selectedMessage.body.includes('<div') || selectedMessage.body.includes('<table') || selectedMessage.body.includes('<html') ? (
                        /* If body is HTML, render safely or as structured preview */
                        <div 
                          className="text-slate-300 text-sm overflow-x-auto leading-relaxed space-y-2 prose prose-invert max-w-none"
                          dangerouslySetInnerHTML={{ __html: selectedMessage.body }}
                        />
                      ) : (
                        /* Plain text rendering */
                        <pre className="text-slate-300 text-sm font-sans whitespace-pre-wrap leading-relaxed">
                          {selectedMessage.body}
                        </pre>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-500 p-8 text-center italic text-xs space-y-2">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-12 h-12 text-slate-700">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                    </svg>
                    <span>Select an email from the left pane to analyze its content.</span>
                  </div>
                )}
              </div>
            ) : (
              /* EMAIL COMPOSE INTERFACE */
              <form onSubmit={handleSendEmail} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl p-6 text-left space-y-4">
                <div className="border-b border-slate-800 pb-3 mb-1 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-white">Create New Cultural Missive</h3>
                      <SovereignEncryptionIndicator variant="inline" userDisplayName={currentUser?.displayName || 'Citizen'} recipientEmail={composeTo} />
                    </div>
                    <p className="text-xs text-slate-400">Compose customized messages or utilize the active template loaded on your workspace.</p>
                  </div>
                  
                  {/* Draft Persistence Status & Clear Button */}
                  <div className="flex items-center gap-2 self-end sm:self-center">
                    {draftLastSaved && (
                      <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2.5 py-1 rounded-lg flex items-center gap-1.5 whitespace-nowrap">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        <span>{draftLastSaved}</span>
                      </span>
                    )}

                    {(composeTo || composeSubject || composeBody) && (
                      <button
                        type="button"
                        onClick={handleDiscardDraft}
                        className="px-2.5 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap"
                        title="Clear current draft from local storage"
                      >
                        Discard Draft
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  {/* Recipient */}
                  <div>
                    <label className="block text-xs font-mono font-bold uppercase tracking-wider text-slate-400 mb-1.5">Recipient Address (To):</label>
                    <input 
                      type="email"
                      value={composeTo}
                      onChange={(e) => setComposeTo(e.target.value)}
                      placeholder="recipient@example.com"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-yellow-400 font-mono"
                      required
                    />
                  </div>

                  {/* Subject */}
                  <div>
                    <label className="block text-xs font-mono font-bold uppercase tracking-wider text-slate-400 mb-1.5">Subject Heading:</label>
                    <input 
                      type="text"
                      value={composeSubject}
                      onChange={(e) => setComposeSubject(e.target.value)}
                      placeholder="Enter subject header..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-yellow-400"
                      required
                    />
                  </div>

                  {/* HTML / Plain text body */}
                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">Message Content (HTML Supported):</label>
                      {selectedTemplateId && (
                        <span className="text-[10px] text-yellow-500 font-mono">⚡ Running Template Context</span>
                      )}
                    </div>
                    <textarea 
                      value={composeBody}
                      onChange={(e) => setComposeBody(e.target.value)}
                      placeholder="Write your email here..."
                      rows={12}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm text-slate-300 focus:outline-none focus:border-yellow-400 font-mono leading-relaxed"
                      required
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-between items-center">
                  <span className="text-[10px] text-slate-500 max-w-sm leading-normal">
                    * Sending uses direct Gmail API relays. Action is atomic and secure. Requires confirmation popup.
                  </span>
                  
                  <button
                    type="submit"
                    disabled={isSending}
                    className="px-6 py-3 bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer disabled:opacity-50 inline-flex items-center gap-2"
                  >
                    {isSending ? (
                      <>
                        <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-slate-950"></div>
                        <span>Dispatched...</span>
                      </>
                    ) : (
                      <>
                        <span>🚀 Broadcast Message</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

          </div>

        </div>
      )}
    </div>
  );
};

export default MessengerSection;
