export const RAKWAN_URL = "https://www.youtube.com/@Rakwan";
export const RAKWAN_NOTICE_KEY = "rakwan-notice-last-shown-v1";
export const RAKWAN_INTERVAL_MS = 2 * 24 * 60 * 60 * 1000;

/** Show on the next Settings visit at least 48 hours after the previous appearance. */
export function rakwanNoticeDue(saved: string | null, now: number): boolean {
  if (saved === null) return true;
  const last = Number(saved);
  return !Number.isFinite(last) || last <= 0 || last > now || now - last >= RAKWAN_INTERVAL_MS;
}