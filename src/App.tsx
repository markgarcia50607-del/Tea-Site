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
import { ResetConfirmModal } from './components/ResetConfirmModal';
import {
  DEFAULT_CONFIG,
  INITIAL_MEMORIES,
  INITIAL_FLOWERS,
  INITIAL_STICKY_NOTES,
} from './data/initialData';
import { HubTab, RelationshipConfig, PhotoMemory, FlowerItem, StickyNote } from './types';
import { sounds } from './utils/audio';

export default function App() {
  // Question gate state: defaults to true on initial visit so the girlfriend takes the cute quiz
  const [inQuizMode, setInQuizMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('pixel_romance_passed_quiz_tea');
    return saved !== 'true';
  });

  const [currentTab, setCurrentTab] = useState<HubTab>('home');
  const [isMuted, setIsMuted] = useState<boolean>(!sounds.enabled);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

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

  // Sync memories with backend API (anyone with the link can upload and see persisted memories)
  const syncMemoriesWithServer = useCallback(async () => {
    try {
      const res = await fetch('/api/shared-memories');
      if (!res.ok) return;
      const data = await res.json();
      if (data && Array.isArray(data.memories)) {
        const serverCustomMemories: PhotoMemory[] = data.memories;
        const deletedIds = new Set<string>(Array.isArray(data.deletedIds) ? data.deletedIds : []);

        setMemories(prev => {
          const seen = new Set<string>();
          const result: PhotoMemory[] = [];

          // Server custom memories (user uploads and edited memories)
          for (const m of serverCustomMemories) {
            if (!deletedIds.has(m.id) && !seen.has(m.id)) {
              seen.add(m.id);
              result.push(m);
            }
          }

          // Existing memories from previous state
          for (const m of prev) {
            if (!deletedIds.has(m.id) && !seen.has(m.id)) {
              seen.add(m.id);
              result.push(m);
            }
          }

          // Ensure default preset photos are included (unless deleted)
          for (const m of INITIAL_MEMORIES) {
            if (!deletedIds.has(m.id) && !seen.has(m.id)) {
              seen.add(m.id);
              result.push(m);
            }
          }

          localStorage.setItem('pixel_romance_memories_v6', JSON.stringify(result));
          return result;
        });
      }
    } catch (err) {
      console.warn('Could not sync with /api/shared-memories:', err);
    }
  }, []);

  // Sync on mount and visibility change
  useEffect(() => {
    syncMemoriesWithServer();

    const interval = setInterval(syncMemoriesWithServer, 20000);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncMemoriesWithServer();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [syncMemoriesWithServer]);

  // Add photo memory (persists to backend server and mirrors to localStorage)
  const handleAddMemory = async (newMem: PhotoMemory) => {
    // Immediate optimistic update
    const updated = [newMem, ...memories.filter(m => m.id !== newMem.id)];
    setMemories(updated);
    localStorage.setItem('pixel_romance_memories_v6', JSON.stringify(updated));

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

      const res = await fetch('/api/shared-memories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        if (data && data.memory) {
          const finalMem: PhotoMemory = data.memory;
          setMemories(current => {
            const next = [
              finalMem,
              ...current.filter(m => m.id !== newMem.id && m.id !== finalMem.id),
            ];
            localStorage.setItem('pixel_romance_memories_v6', JSON.stringify(next));
            return next;
          });
        }
      }
    } catch (err) {
      console.error('Failed to post memory to server:', err);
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
      const payload: any = {
        caption: updatedMem.caption,
        uploader: updatedMem.uploader,
        uploaderName: updatedMem.uploaderName,
        url: updatedMem.url,
      };

      if (updatedMem.url.startsWith('data:')) {
        payload.imageBase64 = updatedMem.url;
      }

      const res = await fetch(`/api/shared-memories/${encodeURIComponent(updatedMem.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        if (data && data.memory) {
          const finalMem: PhotoMemory = data.memory;
          setMemories(current => {
            const next = current.map(m => (m.id === finalMem.id ? finalMem : m));
            localStorage.setItem('pixel_romance_memories_v6', JSON.stringify(next));
            return next;
          });
        }
      }
    } catch (err) {
      console.error('Failed to update memory on server:', err);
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
      await fetch(`/api/shared-memories/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    } catch (err) {
      console.error('Failed to delete memory on server:', err);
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
                onSelectTab={setCurrentTab}
              />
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
                onRefresh={syncMemoriesWithServer}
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
