/**
 * src/firebase/app.ts
 *
 * Single entry point for all Firebase side-effect initialization.
 * Import this module exactly once, from src/main.tsx.
 *
 * App Check strategy:
 *   localhost  — Set VITE_FIREBASE_APPCHECK_DEBUG_TOKEN in .env.local to your
 *                registered debug token.  If the var is absent, the SDK logs a
 *                new token to the console; register it in the Firebase console
 *                under Security → App Check → Apps → Manage debug tokens.
 *                NEVER commit the token value.
 *   production — reCAPTCHA Enterprise via VITE_RECAPTCHA_ENTERPRISE_SITE_KEY,
 *                implemented in task 10.  Do NOT add localhost to reCAPTCHA
 *                allowed domains.
 */

import { initializeApp, type FirebaseApp } from 'firebase/app'
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'
import { getAI, GoogleAIBackend, type AI } from 'firebase/ai'

const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY            as string,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN        as string,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID         as string,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET     as string,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID             as string,
}

// ── App Check debug bootstrap ────────────────────────────────────────────────
// MUST be assigned before initializeAppCheck().
// When this global is set, the Firebase SDK automatically uses the debug
// provider — no DebugProvider import required.
//   - string value → use that registered token directly (from .env.local)
//   - true          → SDK generates a one-time token and logs it to the console
const isLocalhost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')

if (isLocalhost) {
  const debugToken = import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN as string | undefined
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ;(self as any).FIREBASE_APPCHECK_DEBUG_TOKEN = debugToken ?? true
}

// ── Firebase app ─────────────────────────────────────────────────────────────
export const firebaseApp: FirebaseApp = initializeApp(firebaseConfig)

// ── App Check ────────────────────────────────────────────────────────────────
// On localhost the debug bootstrap above makes the SDK skip reCAPTCHA
// attestation entirely, so we can pass any ReCaptchaEnterpriseProvider
// instance and it will be ignored in favour of the debug path.
// On production the real site key is required.
const recaptchaSiteKey = import.meta.env.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY as string | undefined

initializeAppCheck(firebaseApp, {
  provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey ?? 'debug-placeholder'),
  isTokenAutoRefreshEnabled: true,
})

// ── Firebase AI Logic (Gemini Developer API backend) ─────────────────────────
export const ai: AI = getAI(firebaseApp, { backend: new GoogleAIBackend() })
