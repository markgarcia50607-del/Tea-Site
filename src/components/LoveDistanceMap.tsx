import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { ArrowLeft, Compass, Heart, Plane, Sparkles, Clock, Globe2, Send } from 'lucide-react';
import { sounds } from '../utils/audio';

interface LoveDistanceMapProps {
  onBack: () => void;
}

export const LoveDistanceMap: React.FC<LoveDistanceMapProps> = ({ onBack }) => {
  const [chinaTime, setChinaTime] = useState('');
  const [usaTime, setUsaTime] = useState('');
  const [sentSignal, setSentSignal] = useState(false);
  const [signalCount, setSignalCount] = useState(0);

  // Live dual clocks for China and U.S.A
  useEffect(() => {
    const updateTimes = () => {
      const now = new Date();
      // China (Asia/Shanghai UTC+8)
      const cStr = now.toLocaleTimeString('en-US', {
        timeZone: 'Asia/Shanghai',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      });
      // U.S.A (America/Los_Angeles UTC-7)
      const uStr = now.toLocaleTimeString('en-US', {
        timeZone: 'America/Los_Angeles',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      });
      setChinaTime(cStr);
      setUsaTime(uStr);
    };

    updateTimes();
    const timer = setInterval(updateTimes, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleSendLoveSignal = () => {
    sounds.playVictory();
    setSentSignal(true);
    setSignalCount(c => c + 1);
    confetti({
      particleCount: 50,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#f43f5e', '#ec4899', '#38bdf8', '#fbbf24'],
    });
    setTimeout(() => setSentSignal(false), 2400);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12 animate-in fade-in">
      {/* Top Back Navigation */}
      <div className="flex items-center justify-between">
        <button
          id="distance-back-btn"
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
          <span className="font-pixel text-[11px] bg-pink-600 text-white px-2.5 py-1 rounded border border-pink-950 pixel-shadow-sm flex items-center gap-1">
            <Globe2 className="w-3.5 h-3.5" />
            <span>TRANSPACIFIC LOVE BEACON</span>
          </span>
        </div>
      </div>

      {/* Main Map Billboard */}
      <div className="bg-pink-50 border-4 border-pink-900 rounded-2xl pixel-shadow-lg p-6 sm:p-8 relative overflow-hidden">
        <div className="text-center max-w-xl mx-auto mb-6">
          <div className="flex items-center justify-center gap-2 mb-1">
            <span className="text-2xl">🇨🇳</span>
            <Heart className="w-5 h-5 fill-rose-500 text-pink-700 animate-pulse" />
            <span className="text-2xl">🇺🇸</span>
          </div>

          <h2 className="font-pixel text-lg sm:text-2xl text-pink-950 mb-1">
            OUR LOVE DISTANCE MAP
          </h2>
          <p className="text-xs sm:text-sm text-pink-700 font-medium">
            From U.S.A to China: 11,438 km across the globe.
          </p>
        </div>

        {/* Dual Live Clocks */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto mb-6">
          {/* Tea's Clock (China) */}
          <div className="bg-pink-100 border-3 border-pink-900 rounded-xl p-4 pixel-shadow-sm flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-pink-300 border-2 border-pink-950 flex items-center justify-center text-2xl">
              🐸
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-pixel text-xs text-pink-950 font-bold">TEA'S TIME</span>
                <span className="text-[10px] bg-red-100 text-red-800 font-bold px-1.5 py-0.2 rounded border border-red-300">
                  CHINA 🇨🇳
                </span>
              </div>
              <div className="font-pixel text-lg sm:text-xl text-pink-950 font-extrabold tracking-wider">
                {chinaTime || 'Loading...'}
              </div>
              <div className="text-[10px] text-pink-700 font-medium">China Time (UTC+8)</div>
            </div>
          </div>

          {/* bony's Clock (U.S.A) */}
          <div className="bg-sky-50 border-3 border-sky-950 rounded-xl p-4 pixel-shadow-sm flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-sky-200 border-2 border-sky-950 flex items-center justify-center text-2xl">
              🦆
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-pixel text-xs text-sky-950 font-bold">BONY'S TIME</span>
                <span className="text-[10px] bg-sky-200 text-sky-900 font-bold px-1.5 py-0.2 rounded border border-sky-400">
                  U.S.A 🇺🇸
                </span>
              </div>
              <div className="font-pixel text-lg sm:text-xl text-sky-950 font-extrabold tracking-wider">
                {usaTime || 'Loading...'}
              </div>
              <div className="text-[10px] text-sky-800 font-medium">U.S.A Time (UTC-7)</div>
            </div>
          </div>
        </div>

        {/* Visual Pixel World Map Graphic */}
        <div className="bg-sky-950 border-4 border-pink-900 rounded-xl p-4 sm:p-6 relative overflow-hidden min-h-[300px] flex flex-col justify-between text-white">
          {/* Subtle star & constellation background */}
          <div className="absolute inset-0 opacity-25 pointer-events-none text-xs leading-loose">
            ✨ &nbsp;&nbsp; ⋆ &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ✨ &nbsp;&nbsp;&nbsp;&nbsp; ⋆ &nbsp;&nbsp;&nbsp;&nbsp; ✨
            <br />
            &nbsp;&nbsp;&nbsp;&nbsp; ⋆ &nbsp;&nbsp;&nbsp;&nbsp; ✨ &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ⋆ &nbsp;&nbsp;&nbsp;&nbsp; ✨
          </div>

          {/* Top stats overlay */}
          <div className="flex flex-wrap items-center justify-between gap-2 z-10">
            <div className="bg-pink-900/80 border border-pink-400 px-3 py-1 rounded text-[11px] font-pixel text-pink-100 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-pink-300" />
              <span>Great-Circle Distance: 11,438 km (7,107 miles)</span>
            </div>

            <div className="bg-pink-900/80 border border-pink-400 px-3 py-1 rounded text-[11px] font-pixel text-pink-100 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-pink-300" />
              <span>Time Difference: 15 Hours Apart</span>
            </div>
          </div>

          {/* Interactive Visual Flight Arc */}
          <div className="relative my-10 z-10">
            {/* SVG Flight trajectory arc */}
            <svg
              className="w-full h-36"
              viewBox="0 0 800 160"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#ec4899" />
                  <stop offset="50%" stopColor="#fbbf24" />
                  <stop offset="100%" stopColor="#38bdf8" />
                </linearGradient>
              </defs>

              {/* Ocean Wave decorative line */}
              <path
                d="M 50 140 Q 400 110 750 140"
                stroke="#1e293b"
                strokeWidth="4"
                strokeDasharray="4 8"
              />

              {/* Main Flight Path Arc */}
              <path
                d="M 120 120 Q 400 10 680 120"
                stroke="url(#lineGrad)"
                strokeWidth="3.5"
                strokeDasharray="6 6"
                className="animate-pulse"
              />

              {/* Animated Flight Point */}
              <circle cx="400" cy="65" r="7" fill="#fb7185" className="animate-ping" />
              <circle cx="400" cy="65" r="5" fill="#ffffff" />
            </svg>

            {/* Left Pin: China (Tea) */}
            <div className="absolute -bottom-2 left-6 sm:left-14 flex flex-col items-center">
              <div className="w-12 h-12 bg-pink-500 border-2 border-white rounded-full flex items-center justify-center text-2xl pixel-shadow-sm animate-bounce">
                🐸
              </div>
              <div className="bg-pink-950/90 border border-pink-400 px-2 py-1 rounded text-center mt-1">
                <span className="font-pixel text-[10px] text-pink-200 block font-bold">TEA 🇨🇳</span>
                <span className="text-[9px] text-pink-300">China</span>
              </div>
            </div>

            {/* Center: Transpacific Love Flight Status */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none">
              <div className="bg-black/70 border-2 border-pink-400 px-3 py-1 rounded-full flex items-center gap-1.5 font-pixel text-[10px] text-pink-200">
                <Plane className="w-3.5 h-3.5 text-pink-400 -rotate-12 animate-pulse" />
                <span>Pacific Ocean Flight Path</span>
              </div>
              <div className="text-[10px] text-pink-300 font-mono mt-1">
                ✈️ Transpacific Flight • 0 sec by love
              </div>
            </div>

            {/* Right Pin: U.S.A (bony) */}
            <div className="absolute -bottom-2 right-6 sm:right-14 flex flex-col items-center">
              <div className="w-12 h-12 bg-sky-500 border-2 border-white rounded-full flex items-center justify-center text-2xl pixel-shadow-sm animate-bounce">
                🦆
              </div>
              <div className="bg-sky-950/90 border border-sky-400 px-2 py-1 rounded text-center mt-1">
                <span className="font-pixel text-[10px] text-sky-200 block font-bold">BONY 🇺🇸</span>
                <span className="text-[9px] text-sky-300">U.S.A</span>
              </div>
            </div>
          </div>

          {/* Bottom Interactive Send Signal Control */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-800 z-10">
            <div className="text-xs text-slate-300 font-medium text-center sm:text-left">
              Hearts Distance: <strong className="text-pink-400 font-pixel">0 KM</strong> • Love Signal Speed: <strong className="text-pink-400 font-pixel">INSTANT</strong>
            </div>

            <button
              id="send-love-signal-btn"
              onClick={handleSendLoveSignal}
              className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white font-pixel text-xs rounded border-2 border-white pixel-button flex items-center gap-2 cursor-pointer active:scale-95 transition-transform"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Beam Love Signal Across Ocean! ({signalCount})</span>
            </button>
          </div>
        </div>

        {/* Signal feedback toast */}
        {sentSignal && (
          <div className="mt-4 bg-pink-100 border-2 border-pink-900 text-pink-950 text-xs font-bold p-3 rounded-lg text-center animate-bounce">
            ✈️💋 Love signal delivered from U.S.A to China! Tea's froggy heart just received 1,000,000 kisses!
          </div>
        )}
      </div>

      {/* Romantic Long Distance Manifesto Card */}
      <div className="bg-pink-50 border-3 border-pink-900 rounded-xl p-6 pixel-shadow-sm space-y-3">
        <h3 className="font-pixel text-sm text-pink-950 font-bold flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-pink-600" />
          A PROMISE ACROSS 11,400 KILOMETERS
        </h3>

        <p className="text-xs sm:text-sm text-pink-900 leading-relaxed font-rounded">
          "People say long distance is hard, and it is—wishing I could cook for you, hand you a cup of warm tea, give you your favorite sweet corn, or hold your hand while you beat impossible games. But every second spent waiting for you is worth it. Meeting you randomly in that mining world was the greatest coincidence of my life. From Mexico to China, my heart chose you, Tea. One day soon, the map will say 0 km, and I won't let go of you."
        </p>

        <div className="text-right text-xs font-pixel text-pink-700">
          - Forever yours, bony 🦆💚🐸
        </div>
      </div>
    </div>
  );
};
