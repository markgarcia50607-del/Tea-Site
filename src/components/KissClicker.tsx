import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import {
  Heart,
  Sparkles,
  Zap,
  ShoppingBag,
  ArrowLeft,
  Lock,
  Unlock,
  Image as ImageIcon,
  Edit3,
  Check,
  Upload,
  X,
} from 'lucide-react';
import { INITIAL_CLICKER_UPGRADES } from '../data/initialData';
import { ClickerUpgrade } from '../types';
import { sounds } from '../utils/audio';

export function resolveImageUrl(url: string): string {
  if (!url) return url;
  if (url.includes('github.com/') && url.includes('/blob/')) {
    return url.replace('github.com/', 'raw.githubusercontent.com/').replace('/blob/', '/');
  }
  return url;
}

// User specified images for Kiss Clicker:
// Not clicked: duck_normal2.png
const DUCK_NORMAL_URL = 'https://github.com/markgarcia50607-del/tea-site-images/blob/c9181b5c09cee94e96d35212c92f483123c01fd9/duck_normal2.png';
// Clicked: duck_blushing.jpg
const DUCK_BLUSHING_URL = 'https://github.com/markgarcia50607-del/tea-site-images/blob/8c1e34279d24faaf978204142d738ddfebab3643/duck_blushing.jpg';
// Unlocked reward image: frog_toy.jpg
const FROG_TOY_URL = 'https://github.com/markgarcia50607-del/tea-site-images/blob/07b7826f4cc86d8a6c5fc292ba3b5b190c2ab313/frog_toy.jpg';

// Local fallbacks in case GitHub repository is set to private
const DUCK_FALLBACK = '/src/assets/images/duck_frog_pixel_1789436520130.jpg';
const KISS_FALLBACK = '/src/assets/images/duck_frog_kiss_1789436531760.jpg';

// Milestone required to unlock the secret photo
const UNLOCK_KISS_THRESHOLD = 40000;

interface FloatingHeart {
  id: number;
  x: number;
  y: number;
  val: number;
}

interface KissClickerProps {
  onBack: () => void;
}

export const KissClicker: React.FC<KissClickerProps> = ({ onBack }) => {
  const [kisses, setKisses] = useState<number>(() => {
    const saved = localStorage.getItem('kiss_clicker_kisses');
    return saved ? Number(saved) : 0;
  });

  const [totalKissesEarned, setTotalKissesEarned] = useState<number>(() => {
    const saved = localStorage.getItem('kiss_clicker_total_earned');
    return saved ? Number(saved) : 0;
  });

  const [upgrades, setUpgrades] = useState<ClickerUpgrade[]>(() => {
    const saved = localStorage.getItem('kiss_clicker_upgrades');
    return saved ? JSON.parse(saved) : INITIAL_CLICKER_UPGRADES;
  });

  // Unlockable secret image state (default: frog_toy requested by user)
  const [secretImageUrl, setSecretImageUrl] = useState<string>(() => {
    const saved = localStorage.getItem('kiss_clicker_secret_image');
    if (!saved || saved.includes('unsplash.com')) {
      return FROG_TOY_URL;
    }
    return saved;
  });

  const [showSecretModal, setShowSecretModal] = useState(false);
  const [isEditingPhoto, setIsEditingPhoto] = useState(false);
  const [photoUrlInput, setPhotoUrlInput] = useState(secretImageUrl);
  const [unlockedCelebrated, setUnlockedCelebrated] = useState(() => {
    return localStorage.getItem('kiss_clicker_unlocked_celebrated') === 'true';
  });

  // Visual animation states
  const [isKissing, setIsKissing] = useState(false);
  const [duckBlushing, setDuckBlushing] = useState(false);
  const [floatingHearts, setFloatingHearts] = useState<FloatingHeart[]>([]);
  const kissTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const isUnlocked = totalKissesEarned >= UNLOCK_KISS_THRESHOLD;

  // Calculate passive kisses per second
  const kissesPerSec = upgrades.reduce((acc, upg) => acc + upg.kps * upg.count, 0);

  // Click power scales with level
  const clickPower = Math.max(1, Math.floor(1 + kissesPerSec * 0.05));

  // Passive game loop (ticks every 100ms)
  useEffect(() => {
    if (kissesPerSec <= 0) return;
    const interval = setInterval(() => {
      const added = kissesPerSec / 10;
      setKisses(prev => {
        const next = prev + added;
        localStorage.setItem('kiss_clicker_kisses', String(Math.floor(next)));
        return next;
      });
      setTotalKissesEarned(prev => {
        const next = prev + added;
        localStorage.setItem('kiss_clicker_total_earned', String(Math.floor(next)));
        return next;
      });
    }, 100);
    return () => clearInterval(interval);
  }, [kissesPerSec]);

  // Check for newly reached milestone
  useEffect(() => {
    if (isUnlocked && !unlockedCelebrated) {
      setUnlockedCelebrated(true);
      localStorage.setItem('kiss_clicker_unlocked_celebrated', 'true');
      sounds.playVictory();
      confetti({
        particleCount: 100,
        spread: 80,
        origin: { y: 0.5 },
        colors: ['#f43f5e', '#ec4899', '#fbbf24', '#38bdf8'],
      });
    }
  }, [isUnlocked, unlockedCelebrated]);

  // Handle click on duck & frog
  const handleKissClick = (e: React.MouseEvent<HTMLDivElement>) => {
    sounds.playKiss();

    // Trigger visual kiss animation
    setIsKissing(true);
    setDuckBlushing(true);

    if (kissTimeoutRef.current) clearTimeout(kissTimeoutRef.current);
    kissTimeoutRef.current = setTimeout(() => {
      setIsKissing(false);
      setTimeout(() => setDuckBlushing(false), 200);
    }, 320);

    // Spawn floating heart particle
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const newParticle: FloatingHeart = {
      id: Date.now() + Math.random(),
      x: clickX,
      y: clickY,
      val: clickPower,
    };

    setFloatingHearts(prev => [...prev.slice(-15), newParticle]);

    // Increment kisses
    setKisses(prev => {
      const next = prev + clickPower;
      localStorage.setItem('kiss_clicker_kisses', String(Math.floor(next)));
      return next;
    });
    setTotalKissesEarned(prev => {
      const next = prev + clickPower;
      localStorage.setItem('kiss_clicker_total_earned', String(Math.floor(next)));
      return next;
    });
  };

  // Buy upgrade
  const handleBuyUpgrade = (upgradeId: string) => {
    const upg = upgrades.find(u => u.id === upgradeId);
    if (!upg || kisses < upg.cost) return;

    sounds.playUpgrade();
    setKisses(prev => {
      const next = prev - upg.cost;
      localStorage.setItem('kiss_clicker_kisses', String(Math.floor(next)));
      return next;
    });

    const newUpgrades = upgrades.map(u => {
      if (u.id === upgradeId) {
        const newCount = u.count + 1;
        const newCost = Math.round(u.baseCost * Math.pow(1.15, newCount));
        return { ...u, count: newCount, cost: newCost };
      }
      return u;
    });

    setUpgrades(newUpgrades);
    localStorage.setItem('kiss_clicker_upgrades', JSON.stringify(newUpgrades));

    confetti({
      particleCount: 20,
      spread: 40,
      origin: { y: 0.8 },
      colors: ['#f43f5e', '#ec4899', '#fbcfe8'],
    });
  };

  // Save new secret photo URL
  const handleSavePhotoUrl = (urlToSave: string) => {
    if (!urlToSave.trim()) return;
    const resolved = resolveImageUrl(urlToSave.trim());
    sounds.playVictory();
    setSecretImageUrl(resolved);
    localStorage.setItem('kiss_clicker_secret_image', resolved);
    setIsEditingPhoto(false);
  };

  // File upload for custom secret photo
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = event => {
        const res = event.target?.result as string;
        if (res) {
          handleSavePhotoUrl(res);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Love level calculation
  const getLoveLevel = () => {
    if (totalKissesEarned < 50) return { level: 1, title: 'Shy Flutters 🐣', next: 50 };
    if (totalKissesEarned < 250) return { level: 2, title: 'Sweet Crushes 🌸', next: 250 };
    if (totalKissesEarned < 1000) return { level: 3, title: 'Inseparable Cuties 💚', next: 1000 };
    if (totalKissesEarned < 5000) return { level: 4, title: 'Deep Soulmates 👑', next: 5000 };
    return { level: 5, title: 'Eternal Duck & Frog Legends 💖', next: 25000 };
  };

  const loveLevel = getLoveLevel();
  const levelProgress = Math.min(100, Math.round((totalKissesEarned / loveLevel.next) * 100));
  const unlockProgress = Math.min(100, Math.round((totalKissesEarned / UNLOCK_KISS_THRESHOLD) * 100));

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12 animate-in fade-in">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <button
          id="clicker-back-btn"
          onClick={() => {
            sounds.playBlip(500);
            onBack();
          }}
          className="px-3 py-1.5 bg-pink-200 hover:bg-pink-300 text-pink-950 font-pixel text-xs rounded border-2 border-pink-900 pixel-shadow-sm flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Hub</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="font-pixel text-[11px] bg-pink-600 text-white px-2.5 py-1 rounded border border-pink-950 pixel-shadow-sm">
            LEVEL {loveLevel.level}: {loveLevel.title}
          </span>
        </div>
      </div>

      {/* Main Game Stage Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Interactive Kissing Stage */}
        <div className="lg:col-span-7 flex flex-col space-y-4">
          {/* Kiss Counter Banner */}
          <div className="bg-pink-50 border-4 border-pink-900 rounded-xl pixel-shadow-lg p-5 text-center">
            <div className="flex items-center justify-center gap-2 mb-1">
              <Heart className="w-5 h-5 fill-rose-500 text-pink-700 animate-pulse" />
              <span className="font-pixel text-xs sm:text-sm text-pink-900 uppercase">
                TOTAL SWEET KISSES
              </span>
              <Heart className="w-5 h-5 fill-rose-500 text-pink-700 animate-pulse" />
            </div>

            <h2 className="font-pixel text-3xl sm:text-5xl text-pink-950 font-extrabold my-2">
              {Math.floor(kisses).toLocaleString()}
            </h2>

            <div className="flex items-center justify-center gap-4 text-xs font-pixel text-pink-700">
              <span className="flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-amber-500" />
                +{kissesPerSec.toLocaleString()} / sec
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-rose-500" />
                +{clickPower} per click
              </span>
            </div>

            {/* Level progress bar */}
            <div className="mt-3 max-w-xs mx-auto">
              <div className="w-full bg-pink-200 border border-pink-900 h-3 rounded-full overflow-hidden">
                <div
                  className="bg-rose-500 h-full transition-all duration-300"
                  style={{ width: `${levelProgress}%` }}
                />
              </div>
              <div className="text-[10px] font-mono text-pink-800 mt-1">
                {Math.floor(totalKissesEarned)} / {loveLevel.next} to next rank
              </div>
            </div>
          </div>

          {/* The Clickable Stage */}
          <div
            id="kiss-clicker-stage"
            onClick={handleKissClick}
            className="bg-pink-100/90 border-4 border-pink-900 rounded-2xl pixel-shadow-lg p-6 flex flex-col items-center justify-center cursor-pointer select-none relative overflow-hidden group min-h-[360px] active:scale-[0.99] transition-transform"
          >
            {/* Background floating hearts */}
            <div className="absolute inset-0 pointer-events-none opacity-20 flex justify-between p-4 text-2xl">
              <span>🌸</span>
              <span>💖</span>
              <span>🌸</span>
            </div>

            {/* Main Character Display: Cute Frog with Pink Flower kissing Cute Boy Duck */}
            <div className="relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center">
              {/* Image art showing the characters */}
              <div className="w-full h-full rounded-2xl border-4 border-pink-950 overflow-hidden pixel-shadow-lg bg-pink-50 relative">
                <img
                  src={isKissing ? resolveImageUrl(DUCK_BLUSHING_URL) : resolveImageUrl(DUCK_NORMAL_URL)}
                  alt="Cute duck clicker"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const target = e.currentTarget;
                    const fallback = isKissing ? KISS_FALLBACK : DUCK_FALLBACK;
                    if (target.src !== fallback) {
                      target.src = fallback;
                    }
                  }}
                  className={`w-full h-full object-cover transition-transform duration-150 ${
                    isKissing ? 'scale-105' : 'group-hover:scale-102'
                  }`}
                />

                {/* Blushing & Kiss effect overlay */}
                {isKissing && (
                  <div className="absolute inset-0 bg-pink-500/15 pointer-events-none flex flex-col items-center justify-center">
                    <div className="bg-white/95 border-3 border-pink-900 text-pink-950 font-pixel text-xs sm:text-sm px-4 py-2 rounded-full pixel-shadow animate-bounce">
                      *MWAH!* 💋💕
                    </div>
                  </div>
                )}
              </div>

              {/* Dynamic Blushing indicators */}
              {duckBlushing && (
                <div className="absolute bottom-6 left-6 flex items-center gap-1 bg-rose-500 text-white font-pixel text-[10px] px-2 py-0.5 rounded-full border border-pink-950 animate-pulse">
                  <span>Rosy Blush! 🥰</span>
                </div>
              )}
            </div>

            {/* Click instruction banner */}
            <div className="mt-4 bg-white/90 border-2 border-pink-900 px-4 py-2 rounded-full font-pixel text-xs text-pink-950 pixel-shadow-sm flex items-center gap-2 group-hover:bg-pink-50 transition-colors">
              <Sparkles className="w-4 h-4 text-pink-600 animate-spin" />
              <span>TAP THE DUCK & FROG TO KISS!</span>
            </div>

            {/* Floating click particles */}
            {floatingHearts.map(p => (
              <div
                key={p.id}
                style={{
                  left: `${p.x}px`,
                  top: `${p.y}px`,
                  animation: 'floatUp 0.8s ease-out forwards',
                }}
                className="absolute pointer-events-none font-pixel text-xs sm:text-sm text-rose-600 font-extrabold flex items-center gap-1 z-30 drop-shadow-md select-none"
              >
                <span>+{p.val}</span>
                <Heart className="w-4 h-4 fill-rose-500 text-rose-600" />
              </div>
            ))}
          </div>

          {/* Unlockable Secret Photo Milestone Card */}
          <div className="bg-pink-50 border-4 border-pink-900 rounded-2xl pixel-shadow-lg p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                {isUnlocked ? (
                  <Unlock className="w-5 h-5 text-emerald-600" />
                ) : (
                  <Lock className="w-5 h-5 text-pink-700" />
                )}
                <div>
                  <h3 className="font-pixel text-xs sm:text-sm text-pink-950 font-bold">
                    {isUnlocked ? '🎉 SECRET PHOTO UNLOCKED!' : '🔒 SECRET PHOTO REWARD'}
                  </h3>
                  <p className="text-[10px] text-pink-700">
                    {isUnlocked
                      ? `You reached ${UNLOCK_KISS_THRESHOLD.toLocaleString()} kisses! Click to view your special photo memory.`
                      : `Earn ${UNLOCK_KISS_THRESHOLD.toLocaleString()} total kisses to reveal a secret photo!`
                    }
                  </p>
                </div>
              </div>

              {isUnlocked && (
                <button
                  id="edit-secret-photo-btn"
                  onClick={() => setIsEditingPhoto(true)}
                  className="px-2.5 py-1 bg-pink-200 hover:bg-pink-300 text-pink-950 rounded text-[10px] font-pixel border border-pink-900 flex items-center gap-1"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Swap Photo</span>
                </button>
              )}
            </div>

            {/* Progress bar towards unlock */}
            {!isUnlocked && (
              <div className="mb-3">
                <div className="flex justify-between text-[10px] font-pixel text-pink-800 mb-1">
                  <span>Progress to Secret Image:</span>
                  <span>{Math.floor(totalKissesEarned).toLocaleString()} / {UNLOCK_KISS_THRESHOLD.toLocaleString()} kisses ({unlockProgress}%)</span>
                </div>
                <div className="w-full bg-pink-200 border-2 border-pink-900 h-3 rounded-full overflow-hidden">
                  <div
                    className="bg-linear-to-r from-pink-500 to-rose-500 h-full transition-all duration-300"
                    style={{ width: `${unlockProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Image Preview Box */}
            <div className="relative rounded-xl border-3 border-pink-900 overflow-hidden bg-pink-100 p-2 flex flex-col items-center">
              {isUnlocked ? (
                <div
                  onClick={() => setShowSecretModal(true)}
                  className="cursor-pointer group w-full flex flex-col items-center"
                >
                  <div className="w-full max-w-sm h-52 sm:h-64 rounded-lg overflow-hidden border-2 border-pink-950 relative pixel-shadow-sm">
                    <img
                      src={resolveImageUrl(secretImageUrl)}
                      alt="Secret Unlocked Memory"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (target.src !== KISS_FALLBACK) {
                          target.src = KISS_FALLBACK;
                        }
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-pink-900/20 group-hover:bg-pink-900/10 transition-colors flex items-end justify-center pb-3">
                      <span className="bg-white/95 border-2 border-pink-900 text-pink-950 font-pixel text-[11px] px-3 py-1 rounded-full pixel-shadow">
                        🔍 Click for Full View
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] font-pixel text-pink-950 font-bold mt-2.5 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-rose-500" />
                    Tea & bony's Secret Photo 💖
                  </p>
                </div>
              ) : (
                <div className="w-full h-40 rounded-lg border-2 border-dashed border-pink-400 bg-pink-200/50 flex flex-col items-center justify-center p-4 text-center">
                  <div className="w-12 h-12 rounded-full bg-pink-300 border-2 border-pink-900 flex items-center justify-center mb-2">
                    <Lock className="w-6 h-6 text-pink-900" />
                  </div>
                  <span className="font-pixel text-xs text-pink-950 font-bold mb-1">
                    MYSTERY PHOTO LOCKED
                  </span>
                  <span className="text-[10px] text-pink-800 font-medium">
                    Keep kissing duck bony and froggy Tea to reveal this memory!
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Romantic Upgrades Shop */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-pink-50 border-4 border-pink-900 rounded-xl pixel-shadow-lg p-5">
            <div className="flex items-center justify-between border-b-2 border-pink-200 pb-3 mb-3">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-pink-700" />
                <h3 className="font-pixel text-xs sm:text-sm text-pink-950 font-bold">
                  LOVE UPGRADE SHOP
                </h3>
              </div>
              <span className="text-xs font-medium text-pink-700">
                Passive Kiss Flow 💫
              </span>
            </div>

            <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
              {upgrades.map(upg => {
                const canAfford = kisses >= upg.cost;

                return (
                  <button
                    key={upg.id}
                    id={`upgrade-${upg.id}`}
                    onClick={() => handleBuyUpgrade(upg.id)}
                    disabled={!canAfford}
                    className={`w-full p-3 rounded-lg border-2 text-left flex items-center justify-between gap-2 transition-all ${
                      canAfford
                        ? 'bg-white hover:bg-pink-100 border-pink-900 pixel-shadow-sm cursor-pointer active:scale-98'
                        : 'bg-gray-100 border-gray-300 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded bg-pink-100 border border-pink-900 flex items-center justify-center text-xl">
                        {upg.icon}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-pixel text-xs text-pink-950 font-bold">
                            {upg.name}
                          </h4>
                          {upg.count > 0 && (
                            <span className="bg-pink-500 text-white font-pixel text-[9px] px-1.5 py-0.2 rounded">
                              x{upg.count}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-pink-700 font-medium">
                          +{upg.kps} kisses/sec
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span
                        className={`font-pixel text-xs font-bold block ${
                          canAfford ? 'text-pink-900' : 'text-gray-500'
                        }`}
                      >
                        {upg.cost.toLocaleString()} 💋
                      </span>
                      <span className="text-[9px] text-pink-600">
                        {canAfford ? 'Buy Upgrade' : 'Need Kisses'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Couple Trivia / Motivation Card */}
          <div className="bg-pink-100/80 border-3 border-pink-900 rounded-xl p-4 text-center">
            <div className="flex items-center justify-center gap-2 text-xl mb-1">
              <span>🦆</span>
              <span>💚</span>
              <span>🐸</span>
            </div>
            <p className="font-pixel text-[10px] text-pink-950 leading-relaxed">
              "The frog's pink flower blooms brightest whenever the duck is happy and smiling."
            </p>
          </div>
        </div>
      </div>

      {/* Secret Photo Fullscreen Modal */}
      {showSecretModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-pink-50 border-4 border-pink-900 rounded-2xl pixel-shadow-lg max-w-lg w-full p-6 relative animate-in zoom-in-95">
            <button
              onClick={() => setShowSecretModal(false)}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-pink-200 hover:bg-pink-300 border-2 border-pink-900 text-pink-950 flex items-center justify-center text-sm font-bold"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center mb-4">
              <div className="inline-flex items-center gap-1 text-xs font-pixel text-pink-600 bg-pink-100 px-3 py-1 rounded-full border border-pink-300 mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{UNLOCK_KISS_THRESHOLD.toLocaleString()}+ KISSES UNLOCKED</span>
              </div>
              <h3 className="font-pixel text-lg text-pink-950 font-bold">
                Tea & bony's Secret Treasure 💖
              </h3>
            </div>

            {/* Photo Polaroid Frame */}
            <div className="bg-white p-3.5 pb-5 rounded-xl border-3 border-pink-950 pixel-shadow-md">
              <div className="w-full h-64 sm:h-80 rounded-lg overflow-hidden border border-gray-300 bg-black">
                <img
                  src={resolveImageUrl(secretImageUrl)}
                  alt="Unlocked Secret Couple Memory"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const target = e.currentTarget;
                    if (target.src !== KISS_FALLBACK) {
                      target.src = KISS_FALLBACK;
                    }
                  }}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="text-center mt-3">
                <p className="font-pixel text-xs text-pink-950 font-bold">
                  "No matter the distance, you are always in my heart." 🦆💚🐸
                </p>
                <p className="text-[10px] text-pink-700 mt-0.5">
                  Happy Birthday, Tea!
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              <button
                onClick={() => {
                  setShowSecretModal(false);
                  setIsEditingPhoto(true);
                }}
                className="px-3 py-1.5 bg-pink-200 hover:bg-pink-300 text-pink-950 text-xs font-pixel rounded border border-pink-900 flex items-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Replace This Photo</span>
              </button>

              <button
                onClick={() => setShowSecretModal(false)}
                className="px-4 py-1.5 bg-pink-600 hover:bg-pink-700 text-white text-xs font-pixel rounded border border-pink-950 pixel-button"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit / Swap Photo Modal */}
      {isEditingPhoto && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-pink-50 border-4 border-pink-900 rounded-2xl pixel-shadow-lg max-w-md w-full p-6 relative animate-in zoom-in-95">
            <button
              onClick={() => setIsEditingPhoto(false)}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-pink-200 hover:bg-pink-300 border-2 border-pink-900 text-pink-950 flex items-center justify-center text-sm font-bold"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="font-pixel text-sm sm:text-base text-pink-950 font-bold mb-1 flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-pink-600" />
              <span>REPLACE SECRET PHOTO</span>
            </h3>
            <p className="text-xs text-pink-800 mb-4">
              Paste an image URL or upload an image file from your device to personalize the secret unlock!
            </p>

            {/* Input URL */}
            <div className="space-y-3">
              <div>
                <label className="font-pixel text-[11px] text-pink-950 block mb-1">
                  Image URL Link:
                </label>
                <input
                  type="text"
                  value={photoUrlInput}
                  onChange={e => setPhotoUrlInput(e.target.value)}
                  placeholder="https://example.com/photo.jpg"
                  className="w-full px-3 py-2 bg-white border-2 border-pink-400 rounded-lg text-xs font-sans focus:outline-none focus:border-pink-600"
                />
              </div>

              <div className="text-center text-xs font-pixel text-pink-700">
                — OR —
              </div>

              {/* Upload File */}
              <div>
                <label className="font-pixel text-[11px] text-pink-950 block mb-1">
                  Upload From Computer / Phone:
                </label>
                <label className="flex items-center justify-center gap-2 w-full py-2.5 bg-pink-100 hover:bg-pink-200 text-pink-950 rounded-lg border-2 border-dashed border-pink-400 cursor-pointer font-pixel text-xs">
                  <Upload className="w-4 h-4 text-pink-600" />
                  <span>Choose Image File...</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Action buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-pink-200">
                <button
                  onClick={() => setIsEditingPhoto(false)}
                  className="px-3 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded font-pixel text-xs"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleSavePhotoUrl(photoUrlInput)}
                  className="px-4 py-1.5 bg-pink-600 hover:bg-pink-700 text-white rounded font-pixel text-xs border border-pink-950 pixel-button flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Photo</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
