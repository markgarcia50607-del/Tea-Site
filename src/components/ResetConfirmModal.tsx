import React from 'react';
import { RotateCcw, X, AlertTriangle, Check } from 'lucide-react';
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
  if (!isOpen) return null;

  const handleConfirm = () => {
    sounds.playVictory();
    onConfirmReset();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-pink-50 border-4 border-pink-900 rounded-2xl pixel-shadow-lg max-w-md w-full p-6 relative animate-in zoom-in-95">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-pink-200 hover:bg-pink-300 border-2 border-pink-900 text-pink-950 flex items-center justify-center text-sm font-bold cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-center mb-4">
          <div className="w-14 h-14 rounded-full bg-rose-200 border-2 border-pink-950 flex items-center justify-center mx-auto mb-2.5 text-rose-700">
            <RotateCcw className="w-7 h-7" />
          </div>

          <h3 className="font-pixel text-base sm:text-lg text-pink-950 font-bold">
            RESET APP TO DEFAULTS?
          </h3>

          <p className="text-xs text-pink-800 mt-2 max-w-xs mx-auto leading-relaxed">
            Are you sure you want to reset everything?
          </p>
        </div>

        <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-3.5 mb-5 text-left text-xs text-amber-950 space-y-1.5 font-rounded">
          <div className="flex items-center gap-1.5 font-pixel text-[11px] text-amber-900 font-bold">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>WHAT WILL BE RESET:</span>
          </div>
          <ul className="list-disc list-inside text-[11px] text-amber-900/90 space-y-1 pl-1">
            <li>Kiss clicker counter, upgrades & unlocked photos</li>
            <li>Default memories album & custom added photos</li>
            <li>Ducky Simulator inventory & Love Letter vault lock</li>
            <li>Flower bouquet notes & pinned sticky notes</li>
          </ul>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-800 font-pixel text-xs rounded-xl border border-gray-400 cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-pixel text-xs rounded-xl border-2 border-pink-950 pixel-button flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
          >
            <Check className="w-4 h-4" />
            <span>Yes, Reset App</span>
          </button>
        </div>
      </div>
    </div>
  );
};
