import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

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
    tenantId?: string | null;
    providerInfo?: { providerId?: string | null; email?: string | null }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const u = auth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid,
      email: u?.email,
      emailVerified: u?.emailVerified,
      isAnonymous: u?.isAnonymous,
      tenantId: u?.tenantId,
      providerInfo:
        u?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function getStandaloneUrl(): string {
  const u = new URL(window.location.href);
  if (u.hostname === '127.0.0.1') {
    u.hostname = 'localhost';
  }
  return u.toString();
}

export function isEmbeddedPreview(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export interface SignInResult {
  user: User | null;
  needsExternalBrowser?: boolean;
  errorCode?: string;
}

const PENDING_PROFILE_KEY = 'kc27_pending_profile';

export function savePendingProfile(profile: { name?: string; org?: string }): void {
  try {
    sessionStorage.setItem(PENDING_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
}

export function consumePendingProfile(): { name?: string; org?: string } | null {
  try {
    const raw = sessionStorage.getItem(PENDING_PROFILE_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(PENDING_PROFILE_KEY);
    const parsed = JSON.parse(raw) as { name?: unknown; org?: unknown };
    return {
      name: typeof parsed.name === 'string' ? parsed.name.trim() : undefined,
      org: typeof parsed.org === 'string' ? parsed.org.trim() : undefined,
    };
  } catch {
    return null;
  }
}

function extractAuthCode(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    return String((err as { code?: unknown }).code);
  }
  return 'unknown';
}

export function formatAuthError(code: string | undefined, lang: 'tr' | 'en'): string {
  const tr = lang === 'tr';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return tr
        ? 'E-posta adresi veya şifre hatalı. Kontrol edip tekrar deneyin.'
        : 'Invalid email or password. Please check and try again.';
    case 'auth/email-already-in-use':
      return tr
        ? 'Bu e-posta adresiyle zaten bir hesap mevcut. E-posta Girişi sekmesini kullanın.'
        : 'An account already exists with this email. Please use Email Sign In.';
    case 'auth/weak-password':
      return tr
        ? 'Şifre en az 6 karakter olmalıdır.'
        : 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return tr
        ? 'Lütfen geçerli bir e-posta adresi girin.'
        : 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return tr
        ? 'Çok fazla deneme yapıldı. Lütfen biraz bekleyip tekrar deneyin.'
        : 'Too many attempts. Please wait a moment and try again.';
    case 'auth/operation-not-allowed':
      return tr
        ? 'Bu giriş yöntemi şu anda kullanılamıyor. Lütfen başka bir yöntem seçin.'
        : 'This sign-in method is currently unavailable. Please choose another method.';
    case 'auth/popup-blocked':
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return tr
        ? 'Giriş penceresi kapatıldı veya engellendi. Tekrar deneyin veya E-posta / Misafir girişini kullanın.'
        : 'Sign-in window was closed or blocked. Retry or use Email / Guest sign-in.';
    default:
      return tr
        ? 'Giriş yapılırken bir sorun oluştu. Lütfen tekrar deneyin.'
        : 'Unable to sign in right now. Please try again.';
  }
}

export async function signInWithGoogle(): Promise<SignInResult> {
  if (window.location.hostname === '127.0.0.1') {
    window.location.replace(getStandaloneUrl());
    return { user: null };
  }

  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(auth, provider);
    return { user: cred.user };
  } catch (err: unknown) {
    const code = extractAuthCode(err);
    const fallbackCodes = [
      'auth/popup-blocked',
      'auth/popup-closed-by-user',
      'auth/cancelled-popup-request',
      'auth/unauthorized-domain',
    ];
    return {
      user: null,
      needsExternalBrowser: fallbackCodes.includes(code) || isEmbeddedPreview(),
      errorCode: code,
    };
  }
}

export async function signInWithEmail(email: string, password: string): Promise<SignInResult> {
  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    return { user: cred.user };
  } catch (err: unknown) {
    return { user: null, errorCode: extractAuthCode(err) };
  }
}

export async function registerWithEmail(params: {
  name: string;
  org?: string;
  email: string;
  password: string;
}): Promise<SignInResult> {
  const cleanName = params.name.trim().slice(0, 120);
  const cleanOrg = (params.org || '').trim().slice(0, 160);
  savePendingProfile({ name: cleanName, org: cleanOrg || undefined });
  try {
    const cred = await createUserWithEmailAndPassword(auth, params.email.trim(), params.password);
    if (cleanName) {
      await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
    }
    sendEmailVerification(cred.user).catch(() => {});
    return { user: cred.user };
  } catch (err: unknown) {
    consumePendingProfile();
    return { user: null, errorCode: extractAuthCode(err) };
  }
}

export async function resetPasswordForEmail(
  email: string
): Promise<{ ok: boolean; errorCode?: string }> {
  try {
    await sendPasswordResetEmail(auth, email.trim());
    return { ok: true };
  } catch (err: unknown) {
    return { ok: false, errorCode: extractAuthCode(err) };
  }
}

export async function signInAsGuest(params: {
  name: string;
  org?: string;
}): Promise<SignInResult> {
  const cleanName = params.name.trim().slice(0, 120);
  const cleanOrg = (params.org || '').trim().slice(0, 160);
  savePendingProfile({ name: cleanName, org: cleanOrg || undefined });
  try {
    const cred = await signInAnonymously(auth);
    if (cleanName) {
      await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
    }
    return { user: cred.user };
  } catch (err: unknown) {
    consumePendingProfile();
    return { user: null, errorCode: extractAuthCode(err) };
  }
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}
