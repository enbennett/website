// Sparse Graph Integral Histogram (S-GIH) search, written for the website from the method
// described in Bennett et al., SPIE DCS 2025 and JARS 2026. Runs on a procedurally generated
// city; no sponsor code or data.
export const W = 4096, H = 3072; // world units (≈ a 4 km × 3 km city at 1 m)
export const CELL = 32; // lookup-grid compression factor
export const VIEW = 0.25; // canvas pixels per world unit
export const GW = W / CELL, GH = H / CELL; // 128 × 96 grid
export const QW = 20, QH = 16; // query window in cells (4×4 sub-windows of 5×4 cells)
export const BINS = 256;

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// ---- procedural city: districts with their own street grid, rotation and density ----
export function makeCity(n: number) {
  const r = rng(42);
  const D = Array.from({ length: 60 }, () => ({
    x: r() * W, y: r() * H, a: r() * Math.PI, s: 5 + r() * 5, p: 0.55 + r() * 0.4, st: 3 + Math.floor(r() * 3),
  }));
  // which district owns each lookup cell (a coarse Voronoi map)
  const owner = new Uint8Array(GW * GH);
  const lo = D.map(() => [Infinity, Infinity, -Infinity, -Infinity]);
  for (let gy = 0; gy < GH; gy++)
    for (let gx = 0; gx < GW; gx++) {
      const px = (gx + 0.5) * CELL, py = (gy + 0.5) * CELL;
      let best = 0, bd = Infinity;
      for (let i = 0; i < D.length; i++) {
        const d = (D[i].x - px) ** 2 + (D[i].y - py) ** 2;
        if (d < bd) { bd = d; best = i; }
      }
      owner[gy * GW + gx] = best;
      const bb = lo[best];
      bb[0] = Math.min(bb[0], gx * CELL); bb[1] = Math.min(bb[1], gy * CELL);
      bb[2] = Math.max(bb[2], (gx + 1) * CELL); bb[3] = Math.max(bb[3], (gy + 1) * CELL);
    }
  // fill every lot of every district's rotated street grid
  const fill = (f: number) => {
    const xs: number[] = [], ys: number[] = [];
    const jr = rng(7);
    D.forEach((d, di) => {
      const s = d.s * f, c = Math.cos(d.a), sn = Math.sin(d.a), bb = lo[di];
      if (!isFinite(bb[0])) return;
      const corners = [[bb[0], bb[1]], [bb[2], bb[1]], [bb[0], bb[3]], [bb[2], bb[3]]];
      const us = corners.map(([x, y]) => (x * c + y * sn) / s), vs = corners.map(([x, y]) => (-x * sn + y * c) / s);
      for (let u = Math.floor(Math.min(...us)); u <= Math.ceil(Math.max(...us)); u++)
        for (let v = Math.floor(Math.min(...vs)); v <= Math.ceil(Math.max(...vs)); v++) {
          if (((u % d.st) + d.st) % d.st === 0 || ((v % (d.st + 1)) + d.st + 1) % (d.st + 1) === 0) continue; // streets
          const h = Math.sin((di * 7919 + u * 104729 + v * 1299709) * 0.0001) * 43758.5453;
          if (h - Math.floor(h) > d.p) continue; // empty lot
          const x = (u * c - v * sn) * s + (jr() - 0.5) * 0.15 * s, y = (u * sn + v * c) * s + (jr() - 0.5) * 0.15 * s;
          if (x < 0 || y < 0 || x >= W || y >= H) continue;
          if (owner[Math.floor(y / CELL) * GW + Math.floor(x / CELL)] !== di) continue;
          xs.push(x); ys.push(y);
        }
    });
    return { xs, ys };
  };
  let out = fill(1);
  out = fill(Math.sqrt(out.xs.length / n)); // rescale the street spacing to hit the target count
  return { xs: Float32Array.from(out.xs), ys: Float32Array.from(out.ys), n: out.xs.length };
}

// 8-bit directional code: bit d is set if any neighbor within R lies in sector d
export function codes(xs: Float32Array, ys: Float32Array, R = 18) {
  const n = xs.length, B = 18, bw = Math.ceil(W / B), bh = Math.ceil(H / B);
  const head = new Int32Array(bw * bh).fill(-1), next = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const b = Math.floor(ys[i] / B) * bw + Math.floor(xs[i] / B);
    next[i] = head[b]; head[b] = i;
  }
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const cx = Math.floor(xs[i] / B), cy = Math.floor(ys[i] / B);
    let code = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const bx = cx + dx, by = cy + dy;
      if (bx < 0 || by < 0 || bx >= bw || by >= bh) continue;
      for (let j = head[by * bw + bx]; j >= 0; j = next[j]) {
        if (j === i) continue;
        const ex = xs[j] - xs[i], ey = ys[j] - ys[i];
        if (ex * ex + ey * ey > R * R) continue;
        code |= 1 << (Math.floor(((Math.atan2(ey, ex) + Math.PI) / (2 * Math.PI)) * 8) & 7);
      }
    }
    out[i] = code;
  }
  return out;
}

// integral histogram over the compressed lookup grid: I[(gy+1, gx+1)][bin]
export function integral(xs: Float32Array, ys: Float32Array, c: Uint8Array) {
  const I = new Uint32Array((GW + 1) * (GH + 1) * BINS);
  for (let i = 0; i < xs.length; i++) {
    const gx = Math.floor(xs[i] / CELL) + 1, gy = Math.floor(ys[i] / CELL) + 1;
    I[(gy * (GW + 1) + gx) * BINS + c[i]]++;
  }
  for (let y = 1; y <= GH; y++)
    for (let x = 1; x <= GW; x++) {
      const o = (y * (GW + 1) + x) * BINS, up = ((y - 1) * (GW + 1) + x) * BINS, lf = (y * (GW + 1) + x - 1) * BINS, ul = ((y - 1) * (GW + 1) + x - 1) * BINS;
      for (let b = 0; b < BINS; b++) I[o + b] += I[up + b] + I[lf + b] - I[ul + b];
    }
  return I;
}

// 4×4 BoGA descriptor of a window from the integral histogram: 4 lookups per requested bin
export function descFromIntegral(I: Uint32Array, wx: number, wy: number, out: Float32Array, qIdx: Int32Array) {
  const sw = QW / 4, sh = QH / 4;
  for (let k = 0; k < qIdx.length; k++) {
    const idx = qIdx[k], sub = idx >> 8, t = idx & 255;
    const x0 = wx + (sub & 3) * sw, y0 = wy + (sub >> 2) * sh, x1 = x0 + sw, y1 = y0 + sh;
    out[idx] = I[(y1 * (GW + 1) + x1) * BINS + t] - I[(y0 * (GW + 1) + x1) * BINS + t] - I[(y1 * (GW + 1) + x0) * BINS + t] + I[(y0 * (GW + 1) + x0) * BINS + t];
  }
}
// node count per window from a 1-bin integral (for normalization)
export function countIntegral(xs: Float32Array, ys: Float32Array) {
  const N = new Uint32Array((GW + 1) * (GH + 1));
  for (let i = 0; i < xs.length; i++) N[(Math.floor(ys[i] / CELL) + 1) * (GW + 1) + Math.floor(xs[i] / CELL) + 1]++;
  for (let y = 1; y <= GH; y++) for (let x = 1; x <= GW; x++) N[y * (GW + 1) + x] += N[(y - 1) * (GW + 1) + x] + N[y * (GW + 1) + x - 1] - N[(y - 1) * (GW + 1) + x - 1];
  return N;
}

// naive baseline: rescan every node for a window
export function descNaive(xs: Float32Array, ys: Float32Array, c: Uint8Array, wx: number, wy: number, out: Float32Array) {
  out.fill(0);
  const X0 = wx * CELL, Y0 = wy * CELL, sw = (QW / 4) * CELL, sh = (QH / 4) * CELL;
  for (let i = 0; i < xs.length; i++) {
    const u = xs[i] - X0, v = ys[i] - Y0;
    if (u < 0 || v < 0 || u >= QW * CELL || v >= QH * CELL) continue;
    out[(Math.floor(v / sh) * 4 + Math.floor(u / sw)) * BINS + c[i]]++;
  }
}

// histogram intersection, normalized by the larger mass: only the query's non-empty bins matter
export const intersect = (qIdx: Int32Array, qVal: Float32Array, qMass: number, w: Float32Array, wMass: number) => {
  let s = 0;
  for (let k = 0; k < qIdx.length; k++) { const v = w[qIdx[k]]; s += v < qVal[k] ? v : qVal[k]; }
  return s / Math.max(qMass, wMass, 1);
};


/** Full 4×4×256 descriptor from the integral histogram (for display). */
export function descFull(I: Uint32Array, wx: number, wy: number, out: Float32Array) {
  const sw = QW / 4, sh = QH / 4;
  for (let sub = 0; sub < 16; sub++) {
    const x0 = wx + (sub & 3) * sw, y0 = wy + (sub >> 2) * sh, x1 = x0 + sw, y1 = y0 + sh;
    const a = (y1 * (GW + 1) + x1) * BINS, b = (y0 * (GW + 1) + x1) * BINS, c = (y1 * (GW + 1) + x0) * BINS, d = (y0 * (GW + 1) + x0) * BINS;
    for (let t = 0; t < BINS; t++) out[sub * BINS + t] = I[a + t] - I[b + t] - I[c + t] + I[d + t];
  }
}

/** Colour per 8-bit code: warmth = how many directions hold a neighbour (block edges vs. interiors). */
export function codeColor(code: number): [number, number, number] {
  let k = 0;
  for (let c = code; c; c >>= 1) k += c & 1;
  const t = k / 8;
  const stops = [[70, 90, 170], [90, 170, 190], [150, 210, 140], [240, 200, 90], [250, 140, 90]];
  const x = t * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(x)), f = x - i;
  return [0, 1, 2].map((j) => Math.round(stops[i][j] + (stops[i + 1][j] - stops[i][j]) * f)) as [number, number, number];
}

/** Neighbour list for one node (brute force over a small candidate set). */
export function neighbours(xs: Float32Array, ys: Float32Array, i: number, R = 11) {
  const out: number[] = [];
  for (let j = 0; j < xs.length; j++) {
    if (j === i) continue;
    const ex = xs[j] - xs[i], ey = ys[j] - ys[i];
    if (ex * ex + ey * ey <= R * R) out.push(j);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Faithful toy version of S-GIH (JARS 2026, §3.3, Alg. 1–2) on a small grid, for the walkthrough:
// a lookup matrix M_G whose node indices propagate right and down (pseudo-nodes where they
// collide) and a histogram list H_G with one integral histogram per node / pseudo-node.
// ---------------------------------------------------------------------------------------------
export type ToyNode = { x: number; y: number; a: number };
export type ToyStep = { row: number; col: number; id: number; kind: 'node' | 'pseudo'; a: number; left: number; up: number; ul: number };
export type Toy = { w: number; h: number; k: number; nodes: ToyNode[]; M: Int32Array; Hl: Int32Array[]; steps: ToyStep[] };

export function buildToy(w: number, h: number, k: number, nodes: ToyNode[]): Toy {
  const at = new Int32Array(w * h).fill(-1);
  nodes.forEach((n, i) => (at[n.y * w + n.x] = i));
  const M = new Int32Array(w * h).fill(-1);
  const Hl: Int32Array[] = [];
  const steps: ToyStep[] = [];
  const get = (r: number, c: number) => (r < 0 || c < 0 ? -1 : M[r * w + c]);
  const hist = (id: number) => (id < 0 ? new Int32Array(k) : Hl[id]);
  let prev = new Int32Array(w).fill(-1);
  for (let r = 0; r < h; r++) {
    const row = Int32Array.from(prev);
    let j0 = -1;
    for (let c = 0; c < w; c++) if (at[r * w + c] >= 0) { j0 = c; break; }
    if (j0 >= 0) {
      for (let c = j0; c < w; c++) {
        const node = at[r * w + c];
        const isNew = c === j0 || node >= 0 || prev[c] !== prev[c - 1];
        if (isNew) {
          const id = Hl.length;
          const left = c > 0 ? row[c - 1] : -1, up = prev[c], ul = c > 0 ? prev[c - 1] : -1;
          const H = new Int32Array(k);
          const a = node >= 0 ? nodes[node].a : -1;
          if (a >= 0) H[a]++;
          const L = hist(left), U = hist(up), UL = hist(ul);
          for (let b = 0; b < k; b++) H[b] += L[b] + U[b] - UL[b];
          Hl.push(H);
          row[c] = id;
          steps.push({ row: r, col: c, id, kind: node >= 0 ? 'node' : 'pseudo', a, left, up, ul });
        } else row[c] = row[c - 1];
      }
    }
    M.set(row, r * w);
    prev = row;
  }
  void get;
  return { w, h, k, nodes, M, Hl, steps };
}

/** Region histogram for cells [x0..x1] × [y0..y1] from four corner lookups. */
export function toyQuery(t: Toy, x0: number, y0: number, x1: number, y1: number) {
  const id = (r: number, c: number) => (r < 0 || c < 0 ? -1 : t.M[r * t.w + c]);
  const D = id(y1, x1), B = id(y0 - 1, x1), C = id(y1, x0 - 1), A = id(y0 - 1, x0 - 1);
  const H = (i: number) => (i < 0 ? new Int32Array(t.k) : t.Hl[i]);
  const out = new Int32Array(t.k);
  for (let b = 0; b < t.k; b++) out[b] = H(D)[b] - H(B)[b] - H(C)[b] + H(A)[b];
  return { D, B, C, A, out, hD: H(D), hB: H(B), hC: H(C), hA: H(A) };
}
