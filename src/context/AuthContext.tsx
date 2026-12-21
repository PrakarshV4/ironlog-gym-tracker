import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../lib/firebase';
import type { AuthUser } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isCloudMode: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const LOCAL_ACCOUNTS_KEY = 'ironlog:local_accounts';
const LOCAL_SESSION_KEY = 'ironlog:local_session';

interface LocalAccount {
  uid: string;
  email: string;
  passwordHash: string;
}

async function hashPassword(password: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(password);
    const buffer = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return password;
}

function readLocalAccounts(): LocalAccount[] {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_ACCOUNTS_KEY) || '[]') as LocalAccount[];
  } catch {
    return [];
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      return onAuthStateChanged(auth, (fbUser) => {
        if (fbUser && fbUser.email) {
          setUser({ uid: fbUser.uid, email: fbUser.email, mode: 'firebase' });
        } else {
          setUser(null);
        }
        setLoading(false);
      });
    }

    // Local mode fallback
    try {
      const saved = localStorage.getItem(LOCAL_SESSION_KEY);
      if (saved) {
        setUser(JSON.parse(saved) as AuthUser);
      }
    } catch {
      // ignore
    }
    setLoading(false);
  }, []);

  const signIn = async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      throw new Error('Please enter both email and password.');
    }

    if (isFirebaseConfigured && auth) {
      await signInWithEmailAndPassword(auth, cleanEmail, password);
      return;
    }

    const accounts = readLocalAccounts();
    const account = accounts.find((a) => a.email === cleanEmail);
    if (!account) {
      throw new Error('No local account found with that email. Create one below.');
    }
    const passwordHash = await hashPassword(password);
    if (account.passwordHash !== passwordHash) {
      throw new Error('Incorrect password.');
    }
    const localUser: AuthUser = { uid: account.uid, email: account.email, mode: 'local' };
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(localUser));
    setUser(localUser);
  };

  const signUp = async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      throw new Error('Please enter a valid email address.');
    }
    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }

    if (isFirebaseConfigured && auth) {
      await createUserWithEmailAndPassword(auth, cleanEmail, password);
      return;
    }

    const accounts = readLocalAccounts();
    if (accounts.some((a) => a.email === cleanEmail)) {
      throw new Error('An account with this email already exists. Try signing in.');
    }
    const passwordHash = await hashPassword(password);
    const uid = `local-${Date.now()}`;
    accounts.push({ uid, email: cleanEmail, passwordHash });
    localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));

    const localUser: AuthUser = { uid, email: cleanEmail, mode: 'local' };
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(localUser));
    setUser(localUser);
  };

  const signOut = async () => {
    if (isFirebaseConfigured && auth) {
      await firebaseSignOut(auth);
      return;
    }
    localStorage.removeItem(LOCAL_SESSION_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isCloudMode: isFirebaseConfigured,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
