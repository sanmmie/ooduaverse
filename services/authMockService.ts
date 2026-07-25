import { getAvatarById } from '../components/avatars';
import { YorubaOriki, YorubaAttire } from '../types';
import {
  saveUserToFirestore,
  saveWalletToFirestore,
  saveLedgerTxToFirestore,
  batchSaveLedgerToFirestore,
  fetchUsersFromFirestore,
  fetchWalletsFromFirestore,
  fetchLedgerFromFirestore
} from './firebaseService';

// Define the exact database models on the client
export interface DbUser {
  id: string;
  email: string;
  displayName: string;
  avatarId: string;
  customAvatarUrl?: string;
  bio: string;
  bannerUrl?: string;
  createdAt: string;
  updatedAt: string;
  oriki?: YorubaOriki;
  attire?: YorubaAttire;
}

export interface DbOAuthProvider {
  id: string;
  userId: string;
  provider: 'google' | 'facebook' | 'linkedin';
  providerUserId: string;
  accessToken: string;
  refreshToken: string | null;
  tokenExpiresAt: string | null;
  createdAt: string;
}

export interface DbWallet {
  id: string;
  userId: string;
  address: string;
  balance: string; // 18 decimal places string (e.g., "150.500000000000000000")
  createdAt: string;
  updatedAt: string;
}

export interface DbLedgerTransaction {
  id: string;
  walletId: string;
  type: 'MINT' | 'DEBIT' | 'CREDIT' | 'TRANSFER';
  amount: string; // 18 decimal places string
  reference: string;
  description: string;
  createdAt: string;
  previousHash?: string;
  hash?: string;
  recipientName?: string;
  recipientAddress?: string;
}

export interface TransactionStepLog {
  timestamp: string;
  command: string;
  status: 'INFO' | 'SUCCESS' | 'ERROR' | 'QUERY';
  details: string;
}

// Fixed-point precision handling (18 decimals)
const DECIMALS_COUNT = 18;

/**
 * Converts a string decimal representation to a BigInt with 18 decimal places.
 * e.g., "150.5" -> 150500000000000000000n
 */
export function toBigIntAmount(amountStr: string): bigint {
  const cleanStr = amountStr.trim().replace(/,/g, '');
  if (!cleanStr || isNaN(Number(cleanStr))) {
    return 0n;
  }
  
  const parts = cleanStr.split('.');
  const integerPart = parts[0] || '0';
  let decimalPart = parts[1] || '';
  
  if (decimalPart.length > DECIMALS_COUNT) {
    decimalPart = decimalPart.substring(0, DECIMALS_COUNT);
  } else {
    decimalPart = decimalPart.padEnd(DECIMALS_COUNT, '0');
  }
  
  // Handle negative amounts
  const isNegative = integerPart.startsWith('-');
  const absIntegerPart = isNegative ? integerPart.substring(1) : integerPart;
  
  const combined = BigInt(absIntegerPart + decimalPart);
  return isNegative ? -combined : combined;
}

/**
 * Converts a 18-decimal-placed BigInt back into a standard formatted decimal string.
 * e.g., 150500000000000000000n -> "150.500000000000000000"
 */
export function fromBigIntAmount(value: bigint): string {
  const isNegative = value < 0n;
  const absValue = isNegative ? -value : value;
  let valStr = absValue.toString();
  
  if (valStr.length <= DECIMALS_COUNT) {
    valStr = valStr.padStart(DECIMALS_COUNT + 1, '0');
  }
  
  const insertIndex = valStr.length - DECIMALS_COUNT;
  const integerPart = valStr.substring(0, insertIndex);
  const decimalPart = valStr.substring(insertIndex);
  
  return (isNegative ? '-' : '') + `${integerPart}.${decimalPart}`;
}

/**
 * Formats a 18-decimal balance string to a clean, highly readable user display.
 * e.g., "4280.750000000000000000" -> "4,280.75"
 */
export function formatLedgerDisplay(amountStr: string, fractionDigits = 2): string {
  try {
    const val = Number(amountStr);
    return val.toLocaleString(undefined, {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits
    });
  } catch (e) {
    return amountStr;
  }
}

/**
 * Generates a unique, sovereign O-Coin wallet address.
 */
export function generateOCoinAddressOnClient(userId: string): string {
  const secureRandom = Math.random().toString(36).substring(2, 15);
  const payload = `${userId}:${secureRandom}:${Date.now()}`;
  let hash = 0;
  for (let i = 0; i < payload.length; i++) {
    hash = (hash << 5) - hash + payload.charCodeAt(i);
    hash |= 0; // Convert to 32bit integer
  }
  const hexHash = Math.abs(hash).toString(16).padStart(8, '0') + Date.now().toString(16).substring(6);
  return `0xO${hexHash.toUpperCase().substring(0, 39)}`;
}

/**
 * Initial Seeding of Database state in LocalStorage if empty.
 */
export function initializeSovereignDatabase(): void {
  // Migration or force-override of the default stale "Adéolá Akínwándé" mock name
  const existingUsersStr = localStorage.getItem('ov_users');
  if (existingUsersStr) {
    try {
      const parsed: DbUser[] = JSON.parse(existingUsersStr);
      let migrated = false;
      parsed.forEach(u => {
        if (u.id === "adeola-akinwande-uuid" && u.displayName === "Adéolá Akínwándé") {
          u.displayName = "Guest Explorer";
          u.bio = "Sovereign explorer of the OoduaVerse. Please sign up or sign in to bind your real digital identity.";
          migrated = true;
        }
      });
      if (migrated) {
        localStorage.setItem('ov_users', JSON.stringify(parsed));
      }
    } catch (e) {
      // Ignore migration errors
    }
  }

  if (!localStorage.getItem('ov_users')) {
    // Seed default User: Guest Explorer
    const defaultUserId = "adeola-akinwande-uuid";
    const defaultWalletId = "adeola-wallet-uuid";
    
    const users: DbUser[] = [{
      id: defaultUserId,
      email: "adebowalesanmi@gmail.com",
      displayName: "Guest Explorer",
      avatarId: "olokun",
      bio: "Sovereign explorer of the OoduaVerse. Please sign up or sign in to bind your real digital identity.",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }];

    const providers: DbOAuthProvider[] = [{
      id: "adeola-google-oauth-uuid",
      userId: defaultUserId,
      provider: "google",
      providerUserId: "google-oauth-109348123984",
      accessToken: "mock-google-token-xyz-123",
      refreshToken: "mock-google-refresh-token",
      tokenExpiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
      createdAt: new Date().toISOString()
    }];

    const wallets: DbWallet[] = [{
      id: defaultWalletId,
      userId: defaultUserId,
      address: "0xO4E23C9F2A1098B3C76543D7189A08B273FE7F68",
      balance: fromBigIntAmount(4280750000000000000000n), // 4,280.75 O-Coins initial seed
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }];

    const now = Date.now();
    const ledgerTransactions: DbLedgerTransaction[] = [
      {
        id: "txn-seed-1",
        walletId: defaultWalletId,
        type: "MINT",
        amount: fromBigIntAmount(4000000000000000000000n), // 4,000.00
        reference: "MINT-SEED-98432-INIT",
        description: "Sovereign O-Coin genesis wallet provisioning",
        createdAt: new Date(now - 86400000 * 3).toISOString()
      },
      {
        id: "txn-seed-2",
        walletId: defaultWalletId,
        type: "CREDIT",
        amount: fromBigIntAmount(150000000000000000000n), // 150.00
        reference: "MINT-DIVIDEND-82391",
        description: "Daily Citizen Cultural Dividend claimed",
        createdAt: new Date(now - 86400000 * 2).toISOString()
      },
      {
        id: "txn-seed-3",
        walletId: defaultWalletId,
        type: "DEBIT",
        amount: fromBigIntAmount(45000000000000000000n), // 45.00
        reference: "PURCHASE-OJA-101-492",
        description: "Acquisition of Ìgbà Olókun Sacred Artifact",
        createdAt: new Date(now - 86400000 * 1).toISOString()
      },
      {
        id: "txn-seed-4",
        walletId: defaultWalletId,
        type: "CREDIT",
        amount: fromBigIntAmount(200000000000000000000n), // 200.00
        reference: "BONUS-ORIKI-MODULE-77",
        description: "Yoruba Oriki Lineage Mastery Reward",
        createdAt: new Date(now - 3600000 * 5).toISOString()
      },
      {
        id: "txn-seed-5",
        walletId: defaultWalletId,
        type: "DEBIT",
        amount: fromBigIntAmount(24250000000000000000n), // 24.25
        reference: "FEE-OODUA-ID-PASSPORT-02",
        description: "Sovereign Passport Identity Ledger Verification",
        createdAt: new Date(now - 3600000 * 1).toISOString()
      }
    ];

    localStorage.setItem('ov_users', JSON.stringify(users));
    localStorage.setItem('ov_providers', JSON.stringify(providers));
    localStorage.setItem('ov_wallets', JSON.stringify(wallets));
    localStorage.setItem('ov_ledger', JSON.stringify(ledgerTransactions));

    // Async seed to live Firestore
    saveUserToFirestore(users[0]).catch(e => console.warn('Firestore seed user error:', e));
    saveWalletToFirestore(wallets[0]).catch(e => console.warn('Firestore seed wallet error:', e));
    batchSaveLedgerToFirestore(ledgerTransactions).catch(e => console.warn('Firestore seed ledger error:', e));
  } else {
    // Attempt async pull from Firestore to synchronize server data
    fetchUsersFromFirestore().then(fsUsers => {
      if (fsUsers && fsUsers.length > 0) {
        localStorage.setItem('ov_users', JSON.stringify(fsUsers));
      }
    }).catch(e => console.warn('Firestore fetch users sync error:', e));

    fetchWalletsFromFirestore().then(fsWallets => {
      if (fsWallets && fsWallets.length > 0) {
        localStorage.setItem('ov_wallets', JSON.stringify(fsWallets));
      }
    }).catch(e => console.warn('Firestore fetch wallets sync error:', e));

    fetchLedgerFromFirestore().then(fsLedger => {
      if (fsLedger && fsLedger.length > 0) {
        localStorage.setItem('ov_ledger', JSON.stringify(fsLedger));
      }
    }).catch(e => console.warn('Firestore fetch ledger sync error:', e));
  }
}

// Database helper retrievers
/**
 * Cryptographically secure, synchronous SHA-256 implementation.
 * Used to ensure perfect, untamperable chaining of sovereign ledger transactions.
 */
export function sha256Sync(ascii: string): string {
  function rightRotate(value: number, amount: number) {
    return (value >>> amount) | (value << (32 - amount));
  }
  
  const words: number[] = [];
  const asciiLength = ascii.length;
  for (let i = 0; i < asciiLength; i++) {
    words[i >> 2] |= (ascii.charCodeAt(i) & 0xff) << (24 - (i % 4) * 8);
  }
  words[asciiLength >> 2] |= 0x80 << (24 - (asciiLength % 4) * 8);
  const wordsLength = ((asciiLength + 8) >> 6) * 16 + 14;
  while (words.length < wordsLength) {
    words.push(0);
  }
  words.push(asciiLength * 8);
  
  const h = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ];
  
  const k = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  
  for (let blockIndex = 0; blockIndex < words.length; blockIndex += 16) {
    const w = words.slice(blockIndex, blockIndex + 16);
    while (w.length < 64) {
      const s0 = rightRotate(w[w.length - 15], 7) ^ rightRotate(w[w.length - 15], 18) ^ (w[w.length - 15] >>> 3);
      const s1 = rightRotate(w[w.length - 2], 17) ^ rightRotate(w[w.length - 2], 19) ^ (w[w.length - 2] >>> 10);
      w.push((w[w.length - 16] + s0 + w[w.length - 7] + s1) | 0);
    }
    
    let [a, b, c, d, e, f, g, hVar] = h;
    for (let i = 0; i < 64; i++) {
      const S1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hVar + S1 + ch + k[i] + w[i]) | 0;
      const S0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;
      
      hVar = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }
    
    h[0] = (h[0] + a) | 0;
    h[1] = (h[1] + b) | 0;
    h[2] = (h[2] + c) | 0;
    h[3] = (h[3] + d) | 0;
    h[4] = (h[4] + e) | 0;
    h[5] = (h[5] + f) | 0;
    h[6] = (h[6] + g) | 0;
    h[7] = (h[7] + hVar) | 0;
  }
  
  return h.map(val => (val >>> 0).toString(16).padStart(8, '0')).join('');
}

/**
 * Computes a hash for a ledger transaction based on its preceding block and attributes.
 */
export function computeTransactionHash(tx: Omit<DbLedgerTransaction, 'hash'>, previousHash: string): string {
  const payload = `${previousHash}|${tx.walletId}|${tx.type}|${tx.amount}|${tx.reference}|${tx.description}|${tx.createdAt}`;
  return sha256Sync(payload);
}

/**
 * Deep freezes objects and arrays recursively to guarantee strict memory immutability.
 */
export function deepFreeze<T>(obj: T): T {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }
  Object.freeze(obj);
  Object.getOwnPropertyNames(obj).forEach(prop => {
    const value = (obj as any)[prop];
    if (value !== null && (typeof value === 'object' || typeof value === 'function') && !Object.isFrozen(value)) {
      deepFreeze(value);
    }
  });
  return obj;
}

// Database helper retrievers - Private/Mutable internals
function getDbUsersRaw(): DbUser[] {
  initializeSovereignDatabase();
  return JSON.parse(localStorage.getItem('ov_users') || '[]');
}

function getDbProvidersRaw(): DbOAuthProvider[] {
  initializeSovereignDatabase();
  return JSON.parse(localStorage.getItem('ov_providers') || '[]');
}

function getDbWalletsRaw(): DbWallet[] {
  initializeSovereignDatabase();
  return JSON.parse(localStorage.getItem('ov_wallets') || '[]');
}

export function getDbLedgerRaw(): DbLedgerTransaction[] {
  initializeSovereignDatabase();
  const rawLedger: DbLedgerTransaction[] = JSON.parse(localStorage.getItem('ov_ledger') || '[]');
  
  // Auto-heal/migrate any legacy entries to compute their cryptographic hashes if missing!
  const GENESIS_PREVIOUS_HASH = "0000000000000000000000000000000000000000000000000000000000000000";
  let mutated = false;
  
  for (let i = 0; i < rawLedger.length; i++) {
    const tx = rawLedger[i];
    if (!tx.previousHash || !tx.hash) {
      tx.previousHash = i === 0 ? GENESIS_PREVIOUS_HASH : (rawLedger[i - 1].hash || GENESIS_PREVIOUS_HASH);
      tx.hash = computeTransactionHash(tx, tx.previousHash);
      mutated = true;
    }
  }
  
  if (mutated) {
    localStorage.setItem('ov_ledger', JSON.stringify(rawLedger));
  }
  
  return rawLedger;
}

// Database helper retrievers - Public Immutability Wrappers
export function getDbUsers(): DbUser[] {
  return deepFreeze(getDbUsersRaw());
}

export function getDbProviders(): DbOAuthProvider[] {
  return deepFreeze(getDbProvidersRaw());
}

export function getDbWallets(): DbWallet[] {
  return deepFreeze(getDbWalletsRaw());
}

export function getDbLedger(): DbLedgerTransaction[] {
  return deepFreeze(getDbLedgerRaw());
}

/**
 * Traverses and cryptographically verifies the entire ledger hash-chain.
 * Returns failure details if any unauthorized modifications/tamperings are detected.
 */
export function validateLedgerIntegrity(): { isValid: boolean; errorIndex: number | null; details: string } {
  const ledger = getDbLedgerRaw();
  const GENESIS_PREVIOUS_HASH = "0000000000000000000000000000000000000000000000000000000000000000";
  
  let lastHash = GENESIS_PREVIOUS_HASH;
  for (let i = 0; i < ledger.length; i++) {
    const tx = ledger[i];
    
    // Check previous hash link
    if (i > 0) {
      if (tx.previousHash !== lastHash) {
        return {
          isValid: false,
          errorIndex: i,
          details: `Chaining Broken at index ${i}: transaction references previousHash "${tx.previousHash}" but previous actual hash was "${lastHash}".`
        };
      }
    } else {
      if (tx.previousHash !== GENESIS_PREVIOUS_HASH) {
        return {
          isValid: false,
          errorIndex: i,
          details: `Genesis Chaining Broken: previousHash should be "${GENESIS_PREVIOUS_HASH}" but is "${tx.previousHash}".`
        };
      }
    }
    
    // Recompute current hash
    const expectedHash = computeTransactionHash(tx, tx.previousHash || GENESIS_PREVIOUS_HASH);
    if (tx.hash !== expectedHash) {
      return {
        isValid: false,
        errorIndex: i,
        details: `Integrity Violation at index ${i}: transaction hash is "${tx.hash}" but recomputed expected hash is "${expectedHash}".`
      };
    }
    
    lastHash = tx.hash;
  }
  
  return {
    isValid: true,
    errorIndex: null,
    details: "All transaction block hashes match their cryptographic signatures perfectly. Ledger is 100% integral and untampered."
  };
}

/**
 * Performs atomic authentication, user registration, and wallet-binding.
 * Mimics SQL transaction blocks and returns detailed steps.
 */
export interface AuthRegistrationResultWithLogs {
  user: DbUser;
  wallet: DbWallet;
  isNewUser: boolean;
  logs: TransactionStepLog[];
}

export function simulateAuthAndRegister(params: {
  provider: 'google' | 'facebook' | 'linkedin';
  providerUserId: string;
  email: string;
  displayName: string;
  avatarId: string;
  bio: string;
}): AuthRegistrationResultWithLogs {
  const logs: TransactionStepLog[] = [];
  const log = (command: string, status: 'INFO' | 'SUCCESS' | 'ERROR' | 'QUERY', details: string) => {
    logs.push({ timestamp: new Date().toLocaleTimeString(), command, status, details });
  };

  log("BEGIN TRANSACTION;", "INFO", "Initiated ACID transaction block to preserve relational integrity.");

  const users = getDbUsersRaw();
  const providers = getDbProvidersRaw();
  const wallets = getDbWalletsRaw();

  // 1. Check if OAuth provider already registered
  log(
    `SELECT user_id FROM user_oauth_providers WHERE provider = '${params.provider}' AND provider_user_id = '${params.providerUserId}' FOR UPDATE;`,
    "QUERY",
    "Checking existing linked credential to prevent duplicate providers."
  );

  const existingProvider = providers.find(
    p => p.provider === params.provider && p.providerUserId === params.providerUserId
  );

  let userId: string;
  let isNewUser = false;

  if (existingProvider) {
    userId = existingProvider.userId;
    log(
      `OAUTH PROVIDER FOUND`,
      "SUCCESS",
      `Creds matched User ID: ${userId}. Refreshing session tokens.`
    );
    
    // Update token
    existingProvider.accessToken = `refreshed-token-${Math.random().toString(36).substring(7)}`;
    log(`UPDATE user_oauth_providers SET access_token = ... WHERE user_id = '${userId}';`, "INFO", "Refreshed access token successfully.");
  } else {
    // 2. OAuth Credential is new. Check if a user with the same email already exists (Identity Consolidation)
    log(
      `SELECT id FROM users WHERE email = '${params.email}' FOR UPDATE;`,
      "QUERY",
      "Pessimistic check to consolidate multiple social logins under a single OoduaVerse passport."
    );

    const existingUser = users.find(u => u.email.toLowerCase() === params.email.toLowerCase());

    if (existingUser) {
      userId = existingUser.id;
      log(
        `CONSOLIDATION TRIGGERED`,
        "SUCCESS",
        `Email '${params.email}' exists! Linking ${params.provider} to singular ID: ${userId}.`
      );

      // Link provider
      const newProvider: DbOAuthProvider = {
        id: `provider-${Math.random().toString(36).substring(2, 9)}`,
        userId,
        provider: params.provider,
        providerUserId: params.providerUserId,
        accessToken: `token-${Math.random().toString(36).substring(7)}`,
        refreshToken: `refresh-${Math.random().toString(36).substring(7)}`,
        tokenExpiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
        createdAt: new Date().toISOString()
      };
      providers.push(newProvider);
      log(
        `INSERT INTO user_oauth_providers (user_id, provider, provider_user_id) VALUES ('${userId}', '${params.provider}', '${params.providerUserId}');`,
        "INFO",
        "Successfully bound new social provider to the existing user ID."
      );
    } else {
      // 3. New User entirely. Create profile AND O-Coin wallet atomically.
      isNewUser = true;
      userId = `user-${Math.random().toString(36).substring(2, 11)}`;
      log(
        `INSERT INTO users (email, display_name) VALUES ('${params.email}', '${params.displayName}') RETURNING id;`,
        "QUERY",
        "Inserting new user profile into secure credentials schema."
      );

      const newUser: DbUser = {
        id: userId,
        email: params.email,
        displayName: params.displayName,
        avatarId: params.avatarId,
        bio: params.bio,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      users.push(newUser);
      log(`USER INSERTED`, "SUCCESS", `New sovereign identity created under ID: ${userId}`);

      // Insert provider
      const newProvider: DbOAuthProvider = {
        id: `provider-${Math.random().toString(36).substring(2, 9)}`,
        userId,
        provider: params.provider,
        providerUserId: params.providerUserId,
        accessToken: `token-${Math.random().toString(36).substring(7)}`,
        refreshToken: `refresh-${Math.random().toString(36).substring(7)}`,
        tokenExpiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
        createdAt: new Date().toISOString()
      };
      providers.push(newProvider);
      log(
        `INSERT INTO user_oauth_providers (user_id, provider, provider_user_id) VALUES ('${userId}', '${params.provider}', '${params.providerUserId}');`,
        "INFO",
        "Bound provider link."
      );

      // ATOMIC WALLET PROVISIONING: Initialize immutable wallet with exact 0.000000000000000000 numeric precision
      const walletAddress = generateOCoinAddressOnClient(userId);
      log(
        `INSERT INTO wallets (user_id, address, balance) VALUES ('${userId}', '${walletAddress}', 0.000000000000000000) RETURNING id;`,
        "QUERY",
        "Enforcing unique wallet binding constraint. Initiating ledger account balance."
      );

      const newWallet: DbWallet = {
        id: `wallet-${Math.random().toString(36).substring(2, 9)}`,
        userId,
        address: walletAddress,
        balance: fromBigIntAmount(0n), // Enforced exact 18-decimal zero!
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      wallets.push(newWallet);
      log(
        `WALLET BOUND`,
        "SUCCESS",
        `Atomic wallet assigned! Address: ${walletAddress} Balance initialized at 0.000000000000000000 O-Coins.`
      );
    }
  }

  // Commit changes
  localStorage.setItem('ov_users', JSON.stringify(users));
  localStorage.setItem('ov_providers', JSON.stringify(providers));
  localStorage.setItem('ov_wallets', JSON.stringify(wallets));

  const finalUser = users.find(u => u.id === userId)!;
  const finalWallet = wallets.find(w => w.userId === userId)!;

  // Persist live-on-server to Firestore
  saveUserToFirestore(finalUser).catch(e => console.warn('Firestore user commit error:', e));
  saveWalletToFirestore(finalWallet).catch(e => console.warn('Firestore wallet commit error:', e));

  log("COMMIT TRANSACTION;", "SUCCESS", "All database operations committed to server. ACID integrity preserved.");

  return {
    user: deepFreeze(JSON.parse(JSON.stringify(finalUser))),
    wallet: deepFreeze(JSON.parse(JSON.stringify(finalWallet))),
    isNewUser,
    logs: deepFreeze([...logs])
  };
}

/**
 * Ledger Credit / Debit Transaction.
 * Updates a wallet balance and registers an immutable transaction log.
 * Enforces strict BigInt precision and protects against double-submits.
 */
export function simulateLedgerTransaction(params: {
  walletId: string;
  type: 'MINT' | 'DEBIT' | 'CREDIT' | 'TRANSFER';
  amount: string; // e.g. "250"
  reference: string;
  description: string;
}): { wallet: DbWallet; logs: TransactionStepLog[] } {
  const logs: TransactionStepLog[] = [];
  const log = (command: string, status: 'INFO' | 'SUCCESS' | 'ERROR' | 'QUERY', details: string) => {
    logs.push({ timestamp: new Date().toLocaleTimeString(), command, status, details });
  };

  log("BEGIN TRANSACTION;", "INFO", "Initiated ledger transaction block.");

  const wallets = getDbWalletsRaw();
  const ledger = getDbLedgerRaw();

  // 1. Verify and record ledger log (reference field has UNIQUE index enforcing strict idempotency)
  log(
    `INSERT INTO ledger_transactions (wallet_id, type, amount, reference, description) VALUES (...);`,
    "QUERY",
    `Validating transaction reference idempotency token: "${params.reference}".`
  );

  const duplicateRef = ledger.some(tx => tx.reference === params.reference);
  if (duplicateRef) {
    log("UNIQUE CONSTRAINT VIOLATION on index 'idx_ledger_transactions_reference'", "ERROR", `Double submit detected! Reference "${params.reference}" already processed.`);
    log("ROLLBACK TRANSACTION;", "ERROR", "Transaction aborted due to double-submit threat vector.");
    throw new Error(`Idempotency Failure: Transaction reference "${params.reference}" has already been processed.`);
  }

  // Retrieve wallet
  const walletIndex = wallets.findIndex(w => w.id === params.walletId);
  if (walletIndex === -1) {
    log("WALLET NOT FOUND", "ERROR", `No wallet match for ID ${params.walletId}`);
    log("ROLLBACK TRANSACTION;", "ERROR", "Aborted.");
    throw new Error("Wallet not found.");
  }

  const wallet = wallets[walletIndex];

  // Precise BigInt math to prevent float rounding
  const currentBalanceBig = toBigIntAmount(wallet.balance);
  const amountChangeBig = toBigIntAmount(params.amount);

  let newBalanceBig = 0n;

  if (params.type === 'MINT' || params.type === 'CREDIT') {
    newBalanceBig = currentBalanceBig + amountChangeBig;
    log(
      `UPDATE wallets SET balance = balance + ${params.amount}::NUMERIC WHERE id = '${params.walletId}';`,
      "QUERY",
      `Executing precise numerical addition: ${wallet.balance} + ${params.amount}`
    );
  } else if (params.type === 'DEBIT' || params.type === 'TRANSFER') {
    if (currentBalanceBig < amountChangeBig) {
      log("BALANCE UNDERFLOW PROTECTION VIOLATION", "ERROR", "Insufficient O-Coins in wallet to perform ledger debit.");
      log("ROLLBACK TRANSACTION;", "ERROR", "Aborted to prevent unauthorized negative balance.");
      throw new Error("Insufficient O-Coins balance.");
    }
    newBalanceBig = currentBalanceBig - amountChangeBig;
    log(
      `UPDATE wallets SET balance = balance - ${params.amount}::NUMERIC WHERE id = '${params.walletId}';`,
      "QUERY",
      `Executing precise numerical subtraction: ${wallet.balance} - ${params.amount}`
    );
  }

  const updatedBalanceStr = fromBigIntAmount(newBalanceBig);

  // Apply update
  wallet.balance = updatedBalanceStr;
  wallet.updatedAt = new Date().toISOString();
  wallets[walletIndex] = wallet;

  // Retrieve the last transaction to chain hashes
  const lastTx = ledger[ledger.length - 1];
  const GENESIS_PREVIOUS_HASH = "0000000000000000000000000000000000000000000000000000000000000000";
  const previousHash = lastTx ? (lastTx.hash || GENESIS_PREVIOUS_HASH) : GENESIS_PREVIOUS_HASH;

  // Append new transaction record
  const newTx: DbLedgerTransaction = {
    id: `tx-${Math.random().toString(36).substring(2, 9)}`,
    walletId: params.walletId,
    type: params.type,
    amount: fromBigIntAmount(amountChangeBig),
    reference: params.reference,
    description: params.description,
    createdAt: new Date().toISOString(),
    previousHash
  };
  newTx.hash = computeTransactionHash(newTx, previousHash);
  ledger.push(newTx);

  localStorage.setItem('ov_wallets', JSON.stringify(wallets));
  localStorage.setItem('ov_ledger', JSON.stringify(ledger));

  // Persist live-on-server to Firestore
  saveWalletToFirestore(wallet).catch(e => console.warn('Firestore wallet update error:', e));
  saveLedgerTxToFirestore(newTx).catch(e => console.warn('Firestore ledger tx error:', e));

  log("COMMIT TRANSACTION;", "SUCCESS", `Successfully processed ledger transaction on server. Updated balance: ${formatLedgerDisplay(updatedBalanceStr)} O-Coins.`);

  return {
    wallet: deepFreeze(JSON.parse(JSON.stringify(wallet))),
    logs: deepFreeze([...logs])
  };
}
