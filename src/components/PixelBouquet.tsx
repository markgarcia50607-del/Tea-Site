import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { Sparkles, Heart, Gift, Plus, RefreshCw, X, Check } from 'lucide-react';
import { FlowerItem } from '../types';
import { sounds } from '../utils/audio';

// Path of generated pixel bouquet
const BOUQUET_IMG = '/src/assets/images/pixel_bouquet_1789436542627.jpg';

interface PixelBouquetProps {
  flowers: FlowerItem[];
  onAddFlower: (flower: FlowerItem) => void;
  onBack: () => void;
}

export const PixelBouquet: React.FC<PixelBouquetProps> = ({ flowers, onAddFlower, onBack }) => {
  const [selectedFlower, setSelectedFlower] = useState<FlowerItem | null>(null);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const [showAddCustom, setShowAddCustom] = useState(false);

  // Pluck a petal interactive state
  const [petalCount, setPetalCount] = useState(7);
  const [petalMessage, setPetalMessage] = useState<string | null>(null);

  // Custom flower form
  const [customName, setCustomName] = useState('');
  const [customColor, setCustomColor] = useState('#f43f5e');
  const [customMessage, setCustomMessage] = useState('');
  const [customCouponTitle, setCustomCouponTitle] = useState('');
  const [customCouponDesc, setCustomCouponDesc] = useState('');

  const handleFlowerClick = (flower: FlowerItem) => {
    sounds.playBlip(680);
    setRevealedIds(prev => new Set(prev).add(flower.id));
    setSelectedFlower(flower);
    confetti({
      particleCount: 35,
      spread: 50,
      origin: { y: 0.6 },
      colors: [flower.color, '#fbcfe8', '#fda4af'],
    });
  };

  const handlePluckPetal = () => {
    if (petalCount <= 0) {
      sounds.playVictory();
      setPetalMessage("The final verdict is in: He loves you to infinity and beyond! Forever & always! 💖");
      return;
    }
    sounds.playBlip(500 + petalCount * 50);
    const newCount = petalCount - 1;
    setPetalCount(newCount);
    if (newCount === 0) {
      sounds.playVictory();
      setPetalMessage("Final petal plucked! Verdict: HE LOVES YOU TO INFINITY & BEYOND! 🦆💚🐸");
      confetti({ particleCount: 60, spread: 70 });
    } else {
      const texts = [
        "He loves me... 🌸",
        "He loves me LOTS! 💕",
        "He loves my smile! ✨",
        "He loves holding my hand! 🤝",
        "He's crazy about me! 🥰",
        "He loves me forever! 💖",
      ];
      setPetalMessage(texts[newCount % texts.length]);
    }
  };

  const handleResetPetals = () => {
    sounds.playBlip(450);
    setPetalCount(7);
    setPetalMessage(null);
  };

  const handleCreateCustomFlower = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim() || !customMessage.trim()) return;

    sounds.playVictory();
    const newFl: FlowerItem = {
      id: `fl-${Date.now()}`,
      name: customName.trim(),
      color: customColor,
      petalCount: 6,
      message: customMessage.trim(),
      couponTitle: customCouponTitle.trim() || '🎟️ Sweet Surprise Voucher',
      couponDescription: customCouponDesc.trim() || 'Good for any treat or favor your heart desires!',
      isRevealed: true,
    };

    onAddFlower(newFl);
    setRevealedIds(prev => new Set(prev).add(newFl.id));
    setShowAddCustom(false);
    setCustomName('');
    setCustomMessage('');
    setCustomCouponTitle('');
    setCustomCouponDesc('');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12 animate-in fade-in">
      {/* Header back button */}
      <div className="flex items-center justify-between">
        <button
          id="bouquet-back-btn"
          onClick={() => {
            sounds.playBlip(500);
            onBack();
          }}
          className="px-3 py-1.5 bg-pink-200 hover:bg-pink-300 text-pink-950 font-pixel text-xs rounded border-2 border-pink-900 pixel-shadow-sm flex items-center gap-1.5"
        >
          ← Back to Hub
        </button>

        <button
          id="bouquet-add-flower-btn"
          onClick={() => {
            sounds.playBlip(650);
            setShowAddCustom(true);
          }}
          className="px-3 py-1.5 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-xs rounded border-2 border-pink-950 pixel-button flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Plant New Love Flower</span>
        </button>
      </div>

      {/* Main Bouquet Showcase Banner */}
      <div className="bg-pink-50 border-4 border-pink-900 rounded-xl pixel-shadow-lg p-6 text-center relative overflow-hidden">
        <div className="max-w-2xl mx-auto flex flex-col items-center">
          <div className="w-48 h-48 sm:w-56 sm:h-56 rounded-xl border-4 border-pink-950 overflow-hidden pixel-shadow-lg mb-4 bg-pink-100">
            <img
              src={BOUQUET_IMG}
              alt="Pixel Bouquet of Roses and Lilies"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
            />
          </div>

          <h2 className="font-pixel text-lg sm:text-2xl text-pink-950 mb-1">
            ETERNAL PIXEL BOUQUET
          </h2>
          <p className="text-xs sm:text-sm text-pink-700 font-medium max-w-lg mb-4">
            These flowers will never wilt or fade, just like my feelings for you. Tap each blooming flower below to uncover a secret love note & redeemable coupon!
          </p>

          <div className="inline-flex items-center gap-2 bg-pink-200/80 border-2 border-pink-800 px-3.5 py-1.5 rounded-full text-xs font-pixel text-pink-950">
            <Sparkles className="w-3.5 h-3.5 text-pink-600" />
            <span>{revealedIds.size} / {flowers.length} Flowers Discovered</span>
          </div>
        </div>
      </div>

      {/* Interactive Flowers Field Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {flowers.map((fl, idx) => {
          const isRevealed = revealedIds.has(fl.id);

          return (
            <button
              key={fl.id}
              id={`flower-item-${fl.id}`}
              onClick={() => handleFlowerClick(fl)}
              className={`p-4 rounded-xl border-3 border-pink-900 pixel-shadow text-left transition-all duration-200 cursor-pointer flex flex-col justify-between group relative ${
                isRevealed
                  ? 'bg-pink-100/90 hover:bg-pink-200'
                  : 'bg-white hover:bg-pink-50'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-2.5">
                  <div
                    style={{ backgroundColor: fl.color }}
                    className="w-10 h-10 rounded-lg border-2 border-pink-950 flex items-center justify-center text-xl pixel-shadow-sm group-hover:scale-110 transition-transform"
                  >
                    🌸
                  </div>
                  <div>
                    <h3 className="font-pixel text-xs text-pink-950 font-bold">
                      {fl.name}
                    </h3>
                    <span className="text-[11px] text-pink-700 font-medium">
                      {isRevealed ? 'Revealed Message' : 'Click to bloom! ✨'}
                    </span>
                  </div>
                </div>

                <div className="text-xs">
                  {isRevealed ? (
                    <span className="text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full font-bold border border-emerald-300">
                      Opened
                    </span>
                  ) : (
                    <span className="text-pink-700 bg-pink-100 px-2 py-0.5 rounded-full font-bold border border-pink-300 animate-pulse">
                      Tap Me
                    </span>
                  )}
                </div>
              </div>

              <div className="bg-white/80 border border-pink-200 rounded p-2.5 text-xs text-pink-900 italic line-clamp-2">
                {isRevealed ? fl.message : '🌸 "A secret love message is hidden inside this bloom..."'}
              </div>

              <div className="mt-3 pt-2 border-t border-dashed border-pink-300 flex items-center justify-between text-[11px] text-pink-700 font-semibold">
                <span className="flex items-center gap-1">
                  <Gift className="w-3.5 h-3.5 text-rose-600" />
                  {fl.couponTitle}
                </span>
                <span>View →</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Mini-Game: Pluck a Petal */}
      <div className="bg-pink-100/90 border-3 border-pink-900 rounded-xl pixel-shadow p-6 text-center">
        <h3 className="font-pixel text-xs sm:text-sm text-pink-950 font-bold mb-1 flex items-center justify-center gap-2">
          <span>🌼</span>
          PLUCK A PETAL FORTUNE
          <span>🌼</span>
        </h3>
        <p className="text-xs text-pink-700 mb-4">
          Petals remaining on the daisy: <strong className="text-pink-950 font-pixel">{petalCount}</strong>
        </p>

        {petalMessage && (
          <div className="bg-white border-2 border-pink-900 rounded-lg p-3.5 max-w-md mx-auto mb-4 font-bold text-xs sm:text-sm text-pink-950 animate-bounce">
            {petalMessage}
          </div>
        )}

        <div className="flex items-center justify-center gap-3">
          <button
            id="pluck-petal-btn"
            onClick={handlePluckPetal}
            className="px-5 py-2.5 bg-rose-500 hover:bg-rose-600 text-white font-pixel text-xs rounded border-2 border-pink-950 pixel-button cursor-pointer"
          >
            Pluck A Petal 🌸
          </button>
          {petalCount === 0 && (
            <button
              id="reset-petals-btn"
              onClick={handleResetPetals}
              className="px-3.5 py-2.5 bg-pink-200 hover:bg-pink-300 text-pink-950 text-xs font-semibold rounded border border-pink-900 flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Pluck Again</span>
            </button>
          )}
        </div>
      </div>

      {/* Flower Details & Love Coupon Modal */}
      {selectedFlower && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-pink-50 border-4 border-pink-950 rounded-xl pixel-shadow-lg max-w-md w-full p-6 relative">
            <button
              onClick={() => setSelectedFlower(null)}
              className="absolute top-3 right-3 w-8 h-8 bg-pink-200 hover:bg-pink-300 border-2 border-pink-900 rounded-full flex items-center justify-center text-pink-950"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center mb-4">
              <div
                style={{ backgroundColor: selectedFlower.color }}
                className="w-16 h-16 rounded-full border-3 border-pink-950 mx-auto flex items-center justify-center text-3xl mb-2 pixel-shadow-sm"
              >
                🌺
              </div>
              <h3 className="font-pixel text-base text-pink-950 font-bold">
                {selectedFlower.name}
              </h3>
            </div>

            {/* The Heartfelt Love Message */}
            <div className="bg-white border-2 border-pink-300 rounded-lg p-4 mb-4 text-xs sm:text-sm text-pink-950 leading-relaxed italic shadow-inner">
              "{selectedFlower.message}"
            </div>

            {/* Redeemable Love Coupon Card */}
            <div className="bg-amber-100 border-2 border-dashed border-amber-800 rounded-lg p-4 relative">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-pixel text-xs text-amber-950 font-bold">
                  {selectedFlower.couponTitle}
                </span>
              </div>
              <p className="text-xs text-amber-900 font-medium">
                {selectedFlower.couponDescription}
              </p>
              <div className="mt-2 flex items-center justify-between text-[10px] text-amber-700 font-mono">
                <span>Valid: Forever & Always</span>
                <span>No Expiration Date ❤️</span>
              </div>
            </div>

            <div className="mt-5 text-center">
              <button
                onClick={() => setSelectedFlower(null)}
                className="px-6 py-2.5 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-xs rounded border-2 border-pink-950 pixel-button"
              >
                Tuck Bloom in Pocket 💕
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Custom Flower Modal */}
      {showAddCustom && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-pink-50 border-4 border-pink-950 rounded-xl pixel-shadow-lg max-w-md w-full p-6">
            <div className="flex items-center justify-between border-b-2 border-pink-200 pb-3 mb-4">
              <h3 className="font-pixel text-xs sm:text-sm text-pink-950 font-bold">
                Plant A Custom Love Flower
              </h3>
              <button onClick={() => setShowAddCustom(false)} className="text-pink-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCustomFlower} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-pink-900 block mb-1">Flower Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Midnight Daisy"
                  value={customName}
                  onChange={e => setCustomName(e.target.value)}
                  className="w-full bg-white border-2 border-pink-900 rounded p-2 text-xs text-pink-950"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-pink-900 block mb-1">Petal Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={customColor}
                    onChange={e => setCustomColor(e.target.value)}
                    className="w-10 h-10 rounded border-2 border-pink-900 cursor-pointer"
                  />
                  <span className="text-xs font-mono text-pink-800">{customColor}</span>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-pink-900 block mb-1">Secret Love Message</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Write something that will melt her heart..."
                  value={customMessage}
                  onChange={e => setCustomMessage(e.target.value)}
                  className="w-full bg-white border-2 border-pink-900 rounded p-2 text-xs text-pink-950"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-pink-900 block mb-1">Coupon Title</label>
                <input
                  type="text"
                  placeholder="e.g. 🎟️ Free Boba Run"
                  value={customCouponTitle}
                  onChange={e => setCustomCouponTitle(e.target.value)}
                  className="w-full bg-white border-2 border-pink-900 rounded p-2 text-xs text-pink-950"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-pink-900 block mb-1">Coupon Description</label>
                <input
                  type="text"
                  placeholder="e.g. Anytime, anywhere, I will deliver your favorite milk tea!"
                  value={customCouponDesc}
                  onChange={e => setCustomCouponDesc(e.target.value)}
                  className="w-full bg-white border-2 border-pink-900 rounded p-2 text-xs text-pink-950"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-pink-200">
                <button
                  type="button"
                  onClick={() => setShowAddCustom(false)}
                  className="px-3 py-1.5 bg-gray-200 text-gray-800 text-xs rounded border border-gray-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-xs rounded border-2 border-pink-950 pixel-button"
                >
                  Plant in Bouquet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
