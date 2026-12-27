import { describe, expect, it } from "vitest";
import { quranFacts } from "@/quran/lib/quran-facts";

describe("Illuminated Book: counts of the Quran", () => {
  it("answers the number of verses and letters together", () => {
    const answer = quranFacts("كم عدد آيات القرآن وحروفه؟") ?? "";
    expect(answer).toContain("6236");
    expect(answer).toContain("323,015");
    expect(answer).not.toContain("114");
  });
  it("answers words, surahs, parts and dialect wording", () => {
    expect(quranFacts("عدد كلمات القران")).toContain("77,439");
    expect(quranFacts("كام سورة في القرآن")).toContain("114");
    expect(quranFacts("القرآن فيه كم جزء")).toContain("30");
    expect(quranFacts("How many verses are in the Quran?")).toContain("6236");
  });
  it("answers the verses of one surah from the mushaf", () => {
    const answer = quranFacts("كم عدد آيات سورة البقرة") ?? "";
    expect(answer).toContain("286");
    expect(answer).toContain("مدنية");
  });
  it("names the longest and the shortest surah", () => {
    expect(quranFacts("ما هي أطول سورة في القرآن")).toContain("286");
    expect(quranFacts("اقصر سورة في القران")).toContain("الكوثر");
  });
  it("understands a short question and a surah named without the word surah", () => {
    expect(quranFacts("كم عدد السور؟")).toContain("114");
    expect(quranFacts("كم آية في البقرة")).toContain("286");
    expect(quranFacts("كم عدد ايات الصيام")).toBeNull();
  });
  it("leaves other questions to the search of the texts", () => {
    expect(quranFacts("ما فضل الصبر في القرآن")).toBeNull();
    expect(quranFacts("كم مرة ذكرت كلمة الجنة في القرآن")).toBeNull();
    expect(quranFacts("ما حكم قراءة القرآن بغير وضوء")).toBeNull();
    expect(quranFacts("كم عدد أصحاب الكهف")).toBeNull();
  });
});
