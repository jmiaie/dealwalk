export function readErrorCode(error: unknown): string {
  if (error && typeof error === "object" && "code" in error && typeof error.code === "string") {
    return error.code;
  }
  return "";
}

export function readErrorText(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === "string") {
    return error;
  }
  return "";
}

export function errorMessage(error: unknown): string {
  const code = readErrorCode(error);
  const message = readErrorText(error);
  const blob = `${code} ${message}`.toLowerCase();

  if (
    blob.includes("app-check") ||
    blob.includes("app check") ||
    blob.includes("appcheck") ||
    blob.includes("recaptcha")
  ) {
    return "App Check blocked this request. On localhost, register the debug token from the browser console in Firebase App Check. On the hosted site, confirm reCAPTCHA Enterprise is set for this domain. The token is never stored in the repo.";
  }

  if (
    blob.includes("429") ||
    blob.includes("resource-exhausted") ||
    blob.includes("resource_exhausted") ||
    blob.includes("quota")
  ) {
    return "The Gemini free tier is busy or out of quota. Wait a minute and try again. Saved rooms stay on this walk.";
  }

  if (blob.includes("503") || blob.includes("deadline-exceeded") || blob.includes("fetch-error")) {
    return "The model service did not respond. Check the connection and try again.";
  }

  if (blob.includes("api-not-enabled") || blob.includes("ai logic")) {
    return "Firebase AI Logic is not enabled for this project. In the Firebase console, open AI Logic and choose the Gemini Developer API.";
  }

  if (blob.includes("permission-denied") || blob.includes("insufficient")) {
    return "The save was rejected. Sign in again, and deploy firestore.rules so each user can only read their own walks.";
  }

  if (blob.includes("operation-not-allowed") || blob.includes("admin-restricted")) {
    return "Anonymous sign-in is off. In Firebase Authentication, enable the Anonymous provider, then reload this page.";
  }

  if (blob.includes("unauthenticated")) {
    return "Sign in before saving. Guest sign-in is enough for the demo.";
  }

  if (
    blob.includes("failed to fetch") ||
    blob.includes("network-request-failed") ||
    blob.includes("offline") ||
    blob.includes("unavailable")
  ) {
    return "Network problem. Room analysis can still run on-device when Nano is ready. The offer memo needs a connection.";
  }

  if (blob.includes("only_on_device") || blob.includes("only-on-device")) {
    return "On-device Gemini Nano is not available for that step.";
  }

  const safe = message.replace(/[A-Za-z0-9_-]{24,}/g, "[redacted]").trim().slice(0, 220);
  if (!safe) {
    return "Something went wrong. Try again.";
  }
  return safe;
}

export function isRetryableModelError(error: unknown): boolean {
  const blob = `${readErrorCode(error)} ${readErrorText(error)}`.toLowerCase();
  return (
    blob.includes("429") ||
    blob.includes("503") ||
    blob.includes("resource-exhausted") ||
    blob.includes("resource_exhausted")
  );
}
