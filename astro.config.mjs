// @ts-check
import { defineConfig } from 'astro/config';

// Dual-deploy ready:
// - Cloudflare Pages automatically sets CF_PAGES=1 -> deploys cleanly at root '/'
// - GitHub Pages (https://enbennett.github.io/website/) -> uses '/website' unless overridden via PUBLIC_BASE_PATH
const isCloudflare = Boolean(process.env.CF_PAGES);
const site = process.env.CF_PAGES_URL || 'https://enbennett.github.io';
const base = process.env.PUBLIC_BASE_PATH ?? (isCloudflare ? '/' : '/website');

export default defineConfig({
  site,
  base,
});
