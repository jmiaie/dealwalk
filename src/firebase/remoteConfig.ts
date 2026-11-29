import {
  fetchAndActivate,
  getNumber,
  getRemoteConfig,
  getString,
  type RemoteConfig,
} from "firebase/remote-config";
import {
  DEFAULT_CLOUD_AFTER_NOTE_CHARS,
  DEFAULT_CLOUD_AFTER_ROOM_COUNT,
  DEFAULT_MEMO_PROMPT,
  DEFAULT_PROMPT_SETTINGS,
  DEFAULT_ROOM_ANALYSIS_PROMPT,
  positiveInt,
} from "../domain/prompts.ts";
import type { PromptSettings } from "../domain/types.ts";
import { firebaseApp } from "./app.ts";

let remoteConfig: RemoteConfig | null = null;
let settingsPromise: Promise<PromptSettings> | null = null;

function client(): RemoteConfig | null {
  if (!firebaseApp) {
    return null;
  }
  if (!remoteConfig) {
    remoteConfig = getRemoteConfig(firebaseApp);
    remoteConfig.settings.minimumFetchIntervalMillis = 60_000;
    remoteConfig.defaultConfig = {
      roomAnalysisPrompt: DEFAULT_ROOM_ANALYSIS_PROMPT,
      memoPrompt: DEFAULT_MEMO_PROMPT,
      cloudAfterRoomCount: String(DEFAULT_CLOUD_AFTER_ROOM_COUNT),
      cloudAfterNoteChars: String(DEFAULT_CLOUD_AFTER_NOTE_CHARS),
    };
  }
  return remoteConfig;
}

export function loadPromptSettings(): Promise<PromptSettings> {
  if (!settingsPromise) {
    settingsPromise = readSettings().catch(() => DEFAULT_PROMPT_SETTINGS);
  }
  return settingsPromise;
}

async function readSettings(): Promise<PromptSettings> {
  const config = client();
  if (!config) {
    return DEFAULT_PROMPT_SETTINGS;
  }

  let usingDefaults = true;
  try {
    const activated = await fetchAndActivate(config);
    usingDefaults = !activated && getString(config, "roomAnalysisPrompt") === DEFAULT_ROOM_ANALYSIS_PROMPT;
  } catch {
    usingDefaults = true;
  }

  const roomAnalysisPrompt = getString(config, "roomAnalysisPrompt").trim() || DEFAULT_ROOM_ANALYSIS_PROMPT;
  const memoPrompt = getString(config, "memoPrompt").trim() || DEFAULT_MEMO_PROMPT;
  return {
    roomAnalysisPrompt,
    memoPrompt,
    cloudAfterRoomCount: positiveInt(
      getNumber(config, "cloudAfterRoomCount"),
      DEFAULT_CLOUD_AFTER_ROOM_COUNT,
    ),
    cloudAfterNoteChars: positiveInt(
      getNumber(config, "cloudAfterNoteChars"),
      DEFAULT_CLOUD_AFTER_NOTE_CHARS,
    ),
    usingDefaults,
  };
}
