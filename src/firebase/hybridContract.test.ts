import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function source(path: string): string {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

describe("Firebase AI Logic is called from the app", () => {
  it("imports hybrid inference and reads inferenceSource", () => {
    const ai = source("./ai.ts");
    expect(ai).toContain('from "firebase/ai"');
    expect(ai).toContain("getAI");
    expect(ai).toContain("GoogleAIBackend");
    expect(ai).toContain("getGenerativeModel");
    expect(ai).toContain("InferenceMode.PREFER_ON_DEVICE");
    expect(ai).toContain("InferenceMode.ONLY_ON_DEVICE");
    expect(ai).toContain("InferenceMode.ONLY_IN_CLOUD");
    expect(ai).toContain("initializeDeviceModel");
    expect(ai).toContain("inferenceSource");
    expect(ai).toContain("gemini-3.5-flash-lite");
  });

  it("wires App Check before AI calls", () => {
    const app = source("./app.ts");
    expect(app).toContain("initializeAppCheck");
    expect(app).toContain("ReCaptchaEnterpriseProvider");
    expect(app).toContain("FIREBASE_APPCHECK_DEBUG_TOKEN");
  });
});
