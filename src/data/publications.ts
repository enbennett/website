// Merge the auto-fetched publication list (ORCID + OpenAlex, refreshed every build) with my
// curated notes in siteConfig.ts. Curated fields win where they exist; anything new shows up
// automatically with the metadata OpenAlex has, ready for me to annotate later.
import generated from './publications.generated.json';
import { PUBLICATIONS, type PublicationItem } from './siteConfig';

type GeneratedWork = (typeof generated.works)[number];

const norm = (s = '') => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const cleanDoi = (s = '') => s.replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').toLowerCase();

// "Emma Bennett" -> "Bennett, E."
function citeName(full: string) {
  const parts = full.trim().split(/\s+/);
  if (parts.length < 2) return full;
  const last = parts.pop();
  return `${last}, ${parts.map((p) => `${p[0]}.`).join(' ')}`;
}
function citeAuthors(list: string[]) {
  const names = list.map(citeName);
  return names.length > 1 ? `${names.slice(0, -1).join(', ')}, & ${names[names.length - 1]}` : names[0] || '';
}

function fromGenerated(w: GeneratedWork): PublicationItem {
  return {
    id: w.doi,
    title: w.title,
    authors: citeAuthors(w.authors),
    highlightAuthor: 'Bennett, E.',
    venue: w.venue,
    year: w.year,
    type: (w.type as PublicationItem['type']) || 'Article',
    firstAuthor: w.firstAuthor,
    abstract: (w as { abstract?: string }).abstract || '',
    metricsTag: '',
    doi: w.doi,
    url: w.url || (w.doi ? `https://doi.org/${cleanDoi(w.doi)}` : ''),
  };
}

export function getPublications(): PublicationItem[] {
  const curatedByDoi = new Map(PUBLICATIONS.filter((p) => p.doi).map((p) => [cleanDoi(p.doi), p]));
  const curatedByTitle = new Map(PUBLICATIONS.map((p) => [norm(p.title), p]));
  const used = new Set<PublicationItem>();

  const merged = generated.works.map((w) => {
    const auto = fromGenerated(w);
    const curated = curatedByDoi.get(cleanDoi(w.doi)) || curatedByTitle.get(norm(w.title));
    if (!curated) return auto;
    used.add(curated);
    const doi = curated.doi || auto.doi;
    return {
      ...auto,
      ...curated,
      // keep the live DOI link and year if the curated entry lacks them
      doi,
      url: auto.url || curated.url || (doi ? `https://doi.org/${cleanDoi(doi)}` : ''),
      year: curated.year || auto.year,
      abstract: auto.abstract || curated.abstract || '',
    };
  });

  // curated entries the APIs haven't picked up yet still show
  const leftovers = PUBLICATIONS.filter((p) => !used.has(p)).map((p) => ({
    ...p,
    url: p.url || (p.doi ? `https://doi.org/${cleanDoi(p.doi)}` : ''),
  }));
  return [...merged, ...leftovers].sort((a, b) => b.year - a.year || Number(b.firstAuthor) - Number(a.firstAuthor));
}

export const PUBLICATIONS_UPDATED = generated.updated;
