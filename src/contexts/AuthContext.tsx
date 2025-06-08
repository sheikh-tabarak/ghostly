
"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, onSnapshot, Unsubscribe } from 'firebase/firestore'; // Added Unsubscribe type
import { auth, db } from '@/lib/firebase';
import { useRouter } from 'next/navigation';

export interface UserProfile {
  uid: string;
  username: string;
  name: string; // Full name
  avatar?: string;
  statusMessage?: string;
  blockedUsers?: string[]; // Array of UIDs the user has blocked
  // Add other profile fields as needed
}

interface AuthContextType {
  currentUser: FirebaseUser | null;
  userProfile: UserProfile | null;
  loading: boolean;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true); // Initialize loading to true
  const router = useRouter();

  useEffect(() => {
    let unsubscribeProfile: Unsubscribe | undefined;

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        setLoading(true); // Explicitly set loading to true while we fetch/verify profile
        
        const userDocRef = doc(db, "users", user.uid);
        
        // Clean up previous profile listener if any
        if (unsubscribeProfile) {
          unsubscribeProfile();
        }

        unsubscribeProfile = onSnapshot(userDocRef, (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            setUserProfile({ 
              uid: user.uid, 
              ...data,
              blockedUsers: data.blockedUsers || [] // Ensure blockedUsers is an array
            } as UserProfile);
          } else {
            console.info("User profile document not found on initial check, will update if it appears.");
            setUserProfile(null);
          }
          setLoading(false); // Profile fetch attempt complete
        }, (error) => { // Error for onSnapshot
          console.error("Error fetching user profile:", error);
          setUserProfile(null);
          setLoading(false); // Profile fetch attempt complete (with error)
        });
      } else {
        // User is signed out
        setCurrentUser(null);
        setUserProfile(null);
        if (unsubscribeProfile) {
          unsubscribeProfile(); 
          unsubscribeProfile = undefined;
        }
        setLoading(false);
      }
    }, (error) => { // Error callback for onAuthStateChanged itself
      console.error("Firebase onAuthStateChanged error:", error);
      setCurrentUser(null);
      setUserProfile(null);
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = undefined;
      }
      setLoading(false);
    });

    // Cleanup subscription on unmount
    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) {
        unsubscribeProfile();
      }
    };
  }, []);

  const logout = async () => {
    setLoading(true); // Set loading to true when logout process starts
    try {
      await auth.signOut();
      // onAuthStateChanged will handle setting currentUser, userProfile to null,
      // and setLoading(false).
      router.push('/login'); // Redirect to login after logout
    } catch (error) {
      console.error("Error signing out: ", error);
      setLoading(false); // Explicitly set loading to false on error during logout
    }
  };
  

  return (
    <AuthContext.Provider value={{ currentUser, userProfile, loading, logout }}>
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
