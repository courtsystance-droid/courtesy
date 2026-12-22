import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import {
  getFirestore,
  initializeFirestore,
  type Firestore,
} from "firebase/firestore";
import { getAuth, type Auth } from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim(),
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim(),
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim(),
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim(),
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim(),
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim(),
};

// Pastikan ke-4 variabel ini terisi di .env.local dan pengaturan hosting
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

const isNewApp = getApps().length === 0;

const app: FirebaseApp | null = isFirebaseConfigured
  ? isNewApp
    ? initializeApp(firebaseConfig)
    : getApp()
  : null;

function createFirestore(firebaseApp: FirebaseApp): Firestore {
  // Deteksi otomatis long polling di browser untuk mengurangi error WebChannelConnection.
  // Jika koneksi di semua perangkat sudah lancar, bagian ini juga aman disederhanakan ke getFirestore(firebaseApp).
  if (typeof window !== "undefined" && isNewApp) {
    return initializeFirestore(firebaseApp, {
      experimentalAutoDetectLongPolling: true,
    });
  }
  return getFirestore(firebaseApp);
}

export const db: Firestore | null = app ? createFirestore(app) : null;
export const auth: Auth | null = app ? getAuth(app) : null;