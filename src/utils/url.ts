export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Prefix an internal path with the configured Astro base URL; leave external and hash URLs untouched. */
export function withBase(path = ''): string {
  if (!path) return `${BASE}/`;
  if (/^(?:https?:|mailto:|#)/i.test(path)) return path;
  return `${BASE}/${path.replace(/^\//, '')}`;
}
