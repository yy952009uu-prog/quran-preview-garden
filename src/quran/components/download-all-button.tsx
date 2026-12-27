import { useRef, useState } from "react";
import { Check, Download, Loader2 } from "lucide-react";
import { useLanguage } from "@/quran/components/language-provider";
import { downloadAllRecitations, type RecitationType } from "@/quran/lib/offline-audio";

/** Keeps every surah of one recitation on the phone; pressing again while it runs offers to stop. */
export function DownloadAllButton({ type, numbers }: { type: RecitationType; numbers: number[] }) {
  const { t: tr, pick } = useLanguage();
  const [status, setStatus] = useState<"idle" | "downloading" | "done" | "error">("idle");
  const [progress, setProgress] = useState(0);
  const controller = useRef<AbortController | null>(null);

  async function downloadAll() {
    if (status === "downloading") {
      if (window.confirm(tr("تحميل جميع السور قيد التنفيذ.\nهل تريد إلغاء التحميل؟\nاضغط «موافق» للإلغاء أو «إلغاء» لمتابعة التحميل."))) controller.current?.abort();
      return;
    }
    if (type === "murattal" && !window.confirm(pick("حجم التلاوات المرتلة كاملة نحو 1.7 جيجابايت. هل تريد المتابعة؟", "All the recitations are about 1.7 GB. Continue?"))) return;
    const abort = new AbortController();
    controller.current = abort;
    setStatus("downloading");
    setProgress(0);
    try {
      await downloadAllRecitations(type, numbers, (completed, total) => setProgress(Math.round((completed / total) * 100)), abort.signal);
      setStatus("done");
    } catch {
      setStatus(abort.signal.aborted ? "idle" : "error");
    }
  }

  return (
    <button
      type="button"
      onClick={() => { void downloadAll(); }}
      disabled={numbers.length === 0}
      className="w-full flex items-center justify-center gap-2 rounded-2xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm font-sans text-primary hover:bg-primary/10 disabled:opacity-60"
      data-testid={`button-download-all-${type}-surahs`}
    >
      {status === "downloading"
        ? <><Loader2 className="w-4 h-4 animate-spin" /> {tr("جارٍ تحميل السور")}{progress}%</>
        : status === "done"
          ? <><Check className="w-4 h-4" /> {tr("تم تحميل السور بالكامل")}</>
          : status === "error"
            ? <><Download className="w-4 h-4" /> {tr("إعادة تحميل السور")}</>
            : <><Download className="w-4 h-4" /> {tr("تحميل السور بالكامل للعمل دون إنترنت")}</>}
    </button>
  );
}
