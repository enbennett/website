// Build step: refresh src/data/publications.generated.json from public scholarly APIs.
//
//   my ORCID works ──────────────────────────────┐
//   Dr. Bunyak's OpenAlex works listing          ├─→ dedupe by DOI ─→ enrich from OpenAlex ─→ JSON
//   "E. Bennett" as an author                    ┘
//
// ORCID misses papers that haven't been claimed yet (e.g. new conference papers), and
// OpenAlex doesn't have an author profile tied to my ORCID yet, so scanning my advisor's
// works for my name catches the rest.
//
// Curated text (summaries, highlight tags) lives in src/data/siteConfig.ts and is merged
// on top at render time, so new papers appear automatically and can be annotated later.
//
// No credentials. If the network or an API is down, the previous JSON is kept and the
// build carries on. Run manually with: node scripts/fetch-publications.mjs

import fs from 'node:fs';
import path from 'node:path';

const OUT = path.join(process.cwd(), 'src', 'data', 'publications.generated.json');
const MY_ORCID = '0009-0009-8196-2837';
const ADVISOR_ORCID = '0000-0002-0421-6920'; // Filiz Bunyak
const SINCE = '2023-01-01';
const UA = 'enbennett-website/1.0 (publication list builder)';

const isMe = (name) => /\bbennett\b/i.test(name || '') && /\b(emma|e\.?)(\s|$|,)/i.test(name || '');
const cleanDoi = (s) =>
  String(s || '')
    .trim()
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, '')
    .replace(/[.,;]+$/, '')
    .toLowerCase();

const safeHttpUrl = (u) => (typeof u === 'string' && /^https?:\/\//i.test(u.trim()) ? u.trim() : '');

async function getJson(url) {
  const res = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': UA },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

function readPrevious() {
  try {
    return JSON.parse(fs.readFileSync(OUT, 'utf8'));
  } catch {
    return { updated: null, works: [] };
  }
}

async function orcidDois() {
  const data = await getJson(`https://pub.orcid.org/v3.0/${MY_ORCID}/works`);
  const dois = [];
  for (const g of data.group || []) {
    for (const s of g['work-summary'] || []) {
      for (const e of s['external-ids']?.['external-id'] || []) {
        if (e['external-id-type'] === 'doi') dois.push(cleanDoi(e['external-id-value']));
      }
    }
  }
  return dois;
}

async function advisorCoauthoredDois() {
  const author = await getJson(`https://api.openalex.org/authors/orcid:${ADVISOR_ORCID}`);
  const id = String(author.id).split('/').pop();
  const dois = [];
  let cursor = '*';
  while (cursor) {
    const page = await getJson(
      `https://api.openalex.org/works?filter=author.id:${id},from_publication_date:${SINCE}` +
        `&per-page=100&cursor=${encodeURIComponent(cursor)}&select=doi,authorships`,
    );
    for (const w of page.results || []) {
      const names = (w.authorships || []).flatMap((a) => [a.author?.display_name, a.raw_author_name]);
      if (w.doi && names.some(isMe)) dois.push(cleanDoi(w.doi));
    }
    cursor = page.meta?.next_cursor || null;
  }
  return dois;
}

// OpenAlex stores abstracts as { word: [positions] }; put the words back in order.
function abstractOf(w) {
  const inv = w.abstract_inverted_index;
  if (!inv) return '';
  const words = [];
  for (const [word, positions] of Object.entries(inv)) for (const i of positions) words[i] = word;
  return words
    .filter(Boolean)
    .join(' ')
    .replace(/^abstract[:.]?\s+/i, '')
    // arXiv abstracts keep a little LaTeX
    .replace(/\$\\approx\$\s*/g, '≈')
    .replace(/\$\\sim\$\s*/g, '~')
    .replace(/---?/g, '–')
    .replace(/\$([^$]*)\$/g, '$1')
    .trim();
}

function toRecord(w, sources) {
  const src = w.primary_location?.source;
  const authors = (w.authorships || []).map((a) => a.author?.display_name || a.raw_author_name || '');
  const typeMap = { article: 'Journal Article', 'conference-paper': 'Conference Paper', preprint: 'Preprint' };
  let type = typeMap[w.type] || 'Article';
  if (w.type === 'article' && /conference|proceedings|symposium/i.test(src?.display_name || '')) type = 'Conference Paper';
  return {
    doi: cleanDoi(w.doi),
    title: w.title || w.display_name || '',
    year: w.publication_year,
    date: w.publication_date,
    type,
    venue: src?.display_name || '',
    authors,
    firstAuthor: isMe(authors[0]),
    url: safeHttpUrl(w.doi) || safeHttpUrl(w.primary_location?.landing_page_url),
    citedBy: w.cited_by_count ?? 0,
    abstract: abstractOf(w),
    sources,
  };
}

async function main() {
  const prev = readPrevious();
  const prevByDoi = new Map(prev.works.map((w) => [w.doi, w]));

  const sourcesByDoi = new Map();
  const add = (doi, ...srcs) => {
    if (!doi) return;
    if (!sourcesByDoi.has(doi)) sourcesByDoi.set(doi, new Set());
    const set = sourcesByDoi.get(doi);
    for (const src of srcs) if (src) set.add(src);
  };

  let anySource = false;
  try {
    (await orcidDois()).forEach((d) => add(d, 'orcid'));
    anySource = true;
  } catch (e) {
    console.warn(`fetch-publications: ORCID unavailable (${e.message})`);
  }
  try {
    (await advisorCoauthoredDois()).forEach((d) => add(d, 'openalex-advisor'));
    anySource = true;
  } catch (e) {
    console.warn(`fetch-publications: OpenAlex advisor scan unavailable (${e.message})`);
  }
  if (!anySource) {
    console.warn('fetch-publications: no sources reachable, keeping the previous list');
    return;
  }
  // never silently drop a paper we found before (e.g. a transient API hiccup)
  for (const w of prev.works) if (!sourcesByDoi.has(w.doi)) add(w.doi, ...(w.sources || ['cache']));

  const works = [];
  for (const [doi, srcs] of sourcesByDoi) {
    try {
      const w = await getJson(`https://api.openalex.org/works/https://doi.org/${encodeURIComponent(doi)}`);
      const rec = toRecord(w, [...srcs]);
      if (!rec.abstract && prevByDoi.get(doi)?.abstract) rec.abstract = prevByDoi.get(doi).abstract;
      works.push(rec);
    } catch (e) {
      const cached = prevByDoi.get(doi);
      if (cached) works.push({ ...cached, sources: [...srcs] });
      else console.warn(`fetch-publications: could not enrich ${doi} (${e.message}), skipped`);
    }
  }
  works.sort((a, b) => (b.date || `${b.year}`).localeCompare(a.date || `${a.year}`));

  fs.writeFileSync(OUT, JSON.stringify({ updated: new Date().toISOString(), works }, null, 2) + '\n');
  console.log(`fetch-publications: wrote ${works.length} works → ${path.relative(process.cwd(), OUT)}`);
}

main().catch((e) => {
  console.warn(`fetch-publications: failed (${e.message}), keeping the previous list`);
});
