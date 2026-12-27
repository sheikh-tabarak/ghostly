"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, onSnapshot, updateDoc, serverTimestamp, Unsubscribe, Timestamp } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { getSoundPreference, setSoundPreference } from '@/lib/chat-utils';

export interface UserProfile {
  uid: string;
  username: string;
  usernameLower?: string;
  name: string;
  avatar?: string;
  statusMessage?: string;
  blockedUsers?: string[];
  lastSeen?: Timestamp | Date | null;
}

interface AuthContextType {
  currentUser: FirebaseUser | null;
  userProfile: UserProfile | null;
  loading: boolean;
  logout: () => Promise<void>;
  soundEnabled: boolean;
  toggleSound: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const router = useRouter();

  useEffect(() => {
    setSoundEnabled(getSoundPreference());
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      setSoundPreference(next);
      return next;
    });
  }, []);

  useEffect(() => {
    let unsubscribeProfile: Unsubscribe | undefined;

    const unsubscribeAuth = onAuthStateChanged(
      auth,
      (user) => {
        if (user) {
          setCurrentUser(user);
          setLoading(true);

          const userDocRef = doc(db, 'users', user.uid);

          if (unsubscribeProfile) {
            unsubscribeProfile();
          }

          unsubscribeProfile = onSnapshot(
            userDocRef,
            (docSnap) => {
              if (docSnap.exists()) {
                const data = docSnap.data();
                setUserProfile({
                  uid: user.uid,
                  ...data,
                  blockedUsers: data.blockedUsers || [],
                } as UserProfile);
              } else {
                setUserProfile(null);
              }
              setLoading(false);
            },
            (error) => {
              console.error('Error fetching user profile:', error);
              setUserProfile(null);
              setLoading(false);
            }
          );
        } else {
          setCurrentUser(null);
          setUserProfile(null);
          if (unsubscribeProfile) {
            unsubscribeProfile();
            unsubscribeProfile = undefined;
          }
          setLoading(false);
        }
      },
      (error) => {
        console.error('Firebase onAuthStateChanged error:', error);
        setCurrentUser(null);
        setUserProfile(null);
        if (unsubscribeProfile) {
          unsubscribeProfile();
          unsubscribeProfile = undefined;
        }
        setLoading(false);
      }
    );

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) {
        unsubscribeProfile();
      }
    };
  }, []);

  // Lightweight online presence heartbeat
  useEffect(() => {
    if (!currentUser || !userProfile) return;

    const userDocRef = doc(db, 'users', currentUser.uid);
    const touchPresence = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      updateDoc(userDocRef, {
        lastSeen: serverTimestamp(),
      }).catch(() => {
        // Presence is best-effort
      });
    };

    touchPresence();
    const interval = setInterval(touchPresence, 60_000);
    window.addEventListener('focus', touchPresence);
    document.addEventListener('visibilitychange', touchPresence);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', touchPresence);
      document.removeEventListener('visibilitychange', touchPresence);
    };
  }, [currentUser, userProfile?.uid]);

  const logout = async () => {
    setLoading(true);
    try {
      await auth.signOut();
      router.push('/login');
    } catch (error) {
      console.error('Error signing out: ', error);
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ currentUser, userProfile, loading, logout, soundEnabled, toggleSound }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
