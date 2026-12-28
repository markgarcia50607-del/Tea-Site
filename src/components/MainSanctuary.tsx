import React, { useState } from 'react';
import {
  Clock,
  Image as ImageIcon,
  Flower2,
  Mail,
  Gamepad2,
  Heart,
  Sparkles,
  Star,
  Globe2,
  Film,
  Play,
  Plus,
  BookOpen,
  Volume2,
} from 'lucide-react';
import { HubTab, RelationshipConfig, VideoGroup } from '../types';
import { sounds } from '../utils/audio';
import { FutureWatchlistPlans } from './FutureWatchlistPlans';

const DUCK_FROG_ICON = '/src/assets/images/duck_frog_pixel_1789436520130.jpg';
const DUCK_FROG_KISS = '/src/assets/images/duck_frog_kiss_1789436531760.jpg';

interface MainSanctuaryProps {
  config: RelationshipConfig;
  memoriesCount: number;
  flowersCount: number;
  stickyNotesCount: number;
  videoGroups?: VideoGroup[];
  videoCountsByGroup?: Record<string, number>;
  onSelectTab: (tab: HubTab) => void;
  onOpenVideos?: (groupId?: string | null, openCreate?: boolean) => void;
}

const VideoThumbImage: React.FC<{ src?: string; alt: string }> = ({ src, alt }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="w-full h-full bg-linear-to-br from-rose-950 via-pink-900 to-purple-950 flex flex-col items-center justify-center p-4 text-center">
        <span className="text-4xl mb-2">🎬</span>
        <span className="font-pixel text-[10px] text-pink-100 line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-linear-to-b from-slate-950 via-rose-950 to-slate-950 flex items-center justify-center overflow-hidden">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-contain"
      />
    </div>
  );
};

export const MainSanctuary: React.FC<MainSanctuaryProps> = ({
  config,
  memoriesCount,
  flowersCount,
  stickyNotesCount,
  videoGroups = [],
  videoCountsByGroup = {},
  onSelectTab,
  onOpenVideos,
}) => {
  const [cookieImgFailed, setCookieImgFailed] = useState(false);
  // Fun random love quote tailored for Tea and bony
  const LOVE_WHISPERS = [
    "Happy Birthday Tea! 🎂 You make my heart do retro 8-bit flips every single day!",
    "Randomly joining that VRChat mining world was the luckiest day of my life. ⛏️✨",
    "I promise bony's kisses are 1,000,000x sweeter than corn! 🌽💋",
    "Please don't cut my head off today... my neck belongs to you! 🪓🦆💚🐸",
    "11,438 km between China and U.S.A, but 0 km between our hearts. 🌏✈️",
    "Conquering games side-by-side with you is my absolute favorite thing in the world! ⚔️👑",
  ];

  const [whisperIdx, setWhisperIdx] = useState(0);

  const handleNextWhisper = () => {
    sounds.playBlip(700);
    setWhisperIdx((prev) => (prev + 1) % LOVE_WHISPERS.length);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12 animate-in fade-in">
      {/* Welcome Romantic Hero Banner */}
      <div className="bg-pink-50 border-4 border-pink-900 rounded-2xl pixel-shadow-lg p-6 sm:p-8 text-center relative overflow-hidden">
        {/* Floating background decorative pixel glyphs */}
        <div className="absolute top-3 left-4 text-xl opacity-30 select-none">💖</div>
        <div className="absolute top-4 right-6 text-xl opacity-30 select-none">🎂</div>
        <div className="absolute bottom-3 left-8 text-xl opacity-30 select-none">🌸</div>
        <div className="absolute bottom-4 right-8 text-xl opacity-30 select-none">🦆💚🐸</div>

        <div className="inline-flex items-center gap-1.5 bg-rose-200 border-2 border-pink-900 px-3 py-1 rounded-full text-xs font-pixel text-pink-950 mb-3 pixel-shadow-sm">
          <Sparkles className="w-3.5 h-3.5 text-rose-600" />
          <span>HAPPY BIRTHDAY TEA! 🎂🎈</span>
        </div>

        <h1 className="font-pixel text-xl sm:text-3xl text-pink-950 font-bold tracking-tight mb-2">
          The sweetest novia ever!!
        </h1>

        <p className="text-sm sm:text-base text-pink-800 font-medium max-w-xl mx-auto mb-5">
          Happy Birthday, my sweet <span className="font-bold text-pink-950 underline decoration-pink-400">婷</span>! Over 220 days together, from a random VRChat mining world to endless nights of gaming and laughter.
        </p>

        {/* Romantic Whisper Widget */}
        <div
          id="whisper-banner-btn"
          onClick={handleNextWhisper}
          className="bg-white/90 border-2 border-pink-400 rounded-xl p-3.5 max-w-lg mx-auto flex items-center justify-between gap-3 cursor-pointer hover:bg-pink-100/80 transition-colors pixel-shadow-sm"
        >
          <div className="flex items-center gap-2 text-left">
            <Heart className="w-4 h-4 text-rose-500 fill-rose-500 shrink-0 animate-pulse" />
            <span className="text-xs text-pink-950 font-medium italic">
              "{LOVE_WHISPERS[whisperIdx]}"
            </span>
          </div>
          <span className="text-[10px] font-pixel text-pink-600 shrink-0">
            Next ↻
          </span>
        </div>
      </div>

      {/* Section 1: Games & Highlights */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-4 h-4 text-rose-600" />
            <h2 className="font-pixel text-sm sm:text-base text-pink-950 font-bold">
              GAMES & HIGHLIGHTS
            </h2>
          </div>
          <span className="font-pixel text-[10px] text-pink-700 hidden sm:inline">
            Mini-games, map & recap
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Special Feature 1: Pixel Controller ("Kiss Clicker") */}
        <div className="bg-linear-to-r from-pink-200 via-rose-100 to-pink-200 border-4 border-pink-900 rounded-2xl pixel-shadow-lg p-4 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-14 h-14 rounded-2xl border-3 border-pink-950 overflow-hidden pixel-shadow bg-pink-100 shrink-0">
              <img
                src={DUCK_FROG_ICON}
                alt="Cute girl frog and boy duck"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <span className="font-pixel text-[9px] bg-rose-600 text-white px-1.5 py-0.5 rounded border border-pink-950">
                  MINI-GAME
                </span>
                <span className="font-pixel text-[11px] text-pink-800">
                  🦆💚🐸
                </span>
              </div>
              <h3 className="font-pixel text-xs sm:text-sm text-pink-950 font-bold">
                DUCK CLICKER
              </h3>
              <p className="text-[10px] text-pink-800 leading-tight">
                Tap duck bony! Unlock secret photo!
              </p>
            </div>
          </div>

          <button
            id="main-kiss-clicker-btn"
            onClick={() => {
              sounds.playBlip(750);
              onSelectTab('clicker');
            }}
            className="w-full py-2.5 bg-rose-500 hover:bg-rose-600 text-white font-pixel text-xs rounded-xl border-3 border-pink-950 pixel-button flex items-center justify-center gap-1.5 cursor-pointer group"
          >
            <Gamepad2 className="w-3.5 h-3.5 text-white group-hover:rotate-12 transition-transform" />
            <span>PLAY CLICKER</span>
          </button>
        </div>

        {/* Special Feature 2: Authentic Chinese Fortune Cookie */}
        <div className="bg-linear-to-r from-amber-100 via-yellow-50 to-amber-100 border-4 border-pink-900 rounded-2xl pixel-shadow-lg p-4 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-14 h-14 rounded-2xl border-3 border-amber-950 overflow-hidden pixel-shadow bg-amber-100 shrink-0 flex items-center justify-center">
              {cookieImgFailed ? (
                <div className="w-full h-full bg-linear-to-br from-amber-200 to-yellow-100 flex items-center justify-center text-2xl">
                  🥠
                </div>
              ) : (
                <img
                  src="https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/cookie_closed.jpg"
                  alt="Fortune cookie"
                  referrerPolicy="no-referrer"
                  onError={() => setCookieImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              )}
            </div>

            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <span className="font-pixel text-[9px] bg-amber-600 text-white px-1.5 py-0.5 rounded border border-amber-950">
                  MINI-GAME
                </span>
                <span className="text-[11px]">🥠✨</span>
              </div>
              <h3 className="font-pixel text-xs sm:text-sm text-pink-950 font-bold">
                FORTUNE COOKIE
              </h3>
              <p className="text-[10px] text-pink-800 leading-tight">
                Authentic Chinese cookies with funny fortunes & destiny slips!
              </p>
            </div>
          </div>

          <button
            id="main-fortune-cookie-btn"
            onClick={() => {
              sounds.playBlip(730);
              onSelectTab('cookie');
            }}
            className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-pixel text-xs rounded-xl border-3 border-pink-950 pixel-button flex items-center justify-center gap-1.5 cursor-pointer group"
          >
            <Sparkles className="w-3.5 h-3.5 text-white group-hover:rotate-12 transition-transform" />
            <span>CRACK COOKIE</span>
          </button>
        </div>

        {/* Special Feature 3: Love Distance Map Button */}
        <div className="bg-linear-to-r from-sky-100 via-pink-100 to-sky-100 border-4 border-pink-900 rounded-2xl pixel-shadow-lg p-4 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-14 h-14 rounded-2xl border-3 border-sky-950 bg-sky-200 flex flex-col items-center justify-center pixel-shadow shrink-0 text-center p-1">
              <span className="text-xl">🌏</span>
              <span className="font-pixel text-[7px] text-sky-950 font-bold">11,438 KM</span>
            </div>

            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <span className="font-pixel text-[9px] bg-sky-600 text-white px-1.5 py-0.5 rounded border border-sky-950">
                  DISTANCE
                </span>
                <span className="text-[10px]">🇨🇳 ✈️ 🇺🇸</span>
              </div>
              <h3 className="font-pixel text-xs sm:text-sm text-pink-950 font-bold">
                DISTANCE MAP
              </h3>
              <p className="text-[10px] text-pink-800 leading-tight">
                China ➔ U.S.A: dual live clocks & flight route.
              </p>
            </div>
          </div>

          <button
            id="main-distance-map-btn"
            onClick={() => {
              sounds.playBlip(720);
              onSelectTab('distance');
            }}
            className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-pixel text-xs rounded-xl border-3 border-pink-950 pixel-button flex items-center justify-center gap-1.5 cursor-pointer group"
          >
            <Globe2 className="w-3.5 h-3.5 text-white group-hover:rotate-12 transition-transform" />
            <span>VIEW MAP</span>
          </button>
        </div>

        {/* Special Feature 4: Couple Wrapped (Steam & Movie Recap) */}
        <div className="bg-linear-to-r from-purple-100 via-pink-100 to-purple-100 border-4 border-pink-900 rounded-2xl pixel-shadow-lg p-4 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-14 h-14 rounded-2xl border-3 border-purple-950 bg-purple-200 flex flex-col items-center justify-center pixel-shadow shrink-0 text-center p-1">
              <span className="text-xl">🎮</span>
              <span className="font-pixel text-[7px] text-purple-950 font-bold">960+ HRS</span>
            </div>

            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <span className="font-pixel text-[9px] bg-purple-600 text-white px-1.5 py-0.5 rounded border border-purple-950">
                  RECAP
                </span>
                <span className="font-pixel text-[9px] text-purple-900">STEAM & MOVIES</span>
              </div>
              <h3 className="font-pixel text-xs sm:text-sm text-pink-950 font-bold">
                COUPLE WRAPPED
              </h3>
              <p className="text-[10px] text-pink-800 leading-tight">
                12 Games played, hours logged, & 5/5 movie date reviews!
              </p>
            </div>
          </div>

          <button
            id="main-wrapped-recap-btn"
            onClick={() => {
              sounds.playBlip(740);
              onSelectTab('recap');
            }}
            className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-pixel text-xs rounded-xl border-3 border-pink-950 pixel-button flex items-center justify-center gap-1.5 cursor-pointer group"
          >
            <Sparkles className="w-3.5 h-3.5 text-white group-hover:rotate-12 transition-transform" />
            <span>OPEN WRAPPED</span>
          </button>
        </div>
        </div>
      </section>

      {/* Section 2: Videos Made for 婷 (3-thumbnail showcase) */}
      <section className="bg-pink-50/90 border-4 border-pink-900 rounded-2xl pixel-shadow-lg p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Film className="w-4 h-4 text-rose-600" />
              <h2 className="font-pixel text-sm sm:text-base text-pink-950 font-bold">
                VIDEOS MADE FOR 婷
              </h2>
              <span className="font-pixel text-[9px] bg-rose-600 text-white px-2 py-0.5 rounded border border-rose-950">
                YOUTUBE & BILIBILI
              </span>
            </div>
            <p className="text-xs text-pink-800 mt-1">
              Short dramas, edits, and special videos made for you — click any thumbnail to open the video gallery.
            </p>
          </div>

          <button
            id="main-open-videos-btn"
            onClick={() => {
              sounds.playBlip(760);
              if (onOpenVideos) {
                onOpenVideos(null, false);
              } else {
                onSelectTab('videos');
              }
            }}
            className="px-4 py-2.5 bg-rose-500 hover:bg-rose-600 text-white font-pixel text-[11px] rounded-xl border-3 border-pink-950 pixel-button flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            <span>OPEN VIDEOS →</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {[0, 1, 2].map((slotIdx) => {
            const group = videoGroups[slotIdx];
            if (group) {
              const count = videoCountsByGroup[group.id] || 0;
              return (
                <button
                  key={group.id}
                  id={`home-video-slot-${slotIdx}`}
                  onClick={() => {
                    sounds.playBlip(740);
                    if (onOpenVideos) {
                      onOpenVideos(group.id, false);
                    } else {
                      onSelectTab('videos');
                    }
                  }}
                  className="bg-white border-4 border-pink-900 rounded-2xl pixel-shadow overflow-hidden text-left flex flex-col group hover:-translate-y-1 transition-all duration-200 cursor-pointer"
                >
                  <div className="relative w-full aspect-[3/5] border-b-4 border-pink-900 overflow-hidden">
                    <VideoThumbImage src={group.thumbnailUrl} alt={group.title} />
                    <div className="absolute top-2.5 left-2.5">
                      <span className="font-pixel text-[9px] bg-rose-600 text-white px-2 py-0.5 rounded border border-rose-950 uppercase">
                        {group.category}
                      </span>
                    </div>
                    <div className="absolute top-2.5 right-2.5">
                      <span className="font-pixel text-[9px] bg-pink-950/85 text-pink-50 px-2 py-0.5 rounded border border-pink-300/40">
                        {count} {count === 1 ? 'VIDEO' : 'VIDEOS'}
                      </span>
                    </div>
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center">
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity px-3.5 py-2 bg-rose-500 text-white font-pixel text-[10px] rounded-xl border-2 border-white flex items-center gap-1.5 shadow-lg">
                        <Play className="w-3.5 h-3.5 fill-white" />
                        <span>WATCH</span>
                      </span>
                    </div>
                  </div>
                  <div className="p-3.5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-pixel text-xs sm:text-sm text-pink-950 font-bold line-clamp-1">
                        {group.title}
                      </h3>
                      {group.subtitle && (
                        <p className="text-[11px] font-bold text-rose-700 line-clamp-1 mt-0.5">
                          {group.subtitle}
                        </p>
                      )}
                    </div>
                    <div className="mt-2 pt-2 border-t-2 border-dashed border-pink-200 flex items-center justify-between text-[10px] font-pixel text-pink-800">
                      <span>{count > 0 ? 'Tap to watch' : 'Open series'}</span>
                      <span className="text-rose-600">→</span>
                    </div>
                  </div>
                </button>
              );
            }

            return (
              <button
                key={`empty-video-slot-${slotIdx}`}
                id={`home-video-slot-${slotIdx}`}
                onClick={() => {
                  sounds.playBlip(680);
                  if (onOpenVideos) {
                    onOpenVideos(null, true);
                  } else {
                    onSelectTab('videos');
                  }
                }}
                className="bg-white/75 hover:bg-pink-100/80 border-4 border-dashed border-pink-400 hover:border-rose-500 rounded-2xl overflow-hidden flex flex-col transition-all duration-200 cursor-pointer group"
              >
                <div className="w-full aspect-[3/5] flex flex-col items-center justify-center p-6 text-center bg-linear-to-b from-pink-50 via-rose-50/70 to-pink-100/70">
                  <div className="w-14 h-14 rounded-2xl bg-white border-3 border-pink-900 flex items-center justify-center mb-3 pixel-shadow-sm group-hover:scale-110 transition-transform">
                    <Plus className="w-7 h-7 text-rose-500" />
                  </div>
                  <span className="font-pixel text-[10px] bg-pink-200 text-pink-900 px-2 py-0.5 rounded border border-pink-700 mb-2">
                    SLOT {slotIdx + 1}
                  </span>
                  <h3 className="font-pixel text-xs text-pink-950 font-bold mb-1">
                    COMING SOON
                  </h3>
                  <p className="text-[11px] text-pink-800 max-w-[170px]">
                    Add another video thumbnail or series for 婷
                  </p>
                </div>
                <div className="p-3.5 border-t-2 border-dashed border-pink-300 bg-white/60 text-center">
                  <span className="font-pixel text-[10px] text-rose-600">
                    + Add Video Group
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Page Section: Future Movies, TV Shows, Games & Plans */}
      <FutureWatchlistPlans onOpenWrapped={() => onSelectTab('recap')} />

      {/* The 4 Big Squares Grid requested by user */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Star className="w-4 h-4 text-pink-700 fill-pink-500" />
          <h2 className="font-pixel text-sm sm:text-base text-pink-950 font-bold">
            OUR ROMANTIC CHAPTERS
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Featured Full-Width Card: The Duck and the Frog 3D Interactive Love Book */}
          <button
            id="hub-square-storybook"
            onClick={() => {
              sounds.playBlip(720);
              onSelectTab('storybook');
            }}
            className="sm:col-span-2 bg-linear-to-r from-amber-100 via-rose-50 to-amber-100 hover:from-amber-200/80 hover:to-rose-100/80 border-4 border-pink-900 rounded-2xl p-6 sm:p-7 pixel-shadow-lg text-left transition-all duration-200 hover:-translate-y-1 cursor-pointer group"
          >
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl border-4 border-pink-950 overflow-hidden pixel-shadow bg-amber-200 shrink-0 mx-auto sm:mx-0 group-hover:scale-105 transition-transform">
                <img
                  src={DUCK_FROG_KISS}
                  alt="The Duck and the Frog interactive love book"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex-1 text-center sm:text-left">
                <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap mb-2">
                  <span className="font-pixel text-[9px] bg-amber-600 text-white px-2 py-0.5 rounded border border-amber-950 inline-flex items-center gap-1">
                    <BookOpen className="w-3 h-3" />
                    3D POP-UP LOVE BOOK
                  </span>
                  <span className="font-pixel text-[9px] bg-rose-500 text-white px-2 py-0.5 rounded border border-rose-950 inline-flex items-center gap-1">
                    <Volume2 className="w-3 h-3" />
                    WITH VOICE AUDIO
                  </span>
                  <span className="font-pixel text-[9px] bg-white text-pink-900 px-2 py-0.5 rounded border border-pink-700">
                    EN / 中文
                  </span>
                </div>

                <h3 className="font-pixel text-base sm:text-xl text-pink-950 font-bold mb-1.5">
                  THE DUCK AND THE FROG
                </h3>
                <p className="text-xs sm:text-sm text-pink-800 font-medium leading-relaxed max-w-2xl">
                  I made this little interactive storybook for you about our love, how we found each other, and all the future plans I can&apos;t wait to live with you.
                </p>

                <div className="mt-4 pt-3 border-t-2 border-dashed border-amber-400/70 flex items-center justify-center sm:justify-between text-xs font-pixel text-pink-900 gap-3">
                  <span>Open Love Book &amp; Listen →</span>
                  <span className="text-base hidden sm:inline">🦆💚🐸📖</span>
                </div>
              </div>
            </div>
          </button>

          {/* Big Square 1: Timer Together */}
          <button
            id="hub-square-timer"
            onClick={() => {
              sounds.playBlip(600);
              onSelectTab('timer');
            }}
            className="bg-pink-50 hover:bg-pink-100 border-4 border-pink-900 rounded-2xl p-6 sm:p-8 pixel-shadow-lg text-left transition-all duration-200 hover:-translate-y-1 cursor-pointer flex flex-col justify-between group min-h-[200px]"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-14 h-14 bg-pink-200 rounded-xl border-3 border-pink-950 flex items-center justify-center pixel-shadow-sm group-hover:scale-110 transition-transform">
                  <Clock className="w-7 h-7 text-pink-900" />
                </div>
                <span className="font-pixel text-[10px] bg-pink-200 text-pink-900 px-2.5 py-1 rounded border border-pink-800">
                  REAL-TIME
                </span>
              </div>

              <h3 className="font-pixel text-base sm:text-lg text-pink-950 font-bold mb-2">
                TIME TOGETHER STOPWATCH
              </h3>
              <p className="text-xs text-pink-700 font-medium leading-relaxed">
                Watch every single second, minute, and day tick by since we first fell in love, complete with milestone trophies!
              </p>
            </div>

            <div className="mt-4 pt-3 border-t-2 border-dashed border-pink-200 flex items-center justify-between text-xs font-pixel text-pink-800">
              <span>View Stopwatch →</span>
              <Heart className="w-4 h-4 text-pink-500 fill-pink-400 group-hover:animate-ping" />
            </div>
          </button>

          {/* Big Square 2: Shared Memories Album */}
          <button
            id="hub-square-album"
            onClick={() => {
              sounds.playBlip(650);
              onSelectTab('album');
            }}
            className="bg-pink-50 hover:bg-pink-100 border-4 border-pink-900 rounded-2xl p-6 sm:p-8 pixel-shadow-lg text-left transition-all duration-200 hover:-translate-y-1 cursor-pointer flex flex-col justify-between group min-h-[200px]"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-14 h-14 bg-amber-100 rounded-xl border-3 border-pink-950 flex items-center justify-center pixel-shadow-sm group-hover:scale-110 transition-transform">
                  <ImageIcon className="w-7 h-7 text-amber-900" />
                </div>
                <span className="font-pixel text-[10px] bg-amber-200 text-amber-900 px-2.5 py-1 rounded border border-amber-800">
                  {memoriesCount} PHOTOS
                </span>
              </div>

              <h3 className="font-pixel text-base sm:text-lg text-pink-950 font-bold mb-2">
                SHARED MEMORIES ALBUM
              </h3>
              <p className="text-xs text-pink-700 font-medium leading-relaxed">
                Polaroid snapshots of our cutest dates, laughs, and adventures. Upload and preserve your own favorite moments!
              </p>
            </div>

            <div className="mt-4 pt-3 border-t-2 border-dashed border-pink-200 flex items-center justify-between text-xs font-pixel text-pink-800">
              <span>Open Photo Album →</span>
              <Sparkles className="w-4 h-4 text-amber-500" />
            </div>
          </button>

          {/* Big Square 3: Bouquet of Flowers */}
          <button
            id="hub-square-bouquet"
            onClick={() => {
              sounds.playBlip(700);
              onSelectTab('bouquet');
            }}
            className="bg-pink-50 hover:bg-pink-100 border-4 border-pink-900 rounded-2xl p-6 sm:p-8 pixel-shadow-lg text-left transition-all duration-200 hover:-translate-y-1 cursor-pointer flex flex-col justify-between group min-h-[200px]"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-14 h-14 bg-rose-100 rounded-xl border-3 border-pink-950 flex items-center justify-center pixel-shadow-sm group-hover:scale-110 transition-transform">
                  <Flower2 className="w-7 h-7 text-rose-600" />
                </div>
                <span className="font-pixel text-[10px] bg-rose-200 text-rose-900 px-2.5 py-1 rounded border border-rose-800">
                  {flowersCount} BLOOMS
                </span>
              </div>

              <h3 className="font-pixel text-base sm:text-lg text-pink-950 font-bold mb-2">
                BOUQUET & LOVE NOTES
              </h3>
              <p className="text-xs text-pink-700 font-medium leading-relaxed">
                An eternal pixel bouquet! Tap blooming flowers to reveal secret love messages and redeemable romantic coupons.
              </p>
            </div>

            <div className="mt-4 pt-3 border-t-2 border-dashed border-pink-200 flex items-center justify-between text-xs font-pixel text-pink-800">
              <span>Visit Garden →</span>
              <span className="text-sm">🌸</span>
            </div>
          </button>

          {/* Big Square 4: Shared Digital Love Letter Board */}
          <button
            id="hub-square-letters"
            onClick={() => {
              sounds.playBlip(750);
              onSelectTab('letters');
            }}
            className="bg-pink-50 hover:bg-pink-100 border-4 border-pink-900 rounded-2xl p-6 sm:p-8 pixel-shadow-lg text-left transition-all duration-200 hover:-translate-y-1 cursor-pointer flex flex-col justify-between group min-h-[200px]"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-14 h-14 bg-purple-100 rounded-xl border-3 border-pink-950 flex items-center justify-center pixel-shadow-sm group-hover:scale-110 transition-transform">
                  <Mail className="w-7 h-7 text-purple-900" />
                </div>
                <span className="font-pixel text-[10px] bg-purple-200 text-purple-900 px-2.5 py-1 rounded border border-purple-800">
                  {stickyNotesCount} NOTES
                </span>
              </div>

              <h3 className="font-pixel text-base sm:text-lg text-pink-950 font-bold mb-2">
                DIGITAL LOVE LETTER & BOARD
              </h3>
              <p className="text-xs text-pink-700 font-medium leading-relaxed">
                A wax-sealed birthday love letter from bony locked inside Ducky Simulator! Interact with silly bony to collect all 5 items to unlock the Golden Key.
              </p>
            </div>

            <div className="mt-4 pt-3 border-t-2 border-dashed border-pink-200 flex items-center justify-between text-xs font-pixel text-pink-800">
              <span>Open Letter Board →</span>
              <span className="text-sm">💌</span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
