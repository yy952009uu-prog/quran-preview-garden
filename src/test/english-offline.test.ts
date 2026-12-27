import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { loadOnlineTranslation, savedTranslationCount } from "@/quran/lib/quran-translation-online";
import meta from "@/quran/data/surah-meta.json";

afterEach(() => vi.unstubAllGlobals());
describe("English Quran is included without internet", () => {
  it("contains all 114 surahs and their verses", () => {
    for (const surah of meta) {
      const verses = JSON.parse(readFileSync(`public/data/quran/english/${surah.number}.json`, "utf8")) as string[];
      expect(verses).toHaveLength(surah.numberOfAyahs);
      expect(verses.every(text => typeof text === "string" && text.trim().length > 0)).toBe(true);
    }
  });
  it("loads local files only even without cache storage", async () => {
    vi.stubGlobal("caches", undefined);
    const fetcher = vi.fn(async (address: string) => {
      if (!address.startsWith("/data/quran/english/")) throw new Error("Internet disabled");
      return new Response(readFileSync(`public${address}`, "utf8"));
    });
    vi.stubGlobal("fetch", fetcher);
    const verses = await loadOnlineTranslation("en", 1);
    expect(verses).toHaveLength(7);
    expect(verses[0]).toContain("In the name of God");
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(await savedTranslationCount("en")).toBe(114);
  });
});