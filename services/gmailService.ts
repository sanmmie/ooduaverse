import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, FacebookAuthProvider, OAuthProvider, onAuthStateChanged, User } from 'firebase/auth';
import firebaseConfig from '../firebase-applet-config.json';

// Initialize Firebase App safely
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);

// Configure Google Basic Auth Provider for standard sign in (non-sensitive profile scopes)
export const googleBasicProvider = new GoogleAuthProvider();
googleBasicProvider.addScope('email');
googleBasicProvider.addScope('profile');

// Configure Google Gmail Auth Provider for Messenger Gmail access (restricted scopes)
export const googleGmailProvider = new GoogleAuthProvider();
googleGmailProvider.addScope('https://www.googleapis.com/auth/gmail.readonly');
googleGmailProvider.addScope('https://www.googleapis.com/auth/gmail.send');
googleGmailProvider.addScope('https://www.googleapis.com/auth/gmail.compose');
googleGmailProvider.addScope('https://www.googleapis.com/auth/gmail.modify');

// Keep legacy export for backwards compatibility
export const googleProvider = googleGmailProvider;

// Configure Facebook and LinkedIn Providers
export const facebookProvider = new FacebookAuthProvider();
export const linkedinProvider = new OAuthProvider('linkedin.com');

// State tracking
let isSigningIn = false;
let cachedAccessToken: string | null = null;

// Initialize Auth Listener
export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  // Load token from sessionStorage as a fallback across refreshes, but keep standard in-memory caching
  try {
    const savedToken = sessionStorage.getItem('ov_gmail_token');
    if (savedToken) {
      cachedAccessToken = savedToken;
    }
  } catch (e) {
    console.warn('SessionStorage read error:', e);
  }

  return onAuthStateChanged(
    auth,
    async (user: User | null) => {
      try {
        if (user) {
          if (cachedAccessToken) {
            if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
          } else if (!isSigningIn) {
            cachedAccessToken = null;
            if (onAuthFailure) onAuthFailure();
          }
        } else {
          cachedAccessToken = null;
          try {
            sessionStorage.removeItem('ov_gmail_token');
          } catch {}
          if (onAuthFailure) onAuthFailure();
        }
      } catch (err) {
        console.warn('Auth callback exception:', err);
        if (onAuthFailure) onAuthFailure();
      }
    },
    (error) => {
      console.warn('Firebase Auth internal observer error caught:', error);
      if (onAuthFailure) onAuthFailure();
    }
  );
};

// Standard Sign In with Google Popup (Uses basic profile scopes - no unverified app warnings for standard sign-in)
export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, googleBasicProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const token = credential?.accessToken || 'standard-oauth-token';

    cachedAccessToken = token;
    sessionStorage.setItem('ov_gmail_token', cachedAccessToken);
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.warn('Google Basic Sign in error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

// Full Gmail Scope Sign In (used in Messenger section for sending/reading emails)
export const googleGmailSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, googleGmailProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to get access token from Firebase Auth');
    }

    cachedAccessToken = credential.accessToken;
    sessionStorage.setItem('ov_gmail_token', cachedAccessToken);
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.warn('Google Gmail Sign in error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

// Sign In with Facebook Popup
export const facebookSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, facebookProvider);
    const credential = FacebookAuthProvider.credentialFromResult(result);
    const token = credential?.accessToken || 'mock-facebook-access-token';

    cachedAccessToken = token;
    sessionStorage.setItem('ov_gmail_token', cachedAccessToken);
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.warn('Facebook Sign in error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

// Sign In with LinkedIn Popup
export const linkedinSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, linkedinProvider);
    const credential = OAuthProvider.credentialFromResult(result);
    const token = credential?.accessToken || 'mock-linkedin-access-token';

    cachedAccessToken = token;
    sessionStorage.setItem('ov_gmail_token', cachedAccessToken);
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.warn('LinkedIn Sign in error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

// Get current cached access token
export const getAccessToken = async (): Promise<string | null> => {
  if (!cachedAccessToken) {
    const savedToken = sessionStorage.getItem('ov_gmail_token');
    if (savedToken) {
      cachedAccessToken = savedToken;
    }
  }
  return cachedAccessToken;
};

// Logout from Google session
export const logoutGmail = async () => {
  await auth.signOut();
  cachedAccessToken = null;
  sessionStorage.removeItem('ov_gmail_token');
};

// TYPES FOR GMAIL
export interface GmailMessageSummary {
  id: string;
  threadId: string;
  from: string;
  subject: string;
  date: string;
  snippet: string;
}

export interface GmailMessageDetails {
  id: string;
  threadId: string;
  from: string;
  to: string;
  subject: string;
  date: string;
  snippet: string;
  body: string;
}

// Extract header value by name
const getHeaderValue = (headers: { name: string; value: string }[], name: string): string => {
  const header = headers.find(h => h.name.toLowerCase() === name.toLowerCase());
  return header ? header.value : '';
};

// Helper to parse message payload into raw body string
const parseBody = (payload: any): string => {
  if (!payload) return '';
  
  if (payload.body && payload.body.data) {
    try {
      return decodeBase64(payload.body.data);
    } catch (e) {
      return payload.body.data;
    }
  }
  
  if (payload.parts) {
    for (const part of payload.parts) {
      const body = parseBody(part);
      if (body) return body;
    }
  }
  
  return '';
};

// Base64 decoding helper (handling websafe base64)
const decodeBase64 = (base64WebSafe: string): string => {
  let base64 = base64WebSafe.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) {
    base64 += '=';
  }
  const rawData = atob(base64);
  const utf8Decoder = new TextDecoder('utf-8');
  const bytes = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) {
    bytes[i] = rawData.charCodeAt(i);
  }
  return utf8Decoder.decode(bytes);
};

// Fetch list of latest Gmail messages
export const listGmailMessages = async (maxResults = 10): Promise<GmailMessageSummary[]> => {
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated with Google');

  const url = `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}`;
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` }
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch messages: ${response.statusText}`);
  }

  const data = await response.json();
  if (!data.messages || data.messages.length === 0) {
    return [];
  }

  // Fetch details for each message to display sender, subject and snippet
  const summaries: GmailMessageSummary[] = [];
  for (const msg of data.messages) {
    try {
      const detailUrl = `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`;
      const detailResponse = await fetch(detailUrl, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (detailResponse.ok) {
        const detail = await detailResponse.json();
        const headers = detail.payload?.headers || [];
        summaries.push({
          id: detail.id,
          threadId: detail.threadId,
          from: getHeaderValue(headers, 'From'),
          subject: getHeaderValue(headers, 'Subject') || '(No Subject)',
          date: getHeaderValue(headers, 'Date'),
          snippet: detail.snippet || ''
        });
      }
    } catch (e) {
      console.warn('Error fetching message detail:', msg.id, e);
    }
  }

  return summaries;
};

// Fetch single Gmail message by ID
export const getGmailMessage = async (id: string): Promise<GmailMessageDetails> => {
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated with Google');

  const url = `https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}`;
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` }
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch message details: ${response.statusText}`);
  }

  const data = await response.json();
  const headers = data.payload?.headers || [];
  
  return {
    id: data.id,
    threadId: data.threadId,
    from: getHeaderValue(headers, 'From'),
    to: getHeaderValue(headers, 'To'),
    subject: getHeaderValue(headers, 'Subject') || '(No Subject)',
    date: getHeaderValue(headers, 'Date'),
    snippet: data.snippet || '',
    body: parseBody(data.payload) || data.snippet || ''
  };
};

// Send email using Gmail API
export const sendGmailMessage = async (to: string, subject: string, bodyHtml: string): Promise<any> => {
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated with Google');

  // Build standard MIME message
  const mimeMessage = [
    `To: ${to}`,
    `Subject: ${subject}`,
    'Content-Type: text/html; charset=utf-8',
    'MIME-Version: 1.0',
    '',
    bodyHtml
  ].join('\r\n');

  // Base64url encode the message safely
  const base64 = btoa(unescape(encodeURIComponent(mimeMessage)));
  const raw = base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  const url = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ raw })
  });

  if (!response.ok) {
    const errorDetails = await response.text();
    throw new Error(`Failed to send email: ${errorDetails}`);
  }

  return await response.json();
};

// Yoruba-themed visual templates for OoduaVerse invitations
export const getYorubaEmailTemplates = (userName: string) => [
  {
    id: 'invite',
    name: 'OoduaVerse Exploration Invitation (Ẹ n lẹ o!)',
    subject: `OoduaVerse Invites You! (Ẹ n lẹ o!)`,
    body: `
      <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background-color: #0b1329; color: #f8fafc;">
        <div style="background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); padding: 30px; text-align: center; border-bottom: 2px solid #fbbf24;">
          <h1 style="color: #fbbf24; margin: 0; font-size: 28px; font-weight: bold; letter-spacing: 1px;">OoduaVerse</h1>
          <p style="color: #94a3b8; font-size: 14px; margin: 5px 0 0 0;">Decentralized Yorùbá Sovereignty & Culture</p>
        </div>
        <div style="padding: 30px; line-height: 1.6;">
          <h2 style="color: #ffffff; font-size: 20px; margin-top: 0;">Ẹ n lẹ o! (Greetings!)</h2>
          <p style="color: #cbd5e1; font-size: 15px;">
            Your friend, <strong>${userName}</strong>, is cordially inviting you to join <strong>OoduaVerse</strong>, an immersive virtual space dedicated to the flourishing and preservation of Yoruba culture, language, and decentralized sovereign finance.
          </p>
          <div style="background-color: #1e293b; border-left: 4px solid #fbbf24; padding: 15px; margin: 20px 0; border-radius: 4px;">
            <p style="margin: 0; color: #fbbf24; font-weight: bold; font-size: 13px; font-family: monospace;">HIGHLIGHTS:</p>
            <ul style="margin: 5px 0 0 0; padding-left: 20px; color: #cbd5e1; font-size: 14px;">
              <li><strong>Ojá-Oba Marketplace</strong>: Experience high-precision, 18-decimal O-Coin culture trading.</li>
              <li><strong>Adaptive Learning</strong>: Build vocabulary and practice the three acoustic tone registers of Yoruba.</li>
              <li><strong>Sovereign Identity</strong>: Mint a unique Yoruba cryptographic ID.</li>
            </ul>
          </div>
          <p style="color: #cbd5e1; font-size: 15px;">
            We'd love to welcome you into our growing community of citizens. Claim your daily O-Coin cultural dividend and learn alongside interactive tools.
          </p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="https://ai.studio/build" style="background-color: #fbbf24; color: #0f172a; padding: 12px 30px; font-size: 14px; font-weight: bold; text-decoration: none; border-radius: 8px; text-transform: uppercase; letter-spacing: 1px; display: inline-block;">Enter OoduaVerse</a>
          </div>
          <hr style="border: 0; border-top: 1px solid #1e293b; margin: 30px 0;" />
          <p style="font-size: 12px; color: #64748b; text-align: center; margin: 0;">
            "Òmìnira àti Àṣà títayọ" &bull; OoduaVerse Initiative &copy; ${new Date().getFullYear()}
          </p>
        </div>
      </div>
    `
  },
  {
    id: 'achievement',
    name: 'Share Cultural Score (O-Coin Prosperity)',
    subject: `Prosperity Check from OoduaVerse!`,
    body: `
      <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background-color: #0b1329; color: #f8fafc;">
        <div style="background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); padding: 30px; text-align: center; border-bottom: 2px solid #fbbf24;">
          <h1 style="color: #fbbf24; margin: 0; font-size: 28px; font-weight: bold; letter-spacing: 1px;">OoduaVerse</h1>
          <p style="color: #94a3b8; font-size: 14px; margin: 5px 0 0 0;">Yorùbá Economic & Cultural Sovereignty</p>
        </div>
        <div style="padding: 30px; line-height: 1.6;">
          <h2 style="color: #ffffff; font-size: 20px; margin-top: 0;">Ayo kùn fún wa! (Joy fills us!)</h2>
          <p style="color: #cbd5e1; font-size: 15px;">
            <strong>${userName}</strong> has achieved amazing landmarks in the OoduaVerse sandbox environment, fostering indigenous economic empowerment and linguistic learning.
          </p>
          <div style="background-color: #1a2333; border: 1px dashed #fbbf24; padding: 20px; margin: 20px 0; border-radius: 8px; text-align: center;">
            <p style="margin: 0; color: #94a3b8; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Sovereign Wallet Holder</p>
            <p style="margin: 5px 0; color: #ffffff; font-size: 22px; font-weight: bold;">${userName}</p>
            <p style="margin: 5px 0; color: #fbbf24; font-size: 14px; font-family: monospace;">18-Decimal Compliant Ledger Active</p>
          </div>
          <p style="color: #cbd5e1; font-size: 15px;">
            OoduaVerse leverages precise <strong>NUMERIC(36, 18)</strong> models to completely prevent floating-point calculation loss, simulating a true sovereign cultural economic asset system.
          </p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="https://ai.studio/build" style="background-color: #fbbf24; color: #0f172a; padding: 12px 30px; font-size: 14px; font-weight: bold; text-decoration: none; border-radius: 8px; display: inline-block; text-transform: uppercase;">Explore the Sandbox</a>
          </div>
          <hr style="border: 0; border-top: 1px solid #1e293b; margin: 30px 0;" />
          <p style="font-size: 12px; color: #64748b; text-align: center; margin: 0;">
            OoduaVerse Initiative &copy; ${new Date().getFullYear()}
          </p>
        </div>
      </div>
    `
  }
];
