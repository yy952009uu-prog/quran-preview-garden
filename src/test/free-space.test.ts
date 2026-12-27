import { afterEach, describe, expect, it, vi } from "vitest";
import { readTranslationVerses, translationUrl } from "@/quran/lib/quran-translation-online";
import { loadQuranTranslation, loadTranslationStrict } from "@/quran/lib/english-quran";
import { getCachedAudioObjectUrl, getRecitationUrl } from "@/quran/lib/offline-audio";

afterEach(() => { vi.unstubAllGlobals(); });

describe("Quran translations read online", () => {
  it("reads the verses of the source in verse order", () => {
    expect(readTranslationVerses({ chapter: [{ verse: 2, text: " b " }, { verse: 1, text: "a" }] })).toEqual(["a", "b"]);
    expect(readTranslationVerses(["a", "b"])).toEqual(["a", "b"]);
    expect(readTranslationVerses({ nothing: true })).toEqual([]);
  });
  it("reads each added language from its published edition", () => {
    expect(translationUrl("fr", 2)).toContain("/fra-muhammadhamidul/2.min.json");
    expect(translationUrl("id", 114)).toContain("/ind-indonesianislam/114.min.json");
  });
  it("reads English from the internet and keeps nothing until the reader downloads it", async () => {
    const put = vi.fn();
    vi.stubGlobal("caches", { open: async () => ({ match: async () => undefined, put }) });
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ chapter: [{ verse: 1, text: "Say" }] }))));
    expect(await loadTranslationStrict("en", 112)).toEqual(["Say"]);
    expect(put).not.toHaveBeenCalled();
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    await expect(loadTranslationStrict("de", 112)).rejects.toThrow();
    expect(await loadQuranTranslation("de", 112)).toEqual([]);
  });
  it("tries the next address when the source refuses a file", async () => {
    const fetchMock = vi.fn(async () => fetchMock.mock.calls.length === 1 ? new Response("", { status: 403 }) : new Response(JSON.stringify({ chapter: [{ verse: 1, text: "un" }] })));
    vi.stubGlobal("fetch", fetchMock);
    expect(await loadTranslationStrict("fr", 109)).toEqual(["un"]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
  it("uses the translation when the internet answers", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ chapter: [{ verse: 1, text: "eins" }] }))));
    expect(await loadQuranTranslation("de", 108)).toEqual(["eins"]);
  });
});

describe("murattal recitations online", () => {
  it("plays from the internet and keeps nothing until the surah is downloaded", async () => {
    const put = vi.fn();
    const fetchMock = vi.fn();
    const caches = { open: async () => ({ keys: async () => [], match: async () => undefined, put }) };
    vi.stubGlobal("caches", caches);
    vi.stubGlobal("window", { caches });
    vi.stubGlobal("fetch", fetchMock);
    expect(getRecitationUrl("murattal", 2)).toBe("https://server10.mp3quran.net/minsh/002.mp3");
    expect(await getCachedAudioObjectUrl("murattal", 2)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(put).not.toHaveBeenCalled();
  });
});
