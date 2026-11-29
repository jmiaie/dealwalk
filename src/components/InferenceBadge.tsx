import { inferenceBadgeLabel } from "../domain/badge.ts";
import type { InferenceSource } from "../domain/types.ts";

export function InferenceBadge({ source }: { source: InferenceSource }) {
  const label = inferenceBadgeLabel(source);
  return (
    <span className={`badge badge-${source === "ON_DEVICE" ? "device" : "cloud"}`} role="status">
      {label}
    </span>
  );
}
