import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ExternalLink,
  Maximize2,
  Minimize2,
  Volume2,
} from 'lucide-react';
import { sounds } from '../utils/audio';

interface LoveBookViewProps {
  onBack: () => void;
}

export const LoveBookView: React.FC<LoveBookViewProps> = ({ onBack }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="max-w-6xl mx-auto space-y-5 pb-10 animate-in fade-in">
      {/* Header Bar */}
      <div className="bg-amber-50 border-4 border-pink-900 rounded-2xl pixel-shadow-lg p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <button
              id="storybook-back-btn"
              onClick={() => {
                sounds.playBlip(600);
                onBack();
              }}
              className="px-3 py-2 bg-pink-200 hover:bg-pink-300 text-pink-950 font-pixel text-[11px] rounded-xl border-2 border-pink-900 pixel-shadow-sm flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Hub</span>
            </button>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-pixel text-[9px] bg-amber-600 text-white px-2 py-0.5 rounded border border-amber-950 inline-flex items-center gap-1">
                  <BookOpen className="w-3 h-3" />
                  3D POP-UP BOOK
                </span>
                <span className="font-pixel text-[9px] bg-rose-500 text-white px-2 py-0.5 rounded border border-rose-950 inline-flex items-center gap-1">
                  <Volume2 className="w-3 h-3" />
                  VOICE AUDIO · EN / 中文
                </span>
              </div>
              <h1 className="font-pixel text-base sm:text-2xl text-pink-950 font-bold mt-1">
                THE DUCK AND THE FROG
              </h1>
              <p className="text-xs sm:text-sm text-pink-800 mt-0.5">
                An interactive storybook I made for you about our love, our story, and all our future plans together — turn the pages with sound on.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              id="storybook-expand-btn"
              onClick={() => {
                sounds.playBlip(680);
                setExpanded((prev) => !prev);
              }}
              className="px-3 py-2 bg-white hover:bg-amber-100 text-pink-950 font-pixel text-[10px] rounded-xl border-2 border-pink-900 pixel-shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              {expanded ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Compact</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Taller View</span>
                </>
              )}
            </button>

            <a
              id="storybook-open-full-link"
              href="/duck-and-frog/index.html"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 bg-rose-500 hover:bg-rose-600 text-white font-pixel text-[10px] rounded-xl border-3 border-pink-950 pixel-button flex items-center gap-1.5"
            >
              <span>Full Page</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Interactive 3D Love Book Frame */}
      <div className="bg-amber-950 border-4 border-pink-900 rounded-2xl pixel-shadow-lg overflow-hidden">
        <iframe
          id="duck-and-frog-iframe"
          src="/duck-and-frog/index.html"
          title="The Duck and the Frog — Interactive 3D Love Book"
          allow="autoplay; fullscreen"
          allowFullScreen
          className={`w-full border-0 bg-amber-950 transition-all duration-300 ${
            expanded
              ? 'h-[88vh] min-h-[700px]'
              : 'h-[76vh] min-h-[540px] max-h-[820px]'
          }`}
        />
      </div>

      {/* Tip Bar */}
      <div className="bg-pink-50 border-2 border-pink-300 rounded-xl px-4 py-2.5 text-center text-xs text-pink-900">
        Tip: Click <span className="font-bold">Open the book</span> to start the voice narration, tap <span className="font-bold">中文</span> inside the top corner to switch languages, and use <span className="font-bold">Full Page</span> above for an edge-to-edge reading experience.
      </div>
    </div>
  );
};
