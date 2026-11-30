// @ts-check
import { defineConfig } from 'astro/config';

// Dual-deploy ready:
// - Cloudflare Pages sets CF_PAGES=1 -> deploys cleanly at root '/'
//   Set PUBLIC_SITE_URL when attaching a custom domain so og:image / canonical URLs don't use *.pages.dev
// - GitHub Pages (https://enbennett.github.io/website/) -> uses '/website' unless overridden via PUBLIC_BASE_PATH
const isCloudflare = Boolean(process.env.CF_PAGES);
const site = process.env.PUBLIC_SITE_URL || process.env.CF_PAGES_URL || 'https://enbennett.github.io';
const base = process.env.PUBLIC_BASE_PATH ?? (isCloudflare ? '/' : '/website');

export default defineConfig({
  site,
  base,
});
