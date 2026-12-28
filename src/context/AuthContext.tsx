import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  signInWithGoogle,
  signOutUser,
} from '../firebase';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  authError: string | null;
  signIn: () => Promise<void>;
  logOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    // Prevent restricted mobile/in-app browsers (Safari ITP, Discord/WhatsApp WebViews)
    // from stalling the app indefinitely if Auth persistence hangs.
    const fallbackTimer = window.setTimeout(() => {
      if (active) setAuthReady(true);
    }, 4000);

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      window.clearTimeout(fallbackTimer);
      setUser(nextUser);
      setAuthError(null);

      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      if (nextUser.emailVerified && nextUser.email === BOOTSTRAPPED_ADMIN_EMAIL) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }

      try {
        const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
        if (!active) return;
        setIsAdmin(adminSnap.exists());
      } catch {
        if (!active) return;
        setIsAdmin(false);
      } finally {
        if (active) setAuthReady(true);
      }
    });

    return () => {
      active = false;
      window.clearTimeout(fallbackTimer);
      unsubscribe();
    };
  }, []);

  const signIn = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    }
  };

  const logOut = async () => {
    setAuthError(null);
    await signOutUser();
  };

  return (
    <AuthContext.Provider value={{ user, authReady, isAdmin, authError, signIn, logOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
