import React, { useState, useEffect, useRef } from 'react';
import {
  Heart,
  Sparkles,
  Key,
  Unlock,
  Lock,
  RefreshCw,
  HelpCircle,
  X,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { sounds } from '../utils/audio';

// Base raw GitHub URLs for assets
const RAW_URL = 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/';

export const ASSETS = {
  // Duck images
  duckDefault: `${RAW_URL}duck_hands_down.png`,
  duckBrokenHeart: `${RAW_URL}duck_broken_heart.png`,
  duckHeadOff: `${RAW_URL}duck_head_off.png`,
  duckEating: `${RAW_URL}duck_eating.png`,
  duckNoodle: `${RAW_URL}duck_noodle.png`,
  duckHentai: `${RAW_URL}duck_hentai.png`,
  duckHeadPat: `${RAW_URL}duck_head_pat.png`,
  duckDrinking: `${RAW_URL}duck_drinking.png`,

  // Tool / Feed Items to give to duck
  kitchenKnife: `${RAW_URL}kitchen_knife.png`,
  mangoItem: `${RAW_URL}mango_item.png`,
  noodleItem: `${RAW_URL}noodle_item.png`,
  feetPic: `${RAW_URL}feet_pic.png`,
  bobaItem: `${RAW_URL}boba_item.png`,

  // Collectable Items to obtain
  brokenHeart: `${RAW_URL}broken_heart.png`,
  duckHead: `${RAW_URL}duck_head.png`,
  poop: `${RAW_URL}poop.png`,
  duckPic: `${RAW_URL}duck_pic.png`,
  key: `${RAW_URL}key.png`,

  // Sounds
  quackOgg: `${RAW_URL}quack.ogg`,
  knifeOgg: `${RAW_URL}knife.ogg`,
  eatOgg: `${RAW_URL}eat.ogg`,
  fartOgg: `${RAW_URL}fart.ogg`,
  pervOgg: `${RAW_URL}perv.ogg`,
  slurpOgg: `${RAW_URL}slurp.ogg`,
};

export type QuestItemId = 'brokenHeart' | 'duckHead' | 'poop' | 'duckPic' | 'key';

export interface QuestItemConfig {
  id: QuestItemId;
  title: string;
  shortName: string;
  image: string;
  hint: string;
  description: string;
}

export const QUEST_ITEMS: QuestItemConfig[] = [
  {
    id: 'brokenHeart',
    title: 'Broken Heart',
    shortName: 'Broken Heart',
    image: ASSETS.brokenHeart,
    hint: 'Break bony\'s heart by typing the secret forbidden words...',
    description: 'Bony\'s fragile duck heart, broken into two!',
  },
  {
    id: 'duckHead',
    title: "Bony's Severed Head",
    shortName: "Bony's Head",
    image: ASSETS.duckHead,
    hint: 'Use the kitchen knife to slice bony\'s head like Tea loves to threaten!',
    description: 'Tea finally fulfilled her favorite threat!',
  },
  {
    id: 'poop',
    title: 'Duck Poop',
    shortName: 'Poop',
    image: ASSETS.poop,
    hint: 'Feed bony mangoes or cup noodles until his tummy rumbles...',
    description: 'A steaming hot duck poop from overfeeding!',
  },
  {
    id: 'duckPic',
    title: 'Sexy Duck Picture',
    shortName: 'Duck Picture',
    image: ASSETS.duckPic,
    hint: 'Offer bony a spicy feet pic in exchange for his secret photo!',
    description: 'A prized collectible photo of seductive bony!',
  },
  {
    id: 'key',
    title: 'Golden Love Key',
    shortName: 'Golden Key',
    image: ASSETS.key,
    hint: 'Gently rub & pet bony\'s head for a few seconds to earn the key!',
    description: 'The golden key that unlocks the secret love letter!',
  },
];

interface DroppedItem {
  id: QuestItemId;
  x: number; // percentage in room
  y: number; // percentage in room
  scale: number;
}

interface DuckCareMiniGameProps {
  onUnlockComplete: () => void;
  isUnlocked?: boolean;
}

export const DuckCareMiniGame: React.FC<DuckCareMiniGameProps> = ({
  onUnlockComplete,
  isUnlocked = false,
}) => {
  // Inventory of collected quest items
  const [collectedItems, setCollectedItems] = useState<Record<QuestItemId, boolean>>(() => {
    try {
      const saved = localStorage.getItem('duck_minigame_inventory');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn(e);
    }
    return {
      brokenHeart: isUnlocked,
      duckHead: isUnlocked,
      poop: isUnlocked,
      duckPic: isUnlocked,
      key: isUnlocked,
    };
  });

  // Selected tool/item in hand
  type ActiveTool = 'hand' | 'knife' | 'mango' | 'noodle' | 'feetPic' | 'boba';
  const [activeTool, setActiveTool] = useState<ActiveTool>('hand');

  // Duck display state
  const [duckImage, setDuckImage] = useState<string>(ASSETS.duckDefault);
  const [speechBubble, setSpeechBubble] = useState<string | null>('Hello Tea! Tap me or use items! 🦆');
  const [duckMood, setDuckMood] = useState<'idle' | 'happy' | 'hurt' | 'eating' | 'flustered' | 'dead'>('idle');

  // Currently dropped items in the room waiting for player to click and collect
  const [droppedItems, setDroppedItems] = useState<DroppedItem[]>([]);

  // Sub-game: Heartbreak secret phrase modal
  const [showHeartbreakModal, setShowHeartbreakModal] = useState<boolean>(false);
  const [heartbreakInput, setHeartbreakInput] = useState<string>('');
  const [heartbreakError, setHeartbreakError] = useState<string | null>(null);
  const [revealedHintIndices, setRevealedHintIndices] = useState<number[]>([]);
  const [hintCooldown, setHintCooldown] = useState<number>(0);

  // Counters for progression
  const [sliceCount, setSliceCount] = useState<number>(0);
  const [feedCount, setFeedCount] = useState<number>(0);
  const [petProgress, setPetProgress] = useState<number>(0); // 0 to 100
  const [isPetting, setIsPetting] = useState<boolean>(false);

  // Mouse / cursor position inside the duck room
  const [mousePos, setMousePos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isHoveringRoom, setIsHoveringRoom] = useState<boolean>(false);
  const [recentActionFx, setRecentActionFx] = useState<{ id: number; text: string; x: number; y: number }[]>([]);

  // Sound cache
  const audioCache = useRef<Record<string, HTMLAudioElement>>({});
  const roomRef = useRef<HTMLDivElement>(null);
  const petTimerRef = useRef<number | null>(null);
  const resetDuckTimerRef = useRef<number | null>(null);

  // Preload all assets
  useEffect(() => {
    const soundUrls = [
      ASSETS.quackOgg,
      ASSETS.knifeOgg,
      ASSETS.eatOgg,
      ASSETS.fartOgg,
      ASSETS.pervOgg,
      ASSETS.slurpOgg,
    ];

    soundUrls.forEach(url => {
      try {
        const audio = new Audio(url);
        audio.preload = 'auto';
        audioCache.current[url] = audio;
      } catch (err) {
        console.warn(err);
      }
    });

    // Preload images
    Object.values(ASSETS).forEach(url => {
      if (url.endsWith('.png')) {
        const img = new Image();
        img.src = url;
      }
    });
  }, []);

  // Save collected items to localStorage and check completion
  useEffect(() => {
    localStorage.setItem('duck_minigame_inventory', JSON.stringify(collectedItems));
    const allCollected = QUEST_ITEMS.every(item => collectedItems[item.id]);
    if (allCollected) {
      localStorage.setItem('pixel_love_letter_unlocked', 'true');
    }
  }, [collectedItems]);

  // Hint cooldown timer
  useEffect(() => {
    if (hintCooldown <= 0) return;
    const timer = setTimeout(() => {
      setHintCooldown(prev => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [hintCooldown]);

  const playSound = (url: string, volume = 0.9) => {
    try {
      const cached = audioCache.current[url];
      const audioToPlay = cached ? (cached.cloneNode(true) as HTMLAudioElement) : new Audio(url);
      audioToPlay.volume = volume;
      audioToPlay.play().catch(e => console.warn('Audio play failed:', e));
    } catch (e) {
      console.warn('Audio error:', e);
    }
  };

  const spawnFloatingFx = (text: string, x?: number, y?: number) => {
    const id = Date.now() + Math.random();
    const fxX = x ?? 50 + (Math.random() * 20 - 10);
    const fxY = y ?? 45 + (Math.random() * 10 - 5);
    setRecentActionFx(prev => [...prev, { id, text, x: fxX, y: fxY }]);
    setTimeout(() => {
      setRecentActionFx(prev => prev.filter(item => item.id !== id));
    }, 1200);
  };

  // Temporary duck expression that reverts back to normal after duration
  const setTemporaryDuckState = (image: string, bubble: string, duration = 1800, mood: any = 'happy') => {
    if (resetDuckTimerRef.current) {
      clearTimeout(resetDuckTimerRef.current);
    }
    setDuckImage(image);
    setSpeechBubble(bubble);
    setDuckMood(mood);

    resetDuckTimerRef.current = window.setTimeout(() => {
      // If duck's head was cut off, keep it headless until revived or re-selected
      if (mood === 'dead') return;
      setDuckImage(ASSETS.duckDefault);
      setSpeechBubble(null);
      setDuckMood('idle');
    }, duration);
  };

  // Drop an item in the room
  const dropItemInRoom = (itemId: QuestItemId) => {
    // Avoid duplicate dropped items of the same type
    setDroppedItems(prev => {
      if (prev.some(it => it.id === itemId)) return prev;
      // Random position near floor/duck
      const randomX = Math.floor(Math.random() * 40) + 30; // 30% to 70%
      const randomY = Math.floor(Math.random() * 25) + 65; // 65% to 90%
      return [...prev, { id: itemId, x: randomX, y: randomY, scale: 1 }];
    });
    sounds.playVictory();
  };

  // Collect a dropped item
  const handleCollectItem = (itemId: QuestItemId) => {
    sounds.playVictory();
    setDroppedItems(prev => prev.filter(it => it.id !== itemId));
    setCollectedItems(prev => {
      const next = { ...prev, [itemId]: true };
      const totalCollected = Object.values(next).filter(Boolean).length;
      if (totalCollected === 5) {
        sounds.playVictory();
        spawnFloatingFx('🎉 QUEST COMPLETE! LOVE LETTER UNLOCKED! 💌', 50, 20);
        setTimeout(() => {
          onUnlockComplete();
        }, 1200);
      } else {
        spawnFloatingFx(`✨ Collected: ${QUEST_ITEMS.find(q => q.id === itemId)?.title}!`, 50, 30);
      }
      return next;
    });
  };

  // 1. Broken Heart Secret Phrase Logic
  const SECRET_PHRASE = 'I dont love you';
  const handleHeartbreakSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanInput = heartbreakInput.trim().toLowerCase().replace(/['"]/g, '');
    const cleanTarget = SECRET_PHRASE.toLowerCase().replace(/['"]/g, '');

    if (cleanInput === cleanTarget) {
      // Heartbreak success!
      setShowHeartbreakModal(false);
      setHeartbreakInput('');
      setHeartbreakError(null);

      playSound(ASSETS.quackOgg, 1.0);
      setTemporaryDuckState(ASSETS.duckBrokenHeart, 'Why, Tea?! My heart is shattered... 💔😭', 3000, 'hurt');
      spawnFloatingFx('💔 HEART BROKEN! 💔', 50, 40);

      // Drop broken heart item in room if not yet collected
      if (!collectedItems.brokenHeart) {
        dropItemInRoom('brokenHeart');
      }
    } else {
      sounds.playBlip(300);
      setHeartbreakError('That\'s not cruel enough! Try asking for a hint or think of what Tea says to hurt bony...');
    }
  };

  const handleRevealHintLetter = () => {
    if (hintCooldown > 0) return;
    const cleanTarget = SECRET_PHRASE;
    const availableIndices = [];
    for (let i = 0; i < cleanTarget.length; i++) {
      if (cleanTarget[i] !== ' ' && !revealedHintIndices.includes(i)) {
        availableIndices.push(i);
      }
    }
    if (availableIndices.length > 0) {
      sounds.playBlip(700);
      const chosen = availableIndices[Math.floor(Math.random() * availableIndices.length)];
      setRevealedHintIndices(prev => [...prev, chosen]);
      setHintCooldown(4); // 4-second cooldown as requested
    }
  };

  // Handle interacting with the Duck directly
  const handleDuckClick = (e: React.MouseEvent) => {
    e.stopPropagation();

    // 2. KITCHEN KNIFE ACTION
    if (activeTool === 'knife') {
      playSound(ASSETS.knifeOgg, 1.0);
      const nextSlices = sliceCount + 1;
      setSliceCount(nextSlices);
      spawnFloatingFx(`SLASH! 🪓 (${nextSlices}/4)`, mousePos.x, mousePos.y);

      if (nextSlices >= 4) {
        // Head chopped off!
        setDuckImage(ASSETS.duckHeadOff);
        setSpeechBubble('My head!! Tea actually did it! 🪓💀');
        setDuckMood('dead');
        playSound(ASSETS.knifeOgg, 1.0);

        if (!collectedItems.duckHead) {
          dropItemInRoom('duckHead');
        }
      } else {
        setTemporaryDuckState(
          ASSETS.duckDefault,
          `Ouch! Wait Tea, please don't cut my head off! 😱 (${nextSlices}/4)`,
          1000,
          'hurt'
        );
      }
      return;
    }

    // 3. MANGO ACTION
    if (activeTool === 'mango') {
      playSound(ASSETS.eatOgg, 0.9);
      const nextFeeds = feedCount + 1;
      setFeedCount(nextFeeds);
      spawnFloatingFx('NOM NOM! 🥭', mousePos.x, mousePos.y);

      if (nextFeeds >= 3 && !collectedItems.poop) {
        setTemporaryDuckState(ASSETS.duckEating, 'Yum mangoes! Wait... my tummy rumbles!! 💨', 2000, 'eating');
        setTimeout(() => {
          playSound(ASSETS.fartOgg, 1.0);
          setSpeechBubble('*POOOOT!* 💨 Excuse me! 😳');
          dropItemInRoom('poop');
          spawnFloatingFx('💨 POOP DROPPED! 💩', 50, 75);
        }, 1200);
      } else {
        setTemporaryDuckState(ASSETS.duckEating, 'MMMM delicious sweet mango! More please! 🥭😋', 1500, 'eating');
      }
      return;
    }

    // 3b. INSTANT NOODLE ACTION
    if (activeTool === 'noodle') {
      playSound(ASSETS.eatOgg, 0.9);
      const nextFeeds = feedCount + 1;
      setFeedCount(nextFeeds);
      spawnFloatingFx('SLURP NOODLES! 🍜', mousePos.x, mousePos.y);

      if (nextFeeds >= 3 && !collectedItems.poop) {
        setTemporaryDuckState(ASSETS.duckNoodle, 'Too much hot noodles!! Tummy overloaded! 💨', 2000, 'eating');
        setTimeout(() => {
          playSound(ASSETS.fartOgg, 1.0);
          setSpeechBubble('*POOOOT!* 💨 A gift for you! 💩', 1500);
          dropItemInRoom('poop');
          spawnFloatingFx('💨 POOP DROPPED! 💩', 50, 75);
        }, 1200);
      } else {
        setTemporaryDuckState(ASSETS.duckNoodle, 'Slurping spicy noodles with Tea! 🍜🤤', 1500, 'eating');
      }
      return;
    }

    // 4. FEET PIC ACTION
    if (activeTool === 'feetPic') {
      playSound(ASSETS.pervOgg, 1.0);
      spawnFloatingFx('HEHEHE! 💖📸', mousePos.x, mousePos.y);
      setTemporaryDuckState(
        ASSETS.duckHentai,
        'HEHEHE... WOW TEA! That\'s the good stuff! Take this photo! 😏💖',
        3000,
        'flustered'
      );

      if (!collectedItems.duckPic) {
        dropItemInRoom('duckPic');
      }
      return;
    }

    // 6. BOBA DRINK (Bonus interaction)
    if (activeTool === 'boba') {
      playSound(ASSETS.slurpOgg, 0.9);
      spawnFloatingFx('SLURP BOBA! 🧋', mousePos.x, mousePos.y);
      setTemporaryDuckState(
        ASSETS.duckDrinking,
        'Brown sugar boba tea! So sweet just like Tea! 🧋💚',
        1800,
        'happy'
      );
      return;
    }

    // 5. HAND / PETTING ACTION
    if (activeTool === 'hand') {
      // If duck is currently headless, click to revive!
      if (duckMood === 'dead') {
        sounds.playBlip(700);
        setDuckImage(ASSETS.duckDefault);
        setDuckMood('idle');
        setSliceCount(0);
        setSpeechBubble('Head magically reattached! Phew! 🦆✨');
        return;
      }

      // Petting / Head rub
      playSound(ASSETS.quackOgg, 0.8);
      const nextProgress = Math.min(100, petProgress + 25);
      setPetProgress(nextProgress);
      spawnFloatingFx(`❤️ Petting... (${nextProgress}%)`, mousePos.x, mousePos.y);

      setDuckImage(ASSETS.duckHeadPat);
      setSpeechBubble('Pat pat pat! So warm and cozy! 🥰');
      setDuckMood('happy');

      if (nextProgress >= 100 && !collectedItems.key) {
        setTimeout(() => {
          playSound(ASSETS.quackOgg, 1.0);
          setSpeechBubble('You petted me so nicely! Here is the Golden Key! 🗝️✨');
          dropItemInRoom('key');
          spawnFloatingFx('🗝️ GOLDEN KEY DROPPED! 🗝️', 50, 70);
        }, 600);
      }

      // Reset image back to default after 1.2s
      if (resetDuckTimerRef.current) clearTimeout(resetDuckTimerRef.current);
      resetDuckTimerRef.current = window.setTimeout(() => {
        setDuckImage(ASSETS.duckDefault);
        setSpeechBubble(null);
        setDuckMood('idle');
      }, 1200);
    }
  };

  // Track cursor position inside the duck room
  const handleMouseMoveRoom = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!roomRef.current) return;
    const rect = roomRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setMousePos({ x, y });
  };

  // Calculate remaining count
  const collectedCount = Object.values(collectedItems).filter(Boolean).length;
  const isAllCollected = collectedCount === 5;

  // Revive / Reset mini game
  const handleResetGame = () => {
    sounds.playBlip(400);
    setCollectedItems({
      brokenHeart: false,
      duckHead: false,
      poop: false,
      duckPic: false,
      key: false,
    });
    setDroppedItems([]);
    setDuckImage(ASSETS.duckDefault);
    setDuckMood('idle');
    setSliceCount(0);
    setFeedCount(0);
    setPetProgress(0);
    setSpeechBubble('Hello Tea! Let\'s play again! 🦆');
    localStorage.removeItem('duck_minigame_inventory');
    localStorage.removeItem('pixel_love_letter_unlocked');
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-4">
      {/* Mini-game Header & Progress Bar */}
      <div className="bg-pink-100 border-3 border-pink-900 rounded-xl p-4 pixel-shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-2">
            <span className="text-lg">🪓🦆</span>
            <h3 className="font-pixel text-xs sm:text-sm text-pink-950 font-bold tracking-tight">
              BONY'S LOVE LETTER VAULT: MINI-GAME
            </h3>
            {isAllCollected ? (
              <span className="bg-emerald-500 text-white font-pixel text-[9px] px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                <Unlock className="w-3 h-3" /> UNLOCKED
              </span>
            ) : (
              <span className="bg-amber-600 text-white font-pixel text-[9px] px-2 py-0.5 rounded-full flex items-center gap-1">
                <Lock className="w-3 h-3" /> LOCKED ({collectedCount}/5)
              </span>
            )}
          </div>
          <p className="text-[11px] text-pink-800 font-rounded mt-0.5">
            Collect all 5 secret items by interacting with silly bony to unlock his birthday love letter!
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {isAllCollected && (
            <button
              onClick={() => {
                sounds.playVictory();
                onUnlockComplete();
              }}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-pixel text-xs rounded border-2 border-emerald-950 pixel-button flex items-center gap-1.5 animate-bounce shadow-md"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>Read Love Letter 💌</span>
            </button>
          )}

          <button
            onClick={handleResetGame}
            title="Reset Mini Game & Quest"
            className="px-2.5 py-1.5 bg-pink-200 hover:bg-pink-300 text-pink-900 font-pixel text-[10px] rounded border border-pink-900 flex items-center gap-1"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Reset Game</span>
          </button>
        </div>
      </div>

      {/* Quest Inventory Bar: 5 Collectable Items */}
      <div className="bg-pink-50 border-3 border-pink-900 rounded-xl p-3 pixel-shadow-sm">
        <div className="flex items-center justify-between mb-2">
          <span className="font-pixel text-[11px] text-pink-950 font-bold flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-pink-600" />
            COLLECTION SLOTS ({collectedCount}/5)
          </span>
          <span className="text-[10px] text-pink-700 font-pixel">
            {isAllCollected ? '✨ Vault Key Unlocked! ✨' : 'Click dropped items in room to collect!'}
          </span>
        </div>

        <div className="grid grid-cols-5 gap-2 sm:gap-3">
          {QUEST_ITEMS.map((item, index) => {
            const isObtained = collectedItems[item.id];
            return (
              <div
                key={item.id}
                className={`p-2 rounded-lg border-2 text-center transition-all relative group flex flex-col items-center justify-center min-h-[75px] sm:min-h-[85px] ${
                  isObtained
                    ? 'bg-amber-100 border-amber-600 pixel-shadow-sm'
                    : 'bg-pink-200/50 border-pink-300 border-dashed opacity-75'
                }`}
                title={`${item.title} - ${item.hint}`}
              >
                {/* Status Indicator */}
                <div className="absolute top-1 right-1">
                  {isObtained ? (
                    <span className="w-4 h-4 bg-emerald-500 rounded-full text-white text-[10px] flex items-center justify-center font-bold">
                      ✓
                    </span>
                  ) : (
                    <span className="text-[10px] text-pink-500 font-pixel">
                      #{index + 1}
                    </span>
                  )}
                </div>

                {/* Item Icon */}
                <div className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center my-0.5">
                  <img
                    src={item.image}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className={`max-w-full max-h-full object-contain transition-transform ${
                      isObtained ? 'filter drop-shadow-md group-hover:scale-110' : 'filter grayscale contrast-50 opacity-40'
                    }`}
                  />
                </div>

                {/* Title */}
                <span className="font-pixel text-[9px] sm:text-[10px] text-pink-950 font-bold truncate w-full px-1">
                  {isObtained ? item.shortName : '???'}
                </span>

                {/* Tooltip on hover */}
                <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-pink-950 text-pink-100 font-pixel text-[9px] px-2 py-1 rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-30 max-w-[200px] text-wrap">
                  {isObtained ? `Collected! ${item.description}` : item.hint}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Mini-Game Window & Side Item Shelves */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch">
        {/* Left Item Shelf: Tools & Interaction */}
        <div className="md:col-span-3 bg-pink-100 border-3 border-pink-900 rounded-xl p-3 pixel-shadow flex flex-col justify-between space-y-3">
          <div>
            <span className="font-pixel text-[11px] text-pink-950 block font-bold mb-2 pb-1 border-b-2 border-pink-300">
              🛠️ TOOLS & ACTIONS
            </span>

            <div className="space-y-2">
              {/* Pet / Hand Tool */}
              <button
                onClick={() => {
                  sounds.playBlip(550);
                  setActiveTool('hand');
                }}
                className={`w-full p-2 rounded-lg border-2 text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                  activeTool === 'hand'
                    ? 'bg-amber-200 border-amber-800 pixel-shadow-sm font-bold scale-[1.02]'
                    : 'bg-white hover:bg-pink-50 border-pink-300'
                }`}
              >
                <span className="text-xl">✋</span>
                <div>
                  <span className="font-pixel text-xs text-pink-950 block">Pet Bony's Head</span>
                  <span className="text-[10px] text-pink-700 block">Rub duck for key! ({petProgress}%)</span>
                </div>
              </button>

              {/* Kitchen Knife */}
              <button
                onClick={() => {
                  sounds.playBlip(600);
                  setActiveTool('knife');
                }}
                className={`w-full p-2 rounded-lg border-2 text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                  activeTool === 'knife'
                    ? 'bg-rose-200 border-rose-900 pixel-shadow-sm font-bold scale-[1.02]'
                    : 'bg-white hover:bg-pink-50 border-pink-300'
                }`}
              >
                <img
                  src={ASSETS.kitchenKnife}
                  alt="Kitchen Knife"
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 object-contain"
                />
                <div>
                  <span className="font-pixel text-xs text-pink-950 block">Kitchen Knife</span>
                  <span className="text-[10px] text-rose-800 block">Slice head off! ({sliceCount}/4)</span>
                </div>
              </button>

              {/* Break Heart Secret Phrase Prompt */}
              <button
                onClick={() => {
                  sounds.playBlip(500);
                  setShowHeartbreakModal(true);
                }}
                className="w-full p-2 rounded-lg border-2 border-pink-400 bg-white hover:bg-pink-50 text-left flex items-center gap-2.5 transition-all cursor-pointer group"
              >
                <span className="text-xl group-hover:scale-125 transition-transform">💔</span>
                <div>
                  <span className="font-pixel text-xs text-pink-950 block">Break Heart 💔</span>
                  <span className="text-[10px] text-pink-700 block">Type secret phrase...</span>
                </div>
              </button>
            </div>
          </div>

          {/* Bonus Item: Boba Drink */}
          <div>
            <span className="font-pixel text-[10px] text-pink-800 block mb-1">REFRESHMENT:</span>
            <button
              onClick={() => {
                sounds.playBlip(650);
                setActiveTool('boba');
              }}
              className={`w-full p-1.5 rounded-lg border-2 text-left flex items-center gap-2 transition-all cursor-pointer ${
                activeTool === 'boba'
                  ? 'bg-amber-200 border-amber-800 pixel-shadow-sm font-bold'
                  : 'bg-white hover:bg-pink-50 border-pink-300'
              }`}
            >
              <img
                src={ASSETS.bobaItem}
                alt="Boba Tea"
                referrerPolicy="no-referrer"
                className="w-6 h-6 object-contain"
              />
              <span className="font-pixel text-[11px] text-pink-950">Boba Drink 🧋</span>
            </button>
          </div>
        </div>

        {/* Center Room: Duck Sanctuary Screen */}
        <div
          ref={roomRef}
          onMouseMove={handleMouseMoveRoom}
          onMouseEnter={() => setIsHoveringRoom(true)}
          onMouseLeave={() => setIsHoveringRoom(false)}
          className="md:col-span-6 bg-gradient-to-b from-pink-200 via-pink-100 to-rose-200 border-4 border-pink-900 rounded-xl pixel-shadow-lg relative overflow-hidden min-h-[340px] sm:min-h-[400px] flex flex-col items-center justify-between p-4 select-none cursor-crosshair"
        >
          {/* Room Background Decor (Pixel wallpaper, cute window, floor line) */}
          <div className="absolute inset-0 opacity-15 pointer-events-none bg-[radial-gradient(#ec4899_1px,transparent_1px)] [background-size:16px_16px]" />
          <div className="absolute bottom-0 left-0 right-0 h-20 bg-rose-300/40 border-t-2 border-dashed border-pink-400 pointer-events-none" />

          {/* Floating Action Notifications */}
          {recentActionFx.map(fx => (
            <div
              key={fx.id}
              style={{ left: `${fx.x}%`, top: `${fx.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 bg-white/95 text-pink-950 border-2 border-pink-900 font-pixel text-xs px-2.5 py-1 rounded-full shadow-lg z-40 pointer-events-none animate-out fade-out slide-out-to-top-4 duration-1000 whitespace-nowrap"
            >
              {fx.text}
            </div>
          ))}

          {/* Current Active Tool Status Pill */}
          <div className="z-20 bg-white/90 border-2 border-pink-900 px-3 py-1 rounded-full font-pixel text-[10px] text-pink-950 pixel-shadow-xs flex items-center gap-1.5">
            <span>In Hand:</span>
            <span className="font-bold text-rose-700 uppercase">
              {activeTool === 'knife' && '🔪 Kitchen Knife (Click Duck)'}
              {activeTool === 'mango' && '🥭 Sweet Mango (Click Duck)'}
              {activeTool === 'noodle' && '🍜 Instant Noodles (Click Duck)'}
              {activeTool === 'feetPic' && '📸 Feet Picture (Click Duck)'}
              {activeTool === 'boba' && '🧋 Boba Drink (Click Duck)'}
              {activeTool === 'hand' && '✋ Pet Mode (Rub / Click Head)'}
            </span>
          </div>

          {/* Duck Character & Speech Bubble */}
          <div className="relative my-auto flex flex-col items-center z-10">
            {/* Speech Bubble */}
            {speechBubble && (
              <div className="mb-2 bg-white text-pink-950 font-pixel text-xs px-3.5 py-1.5 rounded-2xl border-2 border-pink-900 shadow-md whitespace-nowrap animate-bounce max-w-[280px] text-center relative z-20">
                <span>{speechBubble}</span>
                <div className="w-2.5 h-2.5 bg-white border-b-2 border-r-2 border-pink-900 rotate-45 absolute -bottom-1.5 left-1/2 -translate-x-1/2" />
              </div>
            )}

            {/* Clickable Duck Body */}
            <div
              onClick={handleDuckClick}
              className={`relative transition-transform duration-150 cursor-pointer group ${
                duckMood === 'hurt'
                  ? 'animate-shake'
                  : duckMood === 'happy'
                  ? 'scale-105'
                  : 'hover:scale-105'
              }`}
            >
              <img
                src={duckImage}
                alt="Silly Bony Duck"
                referrerPolicy="no-referrer"
                className="w-44 sm:w-56 h-auto object-contain pointer-events-none filter drop-shadow-lg"
              />

              {/* Headless reminder */}
              {duckMood === 'dead' && (
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-red-950 text-white font-pixel text-[9px] px-2 py-0.5 rounded border border-red-500 whitespace-nowrap">
                  Click with Hand ✋ to Revive!
                </div>
              )}
            </div>
          </div>

          {/* Dropped Collectable Items on Floor (waiting for click) */}
          {droppedItems.map(item => {
            const itemConfig = QUEST_ITEMS.find(q => q.id === item.id);
            if (!itemConfig) return null;

            return (
              <div
                key={item.id}
                onClick={e => {
                  e.stopPropagation();
                  handleCollectItem(item.id);
                }}
                style={{ left: `${item.x}%`, top: `${item.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-30 cursor-pointer group"
                title={`Click to collect ${itemConfig.title}!`}
              >
                <div className="relative animate-bounce">
                  {/* Glowing Sparkle Ring */}
                  <div className="absolute -inset-2 bg-yellow-300/60 rounded-full blur-xs animate-ping" />
                  <img
                    src={itemConfig.image}
                    alt={itemConfig.title}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 sm:w-14 sm:h-14 object-contain filter drop-shadow-md group-hover:scale-125 transition-transform"
                  />
                  <div className="bg-amber-950 text-yellow-300 font-pixel text-[9px] px-1.5 py-0.5 rounded border border-yellow-400 absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap shadow">
                    TAP TO COLLECT! ✨
                  </div>
                </div>
              </div>
            );
          })}

          {/* Floating Knife / Item following cursor on hover */}
          {isHoveringRoom && activeTool !== 'hand' && (
            <div
              style={{ left: `${mousePos.x}%`, top: `${mousePos.y}%` }}
              className="absolute pointer-events-none -translate-x-1/2 -translate-y-1/2 z-50 transition-opacity duration-75"
            >
              {activeTool === 'knife' && (
                <img
                  src={ASSETS.kitchenKnife}
                  alt="Knife Cursor"
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 object-contain rotate-45 filter drop-shadow-lg"
                />
              )}
              {activeTool === 'mango' && (
                <img
                  src={ASSETS.mangoItem}
                  alt="Mango Cursor"
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 object-contain filter drop-shadow-lg animate-pulse"
                />
              )}
              {activeTool === 'noodle' && (
                <img
                  src={ASSETS.noodleItem}
                  alt="Noodle Cursor"
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 object-contain filter drop-shadow-lg"
                />
              )}
              {activeTool === 'feetPic' && (
                <img
                  src={ASSETS.feetPic}
                  alt="Feet Pic Cursor"
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 object-contain filter drop-shadow-lg rotate-12"
                />
              )}
              {activeTool === 'boba' && (
                <img
                  src={ASSETS.bobaItem}
                  alt="Boba Cursor"
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 object-contain filter drop-shadow-lg"
                />
              )}
            </div>
          )}

          {/* Bottom Room Hint */}
          <div className="z-10 text-[10px] text-pink-900/80 font-pixel text-center">
            {duckMood === 'dead'
              ? '💀 Headless Bony! Click him with ✋ Hand to restore his head!'
              : '🌟 Select an item from shelves, then tap the duck to trigger drops!'}
          </div>
        </div>

        {/* Right Item Shelf: Food & Quirky Items */}
        <div className="md:col-span-3 bg-pink-100 border-3 border-pink-900 rounded-xl p-3 pixel-shadow flex flex-col justify-between space-y-3">
          <div>
            <span className="font-pixel text-[11px] text-pink-950 block font-bold mb-2 pb-1 border-b-2 border-pink-300">
              🍱 FOOD & OFFERINGS
            </span>

            <div className="space-y-2">
              {/* Mango Item */}
              <button
                onClick={() => {
                  sounds.playBlip(600);
                  setActiveTool('mango');
                }}
                className={`w-full p-2 rounded-lg border-2 text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                  activeTool === 'mango'
                    ? 'bg-amber-200 border-amber-800 pixel-shadow-sm font-bold scale-[1.02]'
                    : 'bg-white hover:bg-pink-50 border-pink-300'
                }`}
              >
                <img
                  src={ASSETS.mangoItem}
                  alt="Mango"
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 object-contain"
                />
                <div>
                  <span className="font-pixel text-xs text-pink-950 block">Sweet Mango 🥭</span>
                  <span className="text-[10px] text-pink-700 block">Feed bony tasty fruit!</span>
                </div>
              </button>

              {/* Instant Noodles Item */}
              <button
                onClick={() => {
                  sounds.playBlip(600);
                  setActiveTool('noodle');
                }}
                className={`w-full p-2 rounded-lg border-2 text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                  activeTool === 'noodle'
                    ? 'bg-amber-200 border-amber-800 pixel-shadow-sm font-bold scale-[1.02]'
                    : 'bg-white hover:bg-pink-50 border-pink-300'
                }`}
              >
                <img
                  src={ASSETS.noodleItem}
                  alt="Instant Cup Noodles"
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 object-contain"
                />
                <div>
                  <span className="font-pixel text-xs text-pink-950 block">Cup Noodles 🍜</span>
                  <span className="text-[10px] text-pink-700 block">Feed 3x for poop item!</span>
                </div>
              </button>

              {/* Feet Picture Item */}
              <button
                onClick={() => {
                  sounds.playBlip(650);
                  setActiveTool('feetPic');
                }}
                className={`w-full p-2 rounded-lg border-2 text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                  activeTool === 'feetPic'
                    ? 'bg-rose-200 border-rose-900 pixel-shadow-sm font-bold scale-[1.02]'
                    : 'bg-white hover:bg-pink-50 border-pink-300'
                }`}
              >
                <img
                  src={ASSETS.feetPic}
                  alt="Feet Pic"
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 object-contain"
                />
                <div>
                  <span className="font-pixel text-xs text-pink-950 block">Feet Picture 📸</span>
                  <span className="text-[10px] text-rose-800 block">Trade for sexy duck pic!</span>
                </div>
              </button>
            </div>
          </div>

          {/* Quick Pet Progress Display */}
          <div className="bg-pink-50 p-2 rounded-lg border border-pink-300">
            <div className="flex items-center justify-between text-[10px] font-pixel text-pink-900 mb-1">
              <span>PETTING LOVE:</span>
              <span>{petProgress}%</span>
            </div>
            <div className="w-full bg-pink-200 h-2 rounded-full overflow-hidden border border-pink-400">
              <div
                className="bg-rose-500 h-full transition-all duration-300"
                style={{ width: `${petProgress}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Heartbreak Secret Phrase Modal */}
      {showHeartbreakModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-pink-50 border-4 border-pink-900 rounded-xl max-w-md w-full p-6 pixel-shadow-lg space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b-2 border-pink-300 pb-2">
              <div className="flex items-center gap-2">
                <span className="text-xl">💔</span>
                <h3 className="font-pixel text-xs sm:text-sm text-pink-950 font-bold">
                  BREAK BONY'S DUCK HEART
                </h3>
              </div>
              <button
                onClick={() => setShowHeartbreakModal(false)}
                className="text-pink-800 hover:text-pink-950 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-pink-800 leading-relaxed font-rounded">
              To obtain the <strong>Broken Heart</strong> item, type in the secret phrase that will crush silly bony's heart:
            </p>

            {/* Hint Box with Letter Revealer */}
            <div className="bg-white p-3 rounded-lg border-2 border-pink-300 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-pixel text-[10px] text-pink-700">SECRET PHRASE HINT:</span>
                <button
                  type="button"
                  onClick={handleRevealHintLetter}
                  disabled={hintCooldown > 0}
                  className={`px-2 py-1 rounded text-[10px] font-pixel border flex items-center gap-1 ${
                    hintCooldown > 0
                      ? 'bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed'
                      : 'bg-pink-200 hover:bg-pink-300 text-pink-950 border-pink-800 cursor-pointer'
                  }`}
                >
                  <HelpCircle className="w-3 h-3" />
                  <span>{hintCooldown > 0 ? `Wait (${hintCooldown}s)` : 'Reveal Letter'}</span>
                </button>
              </div>

              {/* Visual Letter Blanks */}
              <div className="font-mono text-center tracking-widest text-sm sm:text-base font-bold text-pink-950 bg-pink-50 py-2 rounded border border-pink-200">
                {SECRET_PHRASE.split('').map((char, index) => {
                  if (char === ' ') return '   ';
                  if (revealedHintIndices.includes(index)) return char;
                  return '_ ';
                }).join('')}
              </div>
            </div>

            {/* Input Form */}
            <form onSubmit={handleHeartbreakSubmit} className="space-y-3">
              <div>
                <label className="font-pixel text-[10px] text-pink-900 block mb-1">
                  TYPE THE PHRASE (e.g. "I dont love you"):
                </label>
                <input
                  type="text"
                  autoFocus
                  value={heartbreakInput}
                  onChange={e => {
                    setHeartbreakInput(e.target.value);
                    setHeartbreakError(null);
                  }}
                  placeholder="Type secret phrase..."
                  className="w-full bg-white border-2 border-pink-900 rounded p-2.5 text-xs sm:text-sm font-rounded text-pink-950 focus:outline-none focus:ring-2 focus:ring-pink-400"
                />
              </div>

              {heartbreakError && (
                <p className="text-xs text-rose-700 font-medium">
                  {heartbreakError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowHeartbreakModal(false)}
                  className="px-3 py-1.5 bg-pink-200 hover:bg-pink-300 text-pink-900 font-pixel text-xs rounded border border-pink-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-pixel text-xs rounded border-2 border-pink-950 pixel-button"
                >
                  Break Heart 💔
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
