/**
 * Build-time pixel-art SVG compiler for Astro components.
 * Paints onto an integer pixel grid and compiles each color into a single
 * run-length-encoded SVG <path> rendered with shape-rendering="crispEdges".
 * Zero runtime JavaScript cost.
 */

export interface PixelLayer {
  color: string;
  d: string;
}

export class PixelCanvas {
  readonly width: number;
  readonly height: number;
  private grid: (string | null)[];

  constructor(width: number, height: number) {
    this.width = Math.max(1, Math.round(width));
    this.height = Math.max(1, Math.round(height));
    this.grid = new Array(this.width * this.height).fill(null);
  }

  /** Plot a single pixel (null erases to transparent). */
  px(x: number, y: number, color: string | null): this {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= this.width || iy >= this.height) return this;
    this.grid[iy * this.width + ix] = color;
    return this;
  }

  /** Filled integer rectangle. */
  rect(x: number, y: number, w: number, h: number, color: string | null): this {
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(this.width, Math.round(x + w));
    const y1 = Math.min(this.height, Math.round(y + h));
    for (let py = y0; py < y1; py++) {
      const row = py * this.width;
      for (let px = x0; px < x1; px++) {
        this.grid[row + px] = color;
      }
    }
    return this;
  }

  /** Dithered rectangle using classic 2x2 Bayer checkerboard or sparse 25%/75% dithering. */
  dither(
    x: number,
    y: number,
    w: number,
    h: number,
    colorA: string | null,
    colorB: string | null,
    density: 25 | 50 | 75 = 50,
  ): this {
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(this.width, Math.round(x + w));
    const y1 = Math.min(this.height, Math.round(y + h));
    for (let py = y0; py < y1; py++) {
      const row = py * this.width;
      for (let px = x0; px < x1; px++) {
        const useB =
          density === 50
            ? (px + py) % 2 === 1
            : density === 25
              ? px % 2 === 1 && py % 2 === 1
              : !(px % 2 === 0 && py % 2 === 0);
        const c = useB ? colorB : colorA;
        if (c !== null) this.grid[row + px] = c;
      }
    }
    return this;
  }

  /** Filled vertical pixel-art banded gradient with checkerboard transitions between stops. */
  vGrad(x: number, y: number, w: number, h: number, colors: string[]): this {
    if (!colors.length) return this;
    if (colors.length === 1) return this.rect(x, y, w, h, colors[0]);
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(this.width, Math.round(x + w));
    const y1 = Math.min(this.height, Math.round(y + h));
    const span = Math.max(1, y1 - y0 - 1);
    const segs = colors.length - 1;
    for (let py = y0; py < y1; py++) {
      const t = ((py - y0) / span) * segs;
      const idx = Math.min(segs - 1, Math.floor(t));
      const frac = t - idx;
      const cA = colors[idx];
      const cB = colors[idx + 1];
      const row = py * this.width;
      for (let px = x0; px < x1; px++) {
        let c = cA;
        if (frac > 0.72) c = cB;
        else if (frac > 0.42) c = (px + py) % 2 === 0 ? cA : cB;
        else if (frac > 0.22) c = px % 2 === 1 && py % 2 === 1 ? cB : cA;
        this.grid[row + px] = c;
      }
    }
    return this;
  }

  /** Crisp pixel-art circle (disk). */
  circle(cx: number, cy: number, r: number, color: string | null, ditherColor?: string): this {
    return this.ellipse(cx, cy, r, r, color, ditherColor);
  }

  /** Crisp pixel-art ellipse. */
  ellipse(cx: number, cy: number, rx: number, ry: number, color: string | null, ditherColor?: string): this {
    if (rx <= 0 || ry <= 0) return this;
    const x0 = Math.max(0, Math.floor(cx - rx - 1));
    const x1 = Math.min(this.width - 1, Math.ceil(cx + rx + 1));
    const y0 = Math.max(0, Math.floor(cy - ry - 1));
    const y1 = Math.min(this.height - 1, Math.ceil(cy + ry + 1));
    const rx2 = rx * rx;
    const ry2 = ry * ry;
    for (let py = y0; py <= y1; py++) {
      const dy = py + 0.5 - cy;
      const ny = (dy * dy) / ry2;
      const row = py * this.width;
      for (let px = x0; px <= x1; px++) {
        const dx = px + 0.5 - cx;
        if ((dx * dx) / rx2 + ny <= 1) {
          this.grid[row + px] = ditherColor && (px + py) % 2 === 1 ? ditherColor : color;
        }
      }
    }
    return this;
  }

  /** Concentric pixel-art ring (rInner <= dist <= rOuter). */
  ring(cx: number, cy: number, rOuter: number, rInner: number, color: string, dashed?: number): this {
    const x0 = Math.max(0, Math.floor(cx - rOuter - 1));
    const x1 = Math.min(this.width - 1, Math.ceil(cx + rOuter + 1));
    const y0 = Math.max(0, Math.floor(cy - rOuter - 1));
    const y1 = Math.min(this.height - 1, Math.ceil(cy + rOuter + 1));
    const ro2 = rOuter * rOuter;
    const ri2 = Math.max(0, rInner) * Math.max(0, rInner);
    for (let py = y0; py <= y1; py++) {
      const dy = py + 0.5 - cy;
      const row = py * this.width;
      for (let px = x0; px <= x1; px++) {
        const dx = px + 0.5 - cx;
        const d2 = dx * dx + dy * dy;
        if (d2 <= ro2 && d2 >= ri2) {
          if (dashed) {
            const ang = Math.atan2(dy, dx) + Math.PI;
            const slot = Math.floor((ang / (Math.PI * 2)) * dashed * 2);
            if (slot % 2 === 1) continue;
          }
          this.grid[row + px] = color;
        }
      }
    }
    return this;
  }

  /** Bresenham stepped pixel line with optional square brush thickness. */
  line(x0: number, y0: number, x1: number, y1: number, color: string, thickness = 1): this {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;
    const off = Math.floor((thickness - 1) / 2);

    while (true) {
      if (thickness <= 1) this.px(ix0, iy0, color);
      else this.rect(ix0 - off, iy0 - off, thickness, thickness, color);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
    return this;
  }

  /** Scanline-filled crisp pixel polygon. */
  poly(points: [number, number][], color: string, ditherColor?: string): this {
    if (points.length < 3) return this;
    let minY = this.height;
    let maxY = 0;
    for (const [, y] of points) {
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const yStart = Math.max(0, Math.floor(minY));
    const yEnd = Math.min(this.height - 1, Math.ceil(maxY));

    for (let y = yStart; y <= yEnd; y++) {
      const sy = y + 0.5;
      const xs: number[] = [];
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [xi, yi] = points[i];
        const [xj, yj] = points[j];
        if ((yi <= sy && yj > sy) || (yj <= sy && yi > sy)) {
          xs.push(xi + ((sy - yi) / (yj - yi)) * (xj - xi));
        }
      }
      xs.sort((a, b) => a - b);
      const row = y * this.width;
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const x0 = Math.max(0, Math.ceil(xs[k] - 0.5));
        const x1 = Math.min(this.width - 1, Math.floor(xs[k + 1] - 0.5));
        for (let px = x0; px <= x1; px++) {
          this.grid[row + px] = ditherColor && (px + y) % 2 === 1 ? ditherColor : color;
        }
      }
    }
    return this;
  }

  /** Plot an ASCII pixel-art sprite at (ox, oy). '.' or ' ' stays transparent. */
  sprite(rows: string[], palette: Record<string, string>, ox = 0, oy = 0, scale = 1): this {
    for (let r = 0; r < rows.length; r++) {
      const line = rows[r];
      for (let c = 0; c < line.length; c++) {
        const ch = line[c];
        if (ch === '.' || ch === ' ') continue;
        const col = palette[ch];
        if (!col) continue;
        if (scale === 1) this.px(ox + c, oy + r, col);
        else this.rect(ox + c * scale, oy + r * scale, scale, scale, col);
      }
    }
    return this;
  }

  /** Erase any pixels outside a circle of radius r around (cx, cy). */
  clipCircle(cx: number, cy: number, r: number): this {
    const r2 = r * r;
    for (let py = 0; py < this.height; py++) {
      const dy = py + 0.5 - cy;
      const row = py * this.width;
      for (let px = 0; px < this.width; px++) {
        const dx = px + 0.5 - cx;
        if (dx * dx + dy * dy > r2) {
          this.grid[row + px] = null;
        }
      }
    }
    return this;
  }

  /** Compile pixels into one run-length-encoded SVG path per palette color. */
  compile(): PixelLayer[] {
    const map = new Map<string, string[]>();
    for (let y = 0; y < this.height; y++) {
      const row = y * this.width;
      let x = 0;
      while (x < this.width) {
        const c = this.grid[row + x];
        if (!c) {
          x++;
          continue;
        }
        let end = x + 1;
        while (end < this.width && this.grid[row + end] === c) end++;
        const w = end - x;
        let parts = map.get(c);
        if (!parts) {
          parts = [];
          map.set(c, parts);
        }
        parts.push(`M${x} ${y}h${w}v1h-${w}z`);
        x = end;
      }
    }
    const layers: PixelLayer[] = [];
    for (const [color, parts] of map.entries()) {
      layers.push({ color, d: parts.join('') });
    }
    return layers;
  }
}

/** Convenience helper for one-off standalone ASCII sprites. */
export function spriteLayers(rows: string[], palette: Record<string, string>, scale = 1): {
  w: number;
  h: number;
  layers: PixelLayer[];
} {
  const h = rows.length * scale;
  const w = Math.max(1, ...rows.map((r) => r.length)) * scale;
  const cv = new PixelCanvas(w, h);
  cv.sprite(rows, palette, 0, 0, scale);
  return { w, h, layers: cv.compile() };
}
