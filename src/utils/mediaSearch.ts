import { MediaSearchResult, WrappedMediaType } from '../types';

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function cleanWikiImageUrl(url?: string): string {
  if (!url) return '';
  return url.split('?utm_source=')[0];
}

function cleanWikiTitle(title: string): string {
  return title
    .replace(/\s*\((?:\d{4}\s+)?(?:film|movie|video game|TV series|television series|miniseries|anime|franchise|series)\)\s*$/i, '')
    .trim();
}

function extractYearFromText(text?: string): string | undefined {
  if (!text) return undefined;
  const match = text.match(/\b(19\d{2}|20\d{2})\b/);
  return match ? match[1] : undefined;
}

interface WikiPageResult {
  pageid: number;
  title: string;
  index?: number;
  thumbnail?: { source: string };
  extract?: string;
  description?: string;
}

async function searchWikipediaMedia(
  query: string,
  mediaType: WrappedMediaType
): Promise<MediaSearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const suffix =
    mediaType === 'game'
      ? ' video game'
      : mediaType === 'show'
      ? ' TV series'
      : ' film';

  const queries = [trimmed + suffix, trimmed];

  const responses = await Promise.allSettled(
    queries.map(async q => {
      const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
        q
      )}&gsrlimit=6&prop=pageimages|extracts|description&exintro=1&explaintext=1&exsentences=2&piprop=thumbnail&pithumbsize=500&pilicense=any&format=json&origin=*`;
      const res = await fetch(url);
      if (!res.ok) return [];
      const data = await res.json();
      const pagesObj: Record<string, WikiPageResult> | undefined = data?.query?.pages;
      if (!pagesObj) return [];
      return Object.values(pagesObj);
    })
  );

  const pageMap = new Map<number, WikiPageResult>();
  for (const r of responses) {
    if (r.status === 'fulfilled') {
      for (const page of r.value) {
        if (!pageMap.has(page.pageid)) {
          pageMap.set(page.pageid, page);
        }
      }
    }
  }

  const normalizedQuery = trimmed.toLowerCase();

  const scored = Array.from(pageMap.values())
    .filter(p => {
      const desc = (p.description || '').toLowerCase();
      const titleLower = p.title.toLowerCase();
      // Filter out irrelevant meta pages like soundtracks/lists unless explicitly searched
      if (!normalizedQuery.includes('soundtrack') && titleLower.startsWith('music of ')) return false;
      if (!normalizedQuery.includes('soundtrack') && desc.includes('soundtrack album')) return false;
      if (!normalizedQuery.includes('list of') && titleLower.startsWith('list of ')) return false;
      return true;
    })
    .map(page => {
      const desc = (page.description || '').toLowerCase();
      const extract = (page.extract || '').toLowerCase();
      const cleanTitle = cleanWikiTitle(page.title);
      const titleLower = cleanTitle.toLowerCase();

      let score = 0;
      if (titleLower === normalizedQuery) score += 40;
      else if (titleLower.includes(normalizedQuery)) score += 20;

      if (page.thumbnail?.source) score += 15;

      if (mediaType === 'game') {
        if (desc.includes('video game') || desc.includes('role-playing game') || desc.includes('shooter') || desc.includes('platform game')) {
          score += 35;
        } else if (extract.includes('video game') || extract.includes('developed by')) {
          score += 20;
        }
      } else if (mediaType === 'movie') {
        if (desc.includes('film') || desc.includes('movie') || desc.includes('anime film')) {
          score += 35;
        } else if (extract.includes('is a 19') || extract.includes('is a 20')) {
          if (extract.includes('film')) score += 22;
        }
      } else if (mediaType === 'show') {
        if (desc.includes('television series') || desc.includes('tv series') || desc.includes('anime') || desc.includes('miniseries')) {
          score += 35;
        } else if (extract.includes('television series') || extract.includes('sitcom')) {
          score += 22;
        }
      }

      const year = extractYearFromText(page.description) || extractYearFromText(page.extract);
      const genreGuess =
        page.description && page.description.length > 2
          ? page.description.charAt(0).toUpperCase() + page.description.slice(1)
          : mediaType === 'game'
          ? 'Video Game'
          : mediaType === 'show'
          ? 'TV Series'
          : 'Feature Film';

      return {
        score,
        item: {
          externalId: `wiki-${page.pageid}`,
          mediaType,
          title: cleanTitle,
          year,
          posterUrl: cleanWikiImageUrl(page.thumbnail?.source),
          genre: genreGuess.slice(0, 100),
          synopsis: (page.extract || page.description || '').trim().slice(0, 1200),
          sourceLabel: 'Wikipedia',
        } as MediaSearchResult,
      };
    });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 8).map(s => s.item);
}

async function searchTVMazeShows(query: string): Promise<MediaSearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  try {
    const res = await fetch(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(trimmed)}`);
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data)) return [];

    return data.slice(0, 8).map((entry: any) => {
      const show = entry.show || {};
      const year = show.premiered ? String(show.premiered).slice(0, 4) : undefined;
      const genres = Array.isArray(show.genres) && show.genres.length > 0
        ? show.genres.join(' · ')
        : show.type || 'TV Series';
      const posterUrl = show.image?.original || show.image?.medium || '';
      const synopsis = show.summary ? stripHtml(show.summary) : '';

      return {
        externalId: `tvmaze-${show.id}`,
        mediaType: 'show' as const,
        title: show.name || trimmed,
        year,
        posterUrl,
        genre: genres.slice(0, 100),
        synopsis: synopsis.slice(0, 1200),
        sourceLabel: 'TVMaze',
      };
    });
  } catch (err) {
    console.warn('TVMaze search failed:', err);
    return [];
  }
}

/**
 * Searches real online catalogs (TVMaze + Wikipedia) without requiring API keys or login,
 * working reliably on both localhost and static Vercel deployments.
 */
export async function searchMediaCatalog(
  query: string,
  mediaType: WrappedMediaType
): Promise<MediaSearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  if (mediaType === 'show') {
    const [tvMazeRes, wikiRes] = await Promise.allSettled([
      searchTVMazeShows(trimmed),
      searchWikipediaMedia(trimmed, 'show'),
    ]);

    const combined: MediaSearchResult[] = [];
    const seenTitles = new Set<string>();

    const pushUnique = (item: MediaSearchResult) => {
      const key = item.title.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!key || seenTitles.has(key)) return;
      seenTitles.add(key);
      combined.push(item);
    };

    if (tvMazeRes.status === 'fulfilled') {
      tvMazeRes.value.forEach(pushUnique);
    }
    if (wikiRes.status === 'fulfilled') {
      wikiRes.value.forEach(pushUnique);
    }

    return combined.slice(0, 10);
  }

  return searchWikipediaMedia(trimmed, mediaType);
}
