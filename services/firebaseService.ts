import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getStorage, ref, uploadString, getDownloadURL } from 'firebase/storage';
import {
  initializeFirestore,
  getFirestore,
  setLogLevel,
  doc,
  getDoc,
  collection,
  getDocs,
  setDoc,
  writeBatch
} from 'firebase/firestore';

// Set Firestore log level to silent to prevent noisy connection warnings in iframe sandboxes
try {
  setLogLevel('silent');
} catch {
  // ignore
}
import firebaseConfig from '../firebase-applet-config.json';
import { DbUser, DbWallet, DbLedgerTransaction } from './authMockService';
import { DiscussionPost } from '../components/CommunityDiscussion';
import { PriceAlert } from '../components/PriceAlertModal';
import { OjaVendorStall, CityStateOjaOba } from '../types';

// Initialize Firebase App safely
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Firestore with long-polling auto-detection to handle sandbox/offline networks gracefully
let firestoreDb;
try {
  firestoreDb = initializeFirestore(app, {
    experimentalForceLongPolling: true,
    experimentalAutoDetectLongPolling: true,
  }, firebaseConfig.firestoreDatabaseId);
} catch {
  firestoreDb = getFirestore(app, firebaseConfig.firestoreDatabaseId);
}

export const db = firestoreDb;
export const auth = getAuth(app);
export const storage = getStorage(app);

export async function uploadAvatarPhoto(userId: string, dataUrl: string): Promise<string> {
  try {
    const filename = `avatars/${userId}_${Date.now()}.jpg`;
    const storageRef = ref(storage, filename);
    await uploadString(storageRef, dataUrl, 'data_url');
    const downloadUrl = await getDownloadURL(storageRef);
    console.log("Uploaded avatar to Firebase Storage:", downloadUrl);
    return downloadUrl;
  } catch (error) {
    console.warn("Firebase Storage upload fallback (using data URL directly):", error);
    return dataUrl;
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Connection check on boot
export async function testFirestoreConnection(): Promise<boolean> {
  try {
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Firestore connection timeout')), 3000)
    );
    await Promise.race([
      getDoc(doc(db, 'test', 'connection')),
      timeoutPromise
    ]);
    console.log("Connected to Firestore live database successfully.");
    return true;
  } catch (error) {
    console.warn("Firestore client is operating in fallback/cached mode:", error instanceof Error ? error.message : error);
    return false;
  }
}

// ----------------- USERS LIVE FIRESTORE PERSISTENCE -----------------

export async function fetchUsersFromFirestore(): Promise<DbUser[] | null> {
  try {
    const snapshot = await getDocs(collection(db, 'users'));
    if (snapshot.empty) return null;
    const users: DbUser[] = [];
    snapshot.forEach((docSnap) => {
      users.push(docSnap.data() as DbUser);
    });
    return users;
  } catch (error) {
    console.warn("Could not fetch users from Firestore, using local fallback:", error);
    return null;
  }
}

export async function saveUserToFirestore(user: DbUser): Promise<void> {
  try {
    await setDoc(doc(db, 'users', user.id), user, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.id}`);
  }
}

// ----------------- WALLETS LIVE FIRESTORE PERSISTENCE -----------------

export async function fetchWalletsFromFirestore(): Promise<DbWallet[] | null> {
  try {
    const snapshot = await getDocs(collection(db, 'wallets'));
    if (snapshot.empty) return null;
    const wallets: DbWallet[] = [];
    snapshot.forEach((docSnap) => {
      wallets.push(docSnap.data() as DbWallet);
    });
    return wallets;
  } catch (error) {
    console.warn("Could not fetch wallets from Firestore:", error);
    return null;
  }
}

export async function saveWalletToFirestore(wallet: DbWallet): Promise<void> {
  try {
    await setDoc(doc(db, 'wallets', wallet.id), wallet, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `wallets/${wallet.id}`);
  }
}

// ----------------- LEDGER TRANSACTIONS LIVE FIRESTORE PERSISTENCE -----------------

export async function fetchLedgerFromFirestore(): Promise<DbLedgerTransaction[] | null> {
  try {
    const snapshot = await getDocs(collection(db, 'ledger'));
    if (snapshot.empty) return null;
    const transactions: DbLedgerTransaction[] = [];
    snapshot.forEach((docSnap) => {
      transactions.push(docSnap.data() as DbLedgerTransaction);
    });
    return transactions;
  } catch (error) {
    console.warn("Could not fetch ledger from Firestore:", error);
    return null;
  }
}

export async function saveLedgerTxToFirestore(tx: DbLedgerTransaction): Promise<void> {
  try {
    await setDoc(doc(db, 'ledger', tx.id), tx, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `ledger/${tx.id}`);
  }
}

export async function batchSaveLedgerToFirestore(transactions: DbLedgerTransaction[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    transactions.forEach((tx) => {
      const ref = doc(db, 'ledger', tx.id);
      batch.set(ref, tx, { merge: true });
    });
    await batch.commit();
  } catch (error) {
    console.warn("Batch save ledger error:", error);
  }
}

// ----------------- COMMUNITY DISCUSSIONS LIVE FIRESTORE PERSISTENCE -----------------

export async function fetchDiscussionsFromFirestore(): Promise<DiscussionPost[] | null> {
  try {
    const snapshot = await getDocs(collection(db, 'discussions'));
    if (snapshot.empty) return null;
    const posts: DiscussionPost[] = [];
    snapshot.forEach((docSnap) => {
      posts.push(docSnap.data() as DiscussionPost);
    });
    return posts;
  } catch (error) {
    console.warn("Could not fetch discussions from Firestore:", error);
    return null;
  }
}

export async function saveDiscussionPostToFirestore(post: DiscussionPost): Promise<void> {
  try {
    await setDoc(doc(db, 'discussions', post.id), post, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `discussions/${post.id}`);
  }
}

// ----------------- PRICE ALERTS LIVE FIRESTORE PERSISTENCE -----------------

export async function fetchPriceAlertsFromFirestore(): Promise<PriceAlert[] | null> {
  try {
    const snapshot = await getDocs(collection(db, 'price_alerts'));
    if (snapshot.empty) return null;
    const alerts: PriceAlert[] = [];
    snapshot.forEach((docSnap) => {
      alerts.push(docSnap.data() as PriceAlert);
    });
    return alerts;
  } catch (error) {
    console.warn("Could not fetch price alerts from Firestore:", error);
    return null;
  }
}

export async function savePriceAlertToFirestore(alert: PriceAlert): Promise<void> {
  try {
    await setDoc(doc(db, 'price_alerts', alert.id), alert, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `price_alerts/${alert.id}`);
  }
}

// ----------------- OJA-OBA CITY-STATE VENDORS LIVE FIRESTORE PERSISTENCE -----------------

export async function fetchOjaVendorsFromFirestore(): Promise<OjaVendorStall[] | null> {
  try {
    const snapshot = await getDocs(collection(db, 'oja_vendors'));
    if (snapshot.empty) return null;
    const vendors: OjaVendorStall[] = [];
    snapshot.forEach((docSnap) => {
      vendors.push(docSnap.data() as OjaVendorStall);
    });
    return vendors;
  } catch (error) {
    console.warn("Could not fetch Oja-Oba vendors from Firestore:", error);
    return null;
  }
}

export async function saveOjaVendorToFirestore(vendor: OjaVendorStall): Promise<void> {
  try {
    await setDoc(doc(db, 'oja_vendors', vendor.id), vendor, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `oja_vendors/${vendor.id}`);
  }
}

export async function deleteOjaVendorFromFirestore(vendorId: string): Promise<void> {
  try {
    const { deleteDoc } = await import('firebase/firestore');
    await deleteDoc(doc(db, 'oja_vendors', vendorId));
  } catch (error) {
    console.warn("Could not delete vendor from Firestore:", error);
  }
}

// ----------------- CURATED CITY-STATES FIRESTORE PERSISTENCE -----------------

export async function fetchCityStatesFromFirestore(): Promise<CityStateOjaOba[] | null> {
  try {
    const snapshot = await getDocs(collection(db, 'city_states'));
    if (snapshot.empty) return null;
    const markets: CityStateOjaOba[] = [];
    snapshot.forEach((docSnap) => {
      markets.push(docSnap.data() as CityStateOjaOba);
    });
    return markets;
  } catch (error) {
    console.warn("Could not fetch city-states from Firestore:", error);
    return null;
  }
}

export async function saveCityStateToFirestore(cityState: CityStateOjaOba): Promise<void> {
  try {
    await setDoc(doc(db, 'city_states', cityState.id), cityState, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `city_states/${cityState.id}`);
  }
}

// Initialize server connection on module execution safely
testFirestoreConnection().catch(() => {});
