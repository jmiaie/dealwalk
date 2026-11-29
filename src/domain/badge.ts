import type { InferenceSource } from "./types.ts";

const ON_DEVICE = new Set(["ON_DEVICE", "on_device"]);
const IN_CLOUD = new Set(["IN_CLOUD", "in_cloud"]);

export function normalizeInferenceSource(value: unknown): InferenceSource | null {
  if (typeof value !== "string") {
    return null;
  }
  if (ON_DEVICE.has(value)) {
    return "ON_DEVICE";
  }
  if (IN_CLOUD.has(value)) {
    return "IN_CLOUD";
  }
  return null;
}

export function inferenceBadgeLabel(source: InferenceSource): "On device" | "Cloud" {
  return source === "ON_DEVICE" ? "On device" : "Cloud";
}
