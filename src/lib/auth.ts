import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  deleteUser,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { THEME_STORAGE_KEY } from './themes';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

export const SCOPES = [
  'https://www.googleapis.com/auth/forms.body',
  'https://www.googleapis.com/auth/forms.responses.readonly',
  'https://www.googleapis.com/auth/drive.file',
] as const;

const createGoogleProvider = (): GoogleAuthProvider => {
  const googleProvider = new GoogleAuthProvider();
  for (const scope of SCOPES) {
    googleProvider.addScope(scope);
  }
  // Always let the user choose/re-open the Google account picker smoothly
  googleProvider.setCustomParameters({
    prompt: 'select_account',
  });
  return googleProvider;
};

// Keep Google OAuth access token strictly in memory (never localStorage or sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export const getGooglePopupErrorMessage = (err: unknown): string => {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/popup-blocked':
      return 'المتصفح منع فتح نافذة تسجيل الدخول المنبثقة. اسمح بالنوافذ المنبثقة ثم اضغط "إعادة فتح نافذة Google".';
    case 'auth/popup-closed-by-user':
      return 'تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية. يمكنك إعادة فتحها في أي وقت.';
    case 'auth/cancelled-popup-request':
      return 'تم إلغاء الطلب السابق لأن هناك نافذة أخرى فُتحت. اضغط لإعادة المحاولة.';
    case 'auth/unauthorized-domain':
      return 'هذا النطاق غير مضاف في قائمة النطاقات المسموح بها في إعدادات تسجيل الدخول.';
    case 'auth/network-request-failed':
      return 'تعذر الاتصال بخدمة Google بسبب الشبكة. تحقق من الإنترنت وحاول مجدداً.';
    default:
      if (err instanceof Error && err.message) {
        return err.message;
      }
      return 'تعذر إتمام تسجيل الدخول بحساب Google. اضغط لإعادة فتح النافذة والمحاولة مجدداً.';
  }
};

export const initAuth = (
  onAuthSuccess?: (user: User, token: string | null) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (!isSigningIn && onAuthSuccess) {
        onAuthSuccess(user, cachedAccessToken);
      }
    } else {
      cachedAccessToken = null;
      if (!isSigningIn && onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string | null }> => {
  try {
    isSigningIn = true;
    const provider = createGoogleProvider();
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (credential?.accessToken) {
      cachedAccessToken = credential.accessToken;
    }
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = (): string | null => cachedAccessToken;

export const getIdToken = async (forceRefresh = false): Promise<string | null> => {
  if (!auth.currentUser) return null;
  return auth.currentUser.getIdToken(forceRefresh);
};

// Authenticated fetch helper attaching verified Firebase ID token (and optional Google access token)
export const authFetch = async (
  url: string,
  options: RequestInit & { includeGoogleToken?: boolean; googleTokenOverride?: string } = {}
): Promise<Response> => {
  const { includeGoogleToken, googleTokenOverride, headers, ...rest } = options;
  const idToken = await getIdToken();
  const nextHeaders = new Headers(headers);

  if (idToken) {
    nextHeaders.set('Authorization', `Bearer ${idToken}`);
  }
  if (includeGoogleToken) {
    const gToken = googleTokenOverride || cachedAccessToken;
    if (gToken) {
      nextHeaders.set('X-Google-Access-Token', gToken);
    }
  }

  return fetch(url, { ...rest, headers: nextHeaders });
};

export const clearAccessToken = () => {
  cachedAccessToken = null;
};

export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

export const deleteCurrentAccount = async (): Promise<void> => {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('لا توجد جلسة مستخدم نشطة.');
  }

  // Delete server-side reports and cached entries first
  const res = await authFetch('/api/account/data', { method: 'DELETE' });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data?.error || 'تعذر حذف البيانات من الخادم.');
  }

  // Clear local app preferences/data
  try {
    localStorage.removeItem('easy-fault-theme');
    localStorage.removeItem(THEME_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }

  // Permanently delete the Firebase Auth account
  try {
    await deleteUser(currentUser);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/requires-recent-login') {
      throw new Error(
        'تم حذف بياناتك من التطبيق والخادم، ولحذف حساب الدخول نهائياً يرجى تسجيل الخروج ثم الدخول مجدداً وتكرار الحذف فوراً.'
      );
    }
    throw new Error('تم حذف بيانات التطبيق، لكن تعذر حذف حساب الدخول حالياً. حاول مجدداً بعد إعادة الدخول.');
  } finally {
    cachedAccessToken = null;
  }
};
