import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { AuthMethod, UserProfile } from '../types';
import { BOOTSTRAPPED_ADMIN_EMAIL, CAMPAIGN_LOGO_URL } from './defaults';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
auth.languageCode = 'ar';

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
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export function toSafeId(raw: string, fallbackPrefix = 'id'): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_\-]/g, '_')
    .slice(0, 100);
  if (cleaned && /^[a-zA-Z0-9_\-]+$/.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function normalizeSaudiPhone(input: string): string {
  const digits = input.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) return digits;
  if (digits.startsWith('00')) return `+${digits.slice(2)}`;
  if (digits.startsWith('05') && digits.length === 10) return `+966${digits.slice(1)}`;
  if (digits.startsWith('5') && digits.length === 9) return `+966${digits}`;
  if (digits.startsWith('966')) return `+${digits}`;
  return digits;
}

export function isUserAdminEmail(user: User | null): boolean {
  if (!user) return false;
  return (
    user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
    user.emailVerified === true
  );
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user) return false;
  if (isUserAdminEmail(user)) return true;
  if (!user.emailVerified) return false;
  const adminPath = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    // Expected when non-admin checks admins doc if rules ever fail; fallback false
    console.debug(`Admin check skipped or non-admin for ${adminPath}`);
    return false;
  }
}

export async function upsertUserProfile(
  user: User,
  authMethod: AuthMethod,
  overrides?: { displayName?: string; phone?: string; notificationsEnabled?: boolean }
): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const existingSnap = await getDoc(ref);
    const cleanName = (
      overrides?.displayName ||
      user.displayName ||
      user.phoneNumber ||
      user.email?.split('@')[0] ||
      'ضيف الحملة'
    ).slice(0, 120);
    const cleanEmail = (user.email || '').slice(0, 150);
    const cleanPhone = (overrides?.phone || user.phoneNumber || '').slice(0, 30);

    if (!existingSnap.exists()) {
      const payload = {
        uid: user.uid,
        displayName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        authMethod,
        role: 'client' as const,
        notificationsEnabled: overrides?.notificationsEnabled ?? false,
        readBroadcastIds: [] as string[],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, payload);
      return { ...payload };
    }

    const prev = existingSnap.data() as UserProfile;
    const nextDisplayName = overrides?.displayName ? cleanName : prev.displayName || cleanName;
    const nextPhone = overrides?.phone ? cleanPhone : prev.phone || cleanPhone;
    const nextEmail = prev.email || cleanEmail;
    const nextNotif =
      typeof overrides?.notificationsEnabled === 'boolean'
        ? overrides.notificationsEnabled
        : Boolean(prev.notificationsEnabled);

    await updateDoc(ref, {
      displayName: nextDisplayName.slice(0, 120),
      email: nextEmail.slice(0, 150),
      phone: nextPhone.slice(0, 30),
      authMethod,
      notificationsEnabled: nextNotif,
      updatedAt: serverTimestamp(),
    });

    return {
      ...prev,
      displayName: nextDisplayName,
      email: nextEmail,
      phone: nextPhone,
      authMethod,
      notificationsEnabled: nextNotif,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function signInWithGoogleClient(): Promise<UserProfile> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return upsertUserProfile(cred.user, 'google');
}

export async function signOutClient(): Promise<void> {
  await signOut(auth);
}

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function requestAppNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!isNotificationSupported()) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function triggerBrowserNotification(title: string, body: string): void {
  if (!isNotificationSupported() || Notification.permission !== 'granted') return;
  try {
    new Notification(title, {
      body,
      icon: CAMPAIGN_LOGO_URL,
      dir: 'rtl',
      lang: 'ar',
    });
  } catch {
    // Some embedded contexts restrict Notification constructor
  }
}

export async function updateUserNotificationPref(uid: string, enabled: boolean): Promise<void> {
  const safeUid = toSafeId(uid, 'user');
  const path = `users/${safeUid}`;
  try {
    await updateDoc(doc(db, 'users', safeUid), {
      notificationsEnabled: enabled,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

