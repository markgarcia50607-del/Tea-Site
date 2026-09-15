import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Plus,
  X,
  ChevronLeft,
  ChevronRight,
  Upload,
  Sparkles,
  Image as ImageIcon,
  Play,
  Pause,
  Volume2,
  Volume1,
  VolumeX,
  Music,
} from 'lucide-react';
import { PhotoMemory } from '../types';
import { sounds } from '../utils/audio';

declare global {
  interface Window {
    onYouTubeIframeAPIReady?: () => void;
    YT?: any;
  }
}

interface PhotoAlbumProps {
  memories: PhotoMemory[];
  onAddMemory: (memory: PhotoMemory) => void;
  onBack: () => void;
}

export function resolveImageUrl(url: string): string {
  if (!url) return url;
  if (url.includes('github.com/') && url.includes('/blob/')) {
    return url.replace('github.com/', 'raw.githubusercontent.com/').replace('/blob/', '/');
  }
  return url;
}

// Fallback image in case an external asset fails to load
const PHOTO_FALLBACK = '/src/assets/images/duck_frog_pixel_1789436520130.jpg';

// Distinct scatter patterns for authentic dropped photographs
const SCATTER_PRESETS = [
  { rot: -6.5, x: -6, y: 4, tape: 'pink', tapeRot: -2.5, z: 2 },
  { rot: 5.2, x: 8, y: -6, tape: 'yellow', tapeRot: 3.2, z: 1 },
  { rot: -8.0, x: -10, y: 10, tape: 'mint', tapeRot: -4.0, z: 3 },
  { rot: 6.8, x: 6, y: -8, tape: 'lavender', tapeRot: 2.1, z: 2 },
  { rot: -4.2, x: -8, y: 6, tape: 'pink', tapeRot: -3.1, z: 1 },
  { rot: 7.5, x: 10, y: -10, tape: 'yellow', tapeRot: 4.0, z: 4 },
  { rot: -7.0, x: -5, y: 12, tape: 'mint', tapeRot: -2.2, z: 2 },
  { rot: 4.8, x: 12, y: -4, tape: 'lavender', tapeRot: 3.0, z: 3 },
  { rot: -8.4, x: -12, y: 8, tape: 'pink', tapeRot: -4.8, z: 1 },
  { rot: 6.0, x: 5, y: -10, tape: 'yellow', tapeRot: 2.5, z: 3 },
  { rot: -5.5, x: -7, y: 9, tape: 'mint', tapeRot: -3.0, z: 2 },
  { rot: 7.2, x: 8, y: -6, tape: 'lavender', tapeRot: 3.8, z: 4 },
  { rot: -6.8, x: -10, y: 7, tape: 'pink', tapeRot: -2.0, z: 1 },
  { rot: 5.6, x: 7, y: -9, tape: 'yellow', tapeRot: 2.8, z: 2 },
  { rot: -7.4, x: -5, y: 11, tape: 'mint', tapeRot: -3.6, z: 3 },
];

const TAPE_CLASSES: Record<string, string> = {
  pink: 'bg-rose-300/80 border-rose-400',
  yellow: 'bg-amber-200/80 border-amber-300',
  mint: 'bg-emerald-200/80 border-emerald-300',
  lavender: 'bg-purple-200/80 border-purple-300',
};

export const PhotoAlbum: React.FC<PhotoAlbumProps> = ({ memories, onAddMemory, onBack }) => {
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // YouTube Audio Background Player states
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [volume, setVolume] = useState<number>(75);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const playerRef = useRef<any>(null);

  // YouTube IFrame API Initialization & Lifecycle
  useEffect(() => {
    let isMounted = true;

    const initPlayer = () => {
      if (!window.YT || !window.YT.Player) return;
      try {
        if (playerRef.current) return;
        playerRef.current = new window.YT.Player('album-youtube-audio-player', {
          height: '1',
          width: '1',
          videoId: '5_A7VlJEspI',
          playerVars: {
            autoplay: 1,
            loop: 1,
            playlist: '5_A7VlJEspI',
            controls: 0,
            showinfo: 0,
            rel: 0,
            playsinline: 1,
          },
          events: {
            onReady: (event: any) => {
              if (!isMounted) return;
              event.target.setVolume(volume);
              event.target.playVideo();
              setIsPlaying(true);
            },
            onStateChange: (event: any) => {
              if (!isMounted) return;
              // 1 = playing, 2 = paused, 0 = ended
              if (event.data === 1) {
                setIsPlaying(true);
              } else if (event.data === 2 || event.data === 0) {
                setIsPlaying(false);
              }
            },
          },
        });
      } catch (e) {
        console.error('Error creating YouTube player:', e);
      }
    };

    if (window.YT && window.YT.Player) {
      initPlayer();
    } else {
      const existingScript = document.getElementById('youtube-iframe-api-script');
      if (!existingScript) {
        const tag = document.createElement('script');
        tag.id = 'youtube-iframe-api-script';
        tag.src = 'https://www.youtube.com/iframe_api';
        document.body.appendChild(tag);
      }

      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (prevCallback) prevCallback();
        if (isMounted) initPlayer();
      };
    }

    return () => {
      isMounted = false;
      if (playerRef.current) {
        try {
          playerRef.current.stopVideo?.();
          playerRef.current.destroy?.();
        } catch (err) {
          console.error('Error cleaning up YouTube player:', err);
        }
        playerRef.current = null;
      }
    };
  }, []);

  const handleTogglePlay = () => {
    sounds.playBlip(600);
    if (!playerRef.current) return;
    if (isPlaying) {
      playerRef.current.pauseVideo?.();
      setIsPlaying(false);
    } else {
      playerRef.current.playVideo?.();
      setIsPlaying(true);
    }
  };

  const handleVolumeChange = (newVol: number) => {
    setVolume(newVol);
    if (playerRef.current) {
      if (newVol === 0) {
        playerRef.current.mute?.();
        setIsMuted(true);
      } else {
        if (isMuted) {
          playerRef.current.unMute?.();
          setIsMuted(false);
        }
        playerRef.current.setVolume?.(newVol);
      }
    }
  };

  const handleToggleMute = () => {
    if (!playerRef.current) return;
    if (isMuted) {
      playerRef.current.unMute?.();
      playerRef.current.setVolume?.(volume || 75);
      setIsMuted(false);
    } else {
      playerRef.current.mute?.();
      setIsMuted(true);
    }
  };

  // Keyboard navigation for lightbox
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (selectedPhotoIndex === null) return;

    if (e.key === 'Escape') {
      setSelectedPhotoIndex(null);
    } else if (e.key === 'ArrowLeft') {
      sounds.playBlip(550);
      setSelectedPhotoIndex(prev => (prev === null ? null : (prev - 1 + memories.length) % memories.length));
    } else if (e.key === 'ArrowRight') {
      sounds.playBlip(650);
      setSelectedPhotoIndex(prev => (prev === null ? null : (prev + 1) % memories.length));
    }
  }, [selectedPhotoIndex, memories.length]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = event => {
        if (event.target?.result) {
          setImageUrlInput(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDropPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrlInput.trim()) return;

    sounds.playVictory();
    const resolvedUrl = resolveImageUrl(imageUrlInput.trim());
    const newMemory: PhotoMemory = {
      id: `mem-${Date.now()}`,
      url: resolvedUrl,
    };

    onAddMemory(newMemory);
    setShowAddModal(false);
    setImageUrlInput('');
  };

  const selectedMemory = selectedPhotoIndex !== null ? memories[selectedPhotoIndex] : null;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-20 animate-in fade-in">
      {/* Top Minimal Navigation Bar */}
      <div className="flex items-center justify-between bg-pink-50/90 border-3 border-pink-900 rounded-xl px-4 sm:px-6 py-3 pixel-shadow-sm">
        <button
          id="album-back-btn"
          onClick={() => {
            sounds.playBlip(500);
            onBack();
          }}
          className="px-3.5 py-1.5 bg-pink-200 hover:bg-pink-300 text-pink-950 font-pixel text-xs rounded border-2 border-pink-900 pixel-shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          ← Back to Hub
        </button>

        <div className="flex items-center gap-2 font-pixel text-xs text-pink-950 font-bold">
          <span className="hidden sm:inline">📸</span>
          <span>{memories.length} Dropped Photos</span>
        </div>

        <button
          id="album-add-memory-btn"
          onClick={() => {
            sounds.playBlip(650);
            setShowAddModal(true);
          }}
          className="px-3.5 py-1.5 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-xs rounded border-2 border-pink-950 pixel-button flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Drop Photo</span>
        </button>
      </div>

      {/* YouTube Audio Player Controller (Auto-playing Last Night on Earth) */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-pink-900 text-pink-100 rounded-xl px-4 py-2.5 pixel-shadow-sm border-2 border-pink-950">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-pink-800 border border-pink-700 flex items-center justify-center">
            <Music className={`w-4 h-4 text-pink-300 ${isPlaying ? 'animate-bounce' : ''}`} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-pixel text-xs text-pink-100 font-bold tracking-wide">
                Last Night on Earth
              </span>
              <span className="text-[10px] text-pink-300 hidden sm:inline">• Green Day</span>
            </div>
            <div className="flex items-center gap-1.5 text-[9px] text-pink-300 font-pixel">
              <span className={`w-1.5 h-1.5 rounded-full ${isPlaying ? 'bg-emerald-400 animate-pulse' : 'bg-pink-500'}`} />
              <span>{isPlaying ? 'BACKGROUND MUSIC PLAYING' : 'MUSIC PAUSED'}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Play / Pause Toggle Button */}
          <button
            id="album-music-toggle-btn"
            onClick={handleTogglePlay}
            className="px-3 py-1.5 bg-pink-600 hover:bg-pink-500 text-white rounded font-pixel text-xs border border-pink-400 pixel-button flex items-center gap-1.5 cursor-pointer transition-colors"
            title={isPlaying ? 'Pause Music' : 'Play Music'}
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5 fill-current" />
                <span>PAUSE</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>PLAY</span>
              </>
            )}
          </button>

          {/* Volume Slider & Mute Toggle */}
          <div className="flex items-center gap-2 bg-pink-950/70 px-2.5 py-1 rounded-lg border border-pink-800">
            <button
              onClick={handleToggleMute}
              className="text-pink-300 hover:text-white cursor-pointer transition-colors"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4 text-pink-400" />
              ) : volume < 50 ? (
                <Volume1 className="w-4 h-4 text-pink-300" />
              ) : (
                <Volume2 className="w-4 h-4 text-pink-300" />
              )}
            </button>

            <input
              type="range"
              min="0"
              max="100"
              value={isMuted ? 0 : volume}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              className="w-16 sm:w-24 accent-pink-500 h-1.5 cursor-pointer"
              title={`Volume: ${isMuted ? 0 : volume}%`}
            />

            <span className="font-pixel text-[9px] text-pink-300 w-7 text-right">
              {isMuted ? '0%' : `${volume}%`}
            </span>
          </div>
        </div>
      </div>

      {/* Hidden YouTube Iframe Player Container */}
      <div
        id="album-youtube-audio-player"
        className="sr-only pointer-events-none absolute -top-9999px -left-9999px"
        aria-hidden="true"
      />

      {/* Scattered Dropped Photos Canvas */}
      <div className="relative min-h-[600px] p-4 sm:p-8 rounded-2xl bg-pink-50/50 border-3 border-dashed border-pink-300/80">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10 sm:gap-y-12">
          {memories.map((mem, idx) => {
            const preset = SCATTER_PRESETS[idx % SCATTER_PRESETS.length];
            const tapeClass = TAPE_CLASSES[preset.tape] || TAPE_CLASSES.pink;

            return (
              <div
                key={mem.id || `photo-${idx}`}
                id={`dropped-photo-${idx}`}
                onClick={() => {
                  sounds.playBlip(600);
                  setSelectedPhotoIndex(idx);
                }}
                style={{
                  transform: `rotate(${preset.rot}deg) translate(${preset.x}px, ${preset.y}px)`,
                  zIndex: preset.z,
                }}
                className="group relative bg-white border-4 border-white rounded-sm p-2.5 pb-5 sm:p-3 sm:pb-6 shadow-md hover:shadow-2xl hover:scale-110 hover:rotate-0 hover:z-40 transition-all duration-300 ease-out cursor-zoom-in select-none"
              >
                {/* Washi Tape Strip */}
                <div
                  style={{ transform: `translateX(-50%) rotate(${preset.tapeRot}deg)` }}
                  className={`absolute -top-3 left-1/2 w-16 sm:w-20 h-5 sm:h-6 border shadow-xs z-10 pointer-events-none ${tapeClass}`}
                />

                {/* Photo Print Area */}
                <div className="w-full aspect-16/10 sm:aspect-4/3 rounded-xs overflow-hidden border border-gray-200 bg-gray-900 relative">
                  <img
                    src={resolveImageUrl(mem.url)}
                    alt="Memory snapshot"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (target.src !== PHOTO_FALLBACK) {
                        target.src = PHOTO_FALLBACK;
                      }
                    }}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />

                  {/* Subtle hover overlay */}
                  <div className="absolute inset-0 bg-pink-950/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                    <span className="bg-white/95 border border-pink-900 text-pink-950 font-pixel text-[10px] px-2.5 py-1 rounded-full pixel-shadow shadow-md">
                      🔍 View Full Size
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Full Size Lightbox Modal */}
      {selectedMemory && selectedPhotoIndex !== null && (
        <div
          id="memory-lightbox-modal"
          onClick={() => setSelectedPhotoIndex(null)}
          className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 z-50 animate-in fade-in duration-200"
        >
          {/* Close Button */}
          <button
            onClick={() => setSelectedPhotoIndex(null)}
            className="absolute top-4 right-4 z-50 w-10 h-10 bg-white/20 hover:bg-white/30 text-white rounded-full flex items-center justify-center border border-white/40 transition-colors cursor-pointer"
            title="Close (Esc)"
          >
            <X className="w-6 h-6" />
          </button>

          {/* Previous Photo Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              sounds.playBlip(550);
              setSelectedPhotoIndex((selectedPhotoIndex - 1 + memories.length) % memories.length);
            }}
            className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-50 w-11 h-11 bg-white/20 hover:bg-white/30 text-white rounded-full flex items-center justify-center border border-white/40 transition-colors cursor-pointer"
            title="Previous Photo (Left Arrow)"
          >
            <ChevronLeft className="w-7 h-7" />
          </button>

          {/* Next Photo Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              sounds.playBlip(650);
              setSelectedPhotoIndex((selectedPhotoIndex + 1) % memories.length);
            }}
            className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-50 w-11 h-11 bg-white/20 hover:bg-white/30 text-white rounded-full flex items-center justify-center border border-white/40 transition-colors cursor-pointer"
            title="Next Photo (Right Arrow)"
          >
            <ChevronRight className="w-7 h-7" />
          </button>

          {/* Photo Container */}
          <div
            onClick={e => e.stopPropagation()}
            className="relative flex flex-col items-center max-w-full max-h-full"
          >
            <img
              src={resolveImageUrl(selectedMemory.url)}
              alt="Full size memory"
              referrerPolicy="no-referrer"
              onError={(e) => {
                const target = e.currentTarget;
                if (target.src !== PHOTO_FALLBACK) {
                  target.src = PHOTO_FALLBACK;
                }
              }}
              className="max-h-[85vh] max-w-[92vw] w-auto h-auto object-contain rounded-lg shadow-2xl border-4 border-white/90"
            />

            {/* Photo Counter */}
            <div className="mt-3 font-pixel text-xs text-white/90 bg-black/60 px-4 py-1.5 rounded-full border border-white/20">
              Photo {selectedPhotoIndex + 1} of {memories.length}
            </div>
          </div>
        </div>
      )}

      {/* Drop / Add Photo Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-pink-50 border-4 border-pink-950 rounded-xl pixel-shadow-lg max-w-md w-full p-6 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b-2 border-pink-200 pb-3 mb-4">
              <h3 className="font-pixel text-sm text-pink-950 font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-pink-600" />
                Drop A New Photo
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-pink-700 hover:text-pink-950 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleDropPhoto} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-pink-900 block mb-1.5">
                  Upload Photo or Enter Image URL
                </label>
                <div className="flex gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 bg-pink-200 hover:bg-pink-300 text-pink-950 text-xs font-semibold rounded border border-pink-900 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Upload Image</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>
                <input
                  type="url"
                  placeholder="Or paste image URL (https://...)"
                  value={imageUrlInput}
                  onChange={e => setImageUrlInput(e.target.value)}
                  className="w-full bg-white border-2 border-pink-900 rounded p-2 text-xs text-pink-950 focus:outline-none"
                />
              </div>

              {imageUrlInput && (
                <div className="w-full h-40 rounded border-2 border-pink-900 overflow-hidden bg-pink-100 flex items-center justify-center">
                  <img
                    src={resolveImageUrl(imageUrlInput)}
                    alt="Preview"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-pink-200">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs rounded border border-gray-400 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!imageUrlInput.trim()}
                  className="px-4 py-2 bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white font-pixel text-xs rounded border-2 border-pink-950 pixel-button cursor-pointer"
                >
                  Drop Onto Page
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
