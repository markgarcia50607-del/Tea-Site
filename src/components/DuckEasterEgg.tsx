import React, { useState, useEffect, useRef } from 'react';

// Duck Easter Egg Assets
const DUCK_DEFAULT_IMG = 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/duck_hands_down.png';

export interface DuckAction {
  id: string;
  name: string;
  image: string;
  audioUrl: string;
  bubbleText: string;
  badgeEmoji: string;
}

export const DUCK_ACTIONS: DuckAction[] = [
  {
    id: 'quack',
    name: 'Hands Up & Quack',
    image: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/duck_hand_up.png',
    audioUrl: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/quack.ogg',
    bubbleText: 'QUACK! 🦆',
    badgeEmoji: '✨',
  },
  {
    id: 'kiss',
    name: 'Sending A Kiss',
    image: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/duck_kiss.png',
    audioUrl: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/kiss.ogg',
    bubbleText: 'MWAH! 💋',
    badgeEmoji: '💖',
  },
  {
    id: 'slurp',
    name: 'Slurping Drink',
    image: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/duck_slurp.png',
    audioUrl: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/slurp.ogg',
    bubbleText: 'SLURP! 🧋',
    badgeEmoji: '😋',
  },
  {
    id: 'perv',
    name: 'Mischievous Laugh',
    image: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/duck_hentai.png',
    audioUrl: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/perv.ogg',
    bubbleText: 'HEHEHE... 😏',
    badgeEmoji: '😏',
  },
  {
    id: 'eat',
    name: 'Eating Food',
    image: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/duck_eating.png',
    audioUrl: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/eat.ogg',
    bubbleText: 'NOM NOM! 🌽',
    badgeEmoji: '😋',
  },
  {
    id: 'drink',
    name: 'Drinking',
    image: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/duck_drinking.png',
    audioUrl: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/drink.ogg',
    bubbleText: 'GLUG GLUG! 🥤',
    badgeEmoji: '🥤',
  },
  {
    id: 'spit',
    name: 'Spitting',
    image: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/duck_spit.png',
    audioUrl: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/spit.ogg',
    bubbleText: 'PTOOEY! 💦',
    badgeEmoji: '💦',
  },
  {
    id: 'noodle',
    name: 'Eating Cup Noodles',
    image: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/duck_noodle.png',
    audioUrl: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/eat.ogg',
    bubbleText: 'SLURP NOODLES! 🍜',
    badgeEmoji: '🍜',
  },
  {
    id: 'cold',
    name: 'Cold & Shivering',
    image: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/duck_cold.png',
    audioUrl: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/cold.ogg',
    bubbleText: 'BRRRR! 🥶',
    badgeEmoji: '❄️',
  },
  {
    id: 'hot',
    name: 'Too Hot',
    image: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/duck_hot.png',
    audioUrl: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/hot.ogg',
    bubbleText: 'TOO HOT! 🥵',
    badgeEmoji: '🔥',
  },
];

interface DuckEasterEggProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
}

export const DuckEasterEgg: React.FC<DuckEasterEggProps> = ({
  className = '',
  size = 'md',
  showSubtitle = true,
}) => {
  const [currentImage, setCurrentImage] = useState<string>(DUCK_DEFAULT_IMG);
  const [activeAction, setActiveAction] = useState<DuckAction | null>(null);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [lastIndex, setLastIndex] = useState<number>(-1);
  const timerRef = useRef<number | null>(null);
  const audioCache = useRef<Record<string, HTMLAudioElement>>({});

  // Preload audio and images on mount for instant zero-lag responsiveness
  useEffect(() => {
    // Preload audio clips
    DUCK_ACTIONS.forEach(action => {
      try {
        const audio = new Audio(action.audioUrl);
        audio.preload = 'auto';
        audioCache.current[action.id] = audio;
      } catch (err) {
        console.warn('Audio preloading warning:', err);
      }
    });

    // Preload all 4 duck images
    const allImages = [DUCK_DEFAULT_IMG, ...DUCK_ACTIONS.map(a => a.image)];
    allImages.forEach(src => {
      const img = new Image();
      img.src = src;
    });

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleDuckClick = (e: React.MouseEvent) => {
    e.stopPropagation();

    // Select random action (preferring a different action if clicked sequentially)
    let nextIdx = Math.floor(Math.random() * DUCK_ACTIONS.length);
    if (nextIdx === lastIndex && DUCK_ACTIONS.length > 1) {
      nextIdx = (nextIdx + 1) % DUCK_ACTIONS.length;
    }
    setLastIndex(nextIdx);
    const chosenAction = DUCK_ACTIONS[nextIdx];

    // Play corresponding sound
    try {
      const cached = audioCache.current[chosenAction.id];
      const audioToPlay = cached ? cached.cloneNode(true) as HTMLAudioElement : new Audio(chosenAction.audioUrl);
      audioToPlay.volume = 0.9;
      audioToPlay.play().catch(err => {
        console.warn('Playback error:', err);
      });
    } catch (err) {
      console.warn('Audio play error:', err);
    }

    // Set action image and speech bubble
    setCurrentImage(chosenAction.image);
    setActiveAction(chosenAction);
    setIsAnimating(true);

    // Reset previous timer if active
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    // Stay like that for 1 second, then revert to original hands down image
    timerRef.current = window.setTimeout(() => {
      setCurrentImage(DUCK_DEFAULT_IMG);
      setActiveAction(null);
      setIsAnimating(false);
    }, 1000);
  };

  const sizeClasses = {
    sm: 'w-20 sm:w-24',
    md: 'w-24 sm:w-32',
    lg: 'w-32 sm:w-40',
  }[size];

  return (
    <div
      id="duck-easter-egg"
      onClick={handleDuckClick}
      className={`group relative inline-flex flex-col items-center cursor-pointer select-none ${className}`}
      title="Click bony the duck for a surprise!"
    >
      {/* Speech Bubble Reaction when clicked */}
      {activeAction ? (
        <div className="absolute -top-10 sm:-top-11 left-1/2 -translate-x-1/2 bg-white text-pink-950 font-pixel text-xs px-3 py-1 rounded-full border-2 border-pink-900 shadow-md whitespace-nowrap animate-bounce z-30 flex items-center gap-1">
          <span>{activeAction.bubbleText}</span>
          <span className="text-[11px]">{activeAction.badgeEmoji}</span>
          {/* Arrow pointing down to duck */}
          <div className="w-2.5 h-2.5 bg-white border-b-2 border-r-2 border-pink-900 rotate-45 absolute -bottom-1.5 left-1/2 -translate-x-1/2" />
        </div>
      ) : (
        /* Idle Hover Hint */
        <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-pink-950 text-pink-100 font-pixel text-[9px] px-2 py-0.5 rounded-full border border-pink-700 shadow-xs whitespace-nowrap pointer-events-none z-30">
          Click me! 🦆
        </div>
      )}

      {/* Duck Character Image */}
      <div
        className={`relative transition-all duration-200 ${
          isAnimating
            ? 'scale-115 -translate-y-1.5 filter drop-shadow-lg'
            : 'group-hover:scale-105 hover:-translate-y-0.5 filter drop-shadow-md'
        }`}
      >
        <img
          src={currentImage}
          alt={activeAction ? activeAction.name : 'Silly Duck with hands down'}
          referrerPolicy="no-referrer"
          className={`${sizeClasses} h-auto object-contain pointer-events-none`}
        />

        {/* Small sparkling animation effect when clicked */}
        {isAnimating && (
          <span className="absolute -top-1 -right-1 text-sm animate-ping pointer-events-none">
            ✨
          </span>
        )}
      </div>

      {/* Subtitle / Label */}
      {showSubtitle && (
        <div className="mt-1 flex items-center gap-1">
          <span className="font-pixel text-[10px] sm:text-[11px] text-pink-900 font-bold tracking-wide">
            silly bony 🦆
          </span>
          <span className="text-[9px] text-pink-600 bg-pink-100 px-1.5 py-0.2 rounded-full border border-pink-300 font-pixel">
            tap!
          </span>
        </div>
      )}
    </div>
  );
};
