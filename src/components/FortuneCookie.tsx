import React, { useState, useMemo } from 'react';
import { RotateCcw, Sparkles, Heart, Copy, Check, Star } from 'lucide-react';
import { sounds } from '../utils/audio';

interface FortuneCookieProps {
  onBack: () => void;
}

const CLOSED_COOKIE_URL = 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/cookie_closed.jpg';
const OPEN_COOKIE_URL = 'https://raw.githubusercontent.com/markgarcia50607-del/tea-site-images/main/cookie_open.jpg';

interface FortuneItem {
  id: number;
  message: string;
  chinese: string;
  pinyin: string;
  meaning: string;
  luckyNumbers: string;
}

const FORTUNES_DATA: Omit<FortuneItem, 'id' | 'luckyNumbers'>[] = [
  // Related to inside jokes, bony & Tea, gaming, distance
  {
    message: "Tea, your future holds infinite kisses... and you STILL will not be able to cut bony's head off! 🪓🦆",
    chinese: "白头偕老",
    pinyin: "bái tóu xié lǎo",
    meaning: "Grow old together in love",
  },
  {
    message: "Beware: bony is secretly planning to steal another 100 kisses from you right this very second. 💋",
    chinese: "心心相印",
    pinyin: "xīn xīn xiāng yìn",
    meaning: "Two hearts beating as one",
  },
  {
    message: "Ancient wisdom says: You may love corn 🌽 and pooping 💩, but you love bony the most. Destiny has spoken! 📜",
    chinese: "天长地久",
    pinyin: "tiān cháng dì jiǔ",
    meaning: "Everlasting as heaven and earth",
  },
  {
    message: "A miraculous 11,438 km bridge across the Pacific connects duck and frog forever. 🇨🇳✈️🇺🇸",
    chinese: "千里相会",
    pinyin: "qiān lǐ xiāng huì",
    meaning: "Meeting across a thousand miles",
  },
  {
    message: "Confucius say: Woman who arm-wrestles bony in GTA loses, but woman who smiles at bony wins his whole heart. 🕹️",
    chinese: "一见倾心",
    pinyin: "yī jiàn qīng xīn",
    meaning: "Love at first sight",
  },
  {
    message: "Warning: Threatening to decapitate bony only results in 1,000 extra hugs and sweet forehead kisses. 🔪❤️",
    chinese: "情深似海",
    pinyin: "qíng shēn sì hǎi",
    meaning: "Love as deep as the ocean",
  },
  {
    message: "A bumper crop of Stardew strawberries 🍓 is in your future... but bony will still do all the watering! 😉",
    chinese: "同甘共苦",
    pinyin: "tóng gān gòng kǔ",
    meaning: "Sharing both sweetness and toil",
  },
  {
    message: "In your near future: bony solo-carrying your heavy loot in Elden Ring while you look adorable. ⚔️🛡️",
    chinese: "休戚与共",
    pinyin: "xiū qī yǔ gòng",
    meaning: "Standing together through thick and thin",
  },
  {
    message: "Today's forecast: 100% chance bony is looking at you right now like an absolute starry-eyed dork in VRChat. 👁️👁️",
    chinese: "如影随形",
    pinyin: "rú yǐng suí xíng",
    meaning: "Inseparable as body and shadow",
  },
  {
    message: "The stars have aligned: You two are destined to get delightfully chubby together like the fat people in WALL-E. 🍿🤖",
    chinese: "天生一对",
    pinyin: "tiān shēng yī duì",
    meaning: "A match made in heaven",
  },
  {
    message: "Your destiny score: 40,000 kisses achieved. Duck bony's blush level has exceeded maximum safety limits! 🦆🌸",
    chinese: "甜甜蜜蜜",
    pinyin: "tián tián mì mì",
    meaning: "Sweet and loving harmony",
  },
  {
    message: "Great fortune ahead: bony promises to never play games without his favorite Player 2 by his side. 🎮",
    chinese: "相濡以沫",
    pinyin: "xiāng rú yǐ mò",
    meaning: "Mutual devotion through life",
  },

  // Random hilarious & witty fortunes
  {
    message: "Help! I am trapped in a Chinese fortune cookie bakery! Please send boba and Tea immediately! 🧋🆘",
    chinese: "大吉大利",
    pinyin: "dà jí dà lì",
    meaning: "Great luck and prosperity",
  },
  {
    message: "You will step on a LEGO today... unless you text bony a cute picture right now. 🧱",
    chinese: "逢凶化吉",
    pinyin: "féng xiōng huà jí",
    meaning: "Turning bad luck into good fortune",
  },
  {
    message: "The real fortune you are looking for is in another cookie. Please crack another one! 🥠",
    chinese: "好运连连",
    pinyin: "hǎo yùn lián lián",
    meaning: "Good fortune coming continuously",
  },
  {
    message: "You will soon receive a text from a very handsome boy named bony saying 'I miss you, pretty girl'. 📱",
    chinese: "心想事成",
    pinyin: "xīn xiǎng shì chéng",
    meaning: "May all your wishes come true",
  },
  {
    message: "Never trust a duck that doesn't blush when kissed repeatedly by a froggy princess. 🦆💚🐸",
    chinese: "两情相悦",
    pinyin: "liǎng qíng xiāng yuè",
    meaning: "Mutual affection and delight",
  },
  {
    message: "Tomorrow is a wonderful day to eat snacks in bed and blame all the crumbs on bony. 🍪",
    chinese: "吉星高照",
    pinyin: "jí xīng gāo zhào",
    meaning: "Lucky stars shining bright",
  },
  {
    message: "Error 404: Fortune not found. Replacement fortune: bony loves you more than words could ever describe. 💖",
    chinese: "情有独钟",
    pinyin: "qíng yǒu dú zhōng",
    meaning: "Eyes only for you",
  },
  {
    message: "Your stomach will soon demand midnight corn. Resistance is completely futile. 🌽",
    chinese: "丰衣足食",
    pinyin: "fēng yī zú shí",
    meaning: "Abundance of good food and comfort",
  },
  {
    message: "He who leaves bony on delivered shall be punished with 10 minutes of tickles across the screen. 📜",
    chinese: "天长地久",
    pinyin: "tiān cháng dì jiǔ",
    meaning: "Endless as the sky and earth",
  },
  {
    message: "A movie date is in your future... but it will be scary! 🎬👻",
    chinese: "美梦成真",
    pinyin: "měi mèng chéng zhēn",
    meaning: "Sweet dreams come true",
  },
  {
    message: "The cosmic radar reports: Player 1 and Player 2 have zero packet loss in their love connection. 📶❤️",
    chinese: "永结同心",
    pinyin: "yǒng jié tóng xīn",
    meaning: "Forever united in heart",
  },
  {
    message: "Sending feet pics to your boyfriend bony will bring you good luck 👁️👁️",
    chinese: "鸿运当头",
    pinyin: "hóng yùn dāng tóu",
    meaning: "Great luck and boundless fortune ahead",
  },
  {
    message: "Ignoring your man for more then a day will bring bad luck to you.",
    chinese: "如隔三秋",
    pinyin: "rú gé sān qiū",
    meaning: "One day apart feels like three long autumns",
  },
  {
    message: "Every shoe has shoe lases",
    chinese: "顺理成章",
    pinyin: "shùn lǐ chéng zhāng",
    meaning: "Universal and undeniable truth",
  },
  {
    message: "Ancient truth: Even if you threaten to cut bony's head off, you still love him to the moon and back. 🪓❤️",
    chinese: "情深似海",
    pinyin: "qíng shēn sì hǎi",
    meaning: "Affection deeper than the ocean",
  },
  {
    message: "A sudden craving for crunchy corn and sweet kisses will strike within the hour. 🌽💋",
    chinese: "心想事成",
    pinyin: "xīn xiǎng shì chéng",
    meaning: "Every delicious wish fulfilled",
  },
  {
    message: "bony's love for tea is officially infinite, non-refundable, and legally binding across all dimensions. 📜🦆",
    chinese: "海枯石烂",
    pinyin: "hǎi kū shí làn",
    meaning: "Until the seas run dry and rocks crumble",
  },
];

function generateRandomLuckyNumbers(): string {
  const nums = new Set<number>();
  while (nums.size < 5) {
    nums.add(Math.floor(Math.random() * 50) + 1);
  }
  return Array.from(nums).join(' • ');
}

export const FortuneCookie: React.FC<FortuneCookieProps> = ({ onBack }) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [currentFortuneIndex, setCurrentFortuneIndex] = useState<number>(() =>
    Math.floor(Math.random() * FORTUNES_DATA.length)
  );
  const [luckyNumbers, setLuckyNumbers] = useState<string>(generateRandomLuckyNumbers);
  const [crackedCount, setCrackedCount] = useState<number>(0);
  const [history, setHistory] = useState<string[]>([]);
  const [copied, setCopied] = useState<boolean>(false);
  const [isCracking, setIsCracking] = useState<boolean>(false);

  const activeFortune = FORTUNES_DATA[currentFortuneIndex];

  // Crack open the cookie
  const handleCrackCookie = () => {
    if (isOpen || isCracking) return;

    sounds.playBlip(750);
    setIsCracking(true);

    setTimeout(() => {
      sounds.playVictory();
      setIsOpen(true);
      setIsCracking(false);
      setCrackedCount(prev => prev + 1);
      setHistory(prev => [activeFortune.message, ...prev.slice(0, 7)]);
    }, 280);
  };

  // Get a new unopened cookie with a new fortune
  const handleGetNewCookie = () => {
    sounds.playUpgrade();
    setIsOpen(false);
    setCopied(false);

    // Pick a new fortune index different from current
    let nextIndex: number;
    do {
      nextIndex = Math.floor(Math.random() * FORTUNES_DATA.length);
    } while (nextIndex === currentFortuneIndex && FORTUNES_DATA.length > 1);

    setCurrentFortuneIndex(nextIndex);
    setLuckyNumbers(generateRandomLuckyNumbers());
  };

  const handleCopyFortune = () => {
    navigator.clipboard.writeText(activeFortune.message);
    setCopied(true);
    sounds.playBlip(900);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20 animate-in fade-in">
      {/* Top Header Navigation */}
      <div className="flex items-center justify-between bg-pink-50 border-4 border-pink-900 rounded-xl px-4 sm:px-6 py-3 pixel-shadow-sm">
        <button
          id="cookie-back-btn"
          onClick={() => {
            sounds.playBlip(500);
            onBack();
          }}
          className="px-3.5 py-1.5 bg-pink-200 hover:bg-pink-300 text-pink-950 font-pixel text-xs rounded border-2 border-pink-900 pixel-shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          ← Back to Hub
        </button>

        <div className="flex items-center gap-2 font-pixel text-xs text-pink-950 font-bold">
          <span className="text-base">🥠</span>
          <span>CRACKED: {crackedCount}</span>
        </div>

        {isOpen && (
          <button
            id="cookie-new-top-btn"
            onClick={handleGetNewCookie}
            className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-pixel text-xs rounded border-2 border-pink-950 pixel-button flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>New Cookie</span>
          </button>
        )}
      </div>

      {/* Title Card */}
      <div className="bg-linear-to-r from-amber-50 via-rose-50 to-amber-50 border-4 border-pink-900 rounded-2xl pixel-shadow-lg p-6 text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <span className="text-2xl">🥠</span>
          <h2 className="font-pixel text-base sm:text-xl text-pink-950 font-bold">
            AUTHENTIC CHINESE FORTUNE COOKIE
          </h2>
          <span className="text-2xl">✨</span>
        </div>
        <p className="text-xs sm:text-sm text-pink-800 font-medium max-w-xl mx-auto">
          {isOpen
            ? "Your destiny has been unsealed! Read your message from the stars below."
            : "A crisp golden cookie holding ancient wisdom and sweet surprises. Click to crack it open!"}
        </p>
      </div>

      {/* Main Cookie Canvas / Stage */}
      <div className="bg-white/80 border-4 border-pink-900 rounded-3xl pixel-shadow-lg p-4 sm:p-8 flex flex-col items-center justify-center min-h-[440px]">
        {!isOpen ? (
          /* UNOPENED COOKIE STATE */
          <div className="flex flex-col items-center text-center space-y-6">
            <div
              id="cookie-unopened-card"
              onClick={handleCrackCookie}
              className={`relative cursor-pointer transition-transform duration-300 select-none group max-w-lg w-full ${
                isCracking ? 'scale-95 rotate-3' : 'hover:scale-105 active:scale-95'
              }`}
            >
              {/* Golden Glow Aura */}
              <div className="absolute inset-0 bg-amber-300/30 rounded-full blur-xl group-hover:bg-amber-400/50 transition-all pointer-events-none" />

              {/* Cookie Image */}
              <div className="relative rounded-2xl overflow-hidden border-4 border-amber-800/60 shadow-xl bg-amber-50">
                <img
                  src={CLOSED_COOKIE_URL}
                  alt="Authentic Chinese Fortune Cookie Closed"
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[360px] object-contain mx-auto"
                />
              </div>

              {/* Floating Prompt Pill */}
              <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-amber-500 text-white font-pixel text-xs sm:text-sm px-5 py-2 rounded-full border-3 border-pink-950 pixel-shadow flex items-center gap-2 group-hover:bg-amber-600 transition-colors shadow-lg animate-bounce">
                <Sparkles className="w-4 h-4 text-yellow-200" />
                <span>TAP TO CRACK OPEN!</span>
                <span className="text-sm">🥠</span>
              </div>
            </div>

            <p className="text-xs text-pink-800 font-pixel pt-4">
              What does destiny have in store for Tea today?
            </p>
          </div>
        ) : (
          /* OPENED COOKIE STATE WITH TEXT ON PAPER */
          <div className="flex flex-col items-center w-full max-w-2xl space-y-6 animate-in fade-in zoom-in-95 duration-300">
            {/* The Open Cookie with text placed right in the center */}
            <div className="relative w-full rounded-2xl overflow-hidden border-4 border-amber-900/60 shadow-2xl bg-amber-100 select-none">
              <img
                src={OPEN_COOKIE_URL}
                alt="Authentic Chinese Fortune Cookie Open"
                referrerPolicy="no-referrer"
                className="w-full max-h-[380px] object-cover sm:object-contain mx-auto"
              />

              {/* Fortune Paper Overlay - Positioned right in the center over the slip */}
              <div
                id="fortune-paper-overlay"
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[72%] sm:w-[62%] md:w-[54%] max-w-[340px] bg-white/95 rounded-xs p-2.5 sm:p-3 shadow-md border border-red-200/80 pointer-events-none flex flex-col justify-between text-center"
              >
                {/* Red decorative fortune border line */}
                <div className="border-b border-red-300/80 pb-1 mb-1.5 flex items-center justify-between text-[9px] sm:text-[10px] text-red-700 font-pixel font-bold">
                  <span>🥠 {activeFortune.chinese}</span>
                  <span className="text-[8px] text-red-500 hidden sm:inline">{activeFortune.meaning}</span>
                </div>

                {/* Fortune Message in Center */}
                <p className="font-serif text-[11px] sm:text-xs md:text-sm text-red-950 font-bold leading-tight px-1 py-1">
                  "{activeFortune.message}"
                </p>

                {/* Lucky Numbers Footer */}
                <div className="border-t border-red-300/80 pt-1 mt-1.5 flex items-center justify-between text-[8px] sm:text-[9px] text-red-800 font-pixel">
                  <span>LUCKY:</span>
                  <span className="font-bold tracking-wider">{luckyNumbers}</span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                id="cookie-crack-new-btn"
                onClick={handleGetNewCookie}
                className="px-6 py-3 bg-amber-500 hover:bg-amber-600 text-white font-pixel text-xs sm:text-sm rounded-xl border-3 border-pink-950 pixel-button flex items-center gap-2 cursor-pointer shadow-lg hover:scale-105 transition-all"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Get A New Cookie</span>
                <span className="text-base">🥠</span>
              </button>

              <button
                id="cookie-copy-btn"
                onClick={handleCopyFortune}
                className="px-4 py-3 bg-pink-100 hover:bg-pink-200 text-pink-950 font-pixel text-xs rounded-xl border-2 border-pink-900 pixel-shadow-sm flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-pink-700" />
                    <span>Copy Fortune</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Recently Unsealed Fortunes Drawer / History */}
      {history.length > 0 && (
        <div className="bg-pink-50 border-3 border-pink-900 rounded-2xl p-5 pixel-shadow">
          <div className="flex items-center gap-2 mb-3">
            <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
            <h3 className="font-pixel text-xs text-pink-950 font-bold">
              RECENTLY UNSEALED FORTUNES
            </h3>
          </div>
          <div className="space-y-2">
            {history.map((msg, i) => (
              <div
                key={i}
                className="bg-white border-2 border-pink-200 rounded-lg p-2.5 text-xs text-pink-900 font-medium flex items-start gap-2"
              >
                <span className="text-amber-600 font-pixel text-[10px]">#{history.length - i}</span>
                <span>{msg}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
