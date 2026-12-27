import { describe, expect, it } from "vitest";
import { rakwanNoticeDue, RAKWAN_INTERVAL_MS } from "@/quran/lib/rakwan";

describe("Rakwan notice every two days", () => {
  const last = Date.UTC(2026, 11, 27);
  it("shows on the first Settings visit", () => expect(rakwanNoticeDue(null, last)).toBe(true));
  it("does not repeat before 48 hours", () => expect(rakwanNoticeDue(String(last), last + RAKWAN_INTERVAL_MS - 1)).toBe(false));
  it("appears again after exactly 48 hours", () => expect(rakwanNoticeDue(String(last), last + RAKWAN_INTERVAL_MS)).toBe(true));
});