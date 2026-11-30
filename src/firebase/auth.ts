/**
 * src/firebase/auth.ts
 *
 * Thin wrapper over Firebase Authentication.
 * Demo uses anonymous sign-in only — no Google sign-in required.
 * Reuses the single FirebaseApp from src/firebase/app.ts (no second
 * initializeApp anywhere).
 */

import {
  getAuth,
  onAuthStateChanged as fbOnAuthStateChanged,
  signInAnonymously,
  type User,
} from 'firebase/auth'
import { firebaseApp } from './app'

export const auth = getAuth(firebaseApp)

export { type User }

/** Fires immediately with the current user (or null) and on every change. */
export function onAuthStateChanged(cb: (user: User | null) => void): () => void {
  return fbOnAuthStateChanged(auth, cb)
}

/**
 * Ensure an anonymous user is signed in (Requirement 8.1).
 * Safe to call repeatedly — reuses auth.currentUser when present.
 */
export async function ensureAnonymousUser(): Promise<User> {
  if (auth.currentUser) return auth.currentUser
  const cred = await signInAnonymously(auth)
  return cred.user
}
