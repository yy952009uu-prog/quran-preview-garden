import surahs from "@/quran/data/surah-meta.json";
import { normalizeArabic } from "./ask-illuminated";

/**
 * Counting questions about the Quran itself ("how many verses / letters / surahs") have a
 * known answer that no verse states, so searching the texts for them returns unrelated verses.
 * They are answered here from the bundled surah list and the counts Ibn Kathir reports in the
 * introduction of his tafsir. Everything stays on the device.
 */
const TOTAL_AYAHS = surahs.reduce((sum, s) => sum + s.numberOfAyahs, 0);
const MECCAN = surahs.filter((s) => s.revelationType === "Meccan").length;
const MEDINAN = surahs.length - MECCAN;
const LONGEST = surahs.reduce((a, b) => (b.numberOfAyahs > a.numberOfAyahs ? b : a));
// Three surahs have three verses; Al-Kawthar (108) is the shortest of them in words and letters.
const SHORTEST = surahs[107]!;

const COUNTING = / (كم|كام|عدد|عددها|مجموع|اجمالي|شحال|اشكم) /;
const ABOUT_QURAN = /(قران|مصحف|كتاب الله)/;
/** "How many times is X mentioned" is a search of the text, not one of these facts. */
const MENTIONS = / (مره|مرات|ذكر|ذكرت|يذكر|ورد|وردت|تكرر|تكررت) /;

type Topic = { test: RegExp; ar: string; en: string; detail?: string };
const TOPICS: Topic[] = [
  {
    test: /(ايات| ايه | الايه | اي )/,
    ar: `عدد آيات القرآن الكريم **${TOTAL_AYAHS}** آية، وهو العدّ الكوفي المعتمد في المصحف برواية حفص عن عاصم.`,
    en: `The Quran has **${TOTAL_AYAHS}** verses (ayahs) in the Kufan count used by the standard Hafs mushaf.`,
    detail: "أجمع العادّون على أن آيات القرآن ستة آلاف آية، واختلفوا فيما زاد عليها: 6204، 6214، 6219، 6225، 6226، 6236. والخلاف في مواضع رؤوس الآيات لا في نص القرآن؛ فالكلمات والحروف واحدة.",
  },
  {
    test: /(حروف|احرف| حرف | حرفا )/,
    ar: "عدد حروف القرآن الكريم نحو **323,015** حرفًا في عدّ عطاء بن يسار، و**321,180** حرفًا في عدّ مجاهد، وقيل **340,740** حرفًا.",
    en: "The letters of the Quran are reported as about **323,015** (Ata ibn Yasar), **321,180** (Mujahid) or **340,740**, depending on how letters are counted.",
    detail: "سبب اختلاف عدد الحروف هو اختلاف طريقة العدّ: هل يُعدّ الحرف المشدّد حرفًا أم حرفين، وهل يُعدّ المرسوم أم المنطوق.",
  },
  {
    test: /(كلمات| كلمه )/,
    ar: "عدد كلمات القرآن الكريم **77,439** كلمة على المشهور، وهو عدّ عطاء بن يسار.",
    en: "The Quran has about **77,439** words in the best-known count (Ata ibn Yasar).",
  },
  {
    test: /(اجزا|جزء)/,
    ar: "عدد أجزاء القرآن الكريم **30** جزءًا، وكل جزء حزبان.",
    en: "The Quran is divided into **30** parts (juz).",
  },
  {
    test: /(احزاب| حزب | حزبا )/,
    ar: "عدد أحزاب القرآن الكريم **60** حزبًا، وكل حزب أربعة أرباع، فمجموع الأرباع **240** ربعًا.",
    en: "The Quran has **60** hizbs, each of four quarters (240 quarters).",
  },
  {
    test: /سجد/,
    ar: "عدد سجدات التلاوة في القرآن الكريم **15** سجدة على المشهور، ومن أهل العلم من عدّها 14.",
    en: "There are **15** prostrations of recitation in the Quran in the best-known count (some scholars count 14).",
  },
  {
    test: /(مكي|مدني)/,
    ar: `السور المكية **${MECCAN}** سورة والمدنية **${MEDINAN}** سورة، بحسب التصنيف المثبت في المصحف.`,
    en: `There are **${MECCAN}** Meccan and **${MEDINAN}** Medinan surahs.`,
  },
  {
    test: /صفح/,
    ar: "عدد صفحات المصحف **604** صفحات في طبعة مصحف المدينة النبوية، ويختلف العدد باختلاف الطبعات.",
    en: "The Madinah mushaf has **604** pages; other printings differ.",
  },
  {
    test: /سور/,
    ar: `عدد سور القرآن الكريم **${surahs.length}** سورة، أولها الفاتحة وآخرها الناس.`,
    en: `The Quran has **${surahs.length}** surahs (chapters).`,
  },
];

const EN_TOPICS: [RegExp, number][] = [
  [/\b(verses?|ayahs?|ayat|ayas?)\b/, 0], [/\bletters?\b/, 1], [/\bwords?\b/, 2], [/\b(juz|parts?|ajza)\b/, 3],
  [/\bhizbs?\b/, 4], [/\b(sajda|sajdah|prostrations?)\b/, 5], [/\b(meccan|makki|medinan|madani)\b/, 6], [/\bpages?\b/, 7], [/\b(surahs?|suras?|chapters?)\b/, 8],
];

const SOURCE = "### المصادر\n\nعدد الآيات والسور من المصحف المثبت في التطبيق، وعدد الكلمات والحروف وأقوال العادّين من مقدمة تفسير القرآن العظيم لابن كثير.";

let surahNames: { bare: string; index: number }[] | null = null;
function findSurah(padded: string) {
  surahNames ??= surahs.map((s, index) => ({ bare: normalizeArabic(s.name).replace(/^سوره /, ""), index }))
    .sort((a, b) => b.bare.length - a.bare.length);
  // The name alone ("كم آية في البقرة") counts only in a short counting question about verses.
  const bareAllowed = COUNTING.test(padded) && !ABOUT_QURAN.test(padded) && / (ايه|ايات|اياتها) /.test(padded) && padded.trim().split(" ").length <= 6;
  const hit = surahNames.find(({ bare }) => padded.includes(` سوره ${bare} `) || (bareAllowed && bare.length >= 4 && padded.includes(` ${bare} `)));
  return hit ? surahs[hit.index] : undefined;
}

const plainName = (name: string) => name.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "").replace(/ٱ/g, "ا");

/** Returns a written answer when the question asks for one of these facts, otherwise null. */
export function quranFacts(question: string): string | null {
  const english = question.toLowerCase();
  if (/\b(how many|number of|count of)\b/.test(english) && /\b(qur'?an|koran)\b/.test(english)) {
    const lines = EN_TOPICS.filter(([test]) => test.test(english)).map(([, i]) => `- ${TOPICS[i]!.en}`);
    return lines.length ? `### Answer\n\n${lines.join("\n")}\n\n### Sources\n\nVerse and surah counts come from the mushaf bundled in the app; word and letter counts are those reported by Ibn Kathir in the introduction of his tafsir.` : null;
  }
  // "قد ايه" is Egyptian for "how much", not the word "آية".
  const padded = ` ${normalizeArabic(question).replace(/ قد ايه?( |$)/g, " كم ").replace(/ و(?=(حروف|كلمات|سور|ايات|اجزا|احزاب|صفحات|سجدات))/g, " ")} `;
  const counting = COUNTING.test(padded);

  const surah = findSurah(padded);
  if (surah && (counting || /(مكيه|مدنيه|مكي|مدني|ترتيب|رقم)/.test(padded)) && !MENTIONS.test(padded)) {
    const kind = surah.revelationType === "Meccan" ? "مكية" : "مدنية";
    return `### خلاصة الجواب\n\n**الجواب المباشر:**\n\n- ${plainName(surah.name)}: عدد آياتها **${surah.numberOfAyahs}** آية، وهي سورة **${kind}**، وترتيبها في المصحف **${surah.number}** من ${surahs.length} سورة.\n\n### المصادر\n\nمن المصحف المثبت في التطبيق (العدّ الكوفي برواية حفص عن عاصم).`;
  }

  if (/(اطول|اكبر|اقصر|اصغر)/.test(padded) && / (سوره|ايه) /.test(padded) && !surah) {
    const short = /(اقصر|اصغر)/.test(padded);
    const line = / ايه /.test(padded)
      ? short
        ? "أقصر آية في القرآن الكريم على المشهور قوله تعالى: ﴿مُدْهَامَّتَانِ﴾ (سورة الرحمن، الآية 64)، وقيل: ﴿ثُمَّ نَظَرَ﴾ (سورة المدثر، الآية 21)."
        : "أطول آية في القرآن الكريم آية الدَّين، وهي الآية **282** من سورة البقرة."
      : short
        ? `أقصر سورة في القرآن الكريم ${plainName(SHORTEST.name)}، وعدد آياتها **${SHORTEST.numberOfAyahs}** آيات.`
        : `أطول سورة في القرآن الكريم ${plainName(LONGEST.name)}، وعدد آياتها **${LONGEST.numberOfAyahs}** آية.`;
    return `### خلاصة الجواب\n\n**الجواب المباشر:**\n\n- ${line}\n\n### المصادر\n\nمن المصحف المثبت في التطبيق.`;
  }

  // A short question may leave the Quran unnamed ("كم عدد السور؟"); here it can mean nothing else.
  const short = padded.trim().split(" ").length <= 4 && / (ال)?(سور|ايات|اجزاء|احزاب) $/.test(padded);
  if (!counting || !(ABOUT_QURAN.test(padded) || short) || MENTIONS.test(padded) || surah) return null;
  const asked = TOPICS.filter((topic) => topic.test.test(padded));
  // "سور" also sits inside nothing else here, but a question about verses of the Quran is not about surahs.
  const topics = asked.length > 1 ? asked.filter((t) => t !== TOPICS[8] || (!asked.includes(TOPICS[6]!) && (/ (ال)?سور(ه)? /.test(padded) || /سوره? القران/.test(padded)))) : asked;
  if (!topics.length) return null;
  const details = topics.filter((t) => t.detail).map((t) => t.detail);
  return [
    `### خلاصة الجواب\n\n**الجواب المباشر:**\n\n${topics.map((t) => `- ${t.ar}`).join("\n")}`,
    details.length ? `### لماذا تختلف الأعداد؟\n\n${details.join("\n\n")}` : "",
    SOURCE,
  ].filter(Boolean).join("\n\n");
}
