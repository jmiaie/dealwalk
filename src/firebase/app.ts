import { initializeApp, type FirebaseApp } from "firebase/app";
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  CustomProvider,
  type AppCheck,
} from "firebase/app-check";
import { isLocalHostname, readFirebaseWebConfig, recaptchaSiteKey } from "./config.ts";

export const firebaseConfig = readFirebaseWebConfig();

export let firebaseApp: FirebaseApp | null = null;
export let firebaseInitError: string | null = null;
export let appCheck: AppCheck | null = null;

function installAppCheck(app: FirebaseApp): AppCheck {
  const local =
    typeof location !== "undefined" && isLocalHostname(location.hostname);
  const siteKey = recaptchaSiteKey();

  if (local) {
    (
      globalThis as typeof globalThis & {
        FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string;
      }
    ).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }

  const provider =
    !local && siteKey
      ? new ReCaptchaEnterpriseProvider(siteKey)
      : new CustomProvider({
          getToken: () =>
            Promise.reject(
              new Error(
                local
                  ? "Localhost uses the App Check debug token."
                  : "Set VITE_RECAPTCHA_ENTERPRISE_SITE_KEY for the hosted domain.",
              ),
            ),
        });

  return initializeAppCheck(app, {
    provider,
    isTokenAutoRefreshEnabled: true,
  });
}

export function hostingSetupWarning(): string | null {
  if (typeof location === "undefined" || isLocalHostname(location.hostname)) {
    return null;
  }
  if (!firebaseApp) {
    return "This hosted build has no Firebase web config. Fill .env, run npm run build, and deploy again. Vite reads that file only at build time.";
  }
  if (!recaptchaSiteKey()) {
    return "This hosted build has no reCAPTCHA Enterprise site key, so App Check will block model calls. Set VITE_RECAPTCHA_ENTERPRISE_SITE_KEY, rebuild, and deploy again.";
  }
  return null;
}

if (firebaseConfig) {
  try {
    firebaseApp = initializeApp(firebaseConfig);
    appCheck = installAppCheck(firebaseApp);
  } catch (error) {
    firebaseApp = null;
    appCheck = null;
    firebaseInitError =
      error instanceof Error
        ? error.message.replace(/[A-Za-z0-9_-]{24,}/g, "[redacted]")
        : "Firebase could not start.";
  }
}
