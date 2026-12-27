import { Capacitor } from "@capacitor/core";

/** The app's page on Google Play (same id as `appId` in capacitor.config.ts). */
export const STORE_URL = "https://play.google.com/store/apps/details?id=app.lovable.quranreader";

/** Opens the app's Google Play page, where the user can rate it. */
export function openStorePage() {
  // Inside the Android app an outside address is handed to the phone, which opens Google Play.
  window.open(STORE_URL, Capacitor.isNativePlatform() ? "_system" : "_blank", "noopener");
}

/** Shares the store link with a short line; resolves "copied" when the link was copied instead. */
export async function shareApp(text: string): Promise<"shared" | "copied" | "cancelled"> {
  try {
    if (Capacitor.isNativePlatform()) {
      const { Share } = await import("@capacitor/share");
      await Share.share({ text, url: STORE_URL });
      return "shared";
    }
    if (navigator.share) { await navigator.share({ text, url: STORE_URL }); return "shared"; }
    await navigator.clipboard.writeText(`${text} ${STORE_URL}`);
    return "copied";
  } catch {
    return "cancelled";
  }
}
