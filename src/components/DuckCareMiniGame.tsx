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
  ZoomIn,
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
  duckHot: `${RAW_URL}duck_hot.png`,
  duckCold: `${RAW_URL}duck_cold.png`,

  // Tool / Feed Items to give to duck
  kitchenKnife: `${RAW_URL}kitchen_knife.png`,
  lighter: `${RAW_URL}lighter.png`,
  iceCube: `${RAW_URL}ice_cube.png`,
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
  hotOgg: `${RAW_URL}hot.ogg`,
  coldOgg: `${RAW_URL}cold.ogg`,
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
    hint: 'Break bony\'s heart with what Tea says every time we have to go to sleep...',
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
  type ActiveTool = 'hand' | 'knife' | 'lighter' | 'iceCube' | 'mango' | 'noodle' | 'feetPic' | 'boba';
  const [activeTool, setActiveTool] = useState<ActiveTool>('hand');

  // Duck display state
  const [duckImage, setDuckImage] = useState<string>(ASSETS.duckDefault);
  const [speechBubble, setSpeechBubble] = useState<string | null>('Hello Tea!\nTap me or use items! 🦆');
  const [duckMood, setDuckMood] = useState<'idle' | 'happy' | 'hurt' | 'eating' | 'flustered' | 'dead'>('idle');

  // Currently inspected item in lightbox
  const [viewingItem, setViewingItem] = useState<QuestItemConfig | null>(null);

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
      ASSETS.hotOgg,
      ASSETS.coldOgg,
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
  const SECRET_PHRASE = 'I gotta go bony';
  const handleHeartbreakSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanInput = heartbreakInput.trim().toLowerCase().replace(/['"]/g, '').replace(/\s+/g, ' ');
    const cleanTarget = SECRET_PHRASE.toLowerCase().replace(/['"]/g, '');

    if (cleanInput === cleanTarget || cleanInput === 'i gotta bony') {
      // Heartbreak success!
      setShowHeartbreakModal(false);
      setHeartbreakInput('');
      setHeartbreakError(null);

      playSound(ASSETS.quackOgg, 1.0);
      setTemporaryDuckState(ASSETS.duckBrokenHeart, 'Nooo, bedtime already?!\nMy heart is shattered... 💔😭', 3000, 'hurt');
      spawnFloatingFx('💔 HEART BROKEN! 💔', 50, 40);

      // Drop broken heart item in room if not yet collected
      if (!collectedItems.brokenHeart) {
        dropItemInRoom('brokenHeart');
      }
    } else {
      sounds.playBlip(300);
      setHeartbreakError('That\'s not it! Hint: Think of what Tea always says to bony when it\'s time to go to sleep...');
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
        setSpeechBubble('My head!!\nTea actually did it! 🪓💀');
        setDuckMood('dead');
        playSound(ASSETS.knifeOgg, 1.0);

        if (!collectedItems.duckHead) {
          dropItemInRoom('duckHead');
        }
      } else {
        setTemporaryDuckState(
          ASSETS.duckDefault,
          `Ouch! Wait Tea,\nplease don't cut my head off! 😱 (${nextSlices}/4)`,
          1000,
          'hurt'
        );
      }
      return;
    }

    // 2b. LIGHTER ACTION
    if (activeTool === 'lighter') {
      playSound(ASSETS.hotOgg, 1.0);
      spawnFloatingFx('TOO HOT! 🔥🥵', mousePos.x, mousePos.y);
      setTemporaryDuckState(
        ASSETS.duckHot,
        "AAAHHH! IT'S SO HOT!!\nBony is roasting! 🔥🥵",
        2500,
        'hurt'
      );
      return;
    }

    // 2c. ICE CUBE ACTION
    if (activeTool === 'iceCube') {
      playSound(ASSETS.coldOgg, 1.0);
      spawnFloatingFx('BRRRR! ❄️🥶', mousePos.x, mousePos.y);
      setTemporaryDuckState(
        ASSETS.duckCold,
        'BRRRR! SO COLD!!\nBony is turning into an ice pop! ❄️🥶',
        2500,
        'hurt'
      );
      return;
    }

    // 3. MANGO ACTION
    if (activeTool === 'mango') {
      playSound(ASSETS.eatOgg, 0.9);
      const nextFeeds = feedCount + 1;
      setFeedCount(nextFeeds);
      spawnFloatingFx('NOM NOM! 🥭', mousePos.x, mousePos.y);

      if (nextFeeds >= 3 && !collectedItems.poop) {
        setTemporaryDuckState(ASSETS.duckEating, 'Yum mangoes! Wait...\nmy tummy rumbles!! 💨', 2000, 'eating');
        setTimeout(() => {
          playSound(ASSETS.fartOgg, 1.0);
          setSpeechBubble('*POOOOT!* 💨\nExcuse me! 😳');
          dropItemInRoom('poop');
          spawnFloatingFx('💨 POOP DROPPED! 💩', 50, 75);
        }, 1200);
      } else {
        setTemporaryDuckState(ASSETS.duckEating, 'MMMM delicious sweet mango!\nMore please! 🥭😋', 1500, 'eating');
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
        setTemporaryDuckState(ASSETS.duckNoodle, 'Too much hot noodles!!\nTummy overloaded! 💨', 2000, 'eating');
        setTimeout(() => {
          playSound(ASSETS.fartOgg, 1.0);
          setSpeechBubble('*POOOOT!* 💨\nA gift for you! 💩', 1500);
          dropItemInRoom('poop');
          spawnFloatingFx('💨 POOP DROPPED! 💩', 50, 75);
        }, 1200);
      } else {
        setTemporaryDuckState(ASSETS.duckNoodle, 'Slurping spicy noodles\nwith Tea! 🍜🤤', 1500, 'eating');
      }
      return;
    }

    // 4. FEET PIC ACTION
    if (activeTool === 'feetPic') {
      playSound(ASSETS.pervOgg, 1.0);
      spawnFloatingFx('HEHEHE! 💖📸', mousePos.x, mousePos.y);
      setTemporaryDuckState(
        ASSETS.duckHentai,
        'HEHEHE... WOW TEA!\nThat\'s the good stuff! Take this photo! 😏💖',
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
        'Brown sugar boba tea!\nSo sweet just like Tea! 🧋💚',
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
        setSpeechBubble('Head magically reattached!\nPhew! 🦆✨');
        return;
      }

      // Petting / Head rub
      playSound(ASSETS.quackOgg, 0.8);
      const nextProgress = Math.min(100, petProgress + 25);
      setPetProgress(nextProgress);
      spawnFloatingFx(`❤️ Petting... (${nextProgress}%)`, mousePos.x, mousePos.y);

      setDuckImage(ASSETS.duckHeadPat);
      setSpeechBubble('Pat pat pat!\nSo warm and cozy! 🥰');
      setDuckMood('happy');

      if (nextProgress >= 100 && !collectedItems.key) {
        setTimeout(() => {
          playSound(ASSETS.quackOgg, 1.0);
          setSpeechBubble('You petted me so nicely!\nHere is the Golden Key! 🗝️✨');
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

  // Word breakdown for secret phrase blanks
  const SECRET_WORDS = [
    { word: 'I', startIndex: 0 },
    { word: 'gotta', startIndex: 2 },
    { word: 'go', startIndex: 8 },
    { word: 'bony', startIndex: 11 },
  ];

  return (
    <div className="w-full max-w-5xl mx-auto space-y-4">
      {/* Mini-game Header & Progress Bar */}
      <div className="bg-pink-100 border-3 border-pink-900 rounded-xl p-4 pixel-shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-2">
            <span className="text-2xl">🦆🎮</span>
            <h3 className="font-pixel text-sm sm:text-base text-pink-950 font-bold tracking-tight">
              DUCKY SIMULATOR
            </h3>
            {isAllCollected ? (
              <span className="bg-emerald-500 text-white font-pixel text-[10px] px-2.5 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                <Unlock className="w-3.5 h-3.5" /> QUEST COMPLETE
              </span>
            ) : (
              <span className="bg-amber-600 text-white font-pixel text-[10px] px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <Lock className="w-3.5 h-3.5" /> QUEST ACTIVE ({collectedCount}/5)
              </span>
            )}
          </div>
          <p className="text-xs text-pink-800 font-rounded mt-0.5">
            Interact with silly bony using tools, treats, lighter & ice cubes to find all 5 items and unlock the Golden Key! 🗝️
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
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-pixel text-xs rounded border-2 border-emerald-950 pixel-button flex items-center gap-1.5 animate-bounce shadow-md cursor-pointer"
            >
              <Unlock className="w-4 h-4" />
              <span>Read Love Letter 💌</span>
            </button>
          )}

          <button
            onClick={handleResetGame}
            title="Reset Mini Game & Quest"
            className="px-3 py-1.5 bg-pink-200 hover:bg-pink-300 text-pink-900 font-pixel text-[11px] rounded border border-pink-900 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Game</span>
          </button>
        </div>
      </div>

      {/* Quest Inventory Bar: 5 Collectable Items (3x larger icons) */}
      <div className="bg-pink-50 border-3 border-pink-900 rounded-xl p-4 pixel-shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <span className="font-pixel text-xs text-pink-950 font-bold flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-pink-600" />
            SECRET QUEST INVENTORY ({collectedCount}/5)
          </span>
          <span className="text-[11px] text-pink-700 font-pixel">
            {isAllCollected ? '✨ Golden Key Obtained! Love Letter Unlocked! ✨' : 'Click dropped items in room to collect!'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {QUEST_ITEMS.map((item, index) => {
            const isObtained = collectedItems[item.id];
            return (
              <div
                key={item.id}
                onClick={() => {
                  if (isObtained) {
                    sounds.playBlip(700);
                    setViewingItem(item);
                  }
                }}
                className={`p-3 rounded-xl border-3 text-center transition-all relative group flex flex-col items-center justify-between min-h-[155px] sm:min-h-[170px] ${
                  isObtained
                    ? 'bg-amber-100 border-amber-600 pixel-shadow-sm hover:border-amber-800 hover:scale-105 active:scale-95 cursor-pointer hover:bg-amber-50'
                    : 'bg-pink-200/50 border-pink-300 border-dashed opacity-75 cursor-default'
                }`}
                title={isObtained ? `${item.title} - Click to view large!` : `${item.title} - ${item.hint}`}
              >
                {/* Status Indicator */}
                <div className="absolute top-1.5 right-1.5">
                  {isObtained ? (
                    <span className="w-5 h-5 bg-emerald-500 rounded-full text-white text-[11px] flex items-center justify-center font-bold shadow">
                      ✓
                    </span>
                  ) : (
                    <span className="text-[11px] text-pink-600 font-pixel font-bold">
                      #{index + 1}
                    </span>
                  )}
                </div>

                {/* Item Icon (3x larger) */}
                <div className="w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center my-1 relative">
                  <img
                    src={item.image}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className={`max-w-full max-h-full object-contain transition-transform ${
                      isObtained ? 'filter drop-shadow-md group-hover:scale-115' : 'filter grayscale contrast-50 opacity-40'
                    }`}
                  />
                  {isObtained && (
                    <div className="absolute bottom-0 right-0 bg-pink-900/80 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity shadow">
                      <ZoomIn className="w-3 h-3" />
                    </div>
                  )}
                </div>

                {/* Title and View Hint */}
                <div className="w-full px-1">
                  <span className="font-pixel text-[10px] sm:text-[11px] text-pink-950 font-bold truncate block">
                    {isObtained ? item.shortName : '???'}
                  </span>
                  {isObtained ? (
                    <span className="text-[9px] text-amber-800 font-pixel font-semibold flex items-center justify-center gap-0.5 mt-0.5">
                      <ZoomIn className="w-2.5 h-2.5" /> View Large
                    </span>
                  ) : (
                    <span className="text-[9px] text-pink-500 font-pixel block mt-0.5">
                      Locked
                    </span>
                  )}
                </div>

                {/* Tooltip on hover */}
                <div className="absolute -top-14 left-1/2 -translate-x-1/2 bg-pink-950 text-pink-100 font-pixel text-[10px] px-2.5 py-1.5 rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-30 max-w-[220px] text-wrap">
                  {isObtained ? `Collected! Click to view large!` : item.hint}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Mini-Game Window & Side Item Shelves */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
        {/* Left Item Shelf: Tools & Physical Items (3x larger images) */}
        <div className="md:col-span-3 bg-pink-100 border-3 border-pink-900 rounded-xl p-3 pixel-shadow flex flex-col justify-between space-y-3">
          <div>
            <span className="font-pixel text-xs text-pink-950 block font-bold mb-2.5 pb-1 border-b-2 border-pink-300">
              🛠️ TOOLS & ELEMENTS
            </span>

            <div className="space-y-2.5">
              {/* Pet / Hand Tool */}
              <button
                onClick={() => {
                  sounds.playBlip(550);
                  setActiveTool('hand');
                }}
                className={`w-full p-2 rounded-xl border-3 text-left flex items-center gap-3 transition-all cursor-pointer ${
                  activeTool === 'hand'
                    ? 'bg-amber-200 border-amber-800 pixel-shadow-sm font-bold scale-[1.02]'
                    : 'bg-white hover:bg-pink-50 border-pink-300'
                }`}
              >
                <div className="w-16 h-16 bg-amber-100 rounded-lg border-2 border-amber-400 flex items-center justify-center text-3xl shrink-0">
                  ✋
                </div>
                <div>
                  <span className="font-pixel text-xs text-pink-950 block font-bold">Pet Bony's Head</span>
                  <span className="text-[10px] text-pink-700 block">Rub for key! ({petProgress}%)</span>
                </div>
              </button>

              {/* Kitchen Knife (3x larger image) */}
              <button
                onClick={() => {
                  sounds.playBlip(600);
                  setActiveTool('knife');
                }}
                className={`w-full p-2 rounded-xl border-3 text-left flex items-center gap-3 transition-all cursor-pointer ${
                  activeTool === 'knife'
                    ? 'bg-rose-200 border-rose-900 pixel-shadow-sm font-bold scale-[1.02]'
                    : 'bg-white hover:bg-pink-50 border-pink-300'
                }`}
              >
                <div className="w-16 h-16 bg-rose-50 rounded-lg border-2 border-rose-300 flex items-center justify-center shrink-0 p-1">
                  <img
                    src={ASSETS.kitchenKnife}
                    alt="Kitchen Knife"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain filter drop-shadow"
                  />
                </div>
                <div>
                  <span className="font-pixel text-xs text-pink-950 block font-bold">Kitchen Knife</span>
                  <span className="text-[10px] text-rose-800 block">Slice head! ({sliceCount}/4)</span>
                </div>
              </button>

              {/* Lighter (New Item!) */}
              <button
                onClick={() => {
                  sounds.playBlip(600);
                  setActiveTool('lighter');
                }}
                className={`w-full p-2 rounded-xl border-3 text-left flex items-center gap-3 transition-all cursor-pointer ${
                  activeTool === 'lighter'
                    ? 'bg-orange-200 border-orange-800 pixel-shadow-sm font-bold scale-[1.02]'
                    : 'bg-white hover:bg-pink-50 border-pink-300'
                }`}
              >
                <div className="w-16 h-16 bg-orange-50 rounded-lg border-2 border-orange-300 flex items-center justify-center shrink-0 p-1">
                  <img
                    src={ASSETS.lighter}
                    alt="Lighter"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain filter drop-shadow"
                  />
                </div>
                <div>
                  <span className="font-pixel text-xs text-pink-950 block font-bold">Lighter 🔥</span>
                  <span className="text-[10px] text-orange-900 block">Heat bony up!</span>
                </div>
              </button>

              {/* Ice Cube (New Item!) */}
              <button
                onClick={() => {
                  sounds.playBlip(600);
                  setActiveTool('iceCube');
                }}
                className={`w-full p-2 rounded-xl border-3 text-left flex items-center gap-3 transition-all cursor-pointer ${
                  activeTool === 'iceCube'
                    ? 'bg-sky-200 border-sky-800 pixel-shadow-sm font-bold scale-[1.02]'
                    : 'bg-white hover:bg-pink-50 border-pink-300'
                }`}
              >
                <div className="w-16 h-16 bg-sky-50 rounded-lg border-2 border-sky-300 flex items-center justify-center shrink-0 p-1">
                  <img
                    src={ASSETS.iceCube}
                    alt="Ice Cube"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain filter drop-shadow"
                  />
                </div>
                <div>
                  <span className="font-pixel text-xs text-pink-950 block font-bold">Ice Cube ❄️</span>
                  <span className="text-[10px] text-sky-900 block">Freeze bony cold!</span>
                </div>
              </button>

              {/* Break Heart Secret Phrase Prompt */}
              <button
                onClick={() => {
                  sounds.playBlip(500);
                  setShowHeartbreakModal(true);
                }}
                className="w-full p-2 rounded-xl border-3 border-pink-400 bg-white hover:bg-pink-50 text-left flex items-center gap-3 transition-all cursor-pointer group"
              >
                <div className="w-16 h-16 bg-rose-50 rounded-lg border-2 border-pink-300 flex items-center justify-center text-3xl shrink-0 group-hover:scale-110 transition-transform">
                  💔
                </div>
                <div>
                  <span className="font-pixel text-xs text-pink-950 block font-bold">Break Heart 💔</span>
                  <span className="text-[10px] text-pink-700 block">Solve secret phrase...</span>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Center Room: Duck Sanctuary Screen */}
        <div
          ref={roomRef}
          onMouseMove={handleMouseMoveRoom}
          onMouseEnter={() => setIsHoveringRoom(true)}
          onMouseLeave={() => setIsHoveringRoom(false)}
          className="md:col-span-6 bg-gradient-to-b from-pink-200 via-pink-100 to-rose-200 border-4 border-pink-900 rounded-xl pixel-shadow-lg relative overflow-hidden min-h-[380px] sm:min-h-[440px] flex flex-col items-center justify-between p-4 select-none cursor-crosshair"
        >
          {/* Room Background Decor */}
          <div className="absolute inset-0 opacity-15 pointer-events-none bg-[radial-gradient(#ec4899_1px,transparent_1px)] [background-size:16px_16px]" />
          <div className="absolute bottom-0 left-0 right-0 h-24 bg-rose-300/40 border-t-2 border-dashed border-pink-400 pointer-events-none" />

          {/* Floating Action Notifications */}
          {recentActionFx.map(fx => (
            <div
              key={fx.id}
              style={{ left: `${fx.x}%`, top: `${fx.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 bg-white/95 text-pink-950 border-2 border-pink-900 font-pixel text-xs px-3 py-1.5 rounded-full shadow-lg z-40 pointer-events-none animate-out fade-out slide-out-to-top-4 duration-1000 whitespace-nowrap"
            >
              {fx.text}
            </div>
          ))}

          {/* Current Active Tool Status Pill */}
          <div className="z-20 bg-white/90 border-2 border-pink-900 px-3.5 py-1.5 rounded-full font-pixel text-[11px] text-pink-950 pixel-shadow-xs flex items-center gap-1.5">
            <span>In Hand:</span>
            <span className="font-bold text-rose-700 uppercase">
              {activeTool === 'knife' && '🔪 Kitchen Knife (Click Duck)'}
              {activeTool === 'lighter' && '🔥 Lighter (Heat Duck Up)'}
              {activeTool === 'iceCube' && '❄️ Ice Cube (Freeze Duck)'}
              {activeTool === 'mango' && '🥭 Sweet Mango (Click Duck)'}
              {activeTool === 'noodle' && '🍜 Instant Noodles (Click Duck)'}
              {activeTool === 'feetPic' && '📸 Feet Picture (Click Duck)'}
              {activeTool === 'boba' && '🧋 Boba Drink (Click Duck)'}
              {activeTool === 'hand' && '✋ Pet Mode (Rub / Click Head)'}
            </span>
          </div>

          {/* Duck Character & Speech Bubble */}
          <div className="relative my-auto flex flex-col items-center z-10">
            {/* Speech Bubble (Multi-line auto-wrapping, fits all text without overflowing) */}
            {speechBubble && (
              <div className="mb-3 bg-white text-pink-950 font-pixel text-xs sm:text-sm px-4 py-2.5 rounded-2xl border-2 border-pink-900 shadow-md text-center relative z-20 max-w-[280px] sm:max-w-[360px] md:max-w-[420px] leading-relaxed break-words whitespace-pre-line animate-bounce">
                <span>{speechBubble}</span>
                <div className="w-3 h-3 bg-white border-b-2 border-r-2 border-pink-900 rotate-45 absolute -bottom-1.5 left-1/2 -translate-x-1/2" />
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
                className="w-48 sm:w-60 h-auto object-contain pointer-events-none filter drop-shadow-lg"
              />

              {/* Headless reminder */}
              {duckMood === 'dead' && (
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-red-950 text-white font-pixel text-[10px] px-2.5 py-1 rounded border border-red-500 whitespace-nowrap">
                  Click with Hand ✋ to Revive!
                </div>
              )}
            </div>
          </div>

          {/* Dropped Collectable Items on Floor (3x larger: w-28 to w-36) */}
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
                  <div className="absolute -inset-4 bg-yellow-300/60 rounded-full blur-sm animate-ping" />
                  <img
                    src={itemConfig.image}
                    alt={itemConfig.title}
                    referrerPolicy="no-referrer"
                    className="w-24 h-24 sm:w-32 sm:h-32 object-contain filter drop-shadow-xl group-hover:scale-125 transition-transform"
                  />
                  <div className="bg-amber-950 text-yellow-300 font-pixel text-[10px] px-2 py-0.5 rounded border border-yellow-400 absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap shadow-lg">
                    TAP TO COLLECT! ✨
                  </div>
                </div>
              </div>
            );
          })}

          {/* Floating Knife / Item following cursor on hover (3x larger: w-20 to w-24) */}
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
                  className="w-20 h-20 sm:w-24 sm:h-24 object-contain rotate-45 filter drop-shadow-xl"
                />
              )}
              {activeTool === 'lighter' && (
                <img
                  src={ASSETS.lighter}
                  alt="Lighter Cursor"
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 sm:w-24 sm:h-24 object-contain filter drop-shadow-xl animate-pulse"
                />
              )}
              {activeTool === 'iceCube' && (
                <img
                  src={ASSETS.iceCube}
                  alt="Ice Cube Cursor"
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 sm:w-24 sm:h-24 object-contain filter drop-shadow-xl"
                />
              )}
              {activeTool === 'mango' && (
                <img
                  src={ASSETS.mangoItem}
                  alt="Mango Cursor"
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 sm:w-24 sm:h-24 object-contain filter drop-shadow-xl animate-pulse"
                />
              )}
              {activeTool === 'noodle' && (
                <img
                  src={ASSETS.noodleItem}
                  alt="Noodle Cursor"
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 sm:w-24 sm:h-24 object-contain filter drop-shadow-xl"
                />
              )}
              {activeTool === 'feetPic' && (
                <img
                  src={ASSETS.feetPic}
                  alt="Feet Pic Cursor"
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 sm:w-24 sm:h-24 object-contain filter drop-shadow-xl rotate-12"
                />
              )}
              {activeTool === 'boba' && (
                <img
                  src={ASSETS.bobaItem}
                  alt="Boba Cursor"
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 sm:w-24 sm:h-24 object-contain filter drop-shadow-xl"
                />
              )}
            </div>
          )}

          {/* Bottom Room Hint */}
          <div className="z-10 text-[11px] text-pink-900/80 font-pixel text-center">
            {duckMood === 'dead'
              ? '💀 Headless Bony! Click him with ✋ Hand to restore his head!'
              : '🌟 Select an item from shelves, then tap the duck to trigger drops!'}
          </div>
        </div>

        {/* Right Item Shelf: Food & Offerings (3x larger images) */}
        <div className="md:col-span-3 bg-pink-100 border-3 border-pink-900 rounded-xl p-3 pixel-shadow flex flex-col justify-between space-y-3">
          <div>
            <span className="font-pixel text-xs text-pink-950 block font-bold mb-2.5 pb-1 border-b-2 border-pink-300">
              🍱 FOOD & OFFERINGS
            </span>

            <div className="space-y-2.5">
              {/* Mango Item (3x larger) */}
              <button
                onClick={() => {
                  sounds.playBlip(600);
                  setActiveTool('mango');
                }}
                className={`w-full p-2 rounded-xl border-3 text-left flex items-center gap-3 transition-all cursor-pointer ${
                  activeTool === 'mango'
                    ? 'bg-amber-200 border-amber-800 pixel-shadow-sm font-bold scale-[1.02]'
                    : 'bg-white hover:bg-pink-50 border-pink-300'
                }`}
              >
                <div className="w-16 h-16 bg-amber-50 rounded-lg border-2 border-amber-300 flex items-center justify-center shrink-0 p-1">
                  <img
                    src={ASSETS.mangoItem}
                    alt="Mango"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain filter drop-shadow"
                  />
                </div>
                <div>
                  <span className="font-pixel text-xs text-pink-950 block font-bold">Sweet Mango 🥭</span>
                  <span className="text-[10px] text-pink-700 block">Feed bony tasty fruit!</span>
                </div>
              </button>

              {/* Instant Noodles Item (3x larger) */}
              <button
                onClick={() => {
                  sounds.playBlip(600);
                  setActiveTool('noodle');
                }}
                className={`w-full p-2 rounded-xl border-3 text-left flex items-center gap-3 transition-all cursor-pointer ${
                  activeTool === 'noodle'
                    ? 'bg-amber-200 border-amber-800 pixel-shadow-sm font-bold scale-[1.02]'
                    : 'bg-white hover:bg-pink-50 border-pink-300'
                }`}
              >
                <div className="w-16 h-16 bg-amber-50 rounded-lg border-2 border-amber-300 flex items-center justify-center shrink-0 p-1">
                  <img
                    src={ASSETS.noodleItem}
                    alt="Instant Cup Noodles"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain filter drop-shadow"
                  />
                </div>
                <div>
                  <span className="font-pixel text-xs text-pink-950 block font-bold">Cup Noodles 🍜</span>
                  <span className="text-[10px] text-pink-700 block">Feed 3x for poop item!</span>
                </div>
              </button>

              {/* Feet Picture Item (3x larger) */}
              <button
                onClick={() => {
                  sounds.playBlip(650);
                  setActiveTool('feetPic');
                }}
                className={`w-full p-2 rounded-xl border-3 text-left flex items-center gap-3 transition-all cursor-pointer ${
                  activeTool === 'feetPic'
                    ? 'bg-rose-200 border-rose-900 pixel-shadow-sm font-bold scale-[1.02]'
                    : 'bg-white hover:bg-pink-50 border-pink-300'
                }`}
              >
                <div className="w-16 h-16 bg-rose-50 rounded-lg border-2 border-rose-300 flex items-center justify-center shrink-0 p-1">
                  <img
                    src={ASSETS.feetPic}
                    alt="Feet Pic"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain filter drop-shadow"
                  />
                </div>
                <div>
                  <span className="font-pixel text-xs text-pink-950 block font-bold">Feet Picture 📸</span>
                  <span className="text-[10px] text-rose-800 block">Trade for sexy duck pic!</span>
                </div>
              </button>

              {/* Boba Drink (3x larger) */}
              <button
                onClick={() => {
                  sounds.playBlip(650);
                  setActiveTool('boba');
                }}
                className={`w-full p-2 rounded-xl border-3 text-left flex items-center gap-3 transition-all cursor-pointer ${
                  activeTool === 'boba'
                    ? 'bg-amber-200 border-amber-800 pixel-shadow-sm font-bold scale-[1.02]'
                    : 'bg-white hover:bg-pink-50 border-pink-300'
                }`}
              >
                <div className="w-16 h-16 bg-amber-50 rounded-lg border-2 border-amber-300 flex items-center justify-center shrink-0 p-1">
                  <img
                    src={ASSETS.bobaItem}
                    alt="Boba Tea"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain filter drop-shadow"
                  />
                </div>
                <div>
                  <span className="font-pixel text-xs text-pink-950 block font-bold">Boba Drink 🧋</span>
                  <span className="text-[10px] text-pink-700 block">Sweet refreshment!</span>
                </div>
              </button>
            </div>
          </div>

          {/* Quick Pet Progress Display */}
          <div className="bg-pink-50 p-2.5 rounded-xl border-2 border-pink-300">
            <div className="flex items-center justify-between text-[11px] font-pixel text-pink-900 mb-1">
              <span>PETTING LOVE:</span>
              <span className="font-bold">{petProgress}%</span>
            </div>
            <div className="w-full bg-pink-200 h-2.5 rounded-full overflow-hidden border border-pink-400">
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
          <div className="bg-pink-50 border-4 border-pink-900 rounded-2xl max-w-lg w-full p-6 pixel-shadow-lg space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b-2 border-pink-300 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">💔</span>
                <h3 className="font-pixel text-sm sm:text-base text-pink-950 font-bold">
                  BREAK BONY'S DUCK HEART
                </h3>
              </div>
              <button
                onClick={() => setShowHeartbreakModal(false)}
                className="text-pink-800 hover:text-pink-950 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-pink-800 leading-relaxed font-rounded">
              To obtain the <strong>Broken Heart</strong> quest item, guess and enter the secret forbidden phrase that will break silly bony's heart!
            </p>

            {/* Hint Box with Letter Revealer & Word-by-Word Letter Blanks */}
            <div className="bg-white p-4 rounded-xl border-2 border-pink-300 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-pixel text-[11px] text-pink-700 font-bold">
                  LETTER BLANKS ({SECRET_PHRASE.replace(/ /g, '').length} LETTERS):
                </span>
                <button
                  type="button"
                  onClick={handleRevealHintLetter}
                  disabled={hintCooldown > 0}
                  className={`px-2.5 py-1 rounded text-[10px] font-pixel border flex items-center gap-1.5 ${
                    hintCooldown > 0
                      ? 'bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed'
                      : 'bg-pink-200 hover:bg-pink-300 text-pink-950 border-pink-800 cursor-pointer'
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{hintCooldown > 0 ? `Hint in ${hintCooldown}s` : 'Reveal A Letter'}</span>
                </button>
              </div>

              {/* Visual Letter Blanks formatted as words with spacing: _   _ _ _ _   _ _ _ _   _ _ _ */}
              <div className="flex flex-wrap items-center justify-center gap-x-6 sm:gap-x-8 gap-y-3 bg-pink-50/90 p-4 rounded-xl border-2 border-pink-200">
                {SECRET_WORDS.map((w, wIdx) => (
                  <div key={wIdx} className="flex items-center gap-1.5 sm:gap-2">
                    {w.word.split('').map((char, cIdx) => {
                      const globalIdx = w.startIndex + cIdx;
                      const isRevealed = revealedHintIndices.includes(globalIdx);
                      return (
                        <div
                          key={cIdx}
                          className="w-7 h-9 sm:w-9 sm:h-11 bg-white border-2 border-pink-900 rounded-md flex items-center justify-center font-mono font-bold text-sm sm:text-base text-pink-950 pixel-shadow-xs"
                        >
                          {isRevealed ? char.toUpperCase() : '_'}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Clue Box (NO answer spoiler!) */}
            <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-3 text-left">
              <div className="flex items-center gap-1.5 text-amber-950 font-pixel text-[11px] font-bold mb-1">
                <span>💡 SECRET PHRASE CLUE:</span>
              </div>
              <p className="text-xs text-amber-900 leading-relaxed font-rounded">
                What is the 4-word phrase that crushes bony's heart almost every day before we say goodbye?
              </p>
            </div>

            {/* Input Form */}
            <form onSubmit={handleHeartbreakSubmit} className="space-y-3">
              <div>
                <label className="font-pixel text-[11px] text-pink-900 block mb-1 font-bold">
                  GUESS & ENTER THE 4-WORD SECRET PHRASE:
                </label>
                <input
                  type="text"
                  autoFocus
                  value={heartbreakInput}
                  onChange={e => {
                    setHeartbreakInput(e.target.value);
                    setHeartbreakError(null);
                  }}
                  placeholder="Guess the heartbreaking phrase..."
                  className="w-full bg-white border-2 border-pink-900 rounded-lg p-2.5 text-xs sm:text-sm font-rounded text-pink-950 focus:outline-none focus:ring-2 focus:ring-pink-400"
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
                  className="px-3.5 py-1.5 bg-pink-200 hover:bg-pink-300 text-pink-900 font-pixel text-xs rounded border border-pink-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-pixel text-xs rounded border-2 border-pink-950 pixel-button cursor-pointer"
                >
                  Break Heart 💔
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Item Inspection Lightbox Modal (Click collected item to view 3x larger) */}
      {viewingItem && (
        <div
          onClick={() => setViewingItem(null)}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-pink-50 border-4 border-pink-950 rounded-2xl pixel-shadow-lg max-w-sm sm:max-w-md w-full p-6 relative text-center animate-in zoom-in-95"
          >
            <button
              onClick={() => setViewingItem(null)}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-pink-200 hover:bg-pink-300 border-2 border-pink-900 text-pink-950 flex items-center justify-center text-sm font-bold cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="inline-flex items-center gap-1.5 bg-amber-200 border-2 border-amber-800 text-amber-950 font-pixel text-[11px] px-3.5 py-1 rounded-full mb-3 shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-amber-700" />
              <span>QUEST ITEM COLLECTED</span>
            </div>

            <h3 className="font-pixel text-base sm:text-lg text-pink-950 font-bold mb-3">
              {viewingItem.title}
            </h3>

            {/* Enlarged Item Showcase Image */}
            <div className="w-52 h-52 sm:w-64 sm:h-64 mx-auto bg-white/90 rounded-2xl border-3 border-pink-300 p-4 flex items-center justify-center pixel-shadow mb-4">
              <img
                src={viewingItem.image}
                alt={viewingItem.title}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-full object-contain filter drop-shadow-xl hover:scale-110 transition-transform duration-300"
              />
            </div>

            <p className="text-xs sm:text-sm text-pink-900 font-rounded bg-pink-100/80 border-2 border-pink-200 rounded-xl p-3 mb-5 leading-relaxed">
              {viewingItem.description}
            </p>

            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => setViewingItem(null)}
                className="px-6 py-2 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-xs rounded-xl border-2 border-pink-950 pixel-button cursor-pointer"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
