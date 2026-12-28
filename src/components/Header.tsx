import React from 'react';
import { Volume2, VolumeX, RotateCcw, Heart, Sparkles, Gamepad2, ShieldAlert } from 'lucide-react';
import { sounds } from '../utils/audio';

interface HeaderProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onRestartQuiz: () => void;
  onOpenResetModal: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  inQuizMode?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onSelectTab,
  onRestartQuiz,
  onOpenResetModal,
  isMuted,
  onToggleMute,
  inQuizMode = false,
}) => {
  return (
    <header className="w-full bg-pink-200/90 backdrop-blur-sm border-b-4 border-pink-900 sticky top-0 z-50 px-3 py-2.5 shadow-md">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
        {/* Logo / Brand */}
        <button
          id="header-home-btn"
          onClick={() => {
            sounds.playBlip(700);
            onSelectTab('home');
          }}
          className="flex items-center gap-2.5 text-left group transition-transform hover:scale-105"
        >
          <div className="w-10 h-10 bg-pink-500 border-2 border-pink-950 flex items-center justify-center pixel-shadow-sm rounded-sm text-white">
            <Heart className="w-6 h-6 fill-white text-pink-700 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-1">
              <span className="font-pixel text-xs sm:text-sm text-pink-950 tracking-wider font-bold">
                TEA & BONY
              </span>
              <Sparkles className="w-3.5 h-3.5 text-pink-600 hidden sm:inline" />
            </div>
            <p className="text-[11px] font-medium text-pink-800 hidden sm:block">
              China 🇨🇳 ➔ U.S.A 🇺🇸 • 🦆💚🐸
            </p>
          </div>
        </button>

        {/* Navigation Shortcut Tabs */}
        {!inQuizMode && (
          <nav className="hidden lg:flex items-center gap-1">
            <button
              onClick={() => onSelectTab('timer')}
              className={`px-2 py-1 rounded text-[11px] font-pixel transition-colors ${
                currentTab === 'timer' ? 'bg-pink-600 text-white' : 'text-pink-950 hover:bg-pink-300'
              }`}
            >
              Stopwatch
            </button>
            <button
              onClick={() => onSelectTab('distance')}
              className={`px-2 py-1 rounded text-[11px] font-pixel transition-colors ${
                currentTab === 'distance' ? 'bg-sky-600 text-white' : 'text-pink-950 hover:bg-pink-300'
              }`}
            >
              Distance
            </button>
            <button
              onClick={() => onSelectTab('recap')}
              className={`px-2 py-1 rounded text-[11px] font-pixel transition-colors flex items-center gap-1 ${
                currentTab === 'recap' ? 'bg-purple-600 text-white' : 'text-pink-950 hover:bg-pink-300'
              }`}
            >
              <span>Wrapped</span>
            </button>
            <button
              onClick={() => onSelectTab('videos')}
              className={`px-2 py-1 rounded text-[11px] font-pixel transition-colors flex items-center gap-1 ${
                currentTab === 'videos' ? 'bg-rose-600 text-white' : 'text-pink-950 hover:bg-pink-300'
              }`}
            >
              <span>Videos</span>
            </button>
            <button
              onClick={() => onSelectTab('storybook')}
              className={`px-2 py-1 rounded text-[11px] font-pixel transition-colors flex items-center gap-1 ${
                currentTab === 'storybook' ? 'bg-amber-600 text-white' : 'text-pink-950 hover:bg-pink-300'
              }`}
            >
              <span>Book</span>
            </button>
            <button
              onClick={() => onSelectTab('album')}
              className={`px-2 py-1 rounded text-[11px] font-pixel transition-colors ${
                currentTab === 'album' ? 'bg-pink-600 text-white' : 'text-pink-950 hover:bg-pink-300'
              }`}
            >
              Album
            </button>
            <button
              onClick={() => onSelectTab('bouquet')}
              className={`px-2 py-1 rounded text-[11px] font-pixel transition-colors ${
                currentTab === 'bouquet' ? 'bg-pink-600 text-white' : 'text-pink-950 hover:bg-pink-300'
              }`}
            >
              Bouquet
            </button>
            <button
              onClick={() => onSelectTab('letters')}
              className={`px-2 py-1 rounded text-[11px] font-pixel transition-colors ${
                currentTab === 'letters' ? 'bg-pink-600 text-white' : 'text-pink-950 hover:bg-pink-300'
              }`}
            >
              Letters
            </button>
            <button
              onClick={() => onSelectTab('clicker')}
              className={`px-2 py-1 rounded text-[11px] font-pixel transition-colors ${
                currentTab === 'clicker' ? 'bg-rose-600 text-white' : 'text-pink-950 hover:bg-pink-300'
              }`}
            >
              Clicker
            </button>
            <button
              onClick={() => onSelectTab('cookie')}
              className={`px-2 py-1 rounded text-[11px] font-pixel transition-colors flex items-center gap-1 ${
                currentTab === 'cookie' ? 'bg-amber-600 text-white' : 'text-pink-950 hover:bg-pink-300'
              }`}
            >
              <span>Cookie</span>
              <span className="text-[10px]">🥠</span>
            </button>
          </nav>
        )}

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Reset App to Default Button (Code: 0415) */}
          <button
            id="header-reset-default-btn"
            onClick={() => {
              sounds.playBlip(400);
              onOpenResetModal();
            }}
            title="Reset app to default settings (Passcode required)"
            className="flex items-center gap-1 px-2.5 py-1.5 bg-rose-100 hover:bg-rose-200 text-rose-950 border-2 border-rose-900 rounded text-xs font-semibold pixel-shadow-sm transition-all active:translate-y-0.5"
          >
            <RotateCcw className="w-3.5 h-3.5 text-rose-700" />
            <span className="font-pixel text-[10px] hidden sm:inline">Reset</span>
          </button>

          {!inQuizMode && (
            <button
              id="header-restart-quiz-btn"
              onClick={() => {
                sounds.playBlip(550);
                onRestartQuiz();
              }}
              title="Replay joke questions"
              className="flex items-center gap-1 px-2.5 py-1.5 bg-pink-100 hover:bg-pink-300 text-pink-950 border-2 border-pink-900 rounded text-xs font-semibold pixel-shadow-sm transition-all active:translate-y-0.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Quiz</span>
            </button>
          )}

          {/* Sound Mute Toggle */}
          <button
            id="header-sound-toggle-btn"
            onClick={onToggleMute}
            title={isMuted ? "Unmute 8-bit sound" : "Mute 8-bit sound"}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-pink-50 hover:bg-pink-200 text-pink-950 border-2 border-pink-900 rounded text-xs font-bold pixel-shadow-sm transition-all active:translate-y-0.5"
          >
            {isMuted ? (
              <>
                <VolumeX className="w-4 h-4 text-pink-700" />
                <span className="font-silkscreen text-[11px] hidden sm:inline">MUTED</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 text-pink-700 animate-bounce" />
                <span className="font-silkscreen text-[11px] hidden sm:inline">SFX ON</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
