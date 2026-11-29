import type { FirebaseOptions } from "firebase/app";

function readEnv(value: string | undefined): string {
  return (value ?? "").trim();
}

function looksPlaceholder(value: string): boolean {
  const upper = value.toUpperCase();
  return (
    upper.includes("YOUR_") ||
    upper.includes("PASTE_") ||
    upper === "CHANGEME" ||
    upper.includes("TODO")
  );
}

export function readFirebaseWebConfig(): FirebaseOptions | null {
  const apiKey = readEnv(import.meta.env.VITE_FIREBASE_API_KEY);
  const authDomain = readEnv(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN);
  const projectId = readEnv(import.meta.env.VITE_FIREBASE_PROJECT_ID);
  const appId = readEnv(import.meta.env.VITE_FIREBASE_APP_ID);
  const storageBucket = readEnv(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET);
  const messagingSenderId = readEnv(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID);

  const required = [apiKey, authDomain, projectId, appId];
  if (required.some((value) => !value || looksPlaceholder(value))) {
    return null;
  }

  const config: FirebaseOptions = {
    apiKey,
    authDomain,
    projectId,
    appId,
  };
  if (storageBucket && !looksPlaceholder(storageBucket)) {
    config.storageBucket = storageBucket;
  }
  if (messagingSenderId && !looksPlaceholder(messagingSenderId)) {
    config.messagingSenderId = messagingSenderId;
  }
  return config;
}

export function recaptchaSiteKey(): string {
  const key = readEnv(import.meta.env.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY);
  if (!key || looksPlaceholder(key)) {
    return "";
  }
  return key;
}

export function isLocalHostname(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
}
