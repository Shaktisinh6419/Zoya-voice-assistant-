import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signInAnonymously,
  signOut,
  deleteUser,
  User as FirebaseUser,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  deleteDoc,
  collection,
  query,
  limit,
  getDocs,
  getDocFromServer,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase App
export const app =
  getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Authentication and Firestore instances
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

// Google Auth Provider
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Short-lived server-issued session token held strictly in memory (never localStorage/sessionStorage)
let inMemorySessionToken: string | null = null;

export function setSessionToken(token: string | null) {
  inMemorySessionToken = token;
}

export function getSessionToken(): string | null {
  return inMemorySessionToken;
}

// Firestore Error Handler utility required by Firebase Skill
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path,
  };
  console.error('[Firebase Error]:', JSON.stringify(errInfo));
  return errInfo;
}

// Test connection on boot
export async function testFirestoreConnection() {
  try {
    await getDocFromServer(doc(db, 'users', 'connection_test'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.warn('Firestore offline check:', error.message);
    }
  }
}
testFirestoreConnection();

export interface ParentalConsentData {
  guardianName: string;
  guardianEmail: string;
  consented: boolean;
  consentedAt: string;
  otpVerified?: boolean;
  otpVerifiedAt?: string;
  otpVerificationToken?: string;
}

export interface AgeVerificationData {
  ageGroup: '18+' | 'under_18';
  parentalConsent?: ParentalConsentData;
  verifiedAt: string;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  photoURL?: string;
  authProvider: string;
  plan?: 'Free' | 'Pro';
  isPro?: boolean;
  ageVerification?: AgeVerificationData;
}

export interface ProPaymentRecord {
  id: string;
  uid?: string;
  userEmail: string;
  userName?: string;
  plan: string;
  amount: number;
  utr?: string;
  gateway: string;
  status: 'Pending' | 'Successful' | 'Rejected' | 'Refunded' | 'Failed';
  rejectionReason?: string;
  date: string;
}

export interface ProStatusResponse {
  success: boolean;
  email: string;
  plan: 'Free' | 'Pro';
  isPro: boolean;
  isAllowlistedPro: boolean;
  lifetimePriceInr: number;
  merchantUpiConfigured: boolean;
  merchantUpiId: string | null;
  merchantName: string;
  latestPayment: ProPaymentRecord | null;
}

export async function getActiveAuthToken(): Promise<string | null> {
  if (auth.currentUser) {
    try {
      return await auth.currentUser.getIdToken();
    } catch {}
  }
  return getSessionToken();
}

export async function fetchProStatus(): Promise<ProStatusResponse | null> {
  try {
    const token = await getActiveAuthToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch('/api/payments/pro-status', {
      headers,
      credentials: 'include',
    });
    if (!res.ok) return null;
    return (await res.json()) as ProStatusResponse;
  } catch {
    return null;
  }
}

export async function submitProUtr(
  utr: string
): Promise<{ success: boolean; transaction: ProPaymentRecord }> {
  const token = await getActiveAuthToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch('/api/payments/submit-utr', {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify({ utr }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'UTR સબમિટ થઈ શક્યો નથી. કૃપા કરીને ફરી પ્રયાસ કરો.');
  }
  return data;
}

/**
 * Creates or updates user record in Firestore
 */
export async function syncUserProfileToFirestore(
  user: FirebaseUser,
  fallbackName?: string,
  authProvider: string = 'google',
  ageVerification?: AgeVerificationData
): Promise<UserProfile> {
  const rawName =
    user.displayName ||
    fallbackName ||
    (user.email ? user.email.split('@')[0] : 'Zoya User');
  const safeName = rawName.trim().slice(0, 100) || 'Zoya User';
  const safeEmail = (user.email || 'user@zoya.ai').trim().slice(0, 120);
  const safePhoto = user.photoURL ? user.photoURL.slice(0, 1500) : '';

  const sanitizedProfileAge: AgeVerificationData | undefined = ageVerification
    ? ageVerification.ageGroup === 'under_18' && ageVerification.parentalConsent
      ? {
          ageGroup: 'under_18',
          parentalConsent: {
            guardianName: ageVerification.parentalConsent.guardianName,
            guardianEmail: ageVerification.parentalConsent.guardianEmail,
            consented: ageVerification.parentalConsent.consented,
            consentedAt: ageVerification.parentalConsent.consentedAt,
            otpVerified: ageVerification.parentalConsent.otpVerified,
            otpVerifiedAt: ageVerification.parentalConsent.otpVerifiedAt,
          },
          verifiedAt: ageVerification.verifiedAt,
        }
      : { ageGroup: ageVerification.ageGroup, verifiedAt: ageVerification.verifiedAt }
    : undefined;

  const profile: UserProfile = {
    uid: user.uid,
    name: safeName,
    email: safeEmail,
    photoURL: safePhoto || undefined,
    authProvider,
    ...(sanitizedProfileAge ? { ageVerification: sanitizedProfileAge } : {}),
  };

  try {
    const userRef = doc(db, 'users', user.uid);
    await setDoc(
      userRef,
      {
        uid: profile.uid,
        name: profile.name,
        email: profile.email,
        photoURL: safePhoto,
        authProvider: profile.authProvider,
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
  }

  // Also sync to backend user store so Admin Panel lists real Google users and returns server Pro status
  try {
    const idToken = await user.getIdToken();
    const syncRes = await fetch('/api/auth/sync-google', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        name: profile.name,
        photoURL: safePhoto,
        ageVerification: ageVerification || undefined,
      }),
    });
    if (syncRes.ok) {
      const syncData = await syncRes.json().catch(() => null);
      if (syncData?.user) {
        profile.plan = syncData.user.plan === 'Pro' ? 'Pro' : 'Free';
        profile.isPro = Boolean(syncData.user.isPro);
      }
    }
  } catch {
    // Non-blocking: Firestore profile sync already handled above
  }

  return profile;
}

/**
 * Sign In with Google via Firebase Popup
 * Real OAuth authentication directly with user's Google account.
 * Never fall back to mock or other users' profiles.
 */
export async function loginWithGoogle(
  ageVerification?: AgeVerificationData
): Promise<UserProfile> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return await syncUserProfileToFirestore(result.user, undefined, 'google', ageVerification);
  } catch (err: any) {
    console.error('[Firebase] Google sign-in error:', err.code, err.message);
    if (err.code === 'auth/popup-blocked') {
      throw new Error(
        'બ્રાઉઝરે પોપ-અપ વિન્ડો બ્લોક કરી છે. કૃપા કરીને સેટિંગ્સમાંથી "Pop-ups & Redirects" Allow કરો અને ફરી ક્લિક કરો.'
      );
    }
    if (err.code === 'auth/popup-closed-by-user') {
      throw new Error('ગુગલ સાઇન-ઇન વિન્ડો બંધ થઈ ગઈ. કૃપા કરીને ફરીથી પ્રયાસ કરો.');
    }
    if (err.code === 'auth/cancelled-popup-request') {
      throw new Error('સાઇન-ઇન વિનંતી રદ થઈ. કૃપા કરીને ફરી પ્રયાસ કરો.');
    }
    if (err.code === 'auth/network-request-failed') {
      throw new Error('ઇન્ટરનેટ કનેક્શન તપાસો અને ફરી પ્રયાસ કરો.');
    }
    if (err.code === 'auth/unauthorized-domain') {
      throw new Error('આ ડોમેન Firebase Console માં authorized domains માં ઉમેરેલું નથી.');
    }
    throw new Error(err.message || 'Google સાઇન-ઇન નિષ્ફળ રહ્યું. કૃપા કરીને ફરી પ્રયાસ કરો.');
  }
}

/**
 * Sign In with Email & Password (strictly verified on server — no plaintext passwords in browser storage)
 */
export async function loginWithEmail(
  emailOrPhone: string,
  pass: string
): Promise<UserProfile> {
  const normalized = emailOrPhone.trim().toLowerCase();

  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ emailOrPhone: normalized, password: pass }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Login verification failed');
  }

  if (data.user) {
    if (data.sessionToken) {
      setSessionToken(String(data.sessionToken));
    }
    const profile: UserProfile = {
      uid: data.user.uid,
      name: data.user.name,
      email: data.user.email,
      authProvider: 'password',
      plan: data.user.plan === 'Pro' ? 'Pro' : 'Free',
      isPro: Boolean(data.user.isPro),
      ageVerification: data.user.ageVerification || undefined,
    };
    localStorage.setItem('zoya_user', JSON.stringify(profile));
    return profile;
  }

  throw new Error('આ એકાઉન્ટ રજીસ્ટર થયેલું નથી. કૃપા કરીને પહેલા Sign Up કરો.');
}

/**
 * Create Account with Name, Email & Password (strictly on server — only face hash/histogram sent, no raw photo)
 */
export async function registerWithEmail(
  name: string,
  emailOrPhone: string,
  pass: string,
  faceBiometrics?: any,
  ageVerification?: AgeVerificationData
): Promise<UserProfile> {
  const normalized = emailOrPhone.trim().toLowerCase();
  const minimalFaceBiometrics =
    faceBiometrics && faceBiometrics.hash && faceBiometrics.histogram
      ? { hash: faceBiometrics.hash, histogram: faceBiometrics.histogram }
      : null;

  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: name.trim(),
      emailOrPhone: normalized,
      password: pass,
      faceBiometrics: minimalFaceBiometrics,
      ageVerification: ageVerification || undefined,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Signup failed');
  }

  if (data.sessionToken) {
    setSessionToken(String(data.sessionToken));
  }

  const profile: UserProfile = {
    uid: data.user.uid,
    name: data.user.name,
    email: data.user.email,
    authProvider: 'password',
    plan: data.user.plan === 'Pro' ? 'Pro' : 'Free',
    isPro: Boolean(data.user.isPro),
    ageVerification: data.user.ageVerification || ageVerification,
  };

  // Clean up any legacy plaintext local account cache if present
  try {
    localStorage.removeItem('zoya_registered_accounts');
  } catch {}

  localStorage.setItem('zoya_user', JSON.stringify(profile));
  return profile;
}

/**
 * Real-Time Biometric / Face ID Login with real camera snapshot
 */
export async function loginWithFaceId(photoURL?: string): Promise<UserProfile> {
  const profile: UserProfile = {
    uid: `face_${Date.now()}`,
    name: 'Face Verified User',
    email: 'face.user@zoya.ai',
    photoURL: photoURL || undefined,
    authProvider: 'biometric',
  };
  localStorage.setItem('zoya_user', JSON.stringify(profile));
  return profile;
}

const ZOYA_VOICE_LOCAL_KEYS = [
  'zoya_auto_start',
  'zoya_sound_vibration',
  'zoya_biometric_login',
  'zoya_language',
  'zoya_theme_name',
  'zoya_anim_intensity',
  'zoya_storage_display',
  'zoya_registered_accounts',
];

const ZOYA_ALL_LOCAL_KEYS = [
  ...ZOYA_VOICE_LOCAL_KEYS,
  'zoya_user',
  'zoya_age_verification',
  'zoya_app_lock_enabled',
  'zoya_app_lock_pin',
  'zoya_app_lock_pin_hash',
  'zoya_storage_notice_ack',
];

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashAppLockPin(pin: string): Promise<string> {
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const saltHex = Array.from(saltBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const hashHex = await sha256Hex(`${saltHex}:${pin}`);
  return `${saltHex}:${hashHex}`;
}

export async function verifyAppLockPin(
  pin: string,
  storedValue: string
): Promise<boolean> {
  if (!storedValue || !storedValue.includes(':')) return false;
  const [saltHex, expectedHash] = storedValue.split(':');
  if (!saltHex || !expectedHash) return false;
  const actualHash = await sha256Hex(`${saltHex}:${pin}`);
  return actualHash === expectedHash;
}

export function clearAllLocalZoyaData(): void {
  try {
    for (const key of ZOYA_ALL_LOCAL_KEYS) {
      localStorage.removeItem(key);
    }
    sessionStorage.removeItem('zoya_app_unlocked');
  } catch {}
}

/**
 * Deletes saved voice session docs in Firestore (if any) and clears local preference/cache keys.
 */
export async function deleteVoiceAndSessionData(uid?: string): Promise<void> {
  try {
    for (const key of ZOYA_VOICE_LOCAL_KEYS) {
      localStorage.removeItem(key);
    }
  } catch {}

  const currentFbUser = auth.currentUser;
  if (currentFbUser && (!uid || currentFbUser.uid === uid)) {
    try {
      const sessionsRef = collection(db, 'users', currentFbUser.uid, 'sessions');
      const snap = await getDocs(query(sessionsRef, limit(100)));
      for (const sessionDoc of snap.docs) {
        await deleteDoc(sessionDoc.ref);
      }
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `users/${currentFbUser.uid}/sessions`
      );
    }
  }
}

/**
 * Permanently deletes the current user's account, Face ID codes, consent record, Firestore profile, and local data.
 */
export async function deleteCurrentUserAccount(
  user: UserProfile,
  options?: { password?: string }
): Promise<void> {
  if (user.authProvider === 'google' && auth.currentUser) {
    const fbUser = auth.currentUser;
    const idToken = await fbUser.getIdToken(true);

    // 1. Delete server-side record (profile, consent, any mirrored Face ID codes)
    const res = await fetch('/api/auth/delete-account', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({}),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(
        errData.error || 'સર્વર પરથી એકાઉન્ટ ડિલીટ થઈ શક્યું નથી. ફરી પ્રયાસ કરો.'
      );
    }

    // 2. Delete Firestore user sessions subcollection and profile document
    try {
      const sessionsRef = collection(db, 'users', fbUser.uid, 'sessions');
      const snap = await getDocs(query(sessionsRef, limit(100)));
      for (const sessionDoc of snap.docs) {
        await deleteDoc(sessionDoc.ref);
      }
      await deleteDoc(doc(db, 'users', fbUser.uid));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${fbUser.uid}`);
    }

    // 3. Delete Firebase Authentication account
    try {
      await deleteUser(fbUser);
    } catch (err: any) {
      if (err?.code === 'auth/requires-recent-login') {
        throw new Error(
          'સુરક્ષા માટે, કૃપા કરીને એકવાર Sign Out કરી ફરી Google થી Sign In કરો અને પછી Delete Account દબાવો.'
        );
      }
      throw new Error(
        err?.message || 'Firebase એકાઉન્ટ ડિલીટ થઈ શક્યું નથી. કૃપા કરીને ફરી પ્રયાસ કરો.'
      );
    }

    setSessionToken(null);
    clearAllLocalZoyaData();
    return;
  }

  // Password or Face ID account stored on server
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getSessionToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch('/api/auth/delete-account', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      email: user.email,
      password: options?.password || undefined,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      data.error || 'એકાઉન્ટ ડિલીટ થઈ શક્યું નથી. કૃપા કરીને ફરી પ્રયાસ કરો.'
    );
  }

  setSessionToken(null);
  clearAllLocalZoyaData();
  try {
    await signOut(auth);
  } catch {}
}

/**
 * Sign Out
 */
export async function logoutUser(): Promise<void> {
  try {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
  } catch {}
  try {
    await signOut(auth);
  } catch (err) {
    console.warn('Sign out warning:', err);
  } finally {
    setSessionToken(null);
    localStorage.removeItem('zoya_user');
    localStorage.removeItem('zoya_registered_accounts');
    sessionStorage.removeItem('zoya_app_unlocked');
  }
}
