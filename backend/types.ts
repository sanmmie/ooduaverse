export interface User {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserOAuthProvider {
  id: string;
  userId: string;
  provider: 'google' | 'facebook' | 'linkedin';
  providerUserId: string;
  accessToken: string;
  refreshToken: string | null;
  tokenExpiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Wallet {
  id: string;
  userId: string;
  address: string;
  balance: string; // Encoded as string to avoid floating point issues during network transit
  createdAt: Date;
  updatedAt: Date;
}

export interface LedgerTransaction {
  id: string;
  walletId: string;
  type: 'MINT' | 'DEBIT' | 'CREDIT' | 'TRANSFER';
  amount: string; // Encoded as string for precise arithmetic handling
  reference: string;
  description: string | null;
  createdAt: Date;
}

export interface SocialProfile {
  provider: 'google' | 'facebook' | 'linkedin';
  providerUserId: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  accessToken: string;
  refreshToken?: string;
  tokenExpiresInSeconds?: number;
}

export interface AuthRegistrationResult {
  user: User;
  wallet: Wallet;
  isNewUser: boolean;
}
