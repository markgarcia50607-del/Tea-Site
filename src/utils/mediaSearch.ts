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

async function searchSteamGamesViaApi(query: string): Promise<MediaSearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  try {
    const res = await fetch(`/api/steam-search?q=${encodeURIComponent(trimmed)}`);
    if (!res.ok) return [];
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return [];
    const data = await res.json();
    if (!data?.success || !Array.isArray(data.items)) return [];
    return data.items.map((item: any) => ({
      externalId: String(item.externalId || `steam-${Math.random()}`),
      mediaType: 'game' as const,
      title: String(item.title || trimmed),
      year: item.year ? String(item.year) : undefined,
      posterUrl: String(item.posterUrl || ''),
      genre: item.genre ? String(item.genre) : 'Steam Game',
      synopsis: String(item.synopsis || 'Available on Steam'),
      sourceLabel: String(item.sourceLabel || 'Steam'),
    }));
  } catch {
    return [];
  }
}

async function searchWikidataSteamGames(query: string): Promise<MediaSearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  try {
    const searchUrl = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(
      trimmed
    )}&language=en&limit=8&format=json&origin=*`;
    const res = await fetch(searchUrl);
    if (!res.ok) return [];
    const data = await res.json();
    const entities: any[] = Array.isArray(data?.search) ? data.search : [];
    const ids = entities.map(e => e?.id).filter(Boolean).slice(0, 8);
    if (ids.length === 0) return [];

    const detailsUrl = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${encodeURIComponent(
      ids.join('|')
    )}&props=claims|descriptions|labels&languages=en&format=json&origin=*`;
    const detailsRes = await fetch(detailsUrl);
    if (!detailsRes.ok) return [];
    const detailsData = await detailsRes.json();
    const entitiesMap = detailsData?.entities || {};

    const results: MediaSearchResult[] = [];
    for (const id of ids) {
      const entity = entitiesMap[id];
      if (!entity) continue;
      const steamClaim = entity?.claims?.P1733?.[0]?.mainsnak?.datavalue?.value;
      if (!steamClaim || typeof steamClaim !== 'string') continue;

      const label = entity?.labels?.en?.value || '';
      const desc = entity?.descriptions?.en?.value || 'Steam Video Game';
      if (!label) continue;

      results.push({
        externalId: `steam-wd-${steamClaim}`,
        mediaType: 'game',
        title: label,
        year: extractYearFromText(desc),
        posterUrl: `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${steamClaim}/header.jpg`,
        genre: desc.charAt(0).toUpperCase() + desc.slice(1, 100),
        synopsis: desc,
        sourceLabel: 'Steam',
      });
    }

    return results;
  } catch {
    return [];
  }
}

/**
 * Searches real online catalogs (Steam Store + TVMaze + Wikidata + Wikipedia)
 * without requiring API keys or login.
 */
export async function searchMediaCatalog(
  query: string,
  mediaType: WrappedMediaType
): Promise<MediaSearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const combined: MediaSearchResult[] = [];
  const seenTitles = new Set<string>();

  const pushUnique = (item: MediaSearchResult) => {
    const key = item.title.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!key || seenTitles.has(key)) return;
    seenTitles.add(key);
    combined.push(item);
  };

  if (mediaType === 'game') {
    const [steamRes, wikidataRes, wikiRes] = await Promise.allSettled([
      searchSteamGamesViaApi(trimmed),
      searchWikidataSteamGames(trimmed),
      searchWikipediaMedia(trimmed, 'game'),
    ]);

    if (steamRes.status === 'fulfilled') {
      steamRes.value.forEach(pushUnique);
    }
    if (wikidataRes.status === 'fulfilled') {
      wikidataRes.value.forEach(pushUnique);
    }
    if (wikiRes.status === 'fulfilled') {
      wikiRes.value.forEach(pushUnique);
    }

    return combined.slice(0, 12);
  }

  if (mediaType === 'show') {
    const [tvMazeRes, wikiRes] = await Promise.allSettled([
      searchTVMazeShows(trimmed),
      searchWikipediaMedia(trimmed, 'show'),
    ]);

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

