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

/** Pruning radius scaled to local building spacing (JARS 2026 Eq. 2: d_max = α / r_spatial). */
export const pruneRadius = (n: number) => Math.max(8, Math.min(26, 18 * Math.sqrt(60000 / Math.max(n, 1))));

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

/** Empty-circumcircle test along the perpendicular bisector of (i, j) so only true Delaunay edges survive. */
function isDelaunayEdge(
  xs: Float32Array,
  ys: Float32Array,
  head: Int32Array,
  next: Int32Array,
  bw: number,
  bh: number,
  B: number,
  i: number,
  j: number,
): boolean {
  const xi = xs[i], yi = ys[i], xj = xs[j], yj = ys[j];
  const dx = xj - xi, dy = yj - yi, d2 = dx * dx + dy * dy;
  if (d2 === 0) return false;
  const d = Math.sqrt(d2), ux = dx / d, uy = dy / d, nx = -uy, ny = ux;
  const mx = 0.5 * (xi + xj), my = 0.5 * (yi + yj), h2 = 0.25 * d2;
  let tMin = -1e9, tMax = 1e9;
  const cx = Math.floor(mx / B), cy = Math.floor(my / B);
  for (let by = cy - 1; by <= cy + 1; by++) {
    if (by < 0 || by >= bh) continue;
    for (let bx = cx - 1; bx <= cx + 1; bx++) {
      if (bx < 0 || bx >= bw) continue;
      for (let k = head[by * bw + bx]; k >= 0; k = next[k]) {
        if (k === i || k === j) continue;
        const rx = xs[k] - mx, ry = ys[k] - my;
        const xk = rx * ux + ry * uy, yk = rx * nx + ry * ny;
        const num = xk * xk + yk * yk - h2;
        if (Math.abs(yk) < 1e-6) {
          if (num < -1e-6) return false;
          continue;
        }
        const t = num / (2 * yk);
        if (yk > 0) {
          if (t < tMax) tMax = t;
        } else if (t > tMin) {
          tMin = t;
        }
        if (tMin >= tMax - 1e-5) return false;
      }
    }
  }
  return tMin < tMax - 1e-5;
}

/** 8-bit directional code over distance-pruned Delaunay edges (sectors centered on k·45° as in graph.py). */
export function codes(xs: Float32Array, ys: Float32Array, R = pruneRadius(xs.length)) {
  const n = xs.length, B = Math.max(4, R), bw = Math.ceil(W / B) + 1, bh = Math.ceil(H / B) + 1;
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
        if (!isDelaunayEdge(xs, ys, head, next, bw, bh, B, i, j)) continue;
        const sec = ((Math.round(Math.atan2(ey, ex) / (Math.PI / 4)) % 8) + 8) & 7;
        code |= 1 << sec;
      }
    }
    out[i] = code;
  }
  return out;
}

/** Pruned Delaunay neighbors of node i within radius R (used by Step 1 inspector). */
export function neighbours(xs: Float32Array, ys: Float32Array, i: number, R = pruneRadius(xs.length)) {
  const cand: number[] = [];
  for (let j = 0; j < xs.length; j++) {
    if (j === i) continue;
    const ex = xs[j] - xs[i], ey = ys[j] - ys[i];
    if (ex * ex + ey * ey <= 4 * R * R) cand.push(j);
  }
  const out: number[] = [];
  for (const j of cand) {
    const xi = xs[i], yi = ys[i], xj = xs[j], yj = ys[j];
    const dx = xj - xi, dy = yj - yi, d2 = dx * dx + dy * dy;
    if (d2 > R * R || d2 === 0) continue;
    const d = Math.sqrt(d2), ux = dx / d, uy = dy / d, nx = -uy, ny = ux;
    const mx = 0.5 * (xi + xj), my = 0.5 * (yi + yj), h2 = 0.25 * d2;
    let tMin = -1e9, tMax = 1e9, ok = true;
    for (const k of cand) {
      if (k === j) continue;
      const rx = xs[k] - mx, ry = ys[k] - my;
      const xk = rx * ux + ry * uy, yk = rx * nx + ry * ny;
      const num = xk * xk + yk * yk - h2;
      if (Math.abs(yk) < 1e-6) { if (num < -1e-6) { ok = false; break; } continue; }
      const t = num / (2 * yk);
      if (yk > 0) { if (t < tMax) tMax = t; }
      else if (t > tMin) tMin = t;
      if (tMin >= tMax - 1e-5) { ok = false; break; }
    }
    if (ok) out.push(j);
  }
  return out;
}

export type SgihStructure = {
  M: Int32Array;       // (GW + 1) × (GH + 1) lookup matrix M_G (row 0 / col 0 = sentinel ID 0)
  H: Uint32Array;      // numIds × BINS sparse histogram list H_G (ID 0 = all-zero vector)
  totals: Uint32Array; // total node mass per H_G ID for exact O(1) window mass lookup
  numIds: number;
};

/**
 * Full-city Sparse Graph Integral Histogram (JARS 2026 §3.3, Alg. 1–2):
 * builds lookup matrix M_G with right/down ID propagation + collision pseudo-nodes
 * and sparse histogram list H_G with one 256-bin cumulative histogram per unique ID.
 */
export function buildSgih(xs: Float32Array, ys: Float32Array, c: Uint8Array): SgihStructure {
  const nCells = GW * GH;
  const cellHead = new Int32Array(nCells).fill(-1);
  const cellNext = new Int32Array(xs.length);
  for (let i = 0; i < xs.length; i++) {
    const gx = Math.min(GW - 1, Math.max(0, Math.floor(xs[i] / CELL)));
    const gy = Math.min(GH - 1, Math.max(0, Math.floor(ys[i] / CELL)));
    const cell = gy * GW + gx;
    cellNext[i] = cellHead[cell];
    cellHead[cell] = i;
  }

  const stride = GW + 1;
  const M = new Int32Array((GW + 1) * (GH + 1)); // ID 0 = zero histogram
  const maxIds = nCells + 1;
  const Hbuf = new Uint32Array(maxIds * BINS);
  const totals = new Uint32Array(maxIds);
  let numIds = 1;

  for (let y = 1; y <= GH; y++) {
    const prevOff = (y - 1) * stride, curOff = y * stride, gyOff = (y - 1) * GW;
    let j0 = -1;
    for (let x = 1; x <= GW; x++) {
      if (cellHead[gyOff + (x - 1)] >= 0) { j0 = x; break; }
    }
    if (j0 < 0) {
      for (let x = 1; x <= GW; x++) M[curOff + x] = M[prevOff + x];
      continue;
    }
    for (let x = 1; x < j0; x++) M[curOff + x] = M[prevOff + x];
    for (let x = j0; x <= GW; x++) {
      let p = cellHead[gyOff + (x - 1)];
      const occupied = p >= 0;
      if (x === j0 || occupied || M[prevOff + x] !== M[prevOff + x - 1]) {
        const id = numIds++;
        const leftId = M[curOff + x - 1], upId = M[prevOff + x], ulId = M[prevOff + x - 1];
        const o = id * BINS, lOff = leftId * BINS, uOff = upId * BINS, ulOff = ulId * BINS;
        for (let b = 0; b < BINS; b++) Hbuf[o + b] = Hbuf[lOff + b] + Hbuf[uOff + b] - Hbuf[ulOff + b];
        let localMass = 0;
        while (p >= 0) {
          Hbuf[o + c[p]]++;
          localMass++;
          p = cellNext[p];
        }
        totals[id] = totals[leftId] + totals[upId] - totals[ulId] + localMass;
        M[curOff + x] = id;
      } else {
        M[curOff + x] = M[curOff + x - 1];
      }
    }
  }
  return { M, H: Hbuf.subarray(0, numIds * BINS), totals: totals.subarray(0, numIds), numIds };
}

/**
 * O(1) S-GIH window query + exact BoGA L1 Manhattan distance (JARS 2026 Eq. 4 & Eq. 9):
 * reads the 25 shared corners of the 4×4 sub-window grid from M_G, then evaluates exact
 * D_L1(h_Q, h_W) = ||h_W||_1 + sum_{i: h_Q(i)>0} (|h_Q(i) - h_W(i)| - h_W(i)).
 */
const cornerOffs = new Int32Array(25);
export function sgihWindowL1(sg: SgihStructure, wx: number, wy: number, qIdx: Int32Array, qVal: Float32Array): number {
  const sw = QW / 4, sh = QH / 4, stride = GW + 1;
  const { M, H, totals } = sg;
  // 25 shared corner reads in M_G for the 4×4 parts-based BoGA grid
  for (let r = 0; r <= 4; r++) {
    const rowOff = (wy + r * sh) * stride + wx;
    for (let c = 0; c <= 4; c++) cornerOffs[r * 5 + c] = M[rowOff + c * sw] * BINS;
  }
  const idBR = M[(wy + QH) * stride + wx + QW];
  const idTR = M[wy * stride + wx + QW];
  const idBL = M[(wy + QH) * stride + wx];
  const idTL = M[wy * stride + wx];
  let l1 = totals[idBR] - totals[idTR] - totals[idBL] + totals[idTL];
  for (let k = 0; k < qIdx.length; k++) {
    const idx = qIdx[k], sub = idx >> 8, b = idx & 255;
    const r = sub >> 2, c = sub & 3;
    const dOff = cornerOffs[(r + 1) * 5 + (c + 1)];
    const bOff = cornerOffs[r * 5 + (c + 1)];
    const cOff = cornerOffs[(r + 1) * 5 + c];
    const aOff = cornerOffs[r * 5 + c];
    const wv = H[dOff + b] - H[bOff + b] - H[cOff + b] + H[aOff + b];
    const diff = qVal[k] - wv;
    l1 += (diff < 0 ? -diff : diff) - wv;
  }
  return l1;
}

// naive baseline: rescan every node to build the window's 4×4×256 BoGA histogram
export function descNaive(xs: Float32Array, ys: Float32Array, c: Uint8Array, wx: number, wy: number, out: Float32Array): number {
  out.fill(0);
  const X0 = wx * CELL, Y0 = wy * CELL, sw = (QW / 4) * CELL, sh = (QH / 4) * CELL;
  let mass = 0;
  for (let i = 0; i < xs.length; i++) {
    const u = xs[i] - X0, v = ys[i] - Y0;
    if (u < 0 || v < 0 || u >= QW * CELL || v >= QH * CELL) continue;
    out[(Math.floor(v / sh) * 4 + Math.floor(u / sw)) * BINS + c[i]]++;
    mass++;
  }
  return mass;
}

/** Exact L1 Manhattan distance (JARS 2026 Eq. 4) on a dense window histogram. */
export const l1Distance = (qIdx: Int32Array, qVal: Float32Array, w: Float32Array, wMass: number): number => {
  let l1 = wMass;
  for (let k = 0; k < qIdx.length; k++) {
    const wv = w[qIdx[k]];
    const diff = qVal[k] - wv;
    l1 += (diff < 0 ? -diff : diff) - wv;
  }
  return l1;
};

/** Colour per 8-bit code: warmth = how many directions hold a neighbour (block edges vs. interiors). */
export function codeColor(code: number): [number, number, number] {
  let k = 0;
  for (let c = code; c; c >>= 1) k += c & 1;
  const t = k / 8;
  const stops = [[70, 90, 170], [90, 170, 190], [150, 210, 140], [240, 200, 90], [250, 140, 90]];
  const x = t * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(x)), f = x - i;
  return [0, 1, 2].map((j) => Math.round(stops[i][j] + (stops[i + 1][j] - stops[i][j]) * f)) as [number, number, number];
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
          const Hh = new Int32Array(k);
          const a = node >= 0 ? nodes[node].a : -1;
          if (a >= 0) Hh[a]++;
          const L = hist(left), U = hist(up), UL = hist(ul);
          for (let b = 0; b < k; b++) Hh[b] += L[b] + U[b] - UL[b];
          Hl.push(Hh);
          row[c] = id;
          steps.push({ row: r, col: c, id, kind: node >= 0 ? 'node' : 'pseudo', a, left, up, ul });
        } else row[c] = row[c - 1];
      }
    }
    M.set(row, r * w);
    prev = row;
  }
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
