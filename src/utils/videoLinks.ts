import { VideoPlatform } from '../types';

export interface ParsedVideoLink {
  platform: VideoPlatform;
  videoId: string | null;
  embedUrl: string | null;
  safeUrl: string;
  label: string;
}

const YOUTUBE_HOST_RE = /(?:^|\.)(?:youtube\.com|youtu\.be|youtube-nocookie\.com)$/i;
const BILIBILI_HOST_RE = /(?:^|\.)(?:bilibili\.com|b23\.tv)$/i;

export function normalizeVideoUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (YOUTUBE_HOST_RE.test(parsed.hostname) || BILIBILI_HOST_RE.test(parsed.hostname)) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function detectVideoPlatform(rawUrl: string): VideoPlatform | null {
  const normalized = normalizeVideoUrl(rawUrl);
  if (!normalized) return null;
  try {
    const parsed = new URL(normalized);
    if (YOUTUBE_HOST_RE.test(parsed.hostname)) return 'youtube';
    if (BILIBILI_HOST_RE.test(parsed.hostname)) return 'bilibili';
  } catch {
    return null;
  }
  return null;
}

export function parseVideoLink(rawUrl: string): ParsedVideoLink | null {
  const safeUrl = normalizeVideoUrl(rawUrl);
  if (!safeUrl) return null;

  try {
    const parsed = new URL(safeUrl);

    // YouTube
    if (YOUTUBE_HOST_RE.test(parsed.hostname)) {
      let videoId: string | null = null;
      if (/youtu\.be$/i.test(parsed.hostname)) {
        const seg = parsed.pathname.split('/').filter(Boolean)[0];
        if (seg) videoId = seg;
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/shorts/')[1]?.split('/')[0] || null;
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/embed/')[1]?.split('/')[0] || null;
      } else if (parsed.pathname.startsWith('/live/')) {
        videoId = parsed.pathname.split('/live/')[1]?.split('/')[0] || null;
      } else {
        videoId = parsed.searchParams.get('v');
      }

      const cleanId = videoId ? videoId.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 32) : null;
      return {
        platform: 'youtube',
        videoId: cleanId,
        embedUrl: cleanId ? `https://www.youtube.com/embed/${cleanId}?rel=0` : null,
        safeUrl,
        label: 'YouTube',
      };
    }

    // Bilibili
    if (BILIBILI_HOST_RE.test(parsed.hostname)) {
      const bvMatch = safeUrl.match(/(BV[a-zA-Z0-9]{10})/);
      if (bvMatch) {
        const bvid = bvMatch[1];
        return {
          platform: 'bilibili',
          videoId: bvid,
          embedUrl: `https://player.bilibili.com/player.html?bvid=${encodeURIComponent(bvid)}&high_quality=1&danmaku=0&autoplay=0`,
          safeUrl,
          label: 'Bilibili',
        };
      }

      const avMatch = safeUrl.match(/\/av(\d+)/i);
      if (avMatch) {
        const aid = avMatch[1];
        return {
          platform: 'bilibili',
          videoId: `av${aid}`,
          embedUrl: `https://player.bilibili.com/player.html?aid=${encodeURIComponent(aid)}&high_quality=1&danmaku=0&autoplay=0`,
          safeUrl,
          label: 'Bilibili',
        };
      }

      return {
        platform: 'bilibili',
        videoId: null,
        embedUrl: null,
        safeUrl,
        label: 'Bilibili',
      };
    }
  } catch {
    return null;
  }

  return null;
}

export function getVideoThumbnailFallback(url: string, platform: VideoPlatform): string | null {
  if (platform === 'youtube') {
    const parsed = parseVideoLink(url);
    if (parsed?.videoId) {
      return `https://i.ytimg.com/vi/${parsed.videoId}/hqdefault.jpg`;
    }
  }
  return null;
}
