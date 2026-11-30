# Emma N. Bennett — Personal Website

Personal academic & portfolio website built with [Astro 5](https://astro.build/), vanilla TypeScript, Canvas, SVG, and KaTeX.

## Development

```bash
npm install
npm run dev       # Start local dev server
npm run pubs      # Refresh publications from ORCID + OpenAlex
npm run build     # Sync publications and build static site into dist/
npm run preview   # Preview the built site locally
```

## Deployment

- **GitHub Pages:** Built and deployed automatically via `.github/workflows/deploy.yml` on pushes to `main` and on a weekly Monday schedule to pick up new publications. Uses `/website` as the default base path.
- **Cloudflare Pages:** Automatically sets `CF_PAGES=1` (base path `/`). Set `PUBLIC_SITE_URL` if using a custom domain so canonical and Open Graph URLs point to your production host.
