import { JokeQuestion, PhotoMemory, FlowerItem, StickyNote, ClickerUpgrade, RelationshipConfig } from '../types';

export const DEFAULT_CONFIG: RelationshipConfig = {
  partnerName: 'Tea',
  senderName: 'bony',
  anniversaryDate: '2026-02-10T00:00:00',
  customTitle: "Tea & bony's Love Sanctuary",
};

export const JOKE_QUESTIONS: JokeQuestion[] = [
  {
    id: 1,
    prompt: "Do you love me, Tea? 🥺👉👈",
    subtext: "Choose wisely... there's only one acceptable answer for your birthday!",
    yesLabel: "Yes, with all my heart bony! ❤️",
    noLabel: "No 😝",
    trickType: 'runaway',
  },
  {
    id: 2,
    prompt: "What do you prefer: Kissing bony or eating sweet corn? 🌽💋",
    subtext: "I know how much you love corn... but choose carefully! 👀",
    yesLabel: "Kissing bony forever & always! 🥰",
    noLabel: "Eating juicy corn 🌽",
    trickType: 'growth',
  },
  {
    id: 3,
    prompt: "Who fell in love harder first? 💘",
    subtext: "Be honest! There is only one scientifically proven answer here! 😜",
    yesLabel: "We both fell madly in love! 💖",
    noLabel: "bony fell way harder! 😜",
    trickType: 'teleport',
  },
  {
    id: 4,
    prompt: "Will you promise not to cut my head off today? ⚔️🐸",
    subtext: "Your favorite teasing threat! Answer the guardian riddle to spare my neck!",
    yesLabel: "I will spare your head today! 💚",
    noLabel: "Off with your head! 🔪",
    trickType: 'riddle',
    riddle: {
      question: "Riddle me this: What travels 11,400 km in zero seconds, connects China to U.S.A, and loves a gamer girl named Tea more than anything?",
      hint: "It starts with 'bony's' and rhymes with 'Dove' 💕",
      answer: "bony's Love",
      options: ["bony's Love", "A Big Bowl of Corn", "An Angry Chihuahua", "A Burnt Piece of Toast"],
    },
  },
  {
    id: 5,
    prompt: "Final Question: Which one of these do you truly love the MOST? 🤔💭",
    subtext: "You always joke about all 4 of these... time to confess the ultimate truth!",
    yesLabel: "Me (bony) 🦆💚",
    noLabel: "Corn 🌽",
    trickType: 'ultimate_choice',
  },
];

export const INITIAL_MEMORIES: PhotoMemory[] = [
  {
    id: 'mem-ss00',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss00.jpg',
  },
  {
    id: 'mem-ss01',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss01.jpg',
  },
  {
    id: 'mem-ss02',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss02.jpg',
  },
  {
    id: 'mem-ss03',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss03.jpg',
  },
  {
    id: 'mem-ss04',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss04.jpg',
  },
  {
    id: 'mem-ss05',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss05.jpg',
  },
  {
    id: 'mem-ss06',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss06.jpg',
  },
  {
    id: 'mem-ss07',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss07.jpg',
  },
  {
    id: 'mem-ss08',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss08.jpg',
  },
  {
    id: 'mem-ss09',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss09.jpg',
  },
  {
    id: 'mem-ss10',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss10.jpg',
  },
  {
    id: 'mem-ss11',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss11.jpg',
  },
  {
    id: 'mem-ss12',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss12.jpg',
  },
  {
    id: 'mem-ss13',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss13.jpg',
  },
  {
    id: 'mem-ss14',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss14.jpg',
  },
  {
    id: 'mem-ss15',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss15.jpg',
  },
  {
    id: 'mem-ss16',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss16.png',
  },
  {
    id: 'mem-ss17',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss17.png',
  },
  {
    id: 'mem-ss18',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss18.png',
  },
  {
    id: 'mem-ss19',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss19.png',
  },
  {
    id: 'mem-ss20',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss20.jpg',
  },
  {
    id: 'mem-ss21',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss21.jpg',
  },
  {
    id: 'mem-ss22',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss22.jpg',
  },
  {
    id: 'mem-ss23',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss23.jpg',
  },
  {
    id: 'mem-ss24',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss24.png',
  },
  {
    id: 'mem-ss25',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss25.jpg',
  },
  {
    id: 'mem-ss26',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss26.jpg',
  },
  {
    id: 'mem-ss27',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss27.jpg',
  },
  {
    id: 'mem-ss28',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss28.jpg',
  },
  {
    id: 'mem-ss29',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss29.jpg',
  },
  {
    id: 'mem-ss30',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss30.jpg',
  },
  {
    id: 'mem-ss31',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss31.jpg',
  },
  {
    id: 'mem-ss32',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss32.jpg',
  },
  {
    id: 'mem-ss33',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss33.jpg',
  },
  {
    id: 'mem-ss34',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss34.jpg',
  },
  {
    id: 'mem-ss35',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss35.jpg',
  },
  {
    id: 'mem-ss36',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss36.jpg',
  },
  {
    id: 'mem-ss37',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss37.jpg',
  },
  {
    id: 'mem-ss38',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss38.jpg',
  },
  {
    id: 'mem-ss39',
    url: 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/ss39.png',
  },
];

export const INITIAL_FLOWERS: FlowerItem[] = [
  {
    id: 'fl-1',
    name: 'Happy Birthday Queen Tea Blossom 🎂🌸',
    color: '#f43f5e',
    petalCount: 8,
    message: "Happy Birthday to the sweetest, prettiest, funniest gamer girl in the world! You deserve all the happiness in the universe today and every single day, Tea.",
    couponTitle: '🎁 Birthday Royalty Pass',
    couponDescription: 'Redeemable anytime! Tea is official Queen for the week—whatever you want, bony delivers!',
    isRevealed: false,
  },
  {
    id: 'fl-2',
    name: 'Golden Sweet Corn Bloom 🌽💛',
    color: '#eab308',
    petalCount: 7,
    message: "I know you love corn almost as much as you love me (or maybe slightly more on hungry days 😂). Here is an eternal corn blossom made just for you!",
    couponTitle: '🌽 All-You-Can-Eat Corn Feast',
    couponDescription: 'When we meet in person: giant buttered corn, grilled corn, sweet corn, and treats on bony!',
    isRevealed: false,
  },
  {
    id: 'fl-3',
    name: 'Mining Crystal Lotus 💎⛏️',
    color: '#06b6d4',
    petalCount: 6,
    message: "The luckiest day of my life was the day I loaded into that random world and found you playing by yourself. From strangers to best friends to soulmates.",
    couponTitle: '🎮 Full Game Night Marathon',
    couponDescription: 'Bony will play whatever game you want all night long.',
    isRevealed: false,
  },
  {
    id: 'fl-4',
    name: 'Head-Spared Protection Rose 🛡️⚔️',
    color: '#ec4899',
    petalCount: 6,
    message: 'Whenever you threaten to "cut my head off", just remember that this head is the one that thinks about you 24/7!',
    couponTitle: '🪓 Head Spared Immunity Card',
    couponDescription: "1 free bite of bony's arm",
    isRevealed: false,
  },
  {
    id: 'fl-5',
    name: 'Cozy Movie Night Lily 🍿🎬',
    color: '#a855f7',
    petalCount: 6,
    message: "For all the cozy nights we spend laughing, watching shows, and streaming movies together across the ocean.",
    couponTitle: '🍿 Movie & Snack Night Pass',
    couponDescription: 'Tea picks the movie, bony sets up the stream and provides all the cozy comfort commentary.',
    isRevealed: false,
  },
  {
    id: 'fl-6',
    name: 'China to U.S.A Love Orchid 🌏✈️',
    color: '#10b981',
    petalCount: 5,
    message: "11,400 kilometers is just a temporary number. My heart is in China with you every second, and one day the distance between us will be 0 km.",
    couponTitle: '🫂 The Ultimate In-Person Bear Hug',
    couponDescription: 'Guaranteed longest, warmest hug the second we meet in person.',
    isRevealed: false,
  },
];

export const INITIAL_STICKY_NOTES: StickyNote[] = [
  {
    id: 'note-1',
    content: "Happy Birthday Tea! 🎂🎈 You are the sweetest girl in the universe. Don't cut my head off today please! 😂",
    author: "bony (your silly duck) 🦆",
    color: 'pink',
    timestamp: 'Birthday Special',
    sticker: '🦆💚🐸',
  },
  {
    id: 'note-2',
    content: "Reminder: Corn is delicious 🌽, but bony's kisses are 100% sweeter and zero calories!",
    author: "bony 🦆",
    color: 'yellow',
    timestamp: 'Today',
    sticker: '🌽💋',
  },
  {
    id: 'note-3',
    content: "Playing alone was boring until you showed up... you can stay 💚",
    author: "bony 🦆",
    color: 'green',
    timestamp: 'Treasured',
    sticker: '⛏️✨',
  },
  {
    id: 'note-4',
    content: "Even when you forget about me im always thinking about you cabrona 🥺",
    author: "bony 🦆",
    color: 'purple',
    timestamp: 'Always',
    sticker: '🎮⭐',
  },
  {
    id: 'note-5',
    content: "China 🇨🇳 ➔ U.S.A 🇺🇸 = 11,400 km, but our hearts are right next to each other.",
    author: "bony 🦆",
    color: 'blue',
    timestamp: 'Forever',
    sticker: '🌏✈️',
  },
];

export const INITIAL_CLICKER_UPGRADES: ClickerUpgrade[] = [
  {
    id: 'upg-1',
    name: 'Sweet Eye Contact in VR',
    icon: '👀',
    baseCost: 15,
    cost: 15,
    kps: 1,
    count: 0,
    description: 'Looking at each other generates 1 kiss per second.',
  },
  {
    id: 'upg-2',
    name: 'Shared Corn Cob Snack 🌽',
    icon: '🌽',
    baseCost: 80,
    cost: 80,
    kps: 5,
    count: 0,
    description: 'Feeding Tea her favorite sweet corn generates 5 kisses per second!',
  },
  {
    id: 'upg-3',
    name: 'It Takes Two Co-op Synergy',
    icon: '🎮',
    baseCost: 300,
    cost: 300,
    kps: 20,
    count: 0,
    description: 'Solving co-op puzzles makes the duck blush bright pink!',
  },
  {
    id: 'upg-4',
    name: 'Sidekick Protection Hug',
    icon: '🛡️',
    baseCost: 1000,
    cost: 1000,
    kps: 75,
    count: 0,
    description: 'Carrying Tea through games earns big bonus kisses (+75 kps)!',
  },
  {
    id: 'upg-5',
    name: 'Transpacific Love Signal ✈️',
    icon: '📡',
    baseCost: 3500,
    cost: 3500,
    kps: 250,
    count: 0,
    description: 'Beaming infinite kisses directly from U.S.A to China.',
  },
  {
    id: 'upg-6',
    name: 'Tea & bony Soulmate Bond 👑',
    icon: '🦆💚🐸',
    baseCost: 12000,
    cost: 12000,
    kps: 1000,
    count: 0,
    description: 'Duck bony and Frog Tea become eternal soulmates (+1,000 kps)!',
  },
];
