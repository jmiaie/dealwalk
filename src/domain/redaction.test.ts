import { describe, expect, it } from "vitest";
import { containsSensitiveFragment, redactAddressField, redactText } from "./redaction.ts";

describe("redactText", () => {
  it("masks phones, emails, streets, and labeled names", () => {
    const result = redactText(
      "Seller: Pat Example asked for 555-013-2291 or pat.example@test.test at 123 Sample Lane.",
    );
    expect(result.text).not.toContain("555-013-2291");
    expect(result.text).not.toContain("pat.example@test.test");
    expect(result.text).not.toContain("123 Sample Lane");
    expect(result.text).not.toContain("Pat Example");
    expect(result.text).toContain("[phone removed]");
    expect(result.text).toContain("[email removed]");
    expect(result.text).toContain("[address removed]");
    expect(result.text).toContain("[name removed]");
    expect(result.redactedCount).toBeGreaterThanOrEqual(4);
  });

  it("leaves ordinary room language alone", () => {
    const result = redactText("Cracked tile by the fridge. Soft floor by the tub.");
    expect(result.text).toBe("Cracked tile by the fridge. Soft floor by the tub.");
    expect(result.redactedCount).toBe(0);
  });
});

describe("redactAddressField", () => {
  it("removes the whole address field", () => {
    expect(redactAddressField("PO Box 12, Springfield")).toEqual({
      text: "[address removed]",
      count: 1,
    });
    expect(redactAddressField("  ")).toEqual({ text: "", count: 0 });
  });
});

describe("containsSensitiveFragment", () => {
  it("detects a phone that survived into the candidate", () => {
    expect(containsSensitiveFragment("Call 555-013-2291 today", "number 5550132291 remains")).toBe(true);
    expect(containsSensitiveFragment("Call 555-013-2291 today", "[phone removed]")).toBe(false);
  });
});
