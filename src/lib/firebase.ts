
// IMPORTANT: REPLACE WITH YOUR ACTUAL FIREBASE PROJECT CONFIGURATION
// These are placeholder values. Your application will not connect to Firebase
// or function correctly until you replace them with your project's credentials.
//
// How to get your Firebase config:
// 1. Go to the Firebase Console (https://console.firebase.google.com/).
// 2. Select your project (or create a new one).
// 3. Go to Project Settings (click the gear icon).
// 4. In the "General" tab, under "Your apps", find your web app (or add one).
// 5. The config object (apiKey, authDomain, etc.) will be displayed there.
// 6. Copy these values and replace the placeholders below.
//
// ALSO, ENSURE YOU HAVE ENABLED:
// - Firestore Database in your Firebase project.
// - Email/Password Authentication in Firebase Authentication > Sign-in method.

import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Using the existing "whispernet-1c947" project config for "Ghostly"
const firebaseConfig = {
  apiKey: "AIzaSyBlB4C4fY439X9nhl3tHYqnp8Ojpsr52ME",
  authDomain: "whispernet-1c947.firebaseapp.com", // Domain remains same even if app name changes
  projectId: "whispernet-1c947", // Project ID remains same
  storageBucket: "whispernet-1c947.appspot.com", // Corrected storage bucket
  messagingSenderId: "964416051193",
  appId: "1:964416051193:web:ab0928eaefd31540844f28",
  measurementId: "G-KSMJQS1CLB"
};


const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };

    