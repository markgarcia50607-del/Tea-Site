import React, { useState, useRef } from 'react';
import confetti from 'canvas-confetti';
import { Heart, Sparkles, AlertCircle, HelpCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import { JOKE_QUESTIONS } from '../data/initialData';
import { sounds } from '../utils/audio';

interface PixelQuestionGateProps {
  onComplete: () => void;
  onSkip?: () => void;
}

export const PixelQuestionGate: React.FC<PixelQuestionGateProps> = ({ onComplete, onSkip }) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [passedCount, setPassedCount] = useState(0);
  const [completedAll, setCompletedAll] = useState(false);

  // Trick 1: Runaway button position
  const [runawayPos, setRunawayPos] = useState({ x: 0, y: 0 });
  const [runawayTaunt, setRunawayTaunt] = useState<string | null>(null);
  const runawayContainerRef = useRef<HTMLDivElement>(null);

  // Trick 2: Growth scale
  const [growthScale, setGrowthScale] = useState(1);
  const [shrinkScale, setShrinkScale] = useState(1);
  const [growthTaunt, setGrowthTaunt] = useState<string | null>(null);

  // Trick 3: Teleport position
  const [teleportPos, setTeleportPos] = useState({ x: 0, y: 0 });
  const [teleportCount, setTeleportCount] = useState(0);
  const [teleportTaunt, setTeleportTaunt] = useState<string | null>(null);

  // Trick 4: Riddle state
  const [showRiddleModal, setShowRiddleModal] = useState(false);
  const [selectedRiddleOption, setSelectedRiddleOption] = useState<string | null>(null);
  const [riddleFeedback, setRiddleFeedback] = useState<string | null>(null);
  const [showRiddleHint, setShowRiddleHint] = useState(false);

  // Trick 5: Ultimate choice state (Corn, Poop, Knife vs Bony)
  const [cornPos, setCornPos] = useState({ x: 0, y: 0 });
  const [poopPos, setPoopPos] = useState({ x: 0, y: 0 });
  const [poopShrunk, setPoopShrunk] = useState(false);
  const [knifeBlocked, setKnifeBlocked] = useState(false);
  const [ultimateTaunt, setUltimateTaunt] = useState<string | null>(null);

  const currentQ = JOKE_QUESTIONS[currentIdx];

  const handleCornAttempt = () => {
    sounds.playRunaway();
    const maxX = 110;
    const maxY = 50;
    setCornPos({
      x: (Math.random() - 0.5) * 2 * maxX,
      y: (Math.random() - 0.5) * 2 * maxY,
    });
    const taunts = [
      "🌽 Corn says: 'I am literally a vegetable! Love your duck bony instead! 🦆'",
      "🌽 *Corn dodged!* You can't fool this quiz, Tea! bony is 100x sweeter than corn! 💖",
      "🌽 Corn ran away! It shouted: 'Go kiss bony right now!' 💋",
      "🌽 Error: Corn cannot hold your hand or talk late at night! Only bony can! 🥰",
    ];
    setUltimateTaunt(taunts[Math.floor(Math.random() * taunts.length)]);
  };

  const handlePoopAttempt = () => {
    sounds.playTeleport();
    setPoopShrunk(true);
    setPoopPos({
      x: (Math.random() - 0.5) * 140,
      y: (Math.random() - 0.5) * 50,
    });
    const taunts = [
      "💩 *FLUSH!* Gross Tea! Biological functions don't count as true love! 🚽😂",
      "💩 Poop was flushed down the toilet! Only bony belongs in your heart! 💖",
      "💩 System Alert: Romance cannot be flushed! Choose bony! 🦆💚",
      "💩 *PLOP!* Denied! You love your silly boy duck 10,000x more! 😜",
    ];
    setUltimateTaunt(taunts[Math.floor(Math.random() * taunts.length)]);
  };

  const handleKnifeAttempt = () => {
    sounds.playBlip(250);
    setKnifeBlocked(true);
    setTimeout(() => setKnifeBlocked(false), 1500);
    const taunts = [
      "🛡️ *CLANG!* bony's neck is protected by Legendary Elden Ring Invincible Armor! ⚔️🦆",
      "🔪 Decapitation denied! Who is going to carry you in games without a head?! 🎮😭",
      "🔪 Threat intercepted! The knife magically turned into endless hugs & kisses! 💐💖",
      "🛡️ bony's head is permanently glued on! You're stuck with me forever! 🦆👑",
    ];
    setUltimateTaunt(taunts[Math.floor(Math.random() * taunts.length)]);
  };

  // Taunts list for runaway button
  const RUNAWAY_TAUNTS = [
    "Too slow, Tea! 💨",
    "Nope! You love bony too much! 😜",
    "Haha nice try cutie! 💖",
    "The 'No' button is illegal on your birthday! 🎂",
    "You know you love me! Don't cut my head off! 🪓🦆",
    "Error 404: 'No' not found on planet Earth! 🤖",
  ];

  // Runaway button handler
  const handleRunawayMove = () => {
    sounds.playRunaway();
    const maxX = 120;
    const maxY = 70;
    const randomX = (Math.random() - 0.5) * 2 * maxX;
    const randomY = (Math.random() - 0.5) * 2 * maxY;
    setRunawayPos({ x: randomX, y: randomY });
    const randomTaunt = RUNAWAY_TAUNTS[Math.floor(Math.random() * RUNAWAY_TAUNTS.length)];
    setRunawayTaunt(randomTaunt);
  };

  // Growth handler for Question 2 (Corn vs Kissing bony)
  const handleGrowthAttempt = () => {
    sounds.playBlip(320);
    setGrowthScale(prev => Math.min(prev + 0.38, 2.6));
    setShrinkScale(prev => Math.max(prev - 0.22, 0.3));
    const taunts = [
      "HEY! Are you really hesitating between bony and corn?! 🌽😭",
      "Bony's kisses are 1,000,000x sweeter than corn! 💋",
      "Look how huge KISSING BONY is getting! You can't resist! 🥰",
      "Corn is delicious, but bony loves you to the moon and back! 🌽💖",
      "Resistance is futile, Tea! Kiss your duck! 🦆💋",
    ];
    setGrowthTaunt(taunts[Math.floor(Math.random() * taunts.length)]);
  };

  // Teleport handler for Question 3
  const handleTeleportAttempt = () => {
    sounds.playTeleport();
    setTeleportCount(c => c + 1);
    const randomX = (Math.random() - 0.5) * 220;
    const randomY = (Math.random() - 0.5) * 110;
    setTeleportPos({ x: randomX, y: randomY });
    const teleTaunts = [
      `*ZAP!* Teleported! Nice try, but your reflexes need work! ⚡ (Dodges: ${teleportCount + 1})`,
      `*WHOOSH!* Button vanished into thin air! Try again! 💨`,
      `*ZAP!* Too slow! You can't outsmart this button! 😜`,
      `*POOF!* Not even close! Keep chasing! 🏃💨`,
      `*ZAP!* Slippery little button, isn't it?! ⚡`,
    ];
    setTeleportTaunt(teleTaunts[teleportCount % teleTaunts.length]);
  };

  // Advance to next question or complete
  const handlePassQuestion = () => {
    sounds.playVictory();
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.7 },
      colors: ['#f43f5e', '#ec4899', '#fb7185', '#fda4af', '#fbcfe8'],
    });

    // Reset trick states
    setRunawayPos({ x: 0, y: 0 });
    setRunawayTaunt(null);
    setGrowthScale(1);
    setShrinkScale(1);
    setGrowthTaunt(null);
    setTeleportPos({ x: 0, y: 0 });
    setTeleportCount(0);
    setTeleportTaunt(null);
    setShowRiddleModal(false);
    setSelectedRiddleOption(null);
    setRiddleFeedback(null);
    setShowRiddleHint(false);
    setCornPos({ x: 0, y: 0 });
    setPoopPos({ x: 0, y: 0 });
    setPoopShrunk(false);
    setKnifeBlocked(false);
    setUltimateTaunt(null);

    if (currentIdx < JOKE_QUESTIONS.length - 1) {
      setCurrentIdx(prev => prev + 1);
      setPassedCount(prev => prev + 1);
    } else {
      setCompletedAll(true);
      confetti({
        particleCount: 120,
        spread: 90,
        origin: { y: 0.5 },
      });
    }
  };

  const handleRiddleAnswer = (option: string) => {
    sounds.playBlip(750);
    setSelectedRiddleOption(option);
    if (option === currentQ.riddle?.answer) {
      setRiddleFeedback("DING DING DING! Correct! You passed the guardian test! 🐸💚🦆");
      setTimeout(() => {
        handlePassQuestion();
      }, 1200);
    } else {
      setRiddleFeedback("Aww so close! But you know the true answer starts with Love! Try again! 💕");
    }
  };

  return (
    <div className="min-h-[85vh] flex flex-col items-center justify-center px-4 py-8 relative">
      {/* Background Floating Pixel Hearts */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden select-none">
        <span className="absolute top-10 left-[10%] text-3xl opacity-30 animate-bounce">💖</span>
        <span className="absolute top-24 right-[12%] text-2xl opacity-40 animate-pulse">🦆</span>
        <span className="absolute bottom-20 left-[15%] text-2xl opacity-40 animate-pulse">🐸</span>
        <span className="absolute bottom-12 right-[18%] text-3xl opacity-30 animate-bounce">✨</span>
      </div>

      {/* Main Container Card */}
      <div className="w-full max-w-lg bg-pink-50 border-4 border-pink-900 rounded-lg pixel-shadow-lg p-6 sm:p-8 relative z-10">
        {!completedAll ? (
          <div>
            {/* Header / Level Badge */}
            <div className="flex items-center justify-between border-b-2 border-dashed border-pink-300 pb-3 mb-5">
              <div className="flex items-center gap-2">
                <span className="font-pixel text-xs bg-pink-500 text-white px-2 py-1 rounded border-2 border-pink-950 pixel-shadow-sm">
                  TEST #{currentIdx + 1} / {JOKE_QUESTIONS.length}
                </span>
                <span className="text-xs font-semibold text-pink-700">Love Verification Gate</span>
              </div>
              <div className="flex items-center gap-1 text-pink-600">
                {Array.from({ length: JOKE_QUESTIONS.length }).map((_, i) => (
                  <Heart
                    key={i}
                    className={`w-4 h-4 ${
                      i <= currentIdx ? 'fill-pink-500 text-pink-700' : 'text-pink-300'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Question Text */}
            <div className="text-center my-4">
              <h2 className="text-xl sm:text-2xl font-bold text-pink-950 font-pixel leading-snug tracking-tight mb-2">
                {currentQ.prompt}
              </h2>
              {currentQ.subtext && (
                <p className="text-sm text-pink-700 font-medium italic">
                  {currentQ.subtext}
                </p>
              )}
            </div>

            {/* Interactive Trick Stage Area */}
            <div
              ref={runawayContainerRef}
              className="min-h-[190px] flex flex-col items-center justify-center p-4 bg-pink-100/60 rounded-lg border-2 border-pink-300 relative overflow-hidden my-6"
            >
              {/* Question 1: Runaway No Button */}
              {currentQ.trickType === 'runaway' && (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full">
                  <button
                    id="q1-yes-btn"
                    onClick={handlePassQuestion}
                    className="w-full sm:w-auto px-6 py-3.5 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-xs sm:text-sm rounded border-3 border-pink-950 pixel-button flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Heart className="w-4 h-4 fill-white animate-pulse" />
                    {currentQ.yesLabel}
                  </button>

                  <div
                    style={{
                      transform: `translate(${runawayPos.x}px, ${runawayPos.y}px)`,
                      transition: 'transform 0.15s cubic-bezier(0.34, 1.56, 0.64, 1)',
                    }}
                    className="w-full sm:w-auto"
                  >
                    <button
                      id="q1-no-runaway-btn"
                      onMouseEnter={handleRunawayMove}
                      onTouchStart={handleRunawayMove}
                      onClick={handleRunawayMove}
                      className="w-full sm:w-auto px-5 py-3.5 bg-gray-200 hover:bg-gray-300 text-gray-800 font-pixel text-xs rounded border-2 border-pink-900 pixel-shadow-sm cursor-pointer select-none"
                    >
                      {currentQ.noLabel}
                    </button>
                  </div>
                </div>
              )}

              {/* Question 2: Growth YES / Shrink NO */}
              {currentQ.trickType === 'growth' && (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full">
                  <button
                    id="q2-yes-grow-btn"
                    onClick={handlePassQuestion}
                    style={{
                      transform: `scale(${growthScale})`,
                      transition: 'transform 0.2s ease',
                      zIndex: growthScale > 1.4 ? 20 : 1,
                    }}
                    className="px-6 py-3.5 bg-rose-500 hover:bg-rose-600 text-white font-pixel text-xs sm:text-sm rounded border-3 border-pink-950 pixel-button flex items-center justify-center gap-2 shadow-lg"
                  >
                    <Sparkles className="w-4 h-4" />
                    {currentQ.yesLabel}
                  </button>

                  <button
                    id="q2-no-shrink-btn"
                    onClick={handleGrowthAttempt}
                    onMouseEnter={handleGrowthAttempt}
                    style={{
                      transform: `scale(${shrinkScale})`,
                      transition: 'transform 0.2s ease',
                    }}
                    className="px-4 py-3 bg-gray-200 hover:bg-gray-300 text-gray-700 font-pixel text-xs rounded border-2 border-pink-900 pixel-shadow-sm cursor-pointer select-none"
                  >
                    {currentQ.noLabel}
                  </button>
                </div>
              )}

              {/* Question 3: Teleport Button */}
              {currentQ.trickType === 'teleport' && (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full relative">
                  <button
                    id="q3-yes-btn"
                    onClick={handlePassQuestion}
                    className="w-full sm:w-auto px-6 py-3.5 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-xs sm:text-sm rounded border-3 border-pink-950 pixel-button flex items-center justify-center gap-2"
                  >
                    <Heart className="w-4 h-4 fill-white" />
                    {currentQ.yesLabel}
                  </button>

                  <button
                    id="q3-no-teleport-btn"
                    onClick={handleTeleportAttempt}
                    onMouseEnter={handleTeleportAttempt}
                    onTouchStart={handleTeleportAttempt}
                    style={{
                      transform: `translate(${teleportPos.x}px, ${teleportPos.y}px)`,
                      transition: 'transform 0.1s ease-out',
                    }}
                    className="px-5 py-3.5 bg-gray-200 hover:bg-gray-300 text-gray-800 font-pixel text-xs rounded border-2 border-pink-900 pixel-shadow-sm cursor-pointer select-none"
                  >
                    {currentQ.noLabel}
                  </button>
                </div>
              )}

              {/* Question 4: Riddle Question */}
              {currentQ.trickType === 'riddle' && (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full">
                  <button
                    id="q4-yes-btn"
                    onClick={handlePassQuestion}
                    className="w-full sm:w-auto px-6 py-3.5 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-xs sm:text-sm rounded border-3 border-pink-950 pixel-button flex items-center justify-center gap-2"
                  >
                    <Heart className="w-4 h-4 fill-white" />
                    {currentQ.yesLabel}
                  </button>

                  <button
                    id="q4-riddle-trigger-btn"
                    onClick={() => {
                      sounds.playBlip(600);
                      setShowRiddleModal(true);
                    }}
                    className="w-full sm:w-auto px-5 py-3.5 bg-amber-100 hover:bg-amber-200 text-amber-950 font-pixel text-xs rounded border-2 border-amber-900 pixel-shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <HelpCircle className="w-4 h-4 text-amber-700" />
                    {currentQ.noLabel}
                  </button>
                </div>
              )}

              {/* Question 5: The Ultimate Choice (Me / Corn / Pooping / Cutting off my head) */}
              {currentQ.trickType === 'ultimate_choice' && (
                <div className="w-full space-y-4">
                  {/* The ONE and only true choice: bony */}
                  <div className="flex justify-center">
                    <button
                      id="q5-bony-btn"
                      onClick={handlePassQuestion}
                      className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-pink-600 via-rose-500 to-pink-600 hover:from-pink-700 hover:to-rose-700 text-white font-pixel text-sm rounded-xl border-4 border-pink-950 pixel-button pixel-shadow-lg flex items-center justify-center gap-2.5 animate-pulse cursor-pointer group"
                    >
                      <Sparkles className="w-5 h-5 text-amber-300 animate-spin" />
                      <span className="text-base tracking-wide">Me (bony) 🦆💚</span>
                      <Heart className="w-5 h-5 fill-white group-hover:scale-125 transition-transform" />
                    </button>
                  </div>

                  <p className="text-[11px] font-pixel text-pink-700 text-center">
                    or try one of these silly things... if you can even choose them! 😜
                  </p>

                  {/* The 3 impossible trick choices */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    {/* Trick Option 1: Corn 🌽 */}
                    <div className="relative flex justify-center">
                      <button
                        id="q5-corn-btn"
                        onClick={handleCornAttempt}
                        onMouseEnter={handleCornAttempt}
                        onTouchStart={handleCornAttempt}
                        style={{
                          transform: `translate(${cornPos.x}px, ${cornPos.y}px)`,
                          transition: 'transform 0.12s ease-out',
                        }}
                        className="w-full py-3 bg-amber-100 hover:bg-amber-200 text-amber-950 font-pixel text-xs rounded-lg border-2 border-amber-900 pixel-shadow-sm cursor-pointer select-none"
                      >
                        Corn 🌽
                      </button>
                    </div>

                    {/* Trick Option 2: Pooping 💩 */}
                    <div className="relative flex justify-center">
                      <button
                        id="q5-poop-btn"
                        onClick={handlePoopAttempt}
                        onMouseEnter={handlePoopAttempt}
                        onTouchStart={handlePoopAttempt}
                        style={{
                          transform: `translate(${poopPos.x}px, ${poopPos.y}px) scale(${poopShrunk ? 0.75 : 1})`,
                          transition: 'transform 0.12s ease-out, scale 0.2s ease',
                        }}
                        className="w-full py-3 bg-amber-200 hover:bg-amber-300 text-stone-900 font-pixel text-xs rounded-lg border-2 border-stone-800 pixel-shadow-sm cursor-pointer select-none"
                      >
                        Pooping 💩
                      </button>
                    </div>

                    {/* Trick Option 3: Cutting off my head 🔪 */}
                    <div className="relative flex justify-center">
                      <button
                        id="q5-knife-btn"
                        onClick={handleKnifeAttempt}
                        onMouseEnter={handleKnifeAttempt}
                        className={`w-full py-3 font-pixel text-xs rounded-lg border-2 pixel-shadow-sm cursor-pointer select-none transition-all ${
                          knifeBlocked
                            ? 'bg-red-500 text-white border-red-950 scale-95'
                            : 'bg-rose-100 hover:bg-rose-200 text-rose-950 border-rose-900'
                        }`}
                      >
                        {knifeBlocked ? '🛡️ BLOCKED!' : 'Cutting off my head 🔪'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Funny dynamic feedback bubbles */}
              {ultimateTaunt && (
                <div className="mt-3 bg-rose-200 border-2 border-rose-900 text-rose-950 text-xs px-3 py-1.5 rounded-full font-bold animate-bounce text-center">
                  {ultimateTaunt}
                </div>
              )}
              {runawayTaunt && (
                <div className="mt-3 bg-pink-200 border-2 border-pink-900 text-pink-950 text-xs px-3 py-1.5 rounded-full font-bold animate-pulse">
                  {runawayTaunt}
                </div>
              )}
              {growthTaunt && (
                <div className="mt-3 bg-rose-200 border-2 border-rose-900 text-rose-950 text-xs px-3 py-1.5 rounded-full font-bold">
                  {growthTaunt}
                </div>
              )}
              {teleportTaunt && (
                <div className="mt-3 bg-purple-200 border-2 border-purple-900 text-purple-950 text-xs px-3 py-1.5 rounded-full font-bold">
                  {teleportTaunt}
                </div>
              )}
            </div>

            {/* Skip option for flexibility */}
            <div className="flex items-center justify-between text-xs text-pink-600 pt-2 border-t border-pink-200">
              <span className="flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                Truth detection strictly active
              </span>
              {onSkip && (
                <button
                  id="skip-quiz-btn"
                  onClick={onSkip}
                  className="underline hover:text-pink-900 cursor-pointer text-[11px]"
                >
                  Skip directly to Sanctuary →
                </button>
              )}
            </div>
          </div>
        ) : (
          /* Verification Success Screen */
          <div className="text-center py-4 space-y-5">
            <div className="w-20 h-20 bg-pink-500 border-4 border-pink-950 rounded-full mx-auto flex items-center justify-center pixel-shadow-lg animate-bounce">
              <ShieldCheck className="w-12 h-12 text-white" />
            </div>

            <div>
              <span className="font-pixel text-xs uppercase bg-green-500 text-white px-2.5 py-1 rounded border-2 border-green-950 pixel-shadow-sm inline-block mb-2">
                VERIFIED 100% TEA & BONY SOULMATE
              </span>
              <h2 className="font-pixel text-xl sm:text-2xl text-pink-950 font-bold">
                HAPPY BIRTHDAY, TEA! 🎂💖
              </h2>
              <p className="text-pink-800 text-sm mt-2 max-w-sm mx-auto font-medium">
                The jury (your silly boy duck bony) has verified that you love me even more than sweet corn, and that my head is safe for another day!
              </p>
            </div>

            <div className="bg-pink-100 border-2 border-pink-400 rounded-lg p-4 text-xs text-pink-900 font-pixel leading-relaxed">
              ✨ Welcome to your private Birthday Love Sanctuary! Explore our 215+ day stopwatch, shared memories, the 11,400 km China-to-U.S.A distance map, eternal flower bouquet, love letter, and the Kiss Clicker! 🦆💚🐸
            </div>

            <button
              id="enter-sanctuary-btn"
              onClick={() => {
                sounds.playVictory();
                onComplete();
              }}
              className="w-full py-4 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-sm rounded border-3 border-pink-950 pixel-button flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>ENTER OUR LOVE SANCTUARY</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>

      {/* Riddle Modal for Question 4 */}
      {showRiddleModal && currentQ.riddle && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-amber-50 border-4 border-amber-950 rounded-lg pixel-shadow-lg p-6 max-w-md w-full animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-2 mb-3">
              <span className="font-pixel text-xs bg-amber-600 text-white px-2 py-0.5 rounded border border-amber-950">
                GUARDIAN RIDDLE
              </span>
              <span className="text-xs font-bold text-amber-900">Prove your love to proceed!</span>
            </div>

            <p className="font-pixel text-xs sm:text-sm text-amber-950 leading-relaxed mb-4">
              "{currentQ.riddle.question}"
            </p>

            {showRiddleHint && (
              <div className="bg-amber-100 border border-amber-400 p-2.5 rounded text-xs text-amber-900 mb-3 italic">
                💡 Hint: {currentQ.riddle.hint}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 mb-4">
              {currentQ.riddle.options.map((opt, i) => (
                <button
                  key={i}
                  id={`riddle-opt-${i}`}
                  onClick={() => handleRiddleAnswer(opt)}
                  className={`p-3 text-xs font-pixel rounded border-2 border-amber-900 transition-all text-center ${
                    selectedRiddleOption === opt
                      ? opt === currentQ.riddle?.answer
                        ? 'bg-green-300 text-green-950 font-bold border-green-900'
                        : 'bg-red-200 text-red-950'
                      : 'bg-white hover:bg-amber-100 text-amber-950'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>

            {riddleFeedback && (
              <p className="text-xs font-bold text-center text-pink-800 mb-3 bg-pink-100 p-2 rounded border border-pink-300">
                {riddleFeedback}
              </p>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-amber-200">
              {!showRiddleHint ? (
                <button
                  id="riddle-hint-btn"
                  onClick={() => setShowRiddleHint(true)}
                  className="text-xs text-amber-700 underline font-medium hover:text-amber-900"
                >
                  Need a hint? 💡
                </button>
              ) : (
                <span className="text-xs text-amber-600">Hint unlocked!</span>
              )}

              <button
                id="riddle-close-btn"
                onClick={() => setShowRiddleModal(false)}
                className="text-xs text-amber-800 font-semibold px-2 py-1 hover:bg-amber-200 rounded"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
