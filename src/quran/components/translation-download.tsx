import { useEffect, useRef, useState } from "react";
import { Check, Download, LoaderCircle, X } from "lucide-react";
import { useLanguage } from "@/quran/components/language-provider";
import { Button } from "@/quran/components/ui/button";
import { canSaveTranslations, downloadTranslation, isTranslationSaved, TRANSLATION_EVENT, type TranslationLanguage } from "@/quran/lib/quran-translation-online";

/** Lets the reader keep the whole Quran translation of the app language on the phone, to read without internet. */
export function TranslationDownload({ language }: { language: TranslationLanguage }) {
  const { t, pick } = useLanguage();
  const [status, setStatus] = useState<"checking" | "idle" | "downloading" | "saved" | "error" | "unsupported">("checking");
  const [progress, setProgress] = useState(0);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => {
    if (language === "en") { setStatus("saved"); return; }
    let active = true;
    const check = async () => {
      const supported = await canSaveTranslations();
      const saved = supported && await isTranslationSaved(language);
      if (active) setStatus(current => current === "downloading" ? current : !supported ? "unsupported" : saved ? "saved" : "idle");
    };
    void check();
    const update = () => { void check(); };
    window.addEventListener(TRANSLATION_EVENT, update);
    return () => { active = false; window.removeEventListener(TRANSLATION_EVENT, update); controller.current?.abort(); };
  }, [language]);

  const start = async () => {
    const abort = new AbortController();
    controller.current = abort;
    setProgress(0); setStatus("downloading");
    try {
      await downloadTranslation(language, setProgress, abort.signal);
      setStatus("saved");
    } catch {
      // Stopped by the reader: what was fetched stays saved and the download resumes from there.
      setStatus(abort.signal.aborted ? "idle" : "error");
    } finally {
      if (controller.current === abort) controller.current = null;
    }
  };

  if (language === "en") return <p role="status" className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-foreground">{pick("الترجمة الإنجليزية كاملة مرفقة بالتطبيق وتعمل بدون إنترنت.", "The complete English translation is included and works offline.")}</p>;
  if (status === "checking" || status === "unsupported") return null;
  return (
    <div className="flex min-h-11 flex-wrap items-center gap-3 rounded-lg border border-border bg-card px-4 py-2 text-sm" aria-live="polite">
      {status === "saved" && <><Check className="size-4 shrink-0 text-primary" aria-hidden="true" /><span className="min-w-0 text-foreground">{t("الترجمة محفوظة وتعمل بدون إنترنت")}</span></>}
      {status === "downloading" && <><LoaderCircle className="size-4 shrink-0 text-primary motion-safe:animate-spin" aria-hidden="true" /><span className="min-w-0 flex-1 text-foreground">{t("جارٍ التحميل {0}%", progress)}</span><Button variant="ghost" size="sm" onClick={() => controller.current?.abort()}><X />{t("إلغاء التحميل")}</Button></>}
      {(status === "idle" || status === "error") && <>
        <Button variant="outline" size="sm" onClick={() => { void start(); }}><Download />{t("تحميل الترجمة لتعمل بدون إنترنت")}</Button>
        {status === "error" && <span role="alert" className="min-w-0 text-foreground">{t("تعذّر التنزيل. تحقق من الاتصال وحاول مجددًا.")}</span>}
      </>}
    </div>
  );
}
