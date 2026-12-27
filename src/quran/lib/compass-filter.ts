// Pure helpers that keep the Qibla compass calm when the phone's magnetic sensor is disturbed.

/** Signed shortest turn in degrees (-180..180] from one heading to another. */
export function shortestTurn(from: number, to: number): number {
  return ((to - from + 180) % 360 + 360) % 360 - 180;
}

/**
 * Follows the raw heading without its jitter: small jumps are mostly ignored,
 * a real turn of the phone is followed quickly. The result is continuous (not wrapped at 360).
 */
export function smoothHeading(previous: number | null, raw: number): number {
  if (previous === null || !Number.isFinite(previous)) return raw;
  const turn = shortestTurn(previous, raw);
  const weight = Math.min(0.6, Math.max(0.2, Math.abs(turn) / 40));
  return previous + turn * weight;
}

/** Widest distance in degrees between any recent reading and their average direction. */
export function headingSpread(samples: readonly number[]): number {
  if (samples.length === 0) return 0;
  let x = 0;
  let y = 0;
  for (const s of samples) {
    x += Math.cos(s * Math.PI / 180);
    y += Math.sin(s * Math.PI / 180);
  }
  const mean = Math.atan2(y, x) * 180 / Math.PI;
  return samples.reduce((max, s) => Math.max(max, Math.abs(shortestTurn(mean, s))), 0);
}

export const STEADY_MIN_SAMPLES = 5;

/** Readings count as steady within 8°, and stay steady until they wander past 14°. */
export function isHeadingSteady(samples: readonly number[], wasSteady: boolean): boolean {
  if (samples.length < STEADY_MIN_SAMPLES) return false;
  return headingSpread(samples) <= (wasSteady ? 14 : 8);
}

/** A tilted phone gives a wrong compass direction; it must lie roughly flat. */
export function isDeviceFlat(beta: number | null, gamma: number | null): boolean {
  if (beta === null || gamma === null || !Number.isFinite(beta) || !Number.isFinite(gamma)) return true;
  return Math.abs(beta) <= 40 && Math.abs(gamma) <= 40;
}
