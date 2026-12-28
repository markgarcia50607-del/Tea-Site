/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { PixelQuestionGate } from './components/PixelQuestionGate';
import { MainSanctuary } from './components/MainSanctuary';
import { TimeTogetherCounter } from './components/TimeTogetherCounter';
import { PhotoAlbum } from './components/PhotoAlbum';
import { PixelBouquet } from './components/PixelBouquet';
import { LoveLetterBoard } from './components/LoveLetterBoard';
import { KissClicker } from './components/KissClicker';
import { FortuneCookie } from './components/FortuneCookie';
import { LoveDistanceMap } from './components/LoveDistanceMap';
import { YearlyRecap } from './components/YearlyRecap';
import { VideosForTing } from './components/VideosForTing';
import { LoveBookView } from './components/LoveBookView';
import { ResetConfirmModal } from './components/ResetConfirmModal';
import {
  DEFAULT_CONFIG,
  INITIAL_MEMORIES,
  INITIAL_FLOWERS,
  INITIAL_STICKY_NOTES,
} from './data/initialData';
import { PRESET_VIDEO_ENTRIES, PRESET_VIDEO_GROUPS } from './data/videoData';
import {
  HubTab,
  RelationshipConfig,
  PhotoMemory,
  FlowerItem,
  StickyNote,
  VideoEntry,
  VideoGroup,
} from './types';
import { sounds } from './utils/audio';
import {
  subscribeToCloudMemories,
  saveCloudMemory,
  deleteCloudMemory,
  subscribeToVideosData,
} from './firebase';

export default function App() {
  // Question gate state: defaults to true on initial visit so the girlfriend takes the cute quiz
  const [inQuizMode, setInQuizMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('pixel_romance_passed_quiz_tea');
    return saved !== 'true';
  });

  const [currentTab, setCurrentTab] = useState<HubTab>('home');
  const [isMuted, setIsMuted] = useState<boolean>(!sounds.enabled);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

  // Videos Made for 婷 state (synced live from Firestore)
  const [cloudVideoGroups, setCloudVideoGroups] = useState<VideoGroup[]>([]);
  const [cloudVideoEntries, setCloudVideoEntries] = useState<VideoEntry[]>([]);
  const [videosInitialGroupId, setVideosInitialGroupId] = useState<string | null>(null);
  const [videosInitialCreate, setVideosInitialCreate] = useState(false);

  // Relationship configuration - auto-update to Tea and bony
  const [config, setConfig] = useState<RelationshipConfig>(() => {
    const saved = localStorage.getItem('pixel_romance_config_v3');
    if (saved) return JSON.parse(saved);
    localStorage.setItem('pixel_romance_config_v3', JSON.stringify(DEFAULT_CONFIG));
    return DEFAULT_CONFIG;
  });

  // Photo memories (40 screenshot memories)
  const [memories, setMemories] = useState<PhotoMemory[]>(() => {
    const saved = localStorage.getItem('pixel_romance_memories_v6');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= 10) {
          const existingUrls = new Set(parsed.map(p => p.url));
          const missing = INITIAL_MEMORIES.filter(m => !existingUrls.has(m.url));
          if (missing.length > 0) {
            const merged = [...parsed, ...missing];
            localStorage.setItem('pixel_romance_memories_v6', JSON.stringify(merged));
            return merged;
          }
          return parsed;
        }
      } catch (e) {
        console.error(e);
      }
    }

    const savedV5 = localStorage.getItem('pixel_romance_memories_v5');
    if (savedV5) {
      try {
        const parsed = JSON.parse(savedV5);
        if (Array.isArray(parsed) && parsed.length >= 10) {
          const existingUrls = new Set(parsed.map(p => p.url));
          const missing = INITIAL_MEMORIES.filter(m => !existingUrls.has(m.url));
          const merged = [...parsed, ...missing];
          localStorage.setItem('pixel_romance_memories_v6', JSON.stringify(merged));
          return merged;
        }
      } catch (e) {
        console.error(e);
      }
    }

    localStorage.setItem('pixel_romance_memories_v6', JSON.stringify(INITIAL_MEMORIES));
    return INITIAL_MEMORIES;
  });

  // Flower bouquet items
  const [flowers, setFlowers] = useState<FlowerItem[]>(() => {
    const saved = localStorage.getItem('pixel_romance_flowers_v3');
    if (saved) return JSON.parse(saved);
    localStorage.setItem('pixel_romance_flowers_v3', JSON.stringify(INITIAL_FLOWERS));
    return INITIAL_FLOWERS;
  });

  // Sticky notes
  const [stickyNotes, setStickyNotes] = useState<StickyNote[]>(() => {
    const saved = localStorage.getItem('pixel_romance_sticky_notes_v3');
    if (saved) return JSON.parse(saved);
    localStorage.setItem('pixel_romance_sticky_notes_v3', JSON.stringify(INITIAL_STICKY_NOTES));
    return INITIAL_STICKY_NOTES;
  });

  // Save config changes
  const handleUpdateConfig = (newConfig: RelationshipConfig) => {
    setConfig(newConfig);
    localStorage.setItem('pixel_romance_config_v3', JSON.stringify(newConfig));
  };

  // Real-time Firebase Firestore synchronization across all devices and Vercel visitors
  useEffect(() => {
    const unsubscribe = subscribeToCloudMemories((cloudMemories, deletedPresetIds) => {
      const deletedIds = new Set(deletedPresetIds);

      setMemories(prev => {
        const seen = new Set<string>();
        const result: PhotoMemory[] = [];

        // 1. Cloud shared memories (dropped or edited by visitors across all browsers)
        for (const m of cloudMemories) {
          if (!deletedIds.has(m.id) && !seen.has(m.id)) {
            seen.add(m.id);
            result.push(m);
          }
        }

        // 2. Default presets (unless deleted or replaced by custom upload)
        for (const m of INITIAL_MEMORIES) {
          if (!deletedIds.has(m.id) && !seen.has(m.id)) {
            seen.add(m.id);
            result.push(m);
          }
        }

        localStorage.setItem('pixel_romance_memories_v6', JSON.stringify(result));
        return result;
      });
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // Real-time Firebase Firestore listener for Videos Made for 婷
  useEffect(() => {
    const unsubVideos = subscribeToVideosData(
      (groups) => setCloudVideoGroups(groups),
      (entries) => setCloudVideoEntries(entries)
    );
    return () => {
      unsubVideos();
    };
  }, []);

  const activeVideoGroups = React.useMemo(() => {
    const cloudById = new Map<string, VideoGroup>(cloudVideoGroups.map((g) => [g.id, g]));
    const merged: VideoGroup[] = [];
    const seen = new Set<string>();

    for (const preset of PRESET_VIDEO_GROUPS) {
      const override = cloudById.get(preset.id);
      if (override) {
        seen.add(preset.id);
        if (!override.isDeleted) {
          merged.push({
            ...preset,
            ...override,
            isPreset: true,
          });
        }
      } else {
        seen.add(preset.id);
        merged.push(preset);
      }
    }

    for (const g of cloudVideoGroups) {
      if (!seen.has(g.id) && !g.isDeleted) {
        merged.push(g);
      }
    }

    merged.sort((a, b) => {
      const orderA = typeof a.sortOrder === 'number' ? a.sortOrder : 9999;
      const orderB = typeof b.sortOrder === 'number' ? b.sortOrder : 9999;
      if (orderA !== orderB) return orderA - orderB;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });

    return merged;
  }, [cloudVideoGroups]);

  const activeVideoEntries = React.useMemo(() => {
    const cloudById = new Map<string, VideoEntry>(cloudVideoEntries.map((e) => [e.id, e]));
    const merged: VideoEntry[] = [];
    const seen = new Set<string>();

    for (const preset of PRESET_VIDEO_ENTRIES) {
      const override = cloudById.get(preset.id);
      if (override) {
        seen.add(preset.id);
        if (!override.isDeleted) {
          merged.push({
            ...preset,
            ...override,
            isPreset: true,
          });
        }
      } else {
        seen.add(preset.id);
        merged.push(preset);
      }
    }

    for (const e of cloudVideoEntries) {
      if (!seen.has(e.id) && !e.isDeleted) {
        merged.push(e);
      }
    }

    merged.sort((a, b) => {
      const epA = typeof a.episodeNumber === 'number' ? a.episodeNumber : Number.MAX_SAFE_INTEGER;
      const epB = typeof b.episodeNumber === 'number' ? b.episodeNumber : Number.MAX_SAFE_INTEGER;
      if (epA !== epB) return epA - epB;
      return (a.createdAt || 0) - (b.createdAt || 0);
    });

    return merged;
  }, [cloudVideoEntries]);

  const videoCountsByGroup = React.useMemo(() => {
    const counts: Record<string, number> = {};
    for (const e of activeVideoEntries) {
      counts[e.groupId] = (counts[e.groupId] || 0) + 1;
    }
    return counts;
  }, [activeVideoEntries]);

  const handleOpenVideos = (groupId: string | null = null, openCreate = false) => {
    setVideosInitialGroupId(groupId);
    setVideosInitialCreate(openCreate);
    setCurrentTab('videos');
  };

  const handleRefresh = useCallback(() => {
    const saved = localStorage.getItem('pixel_romance_memories_v6');
    if (saved) {
      try {
        setMemories(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  // Add photo memory (persists to Firebase Firestore + local cache)
  const handleAddMemory = async (newMem: PhotoMemory) => {
    // Immediate optimistic update
    const updated = [newMem, ...memories.filter(m => m.id !== newMem.id)];
    setMemories(updated);
    localStorage.setItem('pixel_romance_memories_v6', JSON.stringify(updated));

    // Save to Firestore cloud database
    try {
      await saveCloudMemory(newMem);
    } catch (err) {
      console.warn('Failed to save to Firestore:', err);
    }

    // Optional Express backend sync if running full-stack
    try {
      const payload: any = {
        caption: newMem.caption,
        uploader: newMem.uploader,
        uploaderName: newMem.uploaderName,
        date: newMem.date,
      };

      if (newMem.url.startsWith('data:')) {
        payload.imageBase64 = newMem.url;
      } else {
        payload.url = newMem.url;
      }

      await fetch('/api/shared-memories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch {
      // Ignored on static hosts like Vercel where Firestore is primary
    }
  };

  // Update existing photo memory (caption, uploader, or image)
  const handleUpdateMemory = async (updatedMem: PhotoMemory) => {
    setMemories(prev => {
      const next = prev.map(m => (m.id === updatedMem.id ? updatedMem : m));
      localStorage.setItem('pixel_romance_memories_v6', JSON.stringify(next));
      return next;
    });

    try {
      await saveCloudMemory(updatedMem);
    } catch (err) {
      console.warn('Failed to update in Firestore:', err);
    }

    try {
      const payload: any = {
        caption: updatedMem.caption,
        uploader: updatedMem.uploader,
        uploaderName: updatedMem.uploaderName,
        url: updatedMem.url,
      };

      if (updatedMem.url.startsWith('data:')) {
        payload.imageBase64 = updatedMem.url;
      }

      await fetch(`/api/shared-memories/${encodeURIComponent(updatedMem.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch {
      // Ignored on static hosts
    }
  };

  // Delete photo memory
  const handleDeleteMemory = async (id: string) => {
    setMemories(prev => {
      const next = prev.filter(m => m.id !== id);
      localStorage.setItem('pixel_romance_memories_v6', JSON.stringify(next));
      return next;
    });

    try {
      await deleteCloudMemory(id);
    } catch (err) {
      console.warn('Failed to delete in Firestore:', err);
    }

    try {
      await fetch(`/api/shared-memories/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    } catch {
      // Ignored on static hosts
    }
  };

  // Add custom flower
  const handleAddFlower = (newFl: FlowerItem) => {
    const updated = [newFl, ...flowers];
    setFlowers(updated);
    localStorage.setItem('pixel_romance_flowers_v3', JSON.stringify(updated));
  };

  // Add sticky note
  const handleAddStickyNote = (newNote: StickyNote) => {
    const updated = [newNote, ...stickyNotes];
    setStickyNotes(updated);
    localStorage.setItem('pixel_romance_sticky_notes_v3', JSON.stringify(updated));
  };

  // Delete sticky note
  const handleDeleteStickyNote = (id: string) => {
    const updated = stickyNotes.filter(n => n.id !== id);
    setStickyNotes(updated);
    localStorage.setItem('pixel_romance_sticky_notes_v3', JSON.stringify(updated));
  };

  // Sound toggle
  const handleToggleMute = () => {
    const newState = sounds.toggleMute();
    setIsMuted(!newState);
  };

  // Complete question quiz gate
  const handleCompleteQuiz = () => {
    setInQuizMode(false);
    setCurrentTab('home');
    localStorage.setItem('pixel_romance_passed_quiz_tea', 'true');
  };

  // Replay joke quiz
  const handleRestartQuiz = () => {
    setInQuizMode(true);
  };

  // Wipe all custom modifications and restore factory defaults
  const handleConfirmReset = () => {
    localStorage.clear();
    setConfig(DEFAULT_CONFIG);
    setMemories(INITIAL_MEMORIES);
    setFlowers(INITIAL_FLOWERS);
    setStickyNotes(INITIAL_STICKY_NOTES);
    setInQuizMode(true);
    setCurrentTab('home');
    sounds.playVictory();
  };

  return (
    <div className="min-h-screen bg-pink-100/70 pixel-grid-bg flex flex-col text-pink-950">
      {/* Universal Header */}
      <Header
        currentTab={currentTab}
        onSelectTab={(tab) => {
          setInQuizMode(false);
          if (tab === 'videos') {
            setVideosInitialGroupId(null);
            setVideosInitialCreate(false);
          }
          setCurrentTab(tab as HubTab);
        }}
        onRestartQuiz={handleRestartQuiz}
        onOpenResetModal={() => setIsResetModalOpen(true)}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        inQuizMode={inQuizMode}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        {inQuizMode ? (
          <PixelQuestionGate
            onComplete={handleCompleteQuiz}
            onSkip={() => handleCompleteQuiz()}
          />
        ) : (
          <>
            {currentTab === 'home' && (
              <MainSanctuary
                config={config}
                memoriesCount={memories.length}
                flowersCount={flowers.length}
                stickyNotesCount={stickyNotes.length}
                videoGroups={activeVideoGroups}
                videoCountsByGroup={videoCountsByGroup}
                onSelectTab={setCurrentTab}
                onOpenVideos={handleOpenVideos}
              />
            )}

            {currentTab === 'videos' && (
              <VideosForTing
                groups={activeVideoGroups}
                entries={activeVideoEntries}
                initialGroupId={videosInitialGroupId}
                initialOpenCreateGroup={videosInitialCreate}
                onBack={() => setCurrentTab('home')}
              />
            )}

            {currentTab === 'storybook' && (
              <LoveBookView onBack={() => setCurrentTab('home')} />
            )}

            {currentTab === 'timer' && (
              <TimeTogetherCounter
                config={config}
                onUpdateConfig={handleUpdateConfig}
                onBack={() => setCurrentTab('home')}
              />
            )}

            {currentTab === 'recap' && (
              <YearlyRecap onBack={() => setCurrentTab('home')} />
            )}

            {currentTab === 'album' && (
              <PhotoAlbum
                memories={memories}
                onAddMemory={handleAddMemory}
                onUpdateMemory={handleUpdateMemory}
                onDeleteMemory={handleDeleteMemory}
                onBack={() => setCurrentTab('home')}
                onRefresh={handleRefresh}
              />
            )}

            {currentTab === 'bouquet' && (
              <PixelBouquet
                flowers={flowers}
                onAddFlower={handleAddFlower}
                onBack={() => setCurrentTab('home')}
              />
            )}

            {currentTab === 'letters' && (
              <LoveLetterBoard
                config={config}
                stickyNotes={stickyNotes}
                onAddStickyNote={handleAddStickyNote}
                onDeleteStickyNote={handleDeleteStickyNote}
                onBack={() => setCurrentTab('home')}
              />
            )}

            {currentTab === 'clicker' && (
              <KissClicker onBack={() => setCurrentTab('home')} />
            )}

            {currentTab === 'cookie' && (
              <FortuneCookie onBack={() => setCurrentTab('home')} />
            )}

            {currentTab === 'distance' && (
              <LoveDistanceMap onBack={() => setCurrentTab('home')} />
            )}
          </>
        )}
      </main>

      {/* Reset Modal (requires passcode 0415) */}
      <ResetConfirmModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        onConfirmReset={handleConfirmReset}
      />

      {/* Footer */}
      <footer className="w-full bg-pink-200/90 border-t-3 border-pink-900 py-4 px-4 text-center mt-auto">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-pixel text-pink-900">
          <div className="flex items-center gap-2">
            <span>🦆💚🐸</span>
            <span>PLAYER 1 & PLAYER 2 FOREVER</span>
          </div>
          <div className="text-[11px] font-sans font-medium text-pink-800">
            Crafted with all my heart for {config.partnerName} • Every second with you is magic ✨
          </div>
        </div>
      </footer>
    </div>
  );
}
