import { describe, expect, it } from "vitest";
import { headingSpread, isDeviceFlat, isHeadingSteady, shortestTurn, smoothHeading } from "@/quran/lib/compass-filter";
import { getQiblaAlignment } from "@/quran/lib/qibla-alignment";

describe("compass interference filter", () => {
  it("takes the shortest turn across north", () => {
    expect(shortestTurn(350, 10)).toBe(20);
    expect(shortestTurn(10, 350)).toBe(-20);
  });
  it("mostly ignores small magnetic jitter", () => {
    let heading: number | null = 100;
    for (const raw of [104, 96, 105, 95, 103, 97]) heading = smoothHeading(heading, raw);
    expect(Math.abs(heading! - 100)).toBeLessThan(2);
  });
  it("still follows a real turn of the phone within a moment", () => {
    let heading: number | null = 0;
    for (let i = 0; i < 8; i++) heading = smoothHeading(heading, 90);
    expect(Math.abs(heading! - 90)).toBeLessThan(3);
  });
  it("starts from the first reading and turns the short way across north", () => {
    expect(smoothHeading(null, 250)).toBe(250);
    expect(smoothHeading(355, 5)).toBeGreaterThan(355);
  });
  it("measures how far readings scatter, including across north", () => {
    expect(headingSpread([358, 0, 2])).toBeCloseTo(2, 5);
    expect(headingSpread([80, 100, 120])).toBeCloseTo(20, 5);
  });
  it("calls readings steady within 8 degrees and keeps them steady up to 14", () => {
    expect(isHeadingSteady([100, 104, 96, 101, 99], false)).toBe(true);
    expect(isHeadingSteady([100, 112, 90, 101, 99], false)).toBe(false);
    expect(isHeadingSteady([100, 112, 90, 101, 99], true)).toBe(true);
    expect(isHeadingSteady([100, 125, 75, 101, 99], true)).toBe(false);
    expect(isHeadingSteady([100, 100], false)).toBe(false);
  });
  it("accepts a flat phone and rejects a tilted one", () => {
    expect(isDeviceFlat(5, -8)).toBe(true);
    expect(isDeviceFlat(70, 0)).toBe(false);
    expect(isDeviceFlat(0, 55)).toBe(false);
    expect(isDeviceFlat(null, null)).toBe(true);
  });
  it("never turns green on an unreliable reading", () => {
    expect(getQiblaAlignment(100, 100, "waiting", false)).toBe("waiting");
    expect(getQiblaAlignment(100, 100, "aligned", false)).toBe("waiting");
    expect(getQiblaAlignment(100, 180, "waiting", false)).toBe("misaligned");
    expect(getQiblaAlignment(100, 100, "waiting", true)).toBe("aligned");
  });
});
