/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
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

  // Photo memories (20 screenshot memories)
  const [memories, setMemories] = useState<PhotoMemory[]>(() => {
    const saved = localStorage.getItem('pixel_romance_memories_v5');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= 10) {
          const existingUrls = new Set(parsed.map(p => p.url));
          const missing = INITIAL_MEMORIES.filter(m => !existingUrls.has(m.url));
          if (missing.length > 0) {
            const merged = [...parsed, ...missing];
            localStorage.setItem('pixel_romance_memories_v5', JSON.stringify(merged));
            return merged;
          }
          return parsed;
        }
      } catch (e) {
        console.error(e);
      }
    }

    const savedV4 = localStorage.getItem('pixel_romance_memories_v4');
    if (savedV4) {
      try {
        const parsed = JSON.parse(savedV4);
        if (Array.isArray(parsed) && parsed.length >= 10) {
          const existingUrls = new Set(parsed.map(p => p.url));
          const missing = INITIAL_MEMORIES.filter(m => !existingUrls.has(m.url));
          const merged = [...parsed, ...missing];
          localStorage.setItem('pixel_romance_memories_v5', JSON.stringify(merged));
          return merged;
        }
      } catch (e) {
        console.error(e);
      }
    }

    localStorage.setItem('pixel_romance_memories_v5', JSON.stringify(INITIAL_MEMORIES));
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

  // Add photo memory
  const handleAddMemory = (newMem: PhotoMemory) => {
    const updated = [newMem, ...memories];
    setMemories(updated);
    localStorage.setItem('pixel_romance_memories_v5', JSON.stringify(updated));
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
                onBack={() => setCurrentTab('home')}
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
