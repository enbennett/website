/**
 * Live sky for Columbia, MO: where the sun and moon are right now, what the sky looks like,
 * and which season it is. Used by the Publications Quad and the Friends window.
 *
 * Positions come from the standard low-precision solar formulas (good to well under a degree);
 * the moon is approximate (phase from the synodic month, placed by its elongation from the sun),
 * which is plenty for a decorative sky.
 *
 * Preview any moment with ?at=2026-12-21T17:30 (read as Columbia local time).
 */

const LAT = 38.9517;
const LON = -92.3341;
const TZ = 'America/Chicago';
const RAD = Math.PI / 180;

export type Phase = 'night' | 'twilight' | 'golden' | 'day';
export type Season = 'winter' | 'spring' | 'summer' | 'autumn';

export interface Sky {
  date: Date;
  sunAlt: number; // degrees above the horizon
  sunAz: number; // degrees clockwise from north
  moonAlt: number;
  moonAz: number;
  moonAge: number; // 0 = new, 0.5 = full
  moonLit: number; // illuminated fraction 0..1
  phase: Phase;
  season: Season;
  daylight: number; // 0 night … 1 full day
  stars: number; // star opacity 0..1
  warm: number; // sunrise / sunset glow 0..1
  lamps: boolean; // outdoor lights on
  colors: { top: string; mid: string; low: string; horizon: string };
  label: string; // e.g. "6:42 PM"
  hour: number; // Columbia local time as a fractional hour, 0..24
}

// ---------- astronomy ----------
const wrap = (d: number) => ((d % 360) + 360) % 360;

function altAz(raDeg: number, decDeg: number, lstDeg: number) {
  const ha = (lstDeg - raDeg) * RAD, dec = decDeg * RAD, lat = LAT * RAD;
  const alt = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(lat) - Math.sin(lat) * Math.cos(ha));
  return { alt: alt / RAD, az: wrap(az / RAD) };
}

function bodies(date: Date) {
  const d = date.getTime() / 86400000 - 10957.5; // days since J2000.0
  const g = wrap(357.529 + 0.98560028 * d) * RAD; // sun mean anomaly
  const q = wrap(280.459 + 0.98564736 * d); // sun mean longitude
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD; // ecliptic longitude
  const e = (23.439 - 0.00000036 * d) * RAD;
  const ra = wrap(Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / RAD);
  const dec = Math.asin(Math.sin(e) * Math.sin(L)) / RAD;
  const lst = wrap(280.46061837 + 360.98564736629 * d + LON); // local sidereal time, degrees
  const sun = altAz(ra, dec, lst);
  // moon: age in the synodic month from a known new moon (2000-01-06 18:14 UTC)
  const age = (((d - (2451550.26 - 2451545.0)) / 29.530588853) % 1 + 1) % 1;
  const moonLon = L / RAD + age * 360; // elongation east of the sun along the ecliptic
  const ml = moonLon * RAD;
  const mra = wrap(Math.atan2(Math.cos(e) * Math.sin(ml), Math.cos(ml)) / RAD);
  const mdec = Math.asin(Math.sin(e) * Math.sin(ml)) / RAD;
  const moon = altAz(mra, mdec, lst);
  return { sun, moon, age };
}

// ---------- local calendar ----------
function localParts(date: Date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { y: get('year'), mo: get('month'), d: get('day'), h: get('hour'), mi: get('minute') };
}

/** "2026-12-21T17:30" as Columbia local time → Date */
function fromLocal(s: string): Date | null {
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{1,2}):(\d{2}))?$/);
  if (!m) return null;
  const [y, mo, d, h = '12', mi = '0'] = m.slice(1);
  const guess = Date.UTC(+y, +mo - 1, +d, +h, +mi);
  // shift by the zone offset at that moment (twice, to settle across DST changes)
  let t = guess;
  for (let i = 0; i < 2; i++) {
    const p = localParts(new Date(t));
    t += guess - Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi);
  }
  return new Date(t);
}

function seasonOf(month: number): Season {
  if (month === 12 || month <= 2) return 'winter';
  if (month <= 5) return 'spring';
  if (month <= 8) return 'summer';
  return 'autumn';
}

// ---------- colors ----------
type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const css = (c: RGB) => `rgb(${c.map(Math.round).join(',')})`;
const mix = (a: RGB, b: RGB, t: number): RGB => a.map((v, i) => v + (b[i] - v) * t) as RGB;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// sky gradient (top, mid, low, horizon) by sun altitude
const KEYS: [number, string[]][] = [
  [-90, ['#060b1d', '#0c1733', '#16264a', '#1f3258']],
  [-14, ['#08112b', '#14224a', '#26386a', '#38487a']],
  [-7, ['#16275a', '#36468a', '#7a6aa2', '#c88a8a']],
  [-2, ['#2c4b8c', '#6b7cbc', '#e0a48c', '#ffb27a']],
  [3, ['#4579bd', '#8eaedc', '#f2c9a2', '#ffd59e']],
  [12, ['#5d95ce', '#8bb7e3', '#bed9f0', '#e4eef5']],
  [90, ['#4a86c8', '#80afe0', '#b8d6f0', '#e2edf5']],
];

function skyColors(alt: number) {
  let i = 0;
  while (i < KEYS.length - 2 && alt > KEYS[i + 1][0]) i++;
  const [a0, c0] = KEYS[i], [a1, c1] = KEYS[i + 1];
  const t = Math.min(1, Math.max(0, (alt - a0) / (a1 - a0)));
  const [top, mid, low, horizon] = c0.map((c, k) => css(mix(hex(c), hex(c1[k]), t)));
  return { top, mid, low, horizon };
}

export function skyAt(date: Date): Sky {
  const { sun, moon, age } = bodies(date);
  const lp = localParts(date);
  const alt = sun.alt;
  const phase: Phase = alt < -10 ? 'night' : alt < -1 ? 'twilight' : alt < 10 ? 'golden' : 'day';
  const h12 = lp.h % 12 || 12;
  return {
    date,
    sunAlt: alt,
    sunAz: sun.az,
    moonAlt: moon.alt,
    moonAz: moon.az,
    moonAge: age,
    moonLit: (1 - Math.cos(2 * Math.PI * age)) / 2,
    phase,
    season: seasonOf(lp.mo),
    daylight: smooth(-9, 6, alt),
    stars: 1 - smooth(-14, -5, alt),
    warm: Math.exp(-(((alt - 1) / 6) ** 2)),
    lamps: alt < -2,
    colors: skyColors(alt),
    label: `${h12}:${String(lp.mi).padStart(2, '0')} ${lp.h < 12 ? 'AM' : 'PM'}`,
    hour: lp.h + lp.mi / 60,
  };
}

/**
 * Screen position for a body seen looking south: east on the left, west on the right.
 * Returns x in 0..1 across the view (south = 0.5) and y in 0..1 from the horizon up.
 */
export function southView(az: number, alt: number, fovDeg = 150) {
  const off = ((az - 180 + 540) % 360) - 180; // −180..180, negative = east
  return { x: 0.5 + off / fovDeg, y: alt / 70 };
}

/** Write the sky onto an element as CSS variables and data attributes, now and every minute. */
export function runSky(el: HTMLElement, extra?: (s: Sky) => void) {
  const at = new URLSearchParams(location.search).get('at');
  const fixed = at ? fromLocal(at) : null;
  const apply = () => {
    const s = skyAt(fixed ?? new Date());
    const st = el.style;
    st.setProperty('--sky-top', s.colors.top);
    st.setProperty('--sky-mid', s.colors.mid);
    st.setProperty('--sky-low', s.colors.low);
    st.setProperty('--sky-hz', s.colors.horizon);
    st.setProperty('--daylight', s.daylight.toFixed(3));
    st.setProperty('--stars', s.stars.toFixed(3));
    st.setProperty('--warm', s.warm.toFixed(3));
    st.setProperty('--lamps', s.lamps ? '1' : '0');
    st.setProperty('--moon-lit', s.moonLit.toFixed(3));
    st.setProperty('--moon-waxing', s.moonAge < 0.5 ? '1' : '-1');
    el.dataset.phase = s.phase;
    el.dataset.season = s.season;
    el.dataset.lamps = s.lamps ? 'on' : 'off';
    extra?.(s);
  };
  apply();
  if (!fixed) setInterval(apply, 60_000);
}

/** A fixed star field as one box-shadow string, scattered over a w×h pixel box. */
export function starShadow(n = 120, seed = 7, w = 1000, h = 600) {
  let s = seed;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = 0.35 + r() * 0.65;
    out.push(`${(r() * w).toFixed(0)}px ${(r() * h).toFixed(0)}px 0 ${r() < 0.12 ? 1 : 0}px rgba(255,255,240,${a.toFixed(2)})`);
  }
  return out.join(',');
}
