import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, User } from 'firebase/auth';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

// Firebase is used solely for Google Sign-In authentication.
// All alliance roster and registration data lives in Hostinger MySQL via /api/*.
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const BOOTSTRAPPED_ADMIN_EMAIL = 'anaufalbaim@gmail.com';

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function getAuthToken(): Promise<string | null> {
  if (!auth.currentUser) return null;
  return auth.currentUser.getIdToken();
}
