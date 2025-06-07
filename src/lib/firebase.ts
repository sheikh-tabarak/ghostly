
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

// const firebaseConfig = {
//   apiKey: "YOUR_API_KEY_HERE", // REPLACE THIS
//   authDomain: "YOUR_AUTH_DOMAIN_HERE", // REPLACE THIS
//   projectId: "YOUR_PROJECT_ID_HERE", // REPLACE THIS
//   storageBucket: "YOUR_STORAGE_BUCKET_HERE", // REPLACE THIS
//   messagingSenderId: "YOUR_MESSAGING_SENDER_ID_HERE", // REPLACE THIS
//   appId: "YOUR_APP_ID_HERE", // REPLACE THIS
// };
const firebaseConfig = {
  apiKey: "AIzaSyBlB4C4fY439X9nhl3tHYqnp8Ojpsr52ME",
  authDomain: "whispernet-1c947.firebaseapp.com",
  projectId: "whispernet-1c947",
  storageBucket: "whispernet-1c947.firebasestorage.app",
  messagingSenderId: "964416051193",
  appId: "1:964416051193:web:ab0928eaefd31540844f28",
  measurementId: "G-KSMJQS1CLB"
};

// Initialize Firebase
// We check if apps have already been initialized to prevent re-initialization errors,
// especially common in Next.js with HMR (Hot Module Replacement).
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };
