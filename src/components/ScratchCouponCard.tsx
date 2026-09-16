import React, { useRef, useEffect, useState, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { Sparkles, Gift, RotateCcw, Eye } from 'lucide-react';
import { sounds } from '../utils/audio';

interface ScratchCouponCardProps {
  couponTitle: string;
  couponDescription: string;
  flowerId: string;
  flowerName: string;
}

export const ScratchCouponCard: React.FC<ScratchCouponCardProps> = ({
  couponTitle,
  couponDescription,
  flowerId,
  flowerName,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDrawingRef = useRef(false);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);
  const soundThrottleRef = useRef<number>(0);

  const [isFullyRevealed, setIsFullyRevealed] = useState<boolean>(() => {
    return localStorage.getItem(`scratch_card_${flowerId}`) === 'true';
  });
  const [scratchPercent, setScratchPercent] = useState<number>(() => {
    return localStorage.getItem(`scratch_card_${flowerId}`) === 'true' ? 100 : 0;
  });

  // Render the metallic foil cover on canvas
  const initFoilCover = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Size canvas accurately to container
    const width = canvas.offsetWidth || 340;
    const height = canvas.offsetHeight || 130;
    canvas.width = width;
    canvas.height = height;

    // Reset composite operation
    ctx.globalCompositeOperation = 'source-over';

    // Metallic foil gradient
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#fbcfe8'); // Pink foil
    grad.addColorStop(0.25, '#f472b6');
    grad.addColorStop(0.5, '#fbcfe8');
    grad.addColorStop(0.75, '#f472b6');
    grad.addColorStop(1, '#fbcfe8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Decorative silver / gold shimmer stripes
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 4;
    for (let x = -height; x < width + height; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + height, height);
      ctx.stroke();
    }

    // Border
    ctx.strokeStyle = '#831843';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, width - 3, height - 3);

    // Scratch ticket banner text
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#831843';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('🪙 SCRATCH WITH FINGER OR MOUSE 🪙', width / 2, height / 2 - 14);

    ctx.fillStyle = '#9d174d';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('✨ Scratch to reveal secret love coupon! ✨', width / 2, height / 2 + 12);
  }, []);

  useEffect(() => {
    if (!isFullyRevealed) {
      initFoilCover();
    }
  }, [isFullyRevealed, initFoilCover]);

  // Handle window resizing to keep canvas aligned
  useEffect(() => {
    const handleResize = () => {
      if (!isFullyRevealed) {
        initFoilCover();
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isFullyRevealed, initFoilCover]);

  // Calculate percentage scratched
  const checkScratchPercentage = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    try {
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const pixels = imageData.data;
      let transparentCount = 0;
      const totalPixels = pixels.length / 4;

      // Sample every 4th pixel for performance
      for (let i = 3; i < pixels.length; i += 16) {
        if (pixels[i] < 128) {
          transparentCount++;
        }
      }

      const sampledTotal = totalPixels / 4;
      const percent = Math.min(100, Math.round((transparentCount / sampledTotal) * 100));
      setScratchPercent(percent);

      // Auto reveal at 40% cleared
      if (percent >= 40 && !isFullyRevealed) {
        handleRevealAll();
      }
    } catch (e) {
      // Ignore security errors if any
    }
  }, [isFullyRevealed]);

  const scratchAtPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineWidth = 36;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (lastPosRef.current) {
      ctx.beginPath();
      ctx.moveTo(lastPosRef.current.x, lastPosRef.current.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(x, y, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    lastPosRef.current = { x, y };

    // Throttled sound effect
    const now = Date.now();
    if (now - soundThrottleRef.current > 120) {
      sounds.playBlip(750 + Math.random() * 250);
      soundThrottleRef.current = now;
    }
  };

  const handlePointerDown = (clientX: number, clientY: number) => {
    isDrawingRef.current = true;
    lastPosRef.current = null;
    scratchAtPoint(clientX, clientY);
  };

  const handlePointerMove = (clientX: number, clientY: number) => {
    if (!isDrawingRef.current) return;
    scratchAtPoint(clientX, clientY);
    checkScratchPercentage();
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
    lastPosRef.current = null;
    checkScratchPercentage();
  };

  const handleRevealAll = () => {
    sounds.playVictory();
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.65 },
      colors: ['#fbbf24', '#f472b6', '#fda4af', '#fef08a'],
    });
    setIsFullyRevealed(true);
    setScratchPercent(100);
    localStorage.setItem(`scratch_card_${flowerId}`, 'true');
  };

  const handleResetScratch = () => {
    sounds.playBlip(550);
    localStorage.removeItem(`scratch_card_${flowerId}`);
    setIsFullyRevealed(false);
    setScratchPercent(0);
    setTimeout(() => {
      initFoilCover();
    }, 50);
  };

  return (
    <div className="space-y-2">
      {/* Scratch-off Ticket Container */}
      <div
        ref={containerRef}
        className="relative bg-gradient-to-r from-amber-100 via-amber-50 to-amber-100 border-2 border-dashed border-amber-800 rounded-xl p-4 overflow-hidden pixel-shadow-sm select-none"
      >
        {/* Ticket Left & Right Cutout Notches */}
        <div className="w-4 h-4 rounded-full bg-pink-50 border-r-2 border-amber-800 absolute -left-2.5 top-1/2 -translate-y-1/2" />
        <div className="w-4 h-4 rounded-full bg-pink-50 border-l-2 border-amber-800 absolute -right-2.5 top-1/2 -translate-y-1/2" />

        {/* Revealed Voucher Content Underneath */}
        <div className="relative z-0">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-1.5">
              <Gift className="w-4 h-4 text-amber-700 shrink-0" />
              <span className="font-pixel text-xs sm:text-[13px] text-amber-950 font-bold tracking-wide">
                {couponTitle}
              </span>
            </div>
            <span className="bg-amber-200 border border-amber-800 text-amber-950 font-pixel text-[9px] px-2 py-0.5 rounded-full">
              OFFICIAL VOUCHER
            </span>
          </div>

          <p className="text-xs sm:text-[13px] text-amber-900 font-medium font-rounded leading-relaxed mb-2">
            {couponDescription}
          </p>

          <div className="pt-1 border-t border-amber-300/80 flex items-center justify-between text-[10px] text-amber-800 font-mono">
            <span>Valid: Forever & Always</span>
            <span className="font-bold text-amber-950">No Expiration Date ❤️</span>
          </div>
        </div>

        {/* Scratchable Canvas Overlay */}
        {!isFullyRevealed && (
          <canvas
            ref={canvasRef}
            onMouseDown={e => handlePointerDown(e.clientX, e.clientY)}
            onMouseMove={e => handlePointerMove(e.clientX, e.clientY)}
            onMouseUp={handlePointerUp}
            onMouseLeave={handlePointerUp}
            onTouchStart={e => {
              if (e.touches[0]) {
                handlePointerDown(e.touches[0].clientX, e.touches[0].clientY);
              }
            }}
            onTouchMove={e => {
              if (e.touches[0]) {
                handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
              }
            }}
            onTouchEnd={handlePointerUp}
            className="absolute inset-0 w-full h-full cursor-crosshair z-10 touch-none transition-opacity duration-300"
            title="Scratch me to reveal!"
          />
        )}
      </div>

      {/* Helper Controls (Progress & Instant Reveal) */}
      <div className="flex items-center justify-between px-1 text-[11px] font-pixel">
        {!isFullyRevealed ? (
          <>
            <span className="text-pink-800 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-pink-600" />
              <span>Scratched: {scratchPercent}%</span>
            </span>

            <button
              type="button"
              onClick={handleRevealAll}
              className="text-pink-900 hover:text-pink-950 font-bold underline flex items-center gap-1 cursor-pointer bg-pink-100 hover:bg-pink-200 px-2 py-0.5 rounded border border-pink-300"
            >
              <Eye className="w-3 h-3" />
              <span>Scratch All ✨</span>
            </button>
          </>
        ) : (
          <>
            <span className="text-emerald-700 font-bold flex items-center gap-1">
              <span>✓ Coupon Revealed & Ready to Redeem!</span>
            </span>

            <button
              type="button"
              onClick={handleResetScratch}
              className="text-pink-700 hover:text-pink-950 font-medium flex items-center gap-1 cursor-pointer hover:underline text-[10px]"
              title="Cover it back up to scratch again"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Re-Scratch</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
};
