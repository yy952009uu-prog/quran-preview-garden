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
  useEffect(() => {
    if (Capacitor.getPlatform() !== "android") return;
    setEngine(/Chrome\/(\d+)/.exec(navigator.userAgent)?.[1] ?? "");
    void DisplayTone.get().then((result) => setLevel(result.level)).catch(() => undefined);
  }, []);
  if (level === null) return null;
  const choose = (next: number) => {
    setLevel(next);
    void DisplayTone.set({ level: next }).catch(() => undefined);
  };
  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-4">
      <p className="font-semibold text-foreground">{pick("إزالة اصفرار الشاشة", "Remove screen yellowing")}</p>
      <p className="text-sm text-muted-foreground">{pick("إذا ظهر التطبيق مصفرًّا على هاتفك فارفع الدرجة حتى يعود لونه الطبيعي.", "If the app looks yellow on your phone, raise the level until the colors look right.")}</p>
      <div className="flex gap-2" dir="ltr">
        {LEVELS.map((n) => (
          <button key={n} type="button" onClick={() => choose(n)} aria-pressed={level === n} data-testid={`button-tone-${n}`}
            className={`h-10 flex-1 rounded-lg border text-sm font-bold ${level === n ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground"}`}>
            {n === 0 ? pick("أصلي", "Off") : n}
          </button>
        ))}
      </div>
      {engine && <p className="text-xs text-muted-foreground">{pick("إصدار عارض الصفحات في هاتفك", "Your phone's web view version")}: <span dir="ltr">{engine}</span></p>}
    </div>
  );
}
