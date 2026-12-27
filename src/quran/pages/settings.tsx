import { useEffect, useState } from "react";
import { useLanguage } from "@/quran/components/language-provider";
import { Link } from "@/quran/wouter-shim";
import { ChevronRight, ChevronLeft, Share2, ShieldCheck, Star } from "lucide-react";
import { LanguagePicker } from "@/quran/components/language-picker";
import { DisplayToneControl } from "@/quran/components/display-tone";
import { adPrivacyOptionsRequired, showAdPrivacyOptions } from "@/quran/lib/ads";
import { openStorePage, shareApp } from "@/quran/lib/app-links";
import { RakwanNotice } from "@/quran/components/rakwan-notice";

const ROW = "flex w-full items-center justify-between rounded-xl border border-border bg-card p-4 font-semibold text-foreground";

export default function Settings() {
  const { dir: uiDir, language, t, pick } = useLanguage();
  const ar = language === "ar";
  const [adPrivacy, setAdPrivacy] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    let active = true;
    void adPrivacyOptionsRequired().then((needed) => { if (active) setAdPrivacy(needed); });
    return () => { active = false; };
  }, []);
  const share = async () => {
    const result = await shareApp(pick(
      "تطبيق تقوى القلوب — القرآن الكريم بصوت الشيخ المنشاوي، أذكار ومواقيت الصلاة:",
      "Taqwa Al-Qulub — the Quran recited by Sheikh Al-Minshawi, adhkar and prayer times:",
    ));
    setCopied(result === "copied");
  };
  return (
    <div className="mx-auto max-w-xl space-y-4 py-4" dir={uiDir}>
      <div className="flex items-center gap-2">
        <Link href="/" className="p-2 text-foreground" aria-label={t("العودة")}>{ar ? <ChevronRight /> : <ChevronLeft />}</Link>
        <h1 className="text-2xl font-bold text-foreground">{t("الإعدادات")}</h1>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
        <span className="font-semibold text-foreground">{pick("لغة التطبيق", "App language")}</span>
        <LanguagePicker />
      </div>
      <DisplayToneControl />
      <RakwanNotice />
      <button type="button" onClick={openStorePage} className={ROW} data-testid="button-rate-app">
        {pick("قيّم التطبيق", "Rate the app")}
        <Star className="size-5 text-primary" />
      </button>
      <button type="button" onClick={() => void share()} className={ROW} data-testid="button-share-app">
        <span>
          {pick("شارك التطبيق", "Share the app")}
          {copied && <span role="status" className="ms-2 text-sm font-normal text-muted-foreground">{pick("تم نسخ الرابط", "Link copied")}</span>}
        </span>
        <Share2 className="size-5 text-primary" />
      </button>
      {adPrivacy && (
        <button type="button" onClick={() => void showAdPrivacyOptions().catch(() => {})} className={ROW} data-testid="button-ad-privacy">
          {pick("خيارات خصوصية الإعلانات", "Ad privacy choices")}
          <ShieldCheck className="size-5 text-primary" />
        </button>
      )}
      <Link href="/privacy" className={ROW}>
        {t("سياسة الخصوصية")}
        {ar ? <ChevronLeft className="size-5" /> : <ChevronRight className="size-5" />}
      </Link>
    </div>
  );
}
