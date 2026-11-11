import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Plus,
  X,
  ChevronLeft,
  ChevronRight,
  Upload,
  Sparkles,
  Play,
  Pause,
  Volume2,
  Volume1,
  VolumeX,
  Music,
  Check,
  RefreshCw,
  Edit3,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { PhotoMemory } from '../types';
import { sounds } from '../utils/audio';
import { processAndDownscaleImage, formatBytes, CompressionResult } from '../utils/imageCompressor';

declare global {
  interface Window {
    onYouTubeIframeAPIReady?: () => void;
    YT?: any;
  }
}

interface PhotoAlbumProps {
  memories: PhotoMemory[];
  onAddMemory: (memory: PhotoMemory) => Promise<void> | void;
  onUpdateMemory?: (memory: PhotoMemory) => Promise<void> | void;
  onDeleteMemory?: (id: string) => Promise<void> | void;
  onBack: () => void;
  onRefresh?: () => Promise<void> | void;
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

export const PhotoAlbum: React.FC<PhotoAlbumProps> = ({
  memories,
  onAddMemory,
  onUpdateMemory,
  onDeleteMemory,
  onBack,
  onRefresh,
}) => {
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Form states for adding photo
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [captionInput, setCaptionInput] = useState('');
  const [uploader, setUploader] = useState<'bony' | 'tea' | 'both' | 'custom'>('bony');
  const [customUploaderName, setCustomUploaderName] = useState('');
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [compressionStats, setCompressionStats] = useState<CompressionResult | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // States for Editing Memory
  const [editingMemory, setEditingMemory] = useState<PhotoMemory | null>(null);
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editCaption, setEditCaption] = useState('');
  const [editUploader, setEditUploader] = useState<'bony' | 'tea' | 'both' | 'custom'>('bony');
  const [editCustomName, setEditCustomName] = useState('');
  const [isProcessingEditImage, setIsProcessingEditImage] = useState(false);
  const [editCompressionStats, setEditCompressionStats] = useState<CompressionResult | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const editFileInputRef = useRef<HTMLInputElement>(null);

  // States for Deleting Memory
  const [deletingMemory, setDeletingMemory] = useState<PhotoMemory | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // YouTube Audio Background Player states
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [volume, setVolume] = useState<number>(35);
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
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (selectedPhotoIndex === null || editingMemory || deletingMemory) return;

      if (e.key === 'Escape') {
        setSelectedPhotoIndex(null);
      } else if (e.key === 'ArrowLeft') {
        sounds.playBlip(550);
        setSelectedPhotoIndex(prev => (prev === null ? null : (prev - 1 + memories.length) % memories.length));
      } else if (e.key === 'ArrowRight') {
        sounds.playBlip(650);
        setSelectedPhotoIndex(prev => (prev === null ? null : (prev + 1) % memories.length));
      }
    },
    [selectedPhotoIndex, memories.length, editingMemory, deletingMemory]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Handle file selection with automatic downscaling if image is large
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsProcessingImage(true);
      sounds.playBlip(700);

      const result = await processAndDownscaleImage(file, 1280, 1280, 0.85);
      setImageUrlInput(result.dataUrl);
      setCompressionStats(result);
      sounds.playBlip(900);
    } catch (err) {
      console.error('Failed to compress/process image:', err);
      const reader = new FileReader();
      reader.onload = ev => {
        if (ev.target?.result) {
          setImageUrlInput(ev.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setIsProcessingImage(false);
    }
  };

  // Handle file selection for editing
  const handleEditFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsProcessingEditImage(true);
      sounds.playBlip(700);

      const result = await processAndDownscaleImage(file, 1280, 1280, 0.85);
      setEditImageUrl(result.dataUrl);
      setEditCompressionStats(result);
      sounds.playBlip(900);
    } catch (err) {
      console.error('Failed to compress edit image:', err);
      const reader = new FileReader();
      reader.onload = ev => {
        if (ev.target?.result) {
          setEditImageUrl(ev.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setIsProcessingEditImage(false);
    }
  };

  const handleManualUrlChange = (url: string) => {
    setImageUrlInput(url);
    setCompressionStats(null);
  };

  const handleDropPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrlInput.trim()) return;

    try {
      setIsSubmitting(true);
      sounds.playVictory();

      const resolvedUrl = resolveImageUrl(imageUrlInput.trim());
      const effectiveUploaderName =
        uploader === 'custom' ? customUploaderName.trim() || 'Friend' : undefined;

      const newMemory: PhotoMemory = {
        id: `mem-${Date.now()}`,
        url: resolvedUrl,
        caption: captionInput.trim() || undefined,
        uploader,
        uploaderName: effectiveUploaderName,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        createdAt: Date.now(),
      };

      await onAddMemory(newMemory);

      setShowAddModal(false);
      setImageUrlInput('');
      setCaptionInput('');
      setCompressionStats(null);
      setUploader('bony');
      setCustomUploaderName('');
    } catch (err) {
      console.error('Error saving memory:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Start editing a memory
  const handleStartEdit = (mem: PhotoMemory, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    sounds.playBlip(650);

    setEditingMemory(mem);
    setEditImageUrl(mem.url);
    setEditCaption(mem.caption || '');
    setEditUploader(
      mem.uploader === 'tea' || mem.uploader === 'both' || mem.uploader === 'custom'
        ? mem.uploader
        : 'bony'
    );
    setEditCustomName(mem.uploaderName || '');
    setEditCompressionStats(null);
  };

  // Submit edited memory
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMemory || !editImageUrl.trim()) return;

    try {
      setIsSavingEdit(true);
      sounds.playVictory();

      const resolvedUrl = resolveImageUrl(editImageUrl.trim());
      const effectiveUploaderName =
        editUploader === 'custom' ? editCustomName.trim() || 'Friend' : undefined;

      const updatedMemory: PhotoMemory = {
        ...editingMemory,
        url: resolvedUrl,
        caption: editCaption.trim() || undefined,
        uploader: editUploader,
        uploaderName: effectiveUploaderName,
      };

      if (onUpdateMemory) {
        await onUpdateMemory(updatedMemory);
      }

      setEditingMemory(null);
    } catch (err) {
      console.error('Error saving edit:', err);
    } finally {
      setIsSavingEdit(false);
    }
  };

  // Start deletion prompt
  const handleStartDelete = (mem: PhotoMemory, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    sounds.playBlip(450);
    setDeletingMemory(mem);
  };

  // Confirm delete
  const handleConfirmDelete = async () => {
    if (!deletingMemory) return;

    try {
      setIsDeleting(true);
      sounds.playBlip(350);

      if (onDeleteMemory) {
        await onDeleteMemory(deletingMemory.id);
      }

      // If this memory was viewed in the lightbox, adjust view or close
      if (selectedPhotoIndex !== null) {
        const curMem = memories[selectedPhotoIndex];
        if (curMem && curMem.id === deletingMemory.id) {
          if (memories.length <= 1) {
            setSelectedPhotoIndex(null);
          } else if (selectedPhotoIndex >= memories.length - 1) {
            setSelectedPhotoIndex(memories.length - 2);
          }
        }
      }

      setDeletingMemory(null);
    } catch (err) {
      console.error('Error deleting memory:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleManualRefresh = async () => {
    if (!onRefresh) return;
    setIsRefreshing(true);
    sounds.playBlip(600);
    try {
      await onRefresh();
    } finally {
      setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  const selectedMemory = selectedPhotoIndex !== null ? memories[selectedPhotoIndex] : null;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-20 animate-in fade-in">
      {/* Top Navigation & Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-pink-50/90 border-3 border-pink-900 rounded-xl px-4 sm:px-6 py-3 pixel-shadow-sm">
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

        <div className="flex items-center gap-3 font-pixel text-xs text-pink-950 font-bold">
          <div className="flex items-center gap-1.5">
            <span>📸</span>
            <span>{memories.length} Dropped Photos</span>
          </div>

          {onRefresh && (
            <button
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              title="Sync latest shared memories"
              className="text-pink-700 hover:text-pink-950 p-1 rounded hover:bg-pink-200/60 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-pink-900' : ''}`} />
            </button>
          )}
        </div>

        <button
          id="album-add-memory-btn"
          onClick={() => {
            sounds.playBlip(650);
            setShowAddModal(true);
          }}
          className="px-3.5 py-1.5 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-xs rounded border-2 border-pink-950 pixel-button flex items-center gap-1.5 cursor-pointer shadow-md"
        >
          <Plus className="w-4 h-4" />
          <span>Drop Polaroid</span>
        </button>
      </div>

      {/* YouTube Audio Player Controller */}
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
              <span
                className={`w-1.5 h-1.5 rounded-full ${isPlaying ? 'bg-emerald-400 animate-pulse' : 'bg-pink-500'}`}
              />
              <span>{isPlaying ? 'BACKGROUND MUSIC PLAYING' : 'MUSIC PAUSED'}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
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
              onChange={e => handleVolumeChange(Number(e.target.value))}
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
                className="group relative bg-white border-4 border-white rounded-sm p-2.5 pb-4 sm:p-3 sm:pb-5 shadow-md hover:shadow-2xl hover:scale-105 hover:rotate-0 hover:z-40 transition-all duration-300 ease-out cursor-zoom-in select-none flex flex-col justify-between"
              >
                {/* Washi Tape Strip */}
                <div
                  style={{ transform: `translateX(-50%) rotate(${preset.tapeRot}deg)` }}
                  className={`absolute -top-3 left-1/2 w-16 sm:w-20 h-5 sm:h-6 border shadow-xs z-10 pointer-events-none ${tapeClass}`}
                />

                {/* Quick Action Buttons on hover (Edit & Delete) */}
                <div className="absolute top-2 right-2 flex items-center gap-1 z-30 opacity-0 group-hover:opacity-100 transition-opacity bg-black/70 backdrop-blur-xs rounded-md p-1 border border-white/40">
                  <button
                    onClick={e => handleStartEdit(mem, e)}
                    title="Edit message or details"
                    className="p-1 hover:bg-white/30 text-white rounded cursor-pointer transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={e => handleStartDelete(mem, e)}
                    title="Delete polaroid"
                    className="p-1 hover:bg-rose-500/80 text-rose-300 hover:text-white rounded cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Photo Print Area */}
                <div className="w-full aspect-16/10 sm:aspect-4/3 rounded-xs overflow-hidden border border-gray-200 bg-gray-900 relative">
                  <img
                    src={resolveImageUrl(mem.url)}
                    alt="Memory snapshot"
                    referrerPolicy="no-referrer"
                    onError={e => {
                      const target = e.currentTarget;
                      if (target.src !== PHOTO_FALLBACK) {
                        target.src = PHOTO_FALLBACK;
                      }
                    }}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />

                  {/* Subtle hover overlay */}
                  <div className="absolute inset-0 bg-pink-950/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                    <span className="bg-white/95 border border-pink-900 text-pink-950 font-pixel text-[10px] px-2 py-0.5 rounded-full pixel-shadow shadow-md">
                      🔍 View Full Size
                    </span>
                  </div>
                </div>

                {/* Polaroid Chin Area: Message & Uploader */}
                <div className="pt-2 px-1 text-center min-h-[34px] flex flex-col items-center justify-center">
                  {mem.caption ? (
                    <p className="font-handwriting text-gray-800 text-base sm:text-lg leading-tight font-bold tracking-wide text-center px-1 my-0.5 line-clamp-2">
                      {mem.caption}
                    </p>
                  ) : null}

                  {(mem.uploader || mem.uploaderName) && (
                    <div className="flex items-center justify-center gap-1 text-[9px] font-pixel text-pink-700/80 font-bold mt-0.5">
                      <span>
                        {mem.uploader === 'tea'
                          ? '🌸 婷 (Tea)'
                          : mem.uploader === 'bony'
                          ? '🦆 bony'
                          : mem.uploader === 'both'
                          ? '💖 Both of us'
                          : mem.uploaderName
                          ? `✍️ ${mem.uploaderName}`
                          : '🦆 bony'}
                      </span>
                    </div>
                  )}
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
            onClick={e => {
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
            onClick={e => {
              e.stopPropagation();
              sounds.playBlip(650);
              setSelectedPhotoIndex((selectedPhotoIndex + 1) % memories.length);
            }}
            className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-50 w-11 h-11 bg-white/20 hover:bg-white/30 text-white rounded-full flex items-center justify-center border border-white/40 transition-colors cursor-pointer"
            title="Next Photo (Right Arrow)"
          >
            <ChevronRight className="w-7 h-7" />
          </button>

          {/* Photo & Polaroid Chin Container */}
          <div
            onClick={e => e.stopPropagation()}
            className="relative flex flex-col items-center max-w-full max-h-full"
          >
            <img
              src={resolveImageUrl(selectedMemory.url)}
              alt="Full size memory"
              referrerPolicy="no-referrer"
              onError={e => {
                const target = e.currentTarget;
                if (target.src !== PHOTO_FALLBACK) {
                  target.src = PHOTO_FALLBACK;
                }
              }}
              className="max-h-[68vh] max-w-[92vw] w-auto h-auto object-contain rounded-lg shadow-2xl border-4 border-white/95"
            />

            {/* Lightbox Polaroid Message Card */}
            {selectedMemory.caption && (
              <div className="mt-2.5 bg-white/95 border-2 border-pink-900 rounded-xl px-5 py-2 pixel-shadow max-w-lg w-full text-center">
                <p className="font-handwriting text-gray-900 text-xl sm:text-2xl font-bold leading-snug">
                  "{selectedMemory.caption}"
                </p>
                <div className="mt-1 flex items-center justify-center gap-2 text-[10px] font-pixel text-pink-700 font-bold">
                  <span>
                    {selectedMemory.uploader === 'tea'
                      ? 'Dropped by 🌸 婷 (Tea)'
                      : selectedMemory.uploader === 'bony'
                      ? 'Dropped by 🦆 bony'
                      : selectedMemory.uploader === 'both'
                      ? 'Dropped by 💖 Both of us'
                      : selectedMemory.uploaderName
                      ? `Dropped by ✍️ ${selectedMemory.uploaderName}`
                      : 'Dropped with love ❤️'}
                  </span>
                  {selectedMemory.date && <span>• {selectedMemory.date}</span>}
                </div>
              </div>
            )}

            {/* Lightbox Action Controls: Edit & Delete & Counter */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
              <button
                onClick={() => handleStartEdit(selectedMemory)}
                className="px-3 py-1.5 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-xs rounded-lg border border-pink-300 pixel-button flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Message</span>
              </button>

              <button
                onClick={() => handleStartDelete(selectedMemory)}
                className="px-3 py-1.5 bg-rose-700 hover:bg-rose-800 text-white font-pixel text-xs rounded-lg border border-rose-400 pixel-button flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Photo</span>
              </button>

              <div className="font-pixel text-xs text-white/90 bg-black/60 px-3.5 py-1.5 rounded-full border border-white/20">
                Photo {selectedPhotoIndex + 1} of {memories.length}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Drop / Add Polaroid Photo Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
          <div className="bg-pink-50 border-4 border-pink-950 rounded-2xl pixel-shadow-lg max-w-lg w-full p-5 sm:p-6 animate-in fade-in zoom-in-95 my-auto">
            <div className="flex items-center justify-between border-b-2 border-pink-200 pb-3 mb-4">
              <h3 className="font-pixel text-sm text-pink-950 font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-pink-600" />
                Drop A Shared Polaroid Photo
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-pink-700 hover:text-pink-950 cursor-pointer p-1 rounded hover:bg-pink-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleDropPhoto} className="space-y-4">
              {/* Uploader Selector */}
              <div>
                <label className="text-xs font-bold text-pink-950 font-pixel block mb-2">
                  Who is dropping this memory?
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playBlip(550);
                      setUploader('bony');
                    }}
                    className={`px-2.5 py-2 rounded-lg border-2 text-xs font-bold font-pixel flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      uploader === 'bony'
                        ? 'bg-pink-600 text-white border-pink-950 shadow-sm'
                        : 'bg-white text-pink-900 border-pink-300 hover:border-pink-500'
                    }`}
                  >
                    <span>🦆</span>
                    <span>bony</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sounds.playBlip(600);
                      setUploader('tea');
                    }}
                    className={`px-2.5 py-2 rounded-lg border-2 text-xs font-bold font-pixel flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      uploader === 'tea'
                        ? 'bg-rose-500 text-white border-pink-950 shadow-sm'
                        : 'bg-white text-pink-900 border-pink-300 hover:border-pink-500'
                    }`}
                  >
                    <span>🌸</span>
                    <span>Tea (婷)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sounds.playBlip(650);
                      setUploader('both');
                    }}
                    className={`px-2.5 py-2 rounded-lg border-2 text-xs font-bold font-pixel flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      uploader === 'both'
                        ? 'bg-purple-600 text-white border-pink-950 shadow-sm'
                        : 'bg-white text-pink-900 border-pink-300 hover:border-pink-500'
                    }`}
                  >
                    <span>💖</span>
                    <span>Both of us</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sounds.playBlip(700);
                      setUploader('custom');
                    }}
                    className={`px-2.5 py-2 rounded-lg border-2 text-xs font-bold font-pixel flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      uploader === 'custom'
                        ? 'bg-amber-600 text-white border-pink-950 shadow-sm'
                        : 'bg-white text-pink-900 border-pink-300 hover:border-pink-500'
                    }`}
                  >
                    <span>✍️</span>
                    <span>Friend</span>
                  </button>
                </div>

                {uploader === 'custom' && (
                  <div className="mt-2.5">
                    <input
                      type="text"
                      placeholder="Enter your name / nickname"
                      value={customUploaderName}
                      onChange={e => setCustomUploaderName(e.target.value)}
                      maxLength={30}
                      className="w-full bg-white border-2 border-pink-900 rounded-lg p-2 text-xs text-pink-950 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Photo Upload or URL input */}
              <div>
                <label className="text-xs font-bold text-pink-950 font-pixel block mb-1.5">
                  Choose Photo (Auto-optimized if large)
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  <button
                    type="button"
                    disabled={isProcessingImage}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 bg-pink-200 hover:bg-pink-300 active:scale-95 text-pink-950 text-xs font-bold rounded-lg border-2 border-pink-900 flex items-center gap-1.5 cursor-pointer transition-all"
                  >
                    <Upload className="w-4 h-4 text-pink-800" />
                    <span>Upload Image File</span>
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />

                  {isProcessingImage && (
                    <div className="flex items-center gap-1.5 text-xs text-pink-800 font-pixel animate-pulse">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Scaling & optimizing...</span>
                    </div>
                  )}
                </div>

                <input
                  type="url"
                  placeholder="Or paste an image URL (https://... or GitHub image link)"
                  value={imageUrlInput}
                  onChange={e => handleManualUrlChange(e.target.value)}
                  className="w-full bg-white border-2 border-pink-900 rounded-lg p-2 text-xs text-pink-950 focus:outline-none"
                />

                {compressionStats && (
                  <div className="mt-2 text-[11px] bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-lg p-2 flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div>
                      <span className="font-bold">Auto-Scaled & Compressed: </span>
                      <span>
                        {formatBytes(compressionStats.originalSizeBytes)} →{' '}
                        {formatBytes(compressionStats.compressedSizeBytes)} ({compressionStats.width}×
                        {compressionStats.height})
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Message on bottom part of polaroid */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-pink-950 font-pixel">
                    Polaroid Message (Optional note on bottom)
                  </label>
                  <span className="text-[10px] font-pixel text-pink-600">
                    {captionInput.length}/90
                  </span>
                </div>
                <input
                  type="text"
                  placeholder="e.g. Our cute late night ramen run 🍜 / Happy Birthday Tea! ❤️"
                  value={captionInput}
                  onChange={e => setCaptionInput(e.target.value)}
                  maxLength={90}
                  className="w-full bg-white border-2 border-pink-900 rounded-lg p-2 text-xs text-pink-950 focus:outline-none font-medium"
                />
              </div>

              {/* Live Polaroid Preview Card */}
              {imageUrlInput && (
                <div className="bg-pink-100/70 p-3 rounded-xl border border-pink-300">
                  <span className="text-[10px] font-pixel text-pink-800 font-bold block mb-2 text-center">
                    ✨ Polaroid Live Preview ✨
                  </span>

                  <div className="max-w-[220px] mx-auto bg-white border-4 border-white rounded-sm p-2 shadow-lg relative">
                    <div className="w-full aspect-4/3 overflow-hidden bg-gray-900 rounded-xs">
                      <img
                        src={resolveImageUrl(imageUrlInput)}
                        alt="Preview"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="pt-2 text-center min-h-[32px] flex flex-col items-center justify-center">
                      {captionInput.trim() ? (
                        <p className="font-handwriting text-gray-800 text-base leading-tight font-bold tracking-wide">
                          "{captionInput.trim()}"
                        </p>
                      ) : (
                        <span className="text-[10px] text-gray-400 font-handwriting italic">
                          (no message written)
                        </span>
                      )}

                      <span className="text-[8px] font-pixel text-pink-700/80 font-bold mt-0.5">
                        {uploader === 'tea'
                          ? '🌸 婷 (Tea)'
                          : uploader === 'bony'
                          ? '🦆 bony'
                          : uploader === 'both'
                          ? '💖 Both of us'
                          : customUploaderName.trim()
                          ? `✍️ ${customUploaderName.trim()}`
                          : '✍️ Friend'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Modal Actions */}
              <div className="flex justify-end gap-2 pt-3 border-t border-pink-200">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3.5 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-bold rounded-lg border border-gray-400 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!imageUrlInput.trim() || isSubmitting || isProcessingImage}
                  className="px-4 py-2 bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white font-pixel text-xs rounded-lg border-2 border-pink-950 pixel-button flex items-center gap-1.5 cursor-pointer shadow-md"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{isSubmitting ? 'Saving to Album...' : 'Drop Polaroid'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT POLAROID MODAL */}
      {editingMemory && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto animate-in fade-in">
          <div className="bg-pink-50 border-4 border-pink-950 rounded-2xl pixel-shadow-lg max-w-lg w-full p-5 sm:p-6 my-auto">
            <div className="flex items-center justify-between border-b-2 border-pink-200 pb-3 mb-4">
              <h3 className="font-pixel text-sm text-pink-950 font-bold flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-pink-600" />
                Edit Polaroid & Message
              </h3>
              <button
                onClick={() => setEditingMemory(null)}
                className="text-pink-700 hover:text-pink-950 cursor-pointer p-1 rounded hover:bg-pink-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              {/* Edit Uploader */}
              <div>
                <label className="text-xs font-bold text-pink-950 font-pixel block mb-2">
                  Who dropped this memory?
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playBlip(550);
                      setEditUploader('bony');
                    }}
                    className={`px-2.5 py-2 rounded-lg border-2 text-xs font-bold font-pixel flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      editUploader === 'bony'
                        ? 'bg-pink-600 text-white border-pink-950 shadow-sm'
                        : 'bg-white text-pink-900 border-pink-300 hover:border-pink-500'
                    }`}
                  >
                    <span>🦆</span>
                    <span>bony</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sounds.playBlip(600);
                      setEditUploader('tea');
                    }}
                    className={`px-2.5 py-2 rounded-lg border-2 text-xs font-bold font-pixel flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      editUploader === 'tea'
                        ? 'bg-rose-500 text-white border-pink-950 shadow-sm'
                        : 'bg-white text-pink-900 border-pink-300 hover:border-pink-500'
                    }`}
                  >
                    <span>🌸</span>
                    <span>Tea (婷)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sounds.playBlip(650);
                      setEditUploader('both');
                    }}
                    className={`px-2.5 py-2 rounded-lg border-2 text-xs font-bold font-pixel flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      editUploader === 'both'
                        ? 'bg-purple-600 text-white border-pink-950 shadow-sm'
                        : 'bg-white text-pink-900 border-pink-300 hover:border-pink-500'
                    }`}
                  >
                    <span>💖</span>
                    <span>Both of us</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sounds.playBlip(700);
                      setEditUploader('custom');
                    }}
                    className={`px-2.5 py-2 rounded-lg border-2 text-xs font-bold font-pixel flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      editUploader === 'custom'
                        ? 'bg-amber-600 text-white border-pink-950 shadow-sm'
                        : 'bg-white text-pink-900 border-pink-300 hover:border-pink-500'
                    }`}
                  >
                    <span>✍️</span>
                    <span>Friend</span>
                  </button>
                </div>

                {editUploader === 'custom' && (
                  <div className="mt-2.5">
                    <input
                      type="text"
                      placeholder="Enter custom uploader name"
                      value={editCustomName}
                      onChange={e => setEditCustomName(e.target.value)}
                      maxLength={30}
                      className="w-full bg-white border-2 border-pink-900 rounded-lg p-2 text-xs text-pink-950 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Edit Message on bottom part of polaroid */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-pink-950 font-pixel">
                    Polaroid Message (Note on bottom)
                  </label>
                  <span className="text-[10px] font-pixel text-pink-600">
                    {editCaption.length}/90
                  </span>
                </div>
                <input
                  type="text"
                  placeholder="e.g. Our cute late night ramen run 🍜 / Happy Birthday Tea! ❤️"
                  value={editCaption}
                  onChange={e => setEditCaption(e.target.value)}
                  maxLength={90}
                  className="w-full bg-white border-2 border-pink-900 rounded-lg p-2 text-xs text-pink-950 focus:outline-none font-medium"
                />
              </div>

              {/* Optional: Replace Photo */}
              <div>
                <label className="text-xs font-bold text-pink-950 font-pixel block mb-1.5">
                  Replace Photo (Optional)
                </label>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <button
                    type="button"
                    disabled={isProcessingEditImage}
                    onClick={() => editFileInputRef.current?.click()}
                    className="px-3 py-1.5 bg-pink-200 hover:bg-pink-300 text-pink-950 text-xs font-bold rounded-lg border border-pink-900 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-pink-800" />
                    <span>Upload New Photo</span>
                  </button>
                  <input
                    ref={editFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleEditFileUpload}
                    className="hidden"
                  />
                  {isProcessingEditImage && (
                    <span className="text-xs text-pink-700 animate-pulse font-pixel">
                      Scaling image...
                    </span>
                  )}
                </div>

                <input
                  type="url"
                  placeholder="Or paste replacement image URL"
                  value={editImageUrl}
                  onChange={e => {
                    setEditImageUrl(e.target.value);
                    setEditCompressionStats(null);
                  }}
                  className="w-full bg-white border-2 border-pink-900 rounded-lg p-2 text-xs text-pink-950 focus:outline-none"
                />

                {editCompressionStats && (
                  <div className="mt-1.5 text-[11px] bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-lg p-2 flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Scaled down: {formatBytes(editCompressionStats.originalSizeBytes)} →{' '}
                      {formatBytes(editCompressionStats.compressedSizeBytes)}
                    </span>
                  </div>
                )}
              </div>

              {/* Live Preview of Changes */}
              {editImageUrl && (
                <div className="bg-pink-100/70 p-3 rounded-xl border border-pink-300">
                  <span className="text-[10px] font-pixel text-pink-800 font-bold block mb-2 text-center">
                    ✨ Updated Polaroid Preview ✨
                  </span>

                  <div className="max-w-[200px] mx-auto bg-white border-4 border-white rounded-sm p-2 shadow-lg relative">
                    <div className="w-full aspect-4/3 overflow-hidden bg-gray-900 rounded-xs">
                      <img
                        src={resolveImageUrl(editImageUrl)}
                        alt="Preview"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="pt-2 text-center min-h-[30px] flex flex-col items-center justify-center">
                      {editCaption.trim() ? (
                        <p className="font-handwriting text-gray-800 text-base leading-tight font-bold tracking-wide">
                          "{editCaption.trim()}"
                        </p>
                      ) : (
                        <span className="text-[10px] text-gray-400 font-handwriting italic">
                          (no message written)
                        </span>
                      )}

                      <span className="text-[8px] font-pixel text-pink-700/80 font-bold mt-0.5">
                        {editUploader === 'tea'
                          ? '🌸 婷 (Tea)'
                          : editUploader === 'bony'
                          ? '🦆 bony'
                          : editUploader === 'both'
                          ? '💖 Both of us'
                          : editCustomName.trim()
                          ? `✍️ ${editCustomName.trim()}`
                          : '✍️ Friend'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end gap-2 pt-3 border-t border-pink-200">
                <button
                  type="button"
                  onClick={() => setEditingMemory(null)}
                  className="px-3.5 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-bold rounded-lg border border-gray-400 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!editImageUrl.trim() || isSavingEdit || isProcessingEditImage}
                  className="px-4 py-2 bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white font-pixel text-xs rounded-lg border-2 border-pink-950 pixel-button flex items-center gap-1.5 cursor-pointer shadow-md"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSavingEdit ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingMemory && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in zoom-in-95">
          <div className="bg-pink-50 border-4 border-pink-950 rounded-2xl pixel-shadow-lg max-w-sm w-full p-5 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-200 border-2 border-pink-950 flex items-center justify-center mx-auto mb-3 text-rose-700">
              <Trash2 className="w-6 h-6" />
            </div>

            <h3 className="font-pixel text-sm text-pink-950 font-bold">
              DELETE THIS POLAROID?
            </h3>

            <p className="text-xs text-pink-900 mt-2 mb-3 leading-relaxed">
              Are you sure you want to delete this photo and message from the shared album?
            </p>

            {/* Thumbnail Preview */}
            <div className="w-24 h-20 mx-auto rounded-md overflow-hidden border-2 border-pink-950 bg-gray-900 mb-4 shadow-sm">
              <img
                src={resolveImageUrl(deletingMemory.url)}
                alt="Deleting memory"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDeletingMemory(null)}
                className="flex-1 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 font-pixel text-xs rounded-lg border border-gray-400 cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white font-pixel text-xs rounded-lg border-2 border-pink-950 pixel-button flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeleting ? 'Deleting...' : 'Yes, Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
