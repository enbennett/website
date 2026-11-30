export type RGBTuple = readonly [number, number, number];

/** Deterministic 32-bit LCG pseudo-random number generator yielding floats in [0, 1). */
export function rng(seed = 7): () => number {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Linearly interpolate a color along a precomputed RGB stop table for t ∈ [0, 1]. */
export function sampleRamp(stops: readonly RGBTuple[], t: number): [number, number, number] {
  const c = t <= 0 ? 0 : t >= 1 ? 1 : t;
  const x = c * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  const f = x - i;
  const a = stops[i];
  const b = stops[i + 1];
  return [
    Math.round(a[0] + (b[0] - a[0]) * f),
    Math.round(a[1] + (b[1] - a[1]) * f),
    Math.round(a[2] + (b[2] - a[2]) * f),
  ];
}
