export type DeviceModelStatus =
  | "checking"
  | "unavailable"
  | "downloadable"
  | "downloading"
  | "available";

interface PromptLanguageModel {
  availability?: () => Promise<string>;
}

export async function readDeviceAvailability(): Promise<DeviceModelStatus> {
  const languageModel = (globalThis as { LanguageModel?: PromptLanguageModel }).LanguageModel;
  if (!languageModel?.availability) {
    return "unavailable";
  }
  try {
    const value = await languageModel.availability();
    if (
      value === "available" ||
      value === "downloading" ||
      value === "downloadable" ||
      value === "unavailable"
    ) {
      return value;
    }
    return "unavailable";
  } catch {
    return "unavailable";
  }
}

export function deviceStatusCopy(status: DeviceModelStatus, progress: number | null): string {
  if (status === "checking") {
    return "Checking whether Gemini Nano is on this computer…";
  }
  if (status === "available") {
    return "Gemini Nano is on this computer. Room analysis prefers on-device.";
  }
  if (status === "downloading") {
    const percent = progress === null ? "" : ` ${Math.round(progress * 100)}%`;
    return `Gemini Nano is downloading${percent}. The first on-device result waits on that download. Cloud fallback still works.`;
  }
  if (status === "downloadable") {
    return "Gemini Nano can be downloaded. The next analysis click starts it. Until then, room analysis falls back to the cloud.";
  }
  return "On-device Gemini Nano is unavailable in this browser. Room analysis uses the cloud fallback, and the offer memo still runs in the cloud. Desktop Chrome 139+ is required for on-device.";
}
