// Exact CIE LAB conversion + Distinctness-Weighted Real-Pixel Palette Extraction,
// K-Means (LAB), and Mean Shift (LAB) baselines (ported from Emma's photo-palettizer).
import { rng } from './utils';

export type PalColor = { r: number; g: number; b: number; L: number; A: number; B: number };
export type PaletteMethod = 'distinct' | 'kmeans' | 'meanshift';

export function rgbToLab(r: number, g: number, b: number): [number, number, number] {
  let rf = r / 255;
  let gf = g / 255;
  let bf = b / 255;
  rf = rf > 0.04045 ? Math.pow((rf + 0.055) / 1.055, 2.4) : rf / 12.92;
  gf = gf > 0.04045 ? Math.pow((gf + 0.055) / 1.055, 2.4) : gf / 12.92;
  bf = bf > 0.04045 ? Math.pow((bf + 0.055) / 1.055, 2.4) : bf / 12.92;

  const x = (rf * 0.4124564 + gf * 0.3575761 + bf * 0.1804375) / 0.95047;
  const y = rf * 0.2126729 + gf * 0.7151522 + bf * 0.072175;
  const z = (rf * 0.0193339 + gf * 0.119192 + bf * 0.9503041) / 1.08883;

  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x), fy = f(y), fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const rf = r / 255, gf = g / 255, bf = b / 255;
  const max = Math.max(rf, gf, bf), min = Math.min(rf, gf, bf);
  const d = max - min;
  let h = 0;
  if (d > 1e-6) {
    if (max === rf) h = ((gf - bf) / d + (gf < bf ? 6 : 0)) / 6;
    else if (max === gf) h = ((bf - rf) / d + 2) / 6;
    else h = ((rf - gf) / d + 4) / 6;
  }
  return [h, max === 0 ? 0 : d / max, max];
}

// 2D pixel grid sample shared by every method (skips transparent alpha == 0 pixels as in palettize.py)
function samplePixels(srcData: Uint8ClampedArray, w: number, h: number): Uint32Array {
  const s = w * h > 320000 ? 2 : 1;
  const tmp: number[] = [];
  for (let y = 0; y < h; y += s) {
    for (let x = 0; x < w; x += s) {
      const p = (y * w + x) * 4;
      if (srcData[p + 3] === 0) continue;
      tmp.push((srcData[p] << 16) | (srcData[p + 1] << 8) | srcData[p + 2]);
    }
  }
  return Uint32Array.from(tmp);
}

// LAB for each unique sampled color (with counts), used by both baselines
function uniqueLab(rgb: Uint32Array) {
  const counts = new Map<number, number>();
  for (let i = 0; i < rgb.length; i++) counts.set(rgb[i], (counts.get(rgb[i]) || 0) + 1);
  const keys = Array.from(counts.keys());
  const lab = new Float32Array(keys.length * 3);
  const w = new Float32Array(keys.length);
  keys.forEach((key, i) => {
    const [L, A, B] = rgbToLab((key >> 16) & 255, (key >> 8) & 255, key & 255);
    lab[i * 3] = L; lab[i * 3 + 1] = A; lab[i * 3 + 2] = B;
    w[i] = counts.get(key)!;
  });
  return { keys, lab, w };
}

// Snap LAB centers to the nearest real pixel color (as in the Python baselines)
function snapCenters(centers: number[][], u: ReturnType<typeof uniqueLab>): PalColor[] {
  if (u.keys.length === 0) return [];
  const out: PalColor[] = [];
  const seen = new Set<number>();
  for (const c of centers) {
    let best = 0, bestD = Infinity;
    for (let i = 0; i < u.keys.length; i++) {
      const d = (u.lab[i * 3] - c[0]) ** 2 + (u.lab[i * 3 + 1] - c[1]) ** 2 + (u.lab[i * 3 + 2] - c[2]) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    }
    const key = u.keys[best];
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ r: (key >> 16) & 255, g: (key >> 8) & 255, b: key & 255, L: u.lab[best * 3], A: u.lab[best * 3 + 1], B: u.lab[best * 3 + 2] });
  }
  return out;
}

// K-means in LAB: k-means++ init, Lloyd iterations, best of 10 restarts (n_init = 10)
function kmeansPalette(rgb: Uint32Array, k: number): PalColor[] {
  const u = uniqueLab(rgb);
  const n = u.keys.length;
  k = Math.min(k, n);
  if (n === 0 || k <= 0) return [];
  let bestCenters: number[][] = [];
  let bestInertia = Infinity;
  const rand = rng(42);
  const total = u.w.reduce((a, b) => a + b, 0);
  for (let init = 0; init < 10; init++) {
    const centers: number[][] = [];
    let r = rand() * total, idx = 0;
    while ((r -= u.w[idx]) > 0 && idx < n - 1) idx++;
    centers.push([u.lab[idx * 3], u.lab[idx * 3 + 1], u.lab[idx * 3 + 2]]);
    const d2 = new Float64Array(n).fill(Infinity);
    while (centers.length < k) {
      const c = centers[centers.length - 1];
      let sum = 0;
      for (let i = 0; i < n; i++) {
        const d = (u.lab[i * 3] - c[0]) ** 2 + (u.lab[i * 3 + 1] - c[1]) ** 2 + (u.lab[i * 3 + 2] - c[2]) ** 2;
        if (d < d2[i]) d2[i] = d;
        sum += d2[i] * u.w[i];
      }
      let t = rand() * sum; idx = 0;
      while ((t -= d2[idx] * u.w[idx]) > 0 && idx < n - 1) idx++;
      centers.push([u.lab[idx * 3], u.lab[idx * 3 + 1], u.lab[idx * 3 + 2]]);
    }
    let inertia = 0;
    for (let it = 0; it < 30; it++) {
      inertia = 0;
      const sums = centers.map(() => [0, 0, 0, 0]);
      for (let i = 0; i < n; i++) {
        let best = 0, bd = Infinity;
        for (let j = 0; j < k; j++) {
          const c = centers[j];
          const d = (u.lab[i * 3] - c[0]) ** 2 + (u.lab[i * 3 + 1] - c[1]) ** 2 + (u.lab[i * 3 + 2] - c[2]) ** 2;
          if (d < bd) { bd = d; best = j; }
        }
        inertia += bd * u.w[i];
        const s4 = sums[best];
        s4[0] += u.lab[i * 3] * u.w[i]; s4[1] += u.lab[i * 3 + 1] * u.w[i]; s4[2] += u.lab[i * 3 + 2] * u.w[i]; s4[3] += u.w[i];
      }
      let moved = 0;
      centers.forEach((c, j) => {
        const s4 = sums[j];
        if (!s4[3]) return;
        const nc = [s4[0] / s4[3], s4[1] / s4[3], s4[2] / s4[3]];
        moved = Math.max(moved, Math.hypot(nc[0] - c[0], nc[1] - c[1], nc[2] - c[2]));
        centers[j] = nc;
      });
      if (moved < 1e-3) break;
    }
    if (inertia < bestInertia) { bestInertia = inertia; bestCenters = centers.map((c) => [...c]); }
  }
  return snapCenters(bestCenters, u);
}

// Mean shift in LAB: flat kernel, bandwidth 14, ≤12k fit subsample & rounded bin seeds (matching meanshift_palette.py)
function meanshiftPalette(rgb: Uint32Array): PalColor[] {
  if (rgb.length === 0) return [];
  const bw = 14;
  let fitRgb = rgb;
  if (rgb.length > 12000) {
    const rand = rng(42);
    fitRgb = new Uint32Array(12000);
    const step = rgb.length / 12000;
    for (let i = 0; i < 12000; i++) fitRgb[i] = rgb[Math.min(rgb.length - 1, Math.floor((i + rand()) * step))];
  }
  const u = uniqueLab(fitRgb);
  const n = u.keys.length;
  if (n === 0) return [];
  const cell = (v: number) => Math.round(v / bw);
  const grid = new Map<string, number[]>();
  for (let i = 0; i < n; i++) {
    const key = `${cell(u.lab[i * 3])},${cell(u.lab[i * 3 + 1])},${cell(u.lab[i * 3 + 2])}`;
    let arr = grid.get(key);
    if (!arr) grid.set(key, (arr = []));
    arr.push(i);
  }
  const seeds: number[][] = [];
  grid.forEach((_idxs, key) => {
    const [gx, gy, gz] = key.split(',').map(Number);
    seeds.push([gx * bw, gy * bw, gz * bw]);
  });
  const modes: { c: number[]; pop: number }[] = [];
  for (const s0 of seeds) {
    let c = s0, pop = 0;
    for (let it = 0; it < 300; it++) {
      let L = 0, A = 0, B = 0, W = 0;
      const cx = cell(c[0]), cy = cell(c[1]), cz = cell(c[2]);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
        const arr = grid.get(`${cx + dx},${cy + dy},${cz + dz}`);
        if (!arr) continue;
        for (const i of arr) {
          const d = (u.lab[i * 3] - c[0]) ** 2 + (u.lab[i * 3 + 1] - c[1]) ** 2 + (u.lab[i * 3 + 2] - c[2]) ** 2;
          if (d <= bw * bw) { L += u.lab[i * 3] * u.w[i]; A += u.lab[i * 3 + 1] * u.w[i]; B += u.lab[i * 3 + 2] * u.w[i]; W += u.w[i]; }
        }
      }
      if (!W) break;
      const nc = [L / W, A / W, B / W];
      pop = W;
      const shift = Math.hypot(nc[0] - c[0], nc[1] - c[1], nc[2] - c[2]);
      c = nc;
      if (shift < 1e-3 * bw) break;
    }
    if (pop) modes.push({ c, pop });
  }
  modes.sort((a, b) => b.pop - a.pop);
  const kept: number[][] = [];
  for (const m of modes) {
    if (kept.every((k2) => Math.hypot(k2[0] - m.c[0], k2[1] - m.c[1], k2[2] - m.c[2]) >= bw)) kept.push(m.c);
  }
  return snapCenters(kept.slice(0, 64), u);
}

// Distinctness-weighted real-pixel selection: quantized bins snapped to real pixels + greedy LAB objective
function distinctPalette(
  srcData: Uint8ClampedArray,
  w: number,
  h: number,
  k: number,
  distWeight: number,
  freqWeight: number,
  quantStep: number,
  minSep: number,
): PalColor[] {
  const binTotals = new Map<number, number>();
  const binBestReal = new Map<number, { rgb: number; count: number; map: Map<number, number> }>();

  const s = w * h > 320000 ? 2 : 1;
  for (let y = 0; y < h; y += s) {
    for (let x = 0; x < w; x += s) {
      const p = (y * w + x) * 4;
      if (srcData[p + 3] === 0) continue;
      const r = srcData[p], g = srcData[p + 1], b = srcData[p + 2];
      const qr = Math.floor(r / quantStep) * quantStep;
      const qg = Math.floor(g / quantStep) * quantStep;
      const qb = Math.floor(b / quantStep) * quantStep;
      const qKey = (qr << 16) | (qg << 8) | qb;
      const realKey = (r << 16) | (g << 8) | b;

      binTotals.set(qKey, (binTotals.get(qKey) || 0) + 1);
      let entry = binBestReal.get(qKey);
      if (!entry) {
        const m = new Map<number, number>();
        m.set(realKey, 1);
        binBestReal.set(qKey, { rgb: realKey, count: 1, map: m });
      } else {
        const nc = (entry.map.get(realKey) || 0) + 1;
        entry.map.set(realKey, nc);
        if (nc > entry.count) {
          entry.count = nc;
          entry.rgb = realKey;
        }
      }
    }
  }

  const minPixels = Math.max(4, Math.round(40 / (s * s)));
  const keptBins = Array.from(binTotals.entries())
    .filter(([, cnt]) => cnt >= minPixels)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5000);

  const repCounts = new Map<number, number>();
  for (const [qKey, cnt] of keptBins) {
    const rep = binBestReal.get(qKey)!.rgb;
    repCounts.set(rep, (repCounts.get(rep) || 0) + cnt);
  }

  const candidates = Array.from(repCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([rgb, cnt]) => {
      const r = (rgb >> 16) & 255;
      const g = (rgb >> 8) & 255;
      const b = rgb & 255;
      const [L, A, B] = rgbToLab(r, g, b);
      return { r, g, b, cnt, L, A, B };
    });

  if (candidates.length === 0) return [];

  const maxLog = Math.log1p(candidates[0].cnt) + 1e-9;
  const freqScores = candidates.map((c) => Math.log1p(c.cnt) / maxLog);

  const selected: number[] = [0];
  const used = new Uint8Array(candidates.length);
  used[0] = 1;
  const minDists = new Float32Array(candidates.length).fill(1e9);

  const targetK = Math.min(k, candidates.length);
  while (selected.length < targetK) {
    const last = candidates[selected[selected.length - 1]];
    let maxMinD = 1e-9;
    for (let i = 0; i < candidates.length; i++) {
      if (used[i]) continue;
      const c = candidates[i];
      const d = Math.hypot(c.L - last.L, c.A - last.A, c.B - last.B);
      if (d < minDists[i]) minDists[i] = d;
      if (minDists[i] > maxMinD) maxMinD = minDists[i];
    }
    let bestIdx = -1;
    let bestScore = -1;
    for (let i = 0; i < candidates.length; i++) {
      if (used[i]) continue;
      const distScore = minDists[i] / maxMinD;
      let score = distWeight * distScore + freqWeight * freqScores[i];
      if (minDists[i] < minSep) score *= 0.35;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    if (bestIdx < 0) break;
    selected.push(bestIdx);
    used[bestIdx] = 1;
  }

  return selected.map((idx) => candidates[idx]);
}

/** Sort vivid hues by rainbow order, then low-saturation neutrals by brightness. */
export function rainbowSort(palRaw: PalColor[]): PalColor[] {
  const withHsv = palRaw.map((c) => ({ c, hsv: rgbToHsv(c.r, c.g, c.b) }));
  const chroma = withHsv.filter((x) => x.hsv[1] >= 0.08).sort((a, b) => a.hsv[0] - b.hsv[0]).map((x) => x.c);
  const neutral = withHsv.filter((x) => x.hsv[1] < 0.08).sort((a, b) => b.hsv[2] - a.hsv[2]).map((x) => x.c);
  return [...chroma, ...neutral];
}

export function selectPalette(
  method: PaletteMethod,
  srcData: Uint8ClampedArray,
  w: number,
  h: number,
  k: number,
  distWeight: number,
  freqWeight: number,
  quantStep: number,
  minSep: number,
): PalColor[] {
  if (method === 'kmeans') return rainbowSort(kmeansPalette(samplePixels(srcData, w, h), k));
  if (method === 'meanshift') return rainbowSort(meanshiftPalette(samplePixels(srcData, w, h)));
  return rainbowSort(distinctPalette(srcData, w, h, k, distWeight, freqWeight, quantStep, minSep));
}
