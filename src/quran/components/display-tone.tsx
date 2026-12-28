import { useEffect, useState } from "react";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { useLanguage } from "@/quran/components/language-provider";

const DisplayTone = registerPlugin<{
  get(): Promise<{ level: number }>;
  set(options: { level: number }): Promise<void>;
}>("DisplayTone");

const LEVELS = [0, 1, 2, 3, 4, 5];

/** Android app only: lets the reader remove the yellow cast their screen adds (0 keeps the original colors). */
export function DisplayToneControl() {
  const { pick } = useLanguage();
  const [level, setLevel] = useState<number | null>(null);
  const [engine, setEngine] = useState("");
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (Capacitor.getPlatform() !== "android") return;
    setEngine(/Chrome\/(\d+)/.exec(navigator.userAgent)?.[1] ?? "");
    void DisplayTone.get().then((result) => setLevel(result.level)).catch(() => undefined);
  }, []);
  if (level === null) return null;
  const choose = async (next: number) => {
    setSaving(true);
    setFailed(false);
    try {
      await DisplayTone.set({ level: next });
      setLevel(next);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-4">
      <p className="font-semibold text-foreground">{pick("إزالة اصفرار الشاشة", "Remove screen yellowing")}</p>
      <p className="text-sm text-muted-foreground">{pick("إذا ظهرت الألوان مصفرّة حتى دون حماية العين، ابدأ بالدرجة 1 وارفعها تدريجيًا حتى تبدو خلفية الأزرار بيضاء. التصحيح محفوظ لهذا الهاتف؛ اختر أصلي لإلغائه.", "If colors look yellow even without eye protection, start at level 1 and increase gradually until button backgrounds look white. Correction is saved for this phone; choose Off to disable it.")}</p>
      <div className="flex gap-2" dir="ltr">
        {LEVELS.map((n) => (
          <button key={n} type="button" disabled={saving} onClick={() => void choose(n)} aria-pressed={level === n} data-testid={`button-tone-${n}`}
            className={`h-10 flex-1 rounded-lg border text-sm font-bold ${level === n ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground"}`}>
            {n === 0 ? pick("أصلي", "Off") : n}
          </button>
        ))}
      </div>
      {failed && <p role="alert" className="text-sm text-destructive">{pick("لم يتم تطبيق التصحيح. حاول مرة أخرى.", "Correction was not applied. Please try again.")}</p>}
      {engine && <p className="text-xs text-muted-foreground">{pick("إصدار عارض الصفحات في هاتفك", "Your phone's web view version")}: <span dir="ltr">{engine}</span></p>}
    </div>
  );
}
