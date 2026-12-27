import surahs from "@/quran/data/surah-meta.json";
import { queryOptions } from "@tanstack/react-query";
import { isExtraLanguage, type AppLanguage } from "./language";
import { loadOnlineTranslation } from "./quran-translation-online";

export const ENGLISH_QURAN_SOURCE = "Muhammad Asad · The Message of the Qur’an";
export const englishSurahs = surahs;
export type EnglishSurah = { number: number; ayahs: { number: number; text: string }[] };

/** English meanings of one surah: the downloaded copy first, the internet otherwise. */
export async function loadEnglishSurah(number: number): Promise<EnglishSurah> {
  const verses = await loadOnlineTranslation("en", number);
  return { number, ayahs: verses.map((text, i) => ({ number: i + 1, text })) };
}
// "always": a downloaded copy must be read even when the phone reports it is offline.
export const englishSurahOptions = (number: number) => queryOptions({
  queryKey: ["english-quran", number],
  queryFn: () => loadEnglishSurah(number),
  staleTime: Infinity,
  retry: 1,
  networkMode: "always",
});

/** The Arabic verses of one surah, which ship inside the app. */
export const arabicSurahOptions = (number: number) => queryOptions({
  queryKey: ["arabic-surah", number],
  queryFn: async (): Promise<string[]> => {
    const response = await fetch(`/data/quran/quran-uthmani/${number}.json`);
    if (!response.ok) throw new Error("Surah not found");
    return ((await response.json()) as { data: { ayahs: { text: string }[] } }).data.ayahs.map((a) => a.text);
  },
  staleTime: Infinity,
  networkMode: "always",
});

/** Meanings of one surah in the app language (index 0 = verse 1); Arabic readers get the English. */
export async function loadTranslationStrict(language: AppLanguage, number: number): Promise<string[]> {
  return loadOnlineTranslation(isExtraLanguage(language) ? language : "en", number);
}
/** Same, but falls back to English, and to nothing when neither a saved copy nor the internet is available. */
export async function loadQuranTranslation(language: AppLanguage, number: number): Promise<string[]> {
  try { return await loadTranslationStrict(language, number); }
  catch {
    try { return await loadTranslationStrict("en", number); } catch { return []; }
  }
}
export const quranTranslationOptions = (language: AppLanguage, number: number) => queryOptions({
  queryKey: ["quran-translation", isExtraLanguage(language) ? language : "en", number],
  queryFn: () => loadTranslationStrict(language, number),
  staleTime: Infinity,
  retry: 1,
  networkMode: "always",
});
