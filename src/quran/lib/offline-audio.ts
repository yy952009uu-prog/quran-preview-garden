
export type RecitationType = "murattal" | "tajweed";

const AUDIO_CACHE_NAME = "quran-recitation-audio-v1";
/** Al-Minshawi's recitations are played from the internet; a surah is kept on the phone only when the user downloads it. */
const SOURCE = "https://server10.mp3quran.net/minsh";

export function getRecitationUrl(type: RecitationType, number: number) {
  const file = `${number.toString().padStart(3, "0")}.mp3`;
  return type === "tajweed" ? `${SOURCE}/Almusshaf-Al-Mojawwad/${file}` : `${SOURCE}/${file}`;
}

let oldCopiesCleared = false;
async function getAudioCache() {
  if (!("caches" in window)) {
    throw new Error("التخزين المحلي غير مدعوم في هذا المتصفح");
  }

  const cache = await window.caches.open(AUDIO_CACHE_NAME);
  if (!oldCopiesCleared) {
    oldCopiesCleared = true;
    // Copies of the recitations that used to ship with the app can no longer be played: free their space.
    for (const request of await cache.keys()) if (request.url.includes("/audio/murattal/")) await cache.delete(request);
  }
  return cache;
}

export async function isRecitationCached(type: RecitationType, number: number) {
  const cache = await getAudioCache();
  return Boolean(await cache.match(getRecitationUrl(type, number)));
}

export async function downloadRecitation(
  type: RecitationType,
  number: number,
  onProgress?: (progress: number | null) => void,
  signal?: AbortSignal,
) {
  const url = getRecitationUrl(type, number);
  const cache = await getAudioCache();
  // Ask the phone not to clear downloaded recitations when storage runs low.
  void navigator.storage?.persist?.().catch(() => false);
  const response = await fetch(url, { mode: "cors", cache: "no-store", signal });

  if (!response.ok) {
    throw new Error(`تعذر تنزيل التلاوة (${response.status})`);
  }

  const contentLength = Number(response.headers.get("content-length"));
  const total = Number.isFinite(contentLength) && contentLength > 0 ? contentLength : null;

  if (!response.body) {
    const blob = await response.blob();
    await cache.put(url, new Response(blob, {
      headers: { "Content-Type": response.headers.get("content-type") || "audio/mpeg" },
    }));
    onProgress?.(100);
    window.dispatchEvent(new Event("quran-offline-audio-updated"));
    return;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  // عند تعذّر معرفة الحجم الحقيقي نقدّره تلقائيًا وننمّيه مع التقدم حتى يستمر العدّاد بالعدّ
  let estimatedTotal = total ?? 2 * 1024 * 1024;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    chunks.push(value);
    received += value.byteLength;
    if (!total && received > estimatedTotal * 0.85) {
      estimatedTotal = received * 1.6;
    }
    const effectiveTotal = total ?? estimatedTotal;
    onProgress?.(Math.min(99, Math.round((received / effectiveTotal) * 100)));
  }

  const blob = new Blob(chunks as BlobPart[], {
    type: response.headers.get("content-type") || "audio/mpeg",
  });
  await cache.put(url, new Response(blob, {
    headers: { "Content-Type": response.headers.get("content-type") || "audio/mpeg" },
  }));
  onProgress?.(100);
  window.dispatchEvent(new Event("quran-offline-audio-updated"));
}

export async function downloadAllRecitations(
  type: RecitationType,
  numbers: number[],
  onProgress?: (completed: number, total: number) => void,
  signal?: AbortSignal,
) {
  for (let index = 0; index < numbers.length; index += 1) {
    const number = numbers[index] as number;
    // Already downloaded surahs are kept, so an interrupted download continues where it stopped.
    if (!(await isRecitationCached(type, number))) await downloadRecitation(type, number, undefined, signal);
    onProgress?.(index + 1, numbers.length);
  }
}

export async function removeCachedRecitation(type: RecitationType, number: number) {
  const cache = await getAudioCache();
  await cache.delete(getRecitationUrl(type, number));
  window.dispatchEvent(new Event("quran-offline-audio-updated"));
}

/** A playable address of the downloaded copy, or null when this surah has not been downloaded. */
export async function getCachedAudioObjectUrl(type: RecitationType, number: number) {
  const cache = await getAudioCache();
  const response = await cache.match(getRecitationUrl(type, number));
  return response ? URL.createObjectURL(await response.blob()) : null;
}
