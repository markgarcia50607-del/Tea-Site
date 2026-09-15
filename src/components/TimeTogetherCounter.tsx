import React, { useState, useEffect } from 'react';
import { Clock, Calendar, Heart, Award, Sparkles, Edit3, Check, X } from 'lucide-react';
import { RelationshipConfig } from '../types';
import { sounds } from '../utils/audio';

interface TimeTogetherCounterProps {
  config: RelationshipConfig;
  onUpdateConfig: (newConfig: RelationshipConfig) => void;
  onBack: () => void;
}

export const TimeTogetherCounter: React.FC<TimeTogetherCounterProps> = ({
  config,
  onUpdateConfig,
  onBack,
}) => {
  const [elapsed, setElapsed] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    totalSeconds: 0,
  });

  const [isEditing, setIsEditing] = useState(false);
  const [tempDate, setTempDate] = useState(
    config.anniversaryDate.substring(0, 10)
  );
  const [tempPartnerName, setTempPartnerName] = useState(config.partnerName);
  const [tempSenderName, setTempSenderName] = useState(config.senderName);

  useEffect(() => {
    const calculateTime = () => {
      const start = new Date(config.anniversaryDate).getTime();
      const now = new Date().getTime();
      const diff = Math.max(0, now - start);

      const totalSeconds = Math.floor(diff / 1000);
      const days = Math.floor(totalSeconds / (3600 * 24));
      const hours = Math.floor((totalSeconds % (3600 * 24)) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      setElapsed({ days, hours, minutes, seconds, totalSeconds });
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, [config.anniversaryDate]);

  const handleSaveConfig = () => {
    sounds.playBlip(700);
    onUpdateConfig({
      ...config,
      anniversaryDate: `${tempDate}T00:00:00`,
      partnerName: tempPartnerName,
      senderName: tempSenderName,
    });
    setIsEditing(false);
  };

  // Fun relationship stats approximations
  const estimatedHeartbeats = (elapsed.totalSeconds * 1.2).toLocaleString();
  const estimatedBlinks = Math.floor(elapsed.totalSeconds / 4).toLocaleString();
  const estimatedSmiles = Math.floor(elapsed.days * 24).toLocaleString();

  // Romantic milestones
  const milestones = [
    { targetDays: 50, label: '50 Days of Falling in Love' },
    { targetDays: 100, label: '100 Days of Gaming & Late Night Talks' },
    { targetDays: 200, label: '200 Days Together (Passed! 💖)' },
    { targetDays: 365, label: '1 Full Year Official Anniversary' },
    { targetDays: 500, label: '500 Days of Inseparable Soulmates' },
    { targetDays: 1000, label: '1,000 Days & Beyond' },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12 animate-in fade-in">
      {/* Top Bar with back button */}
      <div className="flex items-center justify-between">
        <button
          id="timer-back-btn"
          onClick={() => {
            sounds.playBlip(500);
            onBack();
          }}
          className="px-3 py-1.5 bg-pink-200 hover:bg-pink-300 text-pink-950 font-pixel text-xs rounded border-2 border-pink-900 pixel-shadow-sm flex items-center gap-1.5"
        >
          ← Back to Hub
        </button>

        <button
          id="timer-edit-date-btn"
          onClick={() => {
            sounds.playBlip(600);
            setIsEditing(!isEditing);
          }}
          className="px-3 py-1.5 bg-pink-100 hover:bg-pink-200 text-pink-900 font-medium text-xs rounded border border-pink-400 flex items-center gap-1.5"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>{isEditing ? 'Cancel Edit' : 'Edit Anniversary Date'}</span>
        </button>
      </div>

      {/* Edit Date Modal / Inline Card */}
      {isEditing && (
        <div className="bg-pink-100 border-3 border-pink-900 rounded-lg p-5 pixel-shadow-sm space-y-4">
          <h3 className="font-pixel text-xs sm:text-sm text-pink-950 font-bold flex items-center gap-2">
            <Calendar className="w-4 h-4 text-pink-700" />
            Customize Anniversary & Names
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-pink-900 block mb-1">Anniversary Date</label>
              <input
                type="date"
                value={tempDate}
                onChange={e => setTempDate(e.target.value)}
                className="w-full bg-white border-2 border-pink-900 rounded p-2 text-xs font-mono text-pink-950 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-pink-900 block mb-1">Girlfriend's Name/Nickname</label>
              <input
                type="text"
                value={tempPartnerName}
                onChange={e => setTempPartnerName(e.target.value)}
                className="w-full bg-white border-2 border-pink-900 rounded p-2 text-xs text-pink-950 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-pink-900 block mb-1">Your Name/Nickname</label>
              <input
                type="text"
                value={tempSenderName}
                onChange={e => setTempSenderName(e.target.value)}
                className="w-full bg-white border-2 border-pink-900 rounded p-2 text-xs text-pink-950 focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => setIsEditing(false)}
              className="px-3 py-1 bg-gray-200 text-gray-800 text-xs rounded border border-gray-400 flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Cancel
            </button>
            <button
              onClick={handleSaveConfig}
              className="px-4 py-1.5 bg-pink-600 text-white text-xs font-pixel rounded border-2 border-pink-950 pixel-shadow-sm flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> Save Changes
            </button>
          </div>
        </div>
      )}

      {/* Main Stopwatch Billboard */}
      <div className="bg-pink-50 border-4 border-pink-900 rounded-xl pixel-shadow-lg p-6 sm:p-8 text-center relative overflow-hidden">
        {/* Cute pixel corner badges */}
        <div className="flex items-center justify-center gap-2 mb-2">
          <span className="text-2xl">🦆</span>
          <Heart className="w-6 h-6 fill-pink-500 text-pink-600 animate-pulse" />
          <span className="text-2xl">🐸</span>
        </div>

        <h2 className="font-pixel text-lg sm:text-2xl text-pink-950 mb-1">
          TOGETHER FOREVER
        </h2>
        <p className="text-xs sm:text-sm font-semibold text-pink-700 mb-6">
          Counting every single second since {config.partnerName} and {config.senderName} fell in love
        </p>

        {/* Big Pixel Digits Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 max-w-2xl mx-auto mb-8">
          <div className="bg-pink-200 border-3 border-pink-900 rounded-lg p-4 pixel-shadow-sm flex flex-col items-center">
            <span className="font-pixel text-3xl sm:text-5xl text-pink-950 font-bold tracking-tight">
              {elapsed.days}
            </span>
            <span className="font-pixel text-[11px] sm:text-xs text-pink-800 uppercase mt-2">
              DAYS
            </span>
          </div>

          <div className="bg-pink-200 border-3 border-pink-900 rounded-lg p-4 pixel-shadow-sm flex flex-col items-center">
            <span className="font-pixel text-3xl sm:text-5xl text-pink-950 font-bold tracking-tight">
              {String(elapsed.hours).padStart(2, '0')}
            </span>
            <span className="font-pixel text-[11px] sm:text-xs text-pink-800 uppercase mt-2">
              HOURS
            </span>
          </div>

          <div className="bg-pink-200 border-3 border-pink-900 rounded-lg p-4 pixel-shadow-sm flex flex-col items-center">
            <span className="font-pixel text-3xl sm:text-5xl text-pink-950 font-bold tracking-tight">
              {String(elapsed.minutes).padStart(2, '0')}
            </span>
            <span className="font-pixel text-[11px] sm:text-xs text-pink-800 uppercase mt-2">
              MINUTES
            </span>
          </div>

          <div className="bg-pink-200 border-3 border-pink-900 rounded-lg p-4 pixel-shadow-sm flex flex-col items-center">
            <span className="font-pixel text-3xl sm:text-5xl text-pink-950 font-bold tracking-tight animate-pulse text-rose-600">
              {String(elapsed.seconds).padStart(2, '0')}
            </span>
            <span className="font-pixel text-[11px] sm:text-xs text-pink-800 uppercase mt-2">
              SECONDS
            </span>
          </div>
        </div>

        {/* Live ticking banner */}
        <div className="inline-flex items-center gap-2 bg-pink-100 border-2 border-pink-800 px-4 py-2 rounded-full text-xs font-pixel text-pink-950">
          <Clock className="w-4 h-4 text-pink-600 animate-spin" />
          <span>Ticking in real time: {elapsed.totalSeconds.toLocaleString()} seconds of pure love!</span>
        </div>
      </div>

      {/* Relationship Fun Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-pink-50 border-3 border-pink-900 rounded-lg p-4 pixel-shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-rose-100 border-2 border-pink-900 flex items-center justify-center text-lg">
            💓
          </div>
          <div>
            <div className="font-pixel text-xs text-pink-950 font-bold">~{estimatedHeartbeats}</div>
            <div className="text-[11px] text-pink-700">Heartbeats together</div>
          </div>
        </div>

        <div className="bg-pink-50 border-3 border-pink-900 rounded-lg p-4 pixel-shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-amber-100 border-2 border-amber-900 flex items-center justify-center text-lg">
            ✨
          </div>
          <div>
            <div className="font-pixel text-xs text-pink-950 font-bold">~{estimatedSmiles}</div>
            <div className="text-[11px] text-pink-700">Shared smiles & laughs</div>
          </div>
        </div>

        <div className="bg-pink-50 border-3 border-pink-900 rounded-lg p-4 pixel-shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-100 border-2 border-emerald-900 flex items-center justify-center text-lg">
            ♾️
          </div>
          <div>
            <div className="font-pixel text-xs text-pink-950 font-bold">Infinite & Forever</div>
            <div className="text-[11px] text-pink-700">Love capacity remaining</div>
          </div>
        </div>
      </div>

      {/* Love Milestones Journey */}
      <div className="bg-pink-50 border-3 border-pink-900 rounded-lg p-6 pixel-shadow-sm">
        <h3 className="font-pixel text-sm text-pink-950 font-bold flex items-center gap-2 mb-4">
          <Award className="w-4 h-4 text-pink-700" />
          OUR LOVE MILESTONES
        </h3>

        <div className="space-y-3">
          {milestones.map((m, idx) => {
            const isUnlocked = elapsed.days >= m.targetDays;
            const progress = Math.min(100, Math.round((elapsed.days / m.targetDays) * 100));

            return (
              <div
                key={idx}
                className={`p-3 rounded-lg border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-all ${
                  isUnlocked
                    ? 'bg-pink-100 border-pink-800'
                    : 'bg-white/80 border-pink-200 opacity-80'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-xl">{isUnlocked ? '💖' : '🔒'}</span>
                  <div>
                    <h4 className="font-pixel text-xs text-pink-950 font-bold">{m.label}</h4>
                    <p className="text-[11px] text-pink-700">
                      {isUnlocked
                        ? `Unlocked! Passed at ${m.targetDays} days!`
                        : `${m.targetDays - elapsed.days} days left until this milestone!`}
                    </p>
                  </div>
                </div>

                <div className="w-full sm:w-40 bg-pink-200 border border-pink-900 h-4 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${
                      isUnlocked ? 'bg-pink-600' : 'bg-pink-400'
                    }`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
