import { useEffect, useState } from "react";
import { useLanguage } from "./language-provider";
import { RAKWAN_URL, RAKWAN_NOTICE_KEY, rakwanNoticeDue } from "@/quran/lib/rakwan";

export function RakwanNotice({ welcome = false }: { welcome?: boolean }) {
  const { pick } = useLanguage();
  const [visible, setVisible] = useState(welcome);
  useEffect(() => {
    if (welcome) return;
    try {
      const now = Date.now();
      if (rakwanNoticeDue(localStorage.getItem(RAKWAN_NOTICE_KEY), now)) {
        localStorage.setItem(RAKWAN_NOTICE_KEY, String(now));
        setVisible(true);
      }
    } catch { setVisible(true); }
  }, [welcome]);
  if (!visible) return null;
  return <aside data-testid="rakwan-notice" className="rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm leading-7 text-foreground">
    <p>{pick(
      "إذا أردت تعلّم البرمجة بجميع فروعها باحترافية وصنع مثل هذه التطبيقات وأكثر، عليك بقناة راكوان للبرمجة Code-RK.",
      "To learn programming professionally across its branches and create apps like these and more, visit Rakwan’s programming channel, Code-RK.",
    )}</p>
    <a href={RAKWAN_URL} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block font-bold text-primary underline underline-offset-4">{pick("قناة راكوان للبرمجة Code-RK", "Rakwan programming channel · Code-RK")}</a>
  </aside>;
}