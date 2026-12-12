// Firebase (free Spark plan): Google sign-in + Firestore scan history.
import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app"
import { getAuth, type Auth } from "firebase/auth"
import { getFirestore, type Firestore } from "firebase/firestore"

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}

/** False until the NEXT_PUBLIC_FIREBASE_* values are in web/.env.local; the app then runs in local demo mode. */
export const firebaseReady = Boolean(config.apiKey && config.projectId && config.authDomain)

let app: FirebaseApp | undefined
export function fb(): { auth: Auth; db: Firestore } {
  app ??= getApps().length ? getApp() : initializeApp(config)
  return { auth: getAuth(app), db: getFirestore(app) }
}
