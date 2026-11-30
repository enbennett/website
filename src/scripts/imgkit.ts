// Small, dependency-free image-processing toolkit for the Darkroom demos.
// Everything works on Float32 grayscale arrays (0–255) or RGBA byte arrays and runs in the browser.
import { rng, sampleRamp, type RGBTuple } from './utils';

export { rng };

export type Gray = { w: number; h: number; d: Float32Array };
export type RGB = { w: number; h: number; d: Uint8ClampedArray };

export const SOBEL_X = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
export const SOBEL_Y = [-1, -2, -1, 0, 0, 0, 1, 2, 1];

const MAGMA_STOPS: readonly RGBTuple[] = [
  [0, 0, 4],
  [40, 11, 84],
  [101, 21, 110],
  [159, 42, 99],
  [212, 72, 66],
  [245, 125, 21],
  [250, 193, 39],
  [252, 253, 191],
];

const cache = new Map<string, Promise<RGB>>();

/** Load an image (scaled so its longest side is ≤ maxDim) as RGBA pixels. */
export function loadRGB(url: string, maxDim = 480): Promise<RGB> {
  const key = `${url}@${maxDim}`;
  if (!cache.has(key)) {
    const p = new Promise<RGB>((resolve, reject) => {
      const im = new Image();
      im.onload = () => {
        const s = Math.min(1, maxDim / Math.max(im.naturalWidth, im.naturalHeight));
        const w = Math.max(1, Math.round(im.naturalWidth * s));
        const h = Math.max(1, Math.round(im.naturalHeight * s));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d', { willReadFrequently: true })!;
        ctx.drawImage(im, 0, 0, w, h);
        resolve({ w, h, d: ctx.getImageData(0, 0, w, h).data });
      };
      im.onerror = (err) => {
        cache.delete(key);
        reject(err);
      };
      im.src = url;
    });
    cache.set(key, p);
  }
  return cache.get(key)!;
}

/** Luminance-weighted grayscale (same weights as my CS 7650 rgb2gray). */
export function toGray(img: RGB): Gray {
  const d = new Float32Array(img.w * img.h);
  for (let i = 0, p = 0; i < d.length; i++, p += 4) d[i] = 0.2989 * img.d[p] + 0.5871 * img.d[p + 1] + 0.114 * img.d[p + 2];
  return { w: img.w, h: img.h, d };
}

export function channel(img: RGB, c: 0 | 1 | 2): Gray {
  const d = new Float32Array(img.w * img.h);
  for (let i = 0, p = c; i < d.length; i++, p += 4) d[i] = img.d[p];
  return { w: img.w, h: img.h, d };
}

export function clone(g: Gray): Gray {
  return { w: g.w, h: g.h, d: new Float32Array(g.d) };
}

/** Draw a grayscale image; values are clipped to 0–255 unless a range is given (then stretched). */
export function drawGray(canvas: HTMLCanvasElement, g: Gray, range?: [number, number]) {
  canvas.width = g.w;
  canvas.height = g.h;
  const ctx = canvas.getContext('2d')!;
  const out = ctx.createImageData(g.w, g.h);
  const [lo, hi] = range || [0, 255];
  const k = 255 / Math.max(hi - lo, 1e-6);
  for (let i = 0, p = 0; i < g.d.length; i++, p += 4) {
    const v = Math.max(0, Math.min(255, (g.d[i] - lo) * k));
    out.data[p] = out.data[p + 1] = out.data[p + 2] = v;
    out.data[p + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
}

/** Draw a scalar field with a perceptual heat colormap (magma-ish). */
export function drawHeat(canvas: HTMLCanvasElement, g: Gray, range?: [number, number]) {
  canvas.width = g.w;
  canvas.height = g.h;
  const ctx = canvas.getContext('2d')!;
  const out = ctx.createImageData(g.w, g.h);
  let [lo, hi] = range || minMax(g.d);
  if (hi - lo < 1e-9) hi = lo + 1;
  for (let i = 0, p = 0; i < g.d.length; i++, p += 4) {
    const t = Math.max(0, Math.min(1, (g.d[i] - lo) / (hi - lo)));
    const [r, gg, b] = magma(t);
    out.data[p] = r;
    out.data[p + 1] = gg;
    out.data[p + 2] = b;
    out.data[p + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
}

export function drawRGB(canvas: HTMLCanvasElement, img: RGB) {
  canvas.width = img.w;
  canvas.height = img.h;
  const ctx = canvas.getContext('2d')!;
  const out = ctx.createImageData(img.w, img.h);
  out.data.set(img.d);
  ctx.putImageData(out, 0, 0);
}

export function magma(t: number): [number, number, number] {
  return sampleRamp(MAGMA_STOPS, t);
}

export function minMax(a: Float32Array): [number, number] {
  let lo = Infinity,
    hi = -Infinity;
  for (let i = 0; i < a.length; i++) {
    if (a[i] < lo) lo = a[i];
    if (a[i] > hi) hi = a[i];
  }
  return [lo, hi];
}

export function histogram(g: Gray): Float64Array {
  const h = new Float64Array(256);
  for (let i = 0; i < g.d.length; i++) h[Math.max(0, Math.min(255, Math.round(g.d[i])))]++;
  return h;
}

/** Percentile of the intensity distribution, from its histogram. */
export function percentile(hist: Float64Array, q: number): number {
  const total = hist.reduce((a, b) => a + b, 0);
  if (total === 0) return 0;
  let acc = 0;
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc >= q * total) return v;
  }
  return 255;
}

/** Otsu: between-class variance for thresholds t ∈ [1, 254], matching CS 7650 otsu.py. */
export function otsuCurve(hist: Float64Array): { sigmaB: Float64Array; best: number } {
  const total = hist.reduce((a, b) => a + b, 0);
  const sigmaB = new Float64Array(256);
  if (total === 0) return { sigmaB, best: 1 };
  let sumAll = 0;
  for (let v = 0; v < 256; v++) sumAll += v * hist[v];
  let w0 = hist[0],
    sum0 = 0,
    best = 1;
  for (let t = 1; t <= 254; t++) {
    w0 += hist[t];
    sum0 += t * hist[t];
    const w1 = total - w0;
    if (w0 === 0 || w1 === 0) continue;
    const mu0 = sum0 / w0;
    const mu1 = (sumAll - sum0) / w1;
    sigmaB[t] = (w0 / total) * (w1 / total) * (mu0 - mu1) ** 2;
    if (sigmaB[t] > sigmaB[best]) best = t;
  }
  return { sigmaB, best };
}

export function gaussianKernel(sigma: number): Float32Array {
  const r = Math.max(1, Math.ceil(3 * sigma));
  const k = new Float32Array(2 * r + 1);
  let s = 0;
  for (let i = -r; i <= r; i++) s += k[i + r] = Math.exp(-(i * i) / (2 * sigma * sigma));
  for (let i = 0; i < k.length; i++) k[i] /= s;
  return k;
}

/** Reflect an index safely into [0, n - 1] even when the offset exceeds n. */
function reflectIndex(i: number, n: number): number {
  if (n <= 1) return 0;
  while (i < 0 || i >= n) i = i < 0 ? -i - 1 : 2 * n - i - 1;
  return i;
}

/** Separable convolution with reflected borders. */
export function convolveSeparable(g: Gray, kx: Float32Array, ky: Float32Array = kx): Gray {
  const { w, h } = g;
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  const rx = (kx.length - 1) / 2;
  const ry = (ky.length - 1) / 2;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let k = -rx; k <= rx; k++) s += kx[k + rx] * g.d[y * w + reflectIndex(x + k, w)];
      tmp[y * w + x] = s;
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let k = -ry; k <= ry; k++) s += ky[k + ry] * tmp[reflectIndex(y + k, h) * w + x];
      out[y * w + x] = s;
    }
  return { w, h, d: out };
}

export const blur = (g: Gray, sigma: number) => (sigma <= 0 ? clone(g) : convolveSeparable(g, gaussianKernel(sigma)));

/** General 3×3 convolution (kernel in row-major order), reflected borders. */
export function convolve3(g: Gray, k: number[]): Gray {
  const { w, h } = g;
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) s += k[(j + 1) * 3 + (i + 1)] * g.d[reflectIndex(y + j, h) * w + reflectIndex(x + i, w)];
      out[y * w + x] = s;
    }
  return { w, h, d: out };
}

/** Central-difference gradients. */
export function gradients(g: Gray): { ix: Gray; iy: Gray } {
  return {
    ix: convolve3(g, [0, 0, 0, -0.5, 0, 0.5, 0, 0, 0]),
    iy: convolve3(g, [0, -0.5, 0, 0, 0, 0, 0, 0.5, 0]),
  };
}

export function mse(a: Gray, b: Gray): number {
  let s = 0;
  for (let i = 0; i < a.d.length; i++) s += (a.d[i] - b.d[i]) ** 2;
  return s / a.d.length;
}

/** Mount a demo once its element scrolls near the viewport (keeps the page fast). */
export function whenVisible(el: Element, fn: () => void | Promise<void>) {
  const run = () => {
    try {
      const res = fn();
      if (res && typeof res.catch === 'function') {
        res.catch((err) => console.warn('Demo failed to initialize:', err));
      }
    } catch (err) {
      console.warn('Demo failed to initialize:', err);
    }
  };
  if (!('IntersectionObserver' in window)) return run();
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        run();
      }
    },
    { rootMargin: '300px' },
  );
  io.observe(el);
}

/** Debounce slider input so heavy demos only recompute when the user pauses. */
export function debounce<T extends (...a: any[]) => void>(fn: T, ms = 60) {
  let t = 0;
  return (...a: Parameters<T>) => {
    window.clearTimeout(t);
    t = window.setTimeout(() => fn(...a), ms);
  };
}
