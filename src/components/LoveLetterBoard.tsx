import React, { useState } from 'react';
import { Mail, Heart, Plus, Edit2, Check, X, Pin, Sparkles, Trash2, Lock, Unlock, Gamepad2 } from 'lucide-react';
import { StickyNote, RelationshipConfig } from '../types';
import { sounds } from '../utils/audio';
import { DuckEasterEgg } from './DuckEasterEgg';
import { DuckCareMiniGame } from './DuckCareMiniGame';

interface LoveLetterBoardProps {
  config: RelationshipConfig;
  stickyNotes: StickyNote[];
  onAddStickyNote: (note: StickyNote) => void;
  onDeleteStickyNote: (id: string) => void;
  onBack: () => void;
}

export const LoveLetterBoard: React.FC<LoveLetterBoardProps> = ({
  config,
  stickyNotes,
  onAddStickyNote,
  onDeleteStickyNote,
  onBack,
}) => {
  // Vault lock state: love letter is locked until mini game is completed
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    return localStorage.getItem('pixel_love_letter_unlocked') === 'true';
  });

  // Active view: 'letter' (Digital Love Letter) or 'minigame' (Ducky Simulator)
  const [activeView, setActiveView] = useState<'letter' | 'minigame'>(() => {
    const unlocked = localStorage.getItem('pixel_love_letter_unlocked') === 'true';
    return unlocked ? 'letter' : 'letter';
  });

  const [showLockedModal, setShowLockedModal] = useState(false);
  const [isLetterOpen, setIsLetterOpen] = useState(false);
  const [isEditingLetter, setIsEditingLetter] = useState(false);

  // Default letter text
  const [letterContent, setLetterContent] = useState<string>(() => {
    return localStorage.getItem('pixel_romance_letter_v2') ||
`生日快乐，我最甜的 Tea！🎂🎈

一年多以前，我的整个世界以最意想不到的方式改变了。那时我正漫无目的地在 VR 里溜达，顺手进了一座矿井世界，结果就看见你一个人在那里默默地挖矿。现在回想起来，加载进那个世界是我这辈子最幸运的时刻。

从最初偶遇的挖矿开始，我们渐渐习惯了聊到深夜、开怀大笑，成为了彼此最好的朋友。我深深地迷上了听你连续几个小时唠唠叨叨。无论是起玩游戏、在虚拟世界里求生、在《星露谷物语》里种田、一起看电影，还是隔着大洋聊到深夜，只要和你在一起，每一分每一秒都是纯粹的快乐。

我喜欢和你一起打游戏、逗你玩，甚至在 GTA 里扳手腕赢你——哪怕你总是威胁要“砍下我的脑袋”（这绝对是世界上最可爱女孩发出的最招人喜欢的威胁！）。我向你保证，等我们终于面对面坐在一起的那一天，我一定要给你买一座你这辈子见过的最大、最甜的玉米山！🌽

在美中之间谈这场异国异地恋并不容易，但爱你却是我做过最自然、最轻松的事。11,400 公里的距离，永远无法减少你在我心中的分量。你是我最好的朋友、我的 2 号玩家，也是我心中的女王。

生日快乐，Tea。我爱你，直到宇宙的尽头！

永远属于你的傻小鸭，
bony`;
  });

  // New sticky note modal
  const [showAddNote, setShowAddNote] = useState(false);
  const [newNoteContent, setNewNoteContent] = useState('');
  const [newNoteAuthor, setNewNoteAuthor] = useState(config.senderName);
  const [newNoteColor, setNewNoteColor] = useState<StickyNote['color']>('pink');
  const [newNoteSticker, setNewNoteSticker] = useState('🦆💚🐸');

  const handleEnvelopeClick = () => {
    if (!isUnlocked) {
      sounds.playBlip(300);
      setShowLockedModal(true);
      return;
    }
    sounds.playBlip(isLetterOpen ? 450 : 650);
    setIsLetterOpen(!isLetterOpen);
  };

  const handleUnlockComplete = () => {
    setIsUnlocked(true);
    setActiveView('letter');
    setIsLetterOpen(true);
    sounds.playVictory();
  };

  const handleSaveLetter = () => {
    sounds.playBlip(700);
    localStorage.setItem('pixel_romance_letter_v2', letterContent);
    setIsEditingLetter(false);
  };

  const handleCreateStickyNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteContent.trim()) return;

    sounds.playVictory();
    const note: StickyNote = {
      id: `note-${Date.now()}`,
      content: newNoteContent.trim(),
      author: newNoteAuthor.trim() || 'Secret Admirer',
      color: newNoteColor,
      timestamp: 'Just now',
      sticker: newNoteSticker,
    };

    onAddStickyNote(note);
    setShowAddNote(false);
    setNewNoteContent('');
  };

  const getNoteColorClass = (color: StickyNote['color']) => {
    switch (color) {
      case 'pink':
        return 'bg-pink-100 border-pink-400 text-pink-950';
      case 'yellow':
        return 'bg-amber-100 border-amber-400 text-amber-950';
      case 'green':
        return 'bg-emerald-100 border-emerald-400 text-emerald-950';
      case 'purple':
        return 'bg-purple-100 border-purple-400 text-purple-950';
      case 'blue':
        return 'bg-sky-100 border-sky-400 text-sky-950';
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12 animate-in fade-in">
      {/* Header Back Button & Controls */}
      <div className="flex items-center justify-between">
        <button
          id="letter-back-btn"
          onClick={() => {
            sounds.playBlip(500);
            onBack();
          }}
          className="px-3.5 py-2 bg-pink-200 hover:bg-pink-300 text-pink-950 font-pixel text-xs rounded border-2 border-pink-900 pixel-shadow-sm flex items-center gap-1.5 cursor-pointer"
        >
          ← Back to Hub
        </button>

        <button
          id="board-add-note-btn"
          onClick={() => {
            sounds.playBlip(650);
            setShowAddNote(true);
          }}
          className="px-3.5 py-2 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-xs rounded border-2 border-pink-950 pixel-button flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Pin Sticky Note</span>
        </button>
      </div>

      {/* Two Main Mode Buttons: Digital Love Letter vs Ducky Simulator */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {/* Button 1: Digital Love Letter */}
        <button
          id="tab-love-letter-btn"
          onClick={() => {
            sounds.playBlip(550);
            setActiveView('letter');
          }}
          className={`p-4 rounded-2xl border-4 text-left flex items-center justify-between transition-all cursor-pointer ${
            activeView === 'letter'
              ? 'bg-rose-100 border-rose-900 pixel-shadow-md scale-[1.01]'
              : 'bg-white hover:bg-pink-50 border-pink-300'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-xl bg-rose-200 border-2 border-rose-400 flex items-center justify-center text-3xl shrink-0 pixel-shadow-xs">
              💌
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-pixel text-xs sm:text-sm text-pink-950 font-bold">
                  DIGITAL LOVE LETTER
                </span>
                {isUnlocked ? (
                  <span className="bg-emerald-500 text-white font-pixel text-[9px] px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Unlock className="w-2.5 h-2.5" /> UNLOCKED
                  </span>
                ) : (
                  <span className="bg-rose-600 text-white font-pixel text-[9px] px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Lock className="w-2.5 h-2.5" /> LOCKED
                  </span>
                )}
              </div>
              <p className="text-[11px] text-pink-700 font-rounded mt-0.5">
                {isUnlocked
                  ? 'Key obtained! Click to open and read letter ✨'
                  : 'Locked! Requires completing Ducky Simulator 🗝️'}
              </p>
            </div>
          </div>
          <div className="font-pixel text-xs text-pink-900">
            {activeView === 'letter' ? '● VIEWING' : 'OPEN →'}
          </div>
        </button>

        {/* Button 2: Ducky Simulator */}
        <button
          id="tab-ducky-simulator-btn"
          onClick={() => {
            sounds.playBlip(600);
            setActiveView('minigame');
          }}
          className={`p-4 rounded-2xl border-4 text-left flex items-center justify-between transition-all cursor-pointer ${
            activeView === 'minigame'
              ? 'bg-amber-100 border-amber-900 pixel-shadow-md scale-[1.01]'
              : 'bg-white hover:bg-amber-50 border-pink-300'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-xl bg-amber-200 border-2 border-amber-400 flex items-center justify-center text-3xl shrink-0 pixel-shadow-xs">
              🦆
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-pixel text-xs sm:text-sm text-pink-950 font-bold">
                  DUCKY SIMULATOR
                </span>
                {isUnlocked ? (
                  <span className="bg-emerald-500 text-white font-pixel text-[9px] px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Sparkles className="w-2.5 h-2.5" /> COMPLETED
                  </span>
                ) : (
                  <span className="bg-amber-600 text-white font-pixel text-[9px] px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Gamepad2 className="w-2.5 h-2.5" /> QUEST ACTIVE
                  </span>
                )}
              </div>
              <p className="text-[11px] text-pink-700 font-rounded mt-0.5">
                {isUnlocked
                  ? 'Quest complete! Replay & interact anytime 🦆'
                  : 'Interact with duck to unlock the Golden Key! 🗝️'}
              </p>
            </div>
          </div>
          <div className="font-pixel text-xs text-amber-950">
            {activeView === 'minigame' ? '● PLAYING' : 'PLAY →'}
          </div>
        </button>
      </div>

      {/* Main Content Area based on Selected Button */}
      {activeView === 'minigame' ? (
        /* View 1: Ducky Simulator Mini-Game */
        <div className="space-y-4">
          <DuckCareMiniGame
            onUnlockComplete={handleUnlockComplete}
            isUnlocked={isUnlocked}
          />
        </div>
      ) : (
        /* View 2: Digital Love Letter */
        <div className="space-y-4">
          {!isUnlocked ? (
            /* Locked Envelope Presentation */
            <div className="bg-pink-50 border-4 border-pink-900 rounded-2xl pixel-shadow-lg p-6 sm:p-8 text-center space-y-6">
              {/* Locked Warning Banner */}
              <div className="bg-rose-100 border-2 border-rose-400 rounded-xl p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-left">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-rose-600 text-white rounded-full flex items-center justify-center shrink-0">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="font-pixel text-xs sm:text-sm text-rose-950 block font-bold">
                      THIS LOVE LETTER IS LOCKED!
                    </span>
                    <p className="text-[11px] text-rose-800 font-rounded">
                      Tea must play <strong>Ducky Simulator</strong> to find the 5 secret items and earn the Golden Key! 🗝️
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    sounds.playBlip(600);
                    setActiveView('minigame');
                  }}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-amber-950 font-pixel text-xs rounded-xl border-2 border-amber-950 pixel-button flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Gamepad2 className="w-4 h-4" />
                  <span>Play Ducky Simulator 🦆</span>
                </button>
              </div>

              {/* Locked Envelope & Bony's Easter Egg Duck */}
              <div className="max-w-xl mx-auto py-4 space-y-6">
                <div className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-10">
                  {/* Clickable Envelope (triggers locked notice) */}
                  <div
                    id="locked-envelope-btn"
                    onClick={handleEnvelopeClick}
                    className="w-52 h-40 bg-pink-200 border-4 border-pink-900 rounded-xl flex flex-col items-center justify-center pixel-shadow-lg cursor-pointer hover:scale-105 transition-transform group relative shrink-0 select-none"
                    title="Click to unlock"
                  >
                    {/* Flap triangle */}
                    <div className="w-0 h-0 border-l-[75px] border-l-transparent border-r-[75px] border-r-transparent border-t-[55px] border-t-pink-300 absolute top-0" />

                    {/* Padlock Icon in Center */}
                    <div className="w-14 h-14 bg-rose-600 rounded-full border-3 border-pink-950 flex items-center justify-center text-white z-10 group-hover:scale-110 transition-transform pixel-shadow-sm">
                      <Lock className="w-7 h-7 text-white animate-pulse" />
                    </div>

                    <span className="font-pixel text-[11px] text-pink-950 mt-4 z-10 font-bold bg-pink-100 px-2 py-0.5 rounded border border-pink-900">
                      🔒 LOCKED WITH KEY
                    </span>
                  </div>

                  {/* Bony's Interactive Easter Egg Duck */}
                  <div className="flex flex-col items-center justify-center bg-pink-100/80 p-4 rounded-2xl border-2 border-dashed border-pink-300 pixel-shadow-sm">
                    <DuckEasterEgg size="md" />
                  </div>
                </div>

                <div>
                  <h2 className="font-pixel text-sm sm:text-base text-pink-950 font-bold mb-1">
                    BONY'S BIRTHDAY LOVE LETTER
                  </h2>
                  <p className="text-xs text-pink-700">
                    The envelope won't open until you complete the Ducky Simulator quest! (You can still tap Silly Bony above! 🦆)
                  </p>
                </div>
              </div>
            </div>
          ) : (
            /* Unlocked Envelope & Letter Parchment Presentation */
            <div className="bg-pink-50 border-4 border-pink-900 rounded-xl pixel-shadow-lg p-6 text-center">
              {!isLetterOpen ? (
                /* Sealed Pixel Envelope with Heart Seal */
                <div className="max-w-xl mx-auto py-6 space-y-5">
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-10">
                    {/* Envelope */}
                    <div
                      id="open-envelope-btn"
                      onClick={handleEnvelopeClick}
                      className="w-52 h-40 bg-pink-200 border-4 border-pink-900 rounded-xl flex flex-col items-center justify-center pixel-shadow-lg cursor-pointer hover:scale-105 transition-transform group relative shrink-0"
                    >
                      {/* Envelope flap triangle */}
                      <div className="w-0 h-0 border-l-[75px] border-l-transparent border-r-[75px] border-r-transparent border-t-[55px] border-t-pink-300 absolute top-0" />

                      {/* Heart Wax Seal */}
                      <div className="w-14 h-14 bg-rose-600 rounded-full border-3 border-pink-950 flex items-center justify-center text-white z-10 group-hover:scale-110 transition-transform pixel-shadow-sm">
                        <Heart className="w-7 h-7 fill-white" />
                      </div>

                      <span className="font-pixel text-[11px] text-pink-900 mt-4 z-10 font-bold">
                        FOR {config.partnerName.toUpperCase()} 💌
                      </span>
                    </div>

                    {/* Bony's Easter Egg Duck */}
                    <div className="flex flex-col items-center justify-center bg-pink-100/80 p-4 rounded-2xl border-2 border-dashed border-pink-300 pixel-shadow-sm">
                      <DuckEasterEgg size="md" />
                    </div>
                  </div>

                  <div>
                    <h2 className="font-pixel text-sm sm:text-base text-pink-950 font-bold mb-1">
                      A SPECIAL DIGITAL LOVE LETTER
                    </h2>
                    <p className="text-xs text-pink-700">
                      Unlocked with the Golden Key! Click the envelope to break the seal and read! 💌
                    </p>
                  </div>
                </div>
              ) : (
                /* Unfolded Letter Parchment */
                <div className="max-w-2xl mx-auto bg-amber-50/95 border-3 border-amber-900 rounded-2xl p-6 sm:p-8 pixel-shadow text-left relative animate-in zoom-in-95 duration-200">
                  <div className="flex items-center justify-between border-b-2 border-dashed border-amber-300 pb-3 mb-4">
                    <div className="flex items-center gap-2">
                      <Mail className="w-5 h-5 text-amber-800" />
                      <span className="font-pixel text-xs text-amber-950 font-bold">
                        FROM {config.senderName.toUpperCase()} TO {config.partnerName.toUpperCase()}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setIsEditingLetter(!isEditingLetter)}
                        className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-semibold rounded border border-amber-400 flex items-center gap-1 cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>{isEditingLetter ? 'Cancel' : 'Edit Letter'}</span>
                      </button>
                      <button
                        onClick={handleEnvelopeClick}
                        className="text-amber-800 hover:text-amber-950 p-1 cursor-pointer"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  {isEditingLetter ? (
                    <div className="space-y-3">
                      <textarea
                        rows={10}
                        value={letterContent}
                        onChange={e => setLetterContent(e.target.value)}
                        className="w-full bg-white border-2 border-amber-900 rounded p-3 text-xs sm:text-sm font-rounded text-amber-950 focus:outline-none"
                      />
                      <div className="flex justify-end">
                        <button
                          onClick={handleSaveLetter}
                          className="px-4 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-pixel text-xs rounded border-2 border-amber-950 pixel-button flex items-center gap-1.5 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Save Love Letter</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <p className="text-sm sm:text-base text-amber-950 leading-relaxed whitespace-pre-line font-rounded">
                        {letterContent}
                      </p>

                      {/* Interactive Easter Egg Duck in Letter */}
                      <div className="my-2 p-3.5 bg-amber-100/80 rounded-xl border-2 border-dashed border-amber-300 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <DuckEasterEgg size="sm" showSubtitle={false} />
                          <div className="text-left">
                            <span className="font-pixel text-xs text-amber-950 block font-bold">
                              bony's Easter Egg 🦆✨
                            </span>
                            <span className="text-[11px] text-amber-800">
                              Tap the silly duck for quacks, kisses, snacks, drinks & funny sounds!
                            </span>
                          </div>
                        </div>
                        <span className="text-xl hidden sm:inline">💚🐸</span>
                      </div>

                      <div className="pt-4 border-t border-dashed border-amber-300 flex items-center justify-between text-xs text-amber-700 font-pixel">
                        <span>Duck & Frog Certified Romance 💚🦆🐸</span>
                        <button
                          onClick={handleEnvelopeClick}
                          className="text-amber-900 underline hover:text-amber-950 cursor-pointer"
                        >
                          Fold envelope back
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Locked Envelope Notice Modal */}
      {showLockedModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-pink-50 border-4 border-pink-900 rounded-2xl max-w-md w-full p-6 pixel-shadow-lg text-center space-y-4 animate-in zoom-in-95">
            <div className="w-16 h-16 bg-rose-100 border-3 border-rose-900 rounded-full flex items-center justify-center mx-auto text-3xl shadow">
              🔒
            </div>
            <div>
              <h3 className="font-pixel text-sm sm:text-base text-pink-950 font-bold mb-1">
                LOVE LETTER IS LOCKED!
              </h3>
              <p className="text-xs text-pink-800 leading-relaxed font-rounded">
                Bony put a special golden lock on his birthday letter! Complete <strong>Ducky Simulator</strong> by finding all 5 secret items to obtain the Golden Key. 🗝️
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
              <button
                onClick={() => {
                  setShowLockedModal(false);
                  setActiveView('minigame');
                }}
                className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-amber-950 font-pixel text-xs rounded-xl border-2 border-amber-950 pixel-button flex items-center justify-center gap-1.5 cursor-pointer shadow"
              >
                <Gamepad2 className="w-4 h-4" />
                <span>Play Ducky Simulator Now 🦆</span>
              </button>
              <button
                onClick={() => setShowLockedModal(false)}
                className="px-3.5 py-2.5 bg-pink-200 hover:bg-pink-300 text-pink-900 font-pixel text-xs rounded-xl border border-pink-900 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shared Love Sticky Note Pinboard */}
      <div className="bg-pink-100/70 border-4 border-pink-900 rounded-xl pixel-shadow-lg p-6">
        <div className="flex items-center justify-between mb-4 border-b-2 border-pink-300 pb-3">
          <div className="flex items-center gap-2">
            <Pin className="w-5 h-5 text-rose-600" />
            <div>
              <h3 className="font-pixel text-sm sm:text-base text-pink-950 font-bold">
                SHARED SWEET NOTES PINBOARD
              </h3>
              <p className="text-[11px] text-pink-700">
                Sweet notes from bony for Tea to read — and Tea can pin her own notes back too!
              </p>
            </div>
          </div>
          <span className="text-xs text-pink-700 font-medium">
            {stickyNotes.length} notes posted 💕
          </span>
        </div>

        {/* Sticky Notes Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {stickyNotes.map((note, idx) => {
            const rot = idx % 2 === 0 ? '-1deg' : '1.5deg';

            return (
              <div
                key={note.id}
                id={`sticky-note-${note.id}`}
                style={{ transform: `rotate(${rot})` }}
                className={`p-4 rounded-lg border-2 pixel-shadow-sm flex flex-col justify-between group transition-transform hover:scale-105 hover:rotate-0 relative ${getNoteColorClass(
                  note.color
                )}`}
              >
                {/* Pin pushpin icon */}
                <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-5 h-5 bg-rose-500 rounded-full border-2 border-pink-950 flex items-center justify-center text-[10px] text-white">
                  📌
                </div>

                <div className="mt-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-lg">{note.sticker || '💌'}</span>
                    <button
                      onClick={() => {
                        sounds.playBlip(400);
                        onDeleteStickyNote(note.id);
                      }}
                      title="Remove note"
                      className="opacity-0 group-hover:opacity-100 text-pink-700 hover:text-red-700 p-0.5 transition-opacity"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs font-medium leading-relaxed mb-3">
                    "{note.content}"
                  </p>
                </div>

                <div className="pt-2 border-t border-black/10 flex items-center justify-between text-[10px] font-mono opacity-80">
                  <span>- {note.author}</span>
                  <span>{note.timestamp}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Sticky Note Modal */}
      {showAddNote && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-pink-50 border-4 border-pink-950 rounded-xl pixel-shadow-lg max-w-md w-full p-6">
            <div className="flex items-center justify-between border-b-2 border-pink-200 pb-3 mb-4">
              <h3 className="font-pixel text-xs sm:text-sm text-pink-950 font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-pink-600" />
                Pin A New Sweet Note
              </h3>
              <button onClick={() => setShowAddNote(false)} className="text-pink-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateStickyNote} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-pink-900 block mb-1">Note Message</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Write a sweet reminder, compliments, cute inside joke..."
                  value={newNoteContent}
                  onChange={e => setNewNoteContent(e.target.value)}
                  className="w-full bg-white border-2 border-pink-900 rounded p-2 text-xs text-pink-950"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-pink-900">From / Signature</label>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setNewNoteAuthor('Tea (your froggy) 🐸')}
                        className="text-[9px] bg-emerald-100 hover:bg-emerald-200 text-emerald-950 px-1.5 py-0.5 rounded border border-emerald-400 font-pixel cursor-pointer"
                      >
                        Tea 🐸
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewNoteAuthor('bony 🦆')}
                        className="text-[9px] bg-pink-200 hover:bg-pink-300 text-pink-950 px-1.5 py-0.5 rounded border border-pink-400 font-pixel cursor-pointer"
                      >
                        bony 🦆
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={newNoteAuthor}
                    onChange={e => setNewNoteAuthor(e.target.value)}
                    className="w-full bg-white border-2 border-pink-900 rounded p-2 text-xs text-pink-950"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-pink-900 block mb-1">Sticker</label>
                  <select
                    value={newNoteSticker}
                    onChange={e => setNewNoteSticker(e.target.value)}
                    className="w-full bg-white border-2 border-pink-900 rounded p-2 text-xs text-pink-950"
                  >
                    <option value="🦆💚🐸">🦆💚🐸 Duck & Frog</option>
                    <option value="💖✨">💖✨ Sparkle Heart</option>
                    <option value="🍓🍰">🍓🍰 Sweet Strawberry</option>
                    <option value="🧋✨">🧋✨ Boba Tea</option>
                    <option value="💌🔐">💌🔐 Secret Letter</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-pink-900 block mb-1">Sticky Note Color</label>
                <div className="flex gap-2">
                  {(['pink', 'yellow', 'green', 'purple', 'blue'] as const).map(col => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setNewNoteColor(col)}
                      className={`w-8 h-8 rounded border-2 border-pink-950 cursor-pointer ${getNoteColorClass(
                        col
                      )} ${newNoteColor === col ? 'ring-2 ring-pink-700 scale-110' : ''}`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-pink-200">
                <button
                  type="button"
                  onClick={() => setShowAddNote(false)}
                  className="px-3 py-1.5 bg-gray-200 text-gray-800 text-xs rounded border border-gray-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-xs rounded border-2 border-pink-950 pixel-button"
                >
                  Pin to Board
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
