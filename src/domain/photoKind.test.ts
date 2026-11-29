import { describe, expect, it } from "vitest";
import { isSupportedPhoto, photoFileError, unsupportedPhotoMessage } from "./photoKind.ts";

describe("photo kinds", () => {
  it("accepts jpeg and png and rejects other types", () => {
    expect(isSupportedPhoto({ type: "image/jpeg", name: "room.jpg" })).toBe(true);
    expect(isSupportedPhoto({ type: "image/png", name: "room.png" })).toBe(true);
    expect(isSupportedPhoto({ type: "", name: "room.JPEG" })).toBe(true);
    expect(isSupportedPhoto({ type: "image/webp", name: "room.png" })).toBe(false);
    expect(isSupportedPhoto({ type: "application/pdf", name: "report.pdf" })).toBe(false);
    expect(unsupportedPhotoMessage()).toMatch(/JPEG or PNG/);
    expect(photoFileError({ type: "image/webp", name: "room.webp", size: 10 })).toMatch(/JPEG or PNG/);
    expect(photoFileError({ type: "image/jpeg", name: "room.jpg", size: 0 })).toMatch(/empty/);
    expect(photoFileError({ type: "image/jpeg", name: "room.jpg", size: 1200 })).toBeNull();
  });
});
