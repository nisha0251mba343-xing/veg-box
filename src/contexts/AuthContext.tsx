import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { OWNER_EMAIL, type UserProfile } from '../types';

interface ServerSessionInfo {
  uid: string;
  email: string;
  emailVerified: boolean;
  isOwnerEmail: boolean;
  isAdmin: boolean;
  bootstrapLocked: boolean;
}

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  sessionInfo: ServerSessionInfo | null;
  loading: boolean;
  isAdmin: boolean;
  isOwnerEmail: boolean;
  registerCustomer: (name: string, email: string, password: string, phone?: string) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<{ user: User; isAdmin: boolean; isOwnerEmail: boolean }>;
  logout: () => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  sendResetPassword: (email: string) => Promise<void>;
  refreshSession: () => Promise<ServerSessionInfo | null>;
  activateOwnerAdmin: () => Promise<{ activated: boolean; message: string }>;
  getIdToken: () => Promise<string>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function formatAuthError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('auth/operation-not-allowed') || msg.includes('PASSWORD_LOGIN_DISABLED')) {
    return 'Email/Password sign-in is not enabled yet in Firebase Console. Enable Email/Password under Authentication → Sign-in method, or use Google Sign-In.';
  }
  if (msg.includes('auth/unauthorized-domain')) {
    return `This domain (${window.location.hostname}) must be added to Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (msg.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) {
    return 'Incorrect email or password. Please try again or reset your password.';
  }
  if (msg.includes('auth/user-not-found')) {
    return 'No account found with that email address.';
  }
  if (msg.includes('auth/weak-password')) {
    return 'Password should be at least 6 characters long.';
  }
  if (msg.includes('auth/account-exists-with-different-credential')) {
    return 'An account already exists with this email using a different sign-in method. Please sign in with your original method.';
  }
  if (msg.includes('auth/network-request-failed')) {
    return 'Network error while connecting to Google/Firebase. Please check your internet connection and try again.';
  }
  if (msg.includes('auth/popup-blocked')) {
    return 'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
  }
  if (msg.includes('auth/cancelled-popup-request')) {
    return 'A Google sign-in window is already open. Please complete or close it and try again.';
  }
  if (msg.includes('auth/popup-closed-by-user')) {
    return 'Google sign-in was closed before completing.';
  }
  return msg.replace(/^Firebase:\s*/i, '');
}

const inFlightProfileSync = new Map<string, Promise<UserProfile>>();

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [sessionInfo, setSessionInfo] = useState<ServerSessionInfo | null>(null);
  const [adminDocExists, setAdminDocExists] = useState(false);
  const [, setSessionVersion] = useState(0);
  const [loading, setLoading] = useState(true);

  const ensureUserProfile = useCallback(
    async (user: User, fallbackName?: string, fallbackPhone?: string): Promise<UserProfile> => {
      const existingPromise = inFlightProfileSync.get(user.uid);
      if (existingPromise) {
        return existingPromise;
      }

      const task = (async (): Promise<UserProfile> => {
        const userRef = doc(db, 'users', user.uid);
        try {
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            return snap.data() as UserProfile;
          }
          const rawName = (
            fallbackName ||
            user.displayName ||
            user.email?.split('@')[0] ||
            'Customer'
          ).trim();
          const safeName = (rawName || 'Customer').slice(0, 120);
          const safeEmail = (user.email || '').trim().slice(0, 160);
          const safePhone = (fallbackPhone || user.phoneNumber || '').trim().slice(0, 24);

          const newProfile: Record<string, unknown> = {
            uid: user.uid,
            name: safeName,
            email: safeEmail,
            phone: safePhone,
            role: 'customer',
            isActive: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, newProfile);
          const created = await getDoc(userRef);
          return created.exists()
            ? (created.data() as UserProfile)
            : (newProfile as unknown as UserProfile);
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
        } finally {
          inFlightProfileSync.delete(user.uid);
        }
      })();

      inFlightProfileSync.set(user.uid, task);
      return task;
    },
    []
  );

  const verifyWithServer = useCallback(async (user: User): Promise<ServerSessionInfo | null> => {
    try {
      const token = await user.getIdToken(true);
      const res = await fetch('/api/auth/verify-session', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return null;
      const data = (await res.json()) as ServerSessionInfo;
      setSessionInfo(data);
      return data;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setSessionInfo(null);
        setAdminDocExists(false);
        setLoading(false);
        return;
      }

      try {
        const userProf = await ensureUserProfile(user);
        setProfile(userProf);
        await verifyWithServer(user);
      } catch (err) {
        console.error('Error syncing user session:', err);
      } finally {
        setLoading(false);
      }
    });
    return () => unsub();
  }, [ensureUserProfile, verifyWithServer]);

  // Real-time listener on /admins/{uid} so both self-bootstrap and manual console UID addition unlock admin access
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) {
      setAdminDocExists(false);
      return;
    }
    const unsub = onSnapshot(
      doc(db, 'admins', firebaseUser.uid),
      (snap) => {
        setAdminDocExists(snap.exists());
      },
      () => {
        setAdminDocExists(false);
      }
    );
    return () => unsub();
  }, [firebaseUser, firebaseUser?.uid, firebaseUser?.emailVerified]);

  const registerCustomer = async (name: string, email: string, password: string, phone?: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim()) {
      await updateProfile(cred.user, { displayName: name.trim() });
    }
    const prof = await ensureUserProfile(cred.user, name.trim(), phone?.trim());
    setProfile(prof);
    await sendEmailVerification(cred.user);
    await verifyWithServer(cred.user);
  };

  const loginWithEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const prof = await ensureUserProfile(cred.user);
    setProfile(prof);
    await verifyWithServer(cred.user);
  };

  const loginWithGoogle = async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    const prof = await ensureUserProfile(cred.user);
    setProfile(prof);
    const serverSession = await verifyWithServer(cred.user);
    let hasAdminRecord = Boolean(serverSession?.isAdmin);
    if (!hasAdminRecord && cred.user.emailVerified) {
      try {
        const adminSnap = await getDoc(doc(db, 'admins', cred.user.uid));
        hasAdminRecord = adminSnap.exists();
        setAdminDocExists(hasAdminRecord);
      } catch {
        // Ignore read error for non-admin users
      }
    }
    return {
      user: cred.user,
      isAdmin: Boolean(cred.user.emailVerified && hasAdminRecord),
      isOwnerEmail: cred.user.email === OWNER_EMAIL,
    };
  };

  const logout = async () => {
    await signOut(auth);
    setProfile(null);
    setSessionInfo(null);
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) throw new Error('No user signed in.');
    await sendEmailVerification(auth.currentUser);
  };

  const sendResetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const refreshSession = async () => {
    if (!auth.currentUser) return null;
    await auth.currentUser.reload();
    const updatedUser = auth.currentUser;
    setFirebaseUser(updatedUser);
    setSessionVersion((v) => v + 1);
    const prof = await ensureUserProfile(updatedUser);
    setProfile(prof);
    return verifyWithServer(updatedUser);
  };

  const activateOwnerAdmin = async () => {
    if (!auth.currentUser) throw new Error('Please sign in first.');
    await auth.currentUser.reload();
    const token = await auth.currentUser.getIdToken(true);
    const res = await fetch('/api/admin/bootstrap', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = (await res.json()) as { activated?: boolean; message?: string; error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Failed to activate owner admin account.');
    }
    await refreshSession();
    return {
      activated: Boolean(data.activated),
      message: data.message || 'Owner admin activated.',
    };
  };

  const getIdToken = async () => {
    if (!auth.currentUser) throw new Error('Not authenticated.');
    return auth.currentUser.getIdToken();
  };

  const isOwnerEmail = Boolean(firebaseUser?.email === OWNER_EMAIL);
  const isAdmin = Boolean(
    firebaseUser?.emailVerified && (adminDocExists || sessionInfo?.isAdmin)
  );

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        sessionInfo,
        loading,
        isAdmin,
        isOwnerEmail,
        registerCustomer,
        loginWithEmail,
        loginWithGoogle,
        logout,
        resendVerificationEmail,
        sendResetPassword,
        refreshSession,
        activateOwnerAdmin,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
