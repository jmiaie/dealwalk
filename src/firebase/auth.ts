import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from "firebase/auth";
import { firebaseApp } from "./app.ts";

export function dealAuth(): Auth {
  if (!firebaseApp) {
    throw new Error("Firebase is not configured.");
  }
  return getAuth(firebaseApp);
}

export function watchAuth(listener: (user: User | null) => void): () => void {
  return onAuthStateChanged(dealAuth(), listener);
}

export function signInAsGuest(): Promise<User> {
  return signInAnonymously(dealAuth()).then((result) => result.user);
}

export function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return signInWithPopup(dealAuth(), provider).then((result) => result.user);
}

export function signOutDeal(): Promise<void> {
  return signOut(dealAuth());
}
