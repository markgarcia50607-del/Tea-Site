import React, { useState } from 'react';
import { RotateCcw, Lock, X, AlertTriangle, Check } from 'lucide-react';
import { sounds } from '../utils/audio';

interface ResetConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmReset: () => void;
}

export const ResetConfirmModal: React.FC<ResetConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirmReset,
}) => {
  const [code, setCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isShaking, setIsShaking] = useState(false);

  if (!isOpen) return null;

  const handleAttemptReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim() === '0415') {
      sounds.playVictory();
      setErrorMsg('');
      onConfirmReset();
      onClose();
    } else {
      sounds.playBlip(200);
      setIsShaking(true);
      setErrorMsg('Incorrect passcode! Please enter 0415.');
      setTimeout(() => setIsShaking(false), 500);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div
        className={`bg-pink-50 border-4 border-pink-900 rounded-2xl pixel-shadow-lg max-w-md w-full p-6 relative transition-transform ${
          isShaking ? 'animate-shake' : 'animate-in zoom-in-95'
        }`}
      >
        <button
          onClick={onClose}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-pink-200 hover:bg-pink-300 border-2 border-pink-900 text-pink-950 flex items-center justify-center text-sm font-bold"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-center mb-4">
          <div className="w-12 h-12 rounded-full bg-rose-200 border-2 border-pink-950 flex items-center justify-center mx-auto mb-2 text-rose-700">
            <RotateCcw className="w-6 h-6" />
          </div>

          <h3 className="font-pixel text-base sm:text-lg text-pink-950 font-bold">
            RESET APP TO DEFAULTS
          </h3>

          <p className="text-xs text-pink-800 mt-1 max-w-xs mx-auto">
            This will wipe custom changes, reset the kiss counter & shop, restore the default memories & flower bouquet, and reload the welcome gate.
          </p>
        </div>

        <form onSubmit={handleAttemptReset} className="space-y-4">
          <div className="bg-white border-2 border-pink-300 rounded-xl p-3 text-center">
            <label className="font-pixel text-[11px] text-pink-950 block mb-2 flex items-center justify-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-pink-700" />
              <span>ENTER SECURITY CODE (0415):</span>
            </label>

            <input
              type="password"
              maxLength={8}
              autoFocus
              value={code}
              onChange={e => {
                setCode(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="••••"
              className="w-40 text-center font-mono text-2xl tracking-widest px-3 py-2 bg-pink-50 border-2 border-pink-900 rounded-lg text-pink-950 focus:outline-none focus:border-pink-600 focus:bg-white"
            />

            {errorMsg && (
              <p className="text-rose-600 font-pixel text-[10px] mt-2 flex items-center justify-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                <span>{errorMsg}</span>
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 font-pixel text-xs rounded border border-gray-400"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white font-pixel text-xs rounded border-2 border-pink-950 pixel-button flex items-center justify-center gap-1"
            >
              <Check className="w-4 h-4" />
              <span>Confirm Reset</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
