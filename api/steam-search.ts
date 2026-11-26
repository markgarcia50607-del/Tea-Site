export interface SteamGameSearchItem {
  externalId: string;
  mediaType: 'game';
  title: string;
  year?: string;
  posterUrl: string;
  genre?: string;
  synopsis: string;
  sourceLabel: string;
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function extractYear(text?: string): string | undefined {
  if (!text) return undefined;
  const match = text.match(/\b(19\d{2}|20\d{2})\b/);
  return match ? match[1] : undefined;
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 4000): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; CoupleWrappedSearch/1.0)',
        Accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchSteamSearchResults(
  rawQuery: string
): Promise<SteamGameSearchItem[]> {
  const query = rawQuery.trim().slice(0, 120);
  if (!query) return [];

  const searchUrl = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(
    query
  )}&l=english&cc=US`;
  const searchData = await fetchJsonWithTimeout(searchUrl, 4500);
  const rawItems: any[] = Array.isArray(searchData?.items) ? searchData.items : [];
  if (rawItems.length === 0) return [];

  const topItems = rawItems
    .filter(item => item && item.id && item.name)
    .slice(0, 8);

  // Enrich top 6 matches with Steam appdetails for crisp header art, genres, year, and description
  const detailResults = await Promise.allSettled(
    topItems.slice(0, 6).map(item =>
      fetchJsonWithTimeout(
        `https://store.steampowered.com/api/appdetails?appids=${encodeURIComponent(
          String(item.id)
        )}&l=english&cc=US`,
        3000
      )
    )
  );

  return topItems.map((item, idx) => {
    const appId = String(item.id);
    const detailEntry =
      idx < detailResults.length && detailResults[idx].status === 'fulfilled'
        ? detailResults[idx].value?.[appId]
        : null;
    const details = detailEntry?.success ? detailEntry.data : null;

    const genresList: string[] = Array.isArray(details?.genres)
      ? details.genres
          .map((g: any) => g?.description)
          .filter(Boolean)
          .slice(0, 3)
      : [];

    const genre =
      genresList.length > 0 ? genresList.join(' · ') : 'Steam Game';

    const year = extractYear(details?.release_date?.date);

    const posterUrl =
      details?.header_image ||
      item.tiny_image ||
      `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`;

    const rawDesc =
      details?.short_description ||
      (details?.about_the_game ? stripHtml(details.about_the_game) : '') ||
      'Available on Steam';

    return {
      externalId: `steam-${appId}`,
      mediaType: 'game' as const,
      title: String(details?.name || item.name).trim(),
      year,
      posterUrl: String(posterUrl).trim(),
      genre: genre.slice(0, 100),
      synopsis: stripHtml(rawDesc).slice(0, 1200),
      sourceLabel: 'Steam',
    };
  });
}

export default async function handler(req: any, res: any) {
  if (req.method && req.method !== 'GET') {
    res.status(405).json({ success: false, error: 'Method not allowed' });
    return;
  }

  let q = '';
  if (typeof req.query?.q === 'string') {
    q = req.query.q;
  } else if (typeof req.url === 'string') {
    try {
      const parsed = new URL(req.url, 'http://localhost');
      q = parsed.searchParams.get('q') || '';
    } catch {
      q = '';
    }
  }

  if (!q.trim()) {
    res.status(200).json({ success: true, items: [] });
    return;
  }

  try {
    const items = await fetchSteamSearchResults(q);
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    res.status(200).json({ success: true, items });
  } catch (err) {
    console.error('Steam search error:', err);
    res.status(200).json({ success: false, items: [] });
  }
}
