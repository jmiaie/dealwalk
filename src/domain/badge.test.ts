import { describe, expect, it } from "vitest";
import { inferenceBadgeLabel, normalizeInferenceSource } from "./badge.ts";

describe("inference badges", () => {
  it("maps SDK and domain source values to visible labels", () => {
    expect(normalizeInferenceSource("on_device")).toBe("ON_DEVICE");
    expect(normalizeInferenceSource("ON_DEVICE")).toBe("ON_DEVICE");
    expect(normalizeInferenceSource("in_cloud")).toBe("IN_CLOUD");
    expect(normalizeInferenceSource("IN_CLOUD")).toBe("IN_CLOUD");
    expect(normalizeInferenceSource("somewhere")).toBeNull();
    expect(inferenceBadgeLabel("ON_DEVICE")).toBe("On device");
    expect(inferenceBadgeLabel("IN_CLOUD")).toBe("Cloud");
  });
});
