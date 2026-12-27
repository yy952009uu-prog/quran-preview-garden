/**
 * Understands the wording of a question for the Illuminated Book, with no AI:
 * turns everyday dialect words into the standard words the references use, and
 * recognizes what kind of answer is wanted so the answer can be arranged for it.
 */
export type QuestionKind = "ruling" | "story" | "virtue" | "how" | "why" | "meaning" | "general";

/** Dialect word (already normalized) -> standard word. */
const DIALECT: Record<string, string> = {
  ايش: "ما", اش: "ما", شو: "ما", وش: "ما", شنو: "ما", شنهو: "ما",
  ليش: "لماذا", ليه: "لماذا", علاش: "لماذا", لويش: "لماذا",
  ازاي: "كيف", شلون: "كيف", اشلون: "كيف", كيفاش: "كيف",
  امتي: "متي", ايمتي: "متي", وقتاش: "متي",
  فين: "اين", وين: "اين",
  مين: "من", منو: "من",
  عايز: "اريد", عاوز: "اريد", ابغي: "اريد", بدي: "اريد", نبي: "اريد", حابب: "اريد",
  مش: "ليس", مو: "ليس", موش: "ليس",
  ينفع: "يجوز", يصير: "يجوز", يسوي: "يجوز", مسموح: "يجوز",
  لازم: "يجب", ضروري: "يجب",
  فلوس: "مال", مصاري: "مال", الفلوس: "مال", المصاري: "مال",
  شغل: "عمل", الشغل: "عمل",
  ابويا: "والدين", ابوي: "والدين", امي: "والدين", اهلي: "والدين", بابا: "والدين", ماما: "والدين", ابي: "والدين", والدي: "والدين", والدتي: "والدين",
  جواز: "زواج", الجواز: "زواج", اتجوز: "زواج", يتجوز: "زواج", عرس: "زواج",
  مراتي: "زوجه", مرتي: "زوجه", جوزي: "زوج",
  عيالي: "اولاد", عيال: "اولاد",
  زعلان: "حزن", متضايق: "ضيق", مهموم: "هم", خايف: "خوف",
  الدنيا: "دنيا",
  // Everyday verb forms -> the noun the references use.
  اصلي: "صلاه", نصلي: "صلاه", يصلي: "صلاه", تصلي: "صلاه",
  اصوم: "صيام", نصوم: "صيام", يصوم: "صيام", تصوم: "صيام", افطر: "صيام",
  اتوضا: "وضوء", يتوضا: "وضوء", نتوضا: "وضوء",
  ازكي: "زكاه", احج: "حج", اعتمر: "عمره", اتوب: "توبه", يتوب: "توبه",
  اطلق: "طلاق", يطلق: "طلاق", ادعو: "دعاء", ادعي: "دعاء", اتصدق: "صدقه", اغتسل: "غسل",
  اللي: "الذي", ده: "هذا", دي: "هذه", هاد: "هذا", هاي: "هذه", كده: "هكذا", هيك: "هكذا",
  عشان: "لان", علشان: "لان", حاجه: "شيء", شي: "شيء", اشي: "شيء",
  اعمل: "افعل", اسوي: "افعل", نعمل: "افعل", نسوي: "افعل",
  اغاني: "غناء", الاغاني: "غناء", سجاير: "دخان", السجاير: "دخان",
  اقرا: "قراءه", نقرا: "قراءه", اذكر: "ذكر", استغفر: "استغفار", اسبح: "تسبيح",
  اسافر: "سفر", مسافر: "سفر", مريض: "مرض", عيان: "مرض", تعبان: "مرض",
  اتزوج: "زواج", يتزوج: "زواج", خطيبتي: "خطبه", خطيبي: "خطبه",
};

/** Greetings and polite openings that carry nothing of the question. */
const FILLERS = /(السلام عليكم( ورحمه الله)?( تعالي)?( وبركاته)?|جزاكم? الله خيرا?|بارك الله فيكم?|لو سمحتم?|من فضلكم?|يا شيخنا?|فضيله الشيخ|عندي سوال|سوالي هو|سوالي|اريد ان اعرف|اريد ان اسال عن|اريد معرفه|ممكن اعرف|ممكن تقول لي|ممكن تخبرني|هل يمكن ان تخبرني|هل ممكن اعرف|اخبرني عن|حدثني عن|كلمني عن) ?/g;

const KINDS: [QuestionKind, RegExp][] = [
  ["ruling", / (حكم|حكمه|احكام|يجوز|تجوز|جائز|حلال|حرام|محرم|يحرم|يجب|واجب|فرض|مكروه|مباح|يبطل|تبطل|يفسد|يفطر|كفاره|يصح|تصح|شرط|شروط|ركن|اركان|نواقض|ناقض|ينقض|تنقض|مبطلات|مفسدات|واجبات|عقوبه|يلزم|يستحب|مستحب|بدعه) /],
  ["story", / (قصه|قصص|من هو|من هي|من هم|من قتل|من فتح|من بني|من قاد|من اسس|من هزم|من حكم|من تولي|متي|غزوه|معركه|تاريخ|سيره|ماذا حدث|ماذا فعل|خليفه|خلفاء|هجره|فتح) /],
  ["virtue", / (فضل|فضائل|ثواب|اجر|جزاء|فوائد|ثمرات|فائده) /],
  ["how", / (كيف|كيفيه|طريقه|صفه|خطوات) /],
  ["why", / (لماذا|سبب|اسباب|الحكمه|عله) /],
  ["meaning", / (معني|ما هو|ما هي|ماهو|ماهي|تعريف|مفهوم|المقصود|المراد|تفسير) /],
];

/** The exact thing a question wants to be told: a time, a person, a number, a place, or yes/no. */
export type QuestionFocus = "when" | "who" | "count" | "where" | "yesno";
const FOCUS: [QuestionFocus, RegExp][] = [
  ["when", / (متي|اي سنه|اي عام|اي يوم|اي شهر|في اي وقت|تاريخ) /],
  ["count", / (كم|عدد) /],
  ["where", / (اين|اي بلد|اي مكان|اي مدينه|موضع|مكان) /],
  ["who", /^ (من|ومن) /],
  ["yesno", /^ هل /],
];

/**
 * Words that mark a sentence as answering a kind of question (a ruling states what is
 * allowed, a "why" gives a reason...). Normalized; matched at the start of a word.
 */
const ANSWER_CUES: Record<QuestionKind | QuestionFocus, string[]> = {
  ruling: ["حرام", "محرم", "حرم", "يحرم", "تحريم", "حلال", "يحل", "احل", "يجوز", "جائز", "جواز", "واجب", "يجب", "وجوب", "فرض", "فريضه", "مكروه", "يكره", "مباح", "مستحب", "يبطل", "باطل", "نهي", "اجماع", "اجمع", "لا باس", "رخص", "كفاره", "شرط", "يشترط", "ركن", "اركان", "ينقض", "تنقض", "ناقض", "يفسد", "يفطر", "يلزم", "سنه موكده", "لا يصح", "يصح", "عقوب", "حد"],
  virtue: ["اجر", "ثواب", "جزاء", "فضل", "جنه", "مغفره", "غفر", "يحب", "بشر", "درجات", "حسنه", "حسنات", "خير", "رضوان", "يضاعف"],
  why: ["لان", "لكي", "لئلا", "كي", "حكمه", "سبب", "بسبب", "لاجل", "من اجل", "عله", "وذلك ان", "لما في", "ليكون", "حتي لا"],
  how: ["ثم", "اولا", "يبدا", "صفه", "كيفيه", "طريقه", "وذلك بان", "بان", "هكذا", "فاذا", "بعد ذلك"],
  meaning: ["اي", "يعني", "معناه", "معني", "مراد", "مقصود", "تعريف", "اصله", "هو", "هي"],
  story: ["لما", "فلما", "خرج", "سار", "ارسل", "بعث", "قتل", "فتح", "هزم", "بويع", "تولي", "ولد", "توفي", "مات"],
  general: [],
  when: ["سنه", "عام", "شهر", "يوم", "ليله", "هجره", "رمضان", "محرم", "رجب", "شعبان", "شوال", "ذي"],
  count: ["عدد", "واحد", "اثن", "ثلاث", "اربع", "خمس", "ست", "سبع", "ثمان", "تسع", "عشر", "مئه", "مائه", "الف", "[0-9]"],
  where: ["مكه", "مدينه", "شام", "عراق", "مصر", "يمن", "ارض", "بلد", "قريه", "موضع", "مكان", "جبل", "وادي", "قرب", "حجاز", "نجد", "فلسطين", "قدس", "اندلس", "بصره", "كوفه", "دمشق", "بغداد"],
  who: ["هو", "هي", "ابن", "بن", "بنت", "ابو", "صاحب", "امير", "خليفه", "نبي", "رسول", "ملك", "ولد", "توفي"],
  yesno: ["نعم", "لا يجوز", "يجوز", "جائز", "حرام", "يحرم", "لا باس", "لا يصح", "يصح", "ليس", "بلي", "انما"],
};
/** Short everyday words mark an answer only as a whole word, not as the start of another one. */
const WHOLE_CUES = new Set(["هو", "هي", "اي", "ثم", "بان", "ذي", "كي", "لما", "ليس", "بن", "ابن", "ابو", "يوم", "عام", "ملك", "حد", "بلي", "نعم", "خير", "اجر"]);
const cuePattern = (words: string[]) => (words.length ? new RegExp(`(?:^| )[وفبلك]?(?:ال)?(?:${words.map((word) => (WHOLE_CUES.has(word) ? `${word}(?= |$)` : word)).join("|")})`) : null);
const CUE_PATTERNS = Object.fromEntries(Object.entries(ANSWER_CUES).map(([name, words]) => [name, cuePattern(words)])) as Record<QuestionKind | QuestionFocus, RegExp | null>;

/** True when a normalized sentence carries a word that marks an answer to this kind of question. */
export function hasAnswerCue(normalizedSentence: string, type: QuestionKind | QuestionFocus): boolean {
  return CUE_PATTERNS[type]?.test(normalizedSentence) ?? false;
}

/** `normalized` is the question after `normalizeArabic`. */
export function understandQuestion(normalized: string): { kind: QuestionKind; search: string; focus: QuestionFocus | null } {
  const spoken = normalized.split(" ").map((word) => DIALECT[word] ?? word).join(" ");
  // A question that is nothing but a greeting keeps its words.
  const search = spoken.replace(FILLERS, "").replace(/\s+/g, " ").trim() || spoken;
  const padded = ` ${search} `;
  const kind = KINDS.find(([, pattern]) => pattern.test(padded))?.[0] ?? "general";
  const focus = FOCUS.find(([, pattern]) => pattern.test(padded))?.[0] ?? null;
  return { kind, search, focus };
}
