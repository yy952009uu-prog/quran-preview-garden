import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/quran/components/ui/button";
import { Switch } from "@/quran/components/ui/switch";
import { TafsirSheet } from "@/quran/components/tafsir-sheet";
import { TAFSIR_EDITION } from "@/quran/lib/tafsir-online";
import { arabicSurahOptions, englishSurahs, quranTranslationOptions } from "@/quran/lib/english-quran";
import { LANGUAGE_INFO } from "@/quran/lib/language";
import { useLanguage } from "@/quran/components/language-provider";
import { useQuery } from "@tanstack/react-query";

export default function QuranEnglishReader({ number }: { number: number }) {
   const { language, t, en, pick } = useLanguage();
  const info = LANGUAGE_INFO[language];
  const { data: arabic } = useQuery(arabicSurahOptions(number));
  const { data: translated, isError: translationMissing, isFetching, refetch } = useQuery(quranTranslationOptions(language, number));
  const meta = englishSurahs.find(s => s.number === number);
  const [showArabic, setShowArabic] = useState(false);
  const [tafsirAyah, setTafsirAyah] = useState<number | null>(null);
  if (!meta) return null;
  return <section className="mx-auto max-w-3xl pb-10" dir="ltr" lang={language === "ar" ? "en" : language}>
    <header className="sticky top-0 z-20 space-y-4 border-b bg-background/95 py-4 backdrop-blur">
      <div className="flex items-start gap-3"><Button asChild variant="ghost" size="icon" aria-label={t("قائمة السور")}><Link to="/quran-english"><ArrowLeft /></Link></Button><div className="min-w-0"><h1 className="text-2xl font-bold text-primary">{meta.englishName}</h1><p className="mt-1 text-sm text-muted-foreground">{meta.englishNameTranslation} · {meta.numberOfAyahs} verses</p></div></div>
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-muted-foreground">{info.quranSource}</p><label className="flex items-center gap-2 text-sm"><Switch checked={showArabic} onCheckedChange={setShowArabic} aria-label={en("Arabic text")}/>{en("Arabic text")}</label></div>
    </header>
    {translationMissing && <div role="status" className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-muted/40 p-3 text-sm text-foreground">
      <span className="min-w-0 flex-1">{language === "ar" || language === "en" ? pick("تعذّر فتح ملف الترجمة المرفق بالتطبيق. أعد المحاولة.", "The included translation file could not be opened. Try again.") : en("The translation needs an internet connection. Download it from the surah list to read it offline.")}</span>
      <Button variant="outline" size="sm" disabled={isFetching} onClick={() => { void refetch(); }}>{en("Try again")}</Button>
    </div>}
    <div className="divide-y divide-border">
      {Array.from({ length: meta.numberOfAyahs }, (_, i) => i + 1).map(n => {
        const original = arabic?.[n - 1] ?? "";
        return <article key={n} className="space-y-4 py-6" data-testid={`english-verse-${n}`}>
          <p className="text-xs font-semibold text-muted-foreground">{number}:{n}</p>
          {(showArabic || translationMissing) && <p className="quran-text text-2xl leading-loose text-primary" dir="rtl" lang="ar">{number !== 1 && n === 1 ? original.replace(/^\uFEFF?بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\s*/, "") : original}</p>}
          {!translationMissing && <p className="text-lg leading-9 text-foreground">{translated ? translated[n - 1] : "…"}</p>}
          <Button variant="outline" size="sm" onClick={() => setTafsirAyah(n)}>{t("عرض التفسير")}</Button>
        </article>;
      })}
    </div>
    {tafsirAyah != null && <TafsirSheet surah={number} ayah={tafsirAyah} edition={info.tafsirBrief === "ar-tafsir-muyassar" ? TAFSIR_EDITION.enBrief : info.tafsirBrief} onClose={() => setTafsirAyah(null)} />}
    <nav className="flex items-center justify-between gap-3 border-t pt-5" aria-label="Surah navigation">
      {number > 1 ? <Button asChild variant="outline"><Link to="/quran-english/$number" params={{ number: String(number - 1) }}><ChevronLeft/>{en("Previous")}</Link></Button> : <span/>}
      {number < 114 ? <Button asChild variant="outline"><Link to="/quran-english/$number" params={{ number: String(number + 1) }}>{en("Next")}<ChevronRight/></Link></Button> : <span/>}
    </nav>
  </section>;
}