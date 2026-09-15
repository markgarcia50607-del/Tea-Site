import React, { useState, useRef } from 'react';
import { Plus, Heart, Calendar, Tag, Image as ImageIcon, X, Sparkles, Upload } from 'lucide-react';
import { PhotoMemory } from '../types';
import { sounds } from '../utils/audio';

interface PhotoAlbumProps {
  memories: PhotoMemory[];
  onAddMemory: (memory: PhotoMemory) => void;
  onBack: () => void;
}

export const PhotoAlbum: React.FC<PhotoAlbumProps> = ({ memories, onAddMemory, onBack }) => {
  const [selectedMemory, setSelectedMemory] = useState<PhotoMemory | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [memoryLikes, setMemoryLikes] = useState<Record<string, number>>({});

  // Form states
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(new Date().toISOString().substring(0, 10));
  const [newCaption, setNewCaption] = useState('');
  const [newTag, setNewTag] = useState('Sweet Memory ✨');
  const [imageUrl, setImageUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLike = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    sounds.playKiss();
    setMemoryLikes(prev => ({
      ...prev,
      [id]: (prev[id] || 0) + 1,
    }));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = event => {
        if (event.target?.result) {
          setImageUrl(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreateMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    sounds.playVictory();
    const newMemory: PhotoMemory = {
      id: `mem-${Date.now()}`,
      title: newTitle.trim(),
      date: newDate,
      caption: newCaption.trim() || 'A sweet moment etched in our hearts forever.',
      tag: newTag,
      url: imageUrl || 'https://images.unsplash.com/photo-1518199266791-5375a83190b7?auto=format&fit=crop&w=600&q=80',
      likes: 1,
    };

    onAddMemory(newMemory);
    setShowAddModal(false);
    // Reset form
    setNewTitle('');
    setNewCaption('');
    setImageUrl('');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12 animate-in fade-in">
      {/* Top Header Controls */}
      <div className="flex items-center justify-between">
        <button
          id="album-back-btn"
          onClick={() => {
            sounds.playBlip(500);
            onBack();
          }}
          className="px-3 py-1.5 bg-pink-200 hover:bg-pink-300 text-pink-950 font-pixel text-xs rounded border-2 border-pink-900 pixel-shadow-sm flex items-center gap-1.5"
        >
          ← Back to Hub
        </button>

        <button
          id="album-add-memory-btn"
          onClick={() => {
            sounds.playBlip(650);
            setShowAddModal(true);
          }}
          className="px-3.5 py-2 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-xs rounded border-2 border-pink-950 pixel-button flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Memory</span>
        </button>
      </div>

      {/* Album Title Banner */}
      <div className="bg-pink-50 border-4 border-pink-900 rounded-xl pixel-shadow-lg p-6 text-center">
        <div className="flex items-center justify-center gap-2 mb-1">
          <span className="text-xl">📸</span>
          <h2 className="font-pixel text-lg sm:text-xl text-pink-950">
            OUR SHARED MEMORIES ALBUM
          </h2>
          <span className="text-xl">✨</span>
        </div>
        <p className="text-xs sm:text-sm text-pink-700 font-medium">
          A collection of our sweetest snapshots, laughs, and adventures together. Click any polaroid to view!
        </p>
      </div>

      {/* Polaroid Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {memories.map((mem, idx) => {
          const totalLikes = mem.likes + (memoryLikes[mem.id] || 0);
          // Alternating subtle rotations for authentic polaroid look
          const rotDeg = (idx % 3 === 0 ? -1.5 : idx % 3 === 1 ? 1.5 : 0);

          return (
            <div
              key={mem.id}
              id={`memory-card-${mem.id}`}
              onClick={() => {
                sounds.playBlip(600);
                setSelectedMemory(mem);
              }}
              style={{ transform: `rotate(${rotDeg}deg)` }}
              className="bg-white border-3 border-pink-900 rounded-lg p-3 pb-4 pixel-shadow hover:scale-105 hover:rotate-0 transition-all duration-200 cursor-pointer flex flex-col justify-between group relative"
            >
              {/* Cute Washi Tape effect */}
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-16 h-5 bg-pink-300/80 border border-pink-400 rotate-2 z-10" />

              {/* Photo Area */}
              <div className="w-full aspect-square bg-pink-100 rounded border border-pink-300 overflow-hidden mb-3 relative">
                <img
                  src={mem.url}
                  alt={mem.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-2 right-2 bg-pink-900/80 text-white text-[10px] font-pixel px-1.5 py-0.5 rounded">
                  {mem.tag}
                </div>
              </div>

              {/* Polaroid Caption Info */}
              <div>
                <h3 className="font-pixel text-xs text-pink-950 font-bold line-clamp-1 mb-1">
                  {mem.title}
                </h3>
                <p className="text-[11px] text-pink-700 font-medium mb-3 line-clamp-2 italic">
                  "{mem.caption}"
                </p>

                <div className="flex items-center justify-between pt-2 border-t border-dashed border-pink-200 text-[10px] text-pink-800">
                  <span className="flex items-center gap-1 font-mono">
                    <Calendar className="w-3 h-3 text-pink-600" />
                    {mem.date}
                  </span>

                  <button
                    onClick={(e) => handleLike(mem.id, e)}
                    className="flex items-center gap-1 bg-pink-100 hover:bg-pink-200 px-2 py-0.5 rounded border border-pink-300 text-pink-700 font-bold active:scale-125 transition-transform"
                  >
                    <Heart className="w-3 h-3 fill-pink-500 text-pink-600" />
                    <span>{totalLikes}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Lightbox Modal */}
      {selectedMemory && (
        <div
          id="memory-lightbox-modal"
          onClick={() => setSelectedMemory(null)}
          className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-white border-4 border-pink-950 rounded-xl pixel-shadow-lg max-w-lg w-full p-5 relative"
          >
            <button
              onClick={() => setSelectedMemory(null)}
              className="absolute top-3 right-3 w-8 h-8 bg-pink-100 hover:bg-pink-300 border-2 border-pink-900 rounded-full flex items-center justify-center text-pink-950"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="aspect-4/3 w-full rounded-lg border-2 border-pink-900 overflow-hidden mb-4 bg-pink-50">
              <img
                src={selectedMemory.url}
                alt={selectedMemory.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-pixel text-pink-600 bg-pink-100 px-2 py-0.5 rounded border border-pink-300">
                  {selectedMemory.tag}
                </span>
                <span className="text-xs font-mono text-pink-800 font-medium">
                  {selectedMemory.date}
                </span>
              </div>

              <h3 className="font-pixel text-base text-pink-950 font-bold">
                {selectedMemory.title}
              </h3>

              <p className="text-sm text-pink-900 leading-relaxed bg-pink-50 p-3 rounded-lg border border-pink-200">
                {selectedMemory.caption}
              </p>

              <div className="flex items-center justify-between pt-3">
                <button
                  onClick={(e) => handleLike(selectedMemory.id, e)}
                  className="px-3 py-1.5 bg-rose-500 hover:bg-rose-600 text-white font-pixel text-xs rounded border-2 border-pink-950 pixel-button flex items-center gap-1.5"
                >
                  <Heart className="w-4 h-4 fill-white" />
                  <span>Send Love ({selectedMemory.likes + (memoryLikes[selectedMemory.id] || 0)})</span>
                </button>

                <span className="text-xs text-pink-600 font-medium">
                  Treasured Memory #🦆💚🐸
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Memory Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-pink-50 border-4 border-pink-950 rounded-xl pixel-shadow-lg max-w-md w-full p-6 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b-2 border-pink-200 pb-3 mb-4">
              <h3 className="font-pixel text-sm text-pink-950 font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-pink-600" />
                Add A Sweet Memory
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-pink-700 hover:text-pink-950"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateMemory} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-pink-900 block mb-1">Memory Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Picnic in the park"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  className="w-full bg-white border-2 border-pink-900 rounded p-2 text-xs text-pink-950 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-pink-900 block mb-1">Date</label>
                  <input
                    type="date"
                    value={newDate}
                    onChange={e => setNewDate(e.target.value)}
                    className="w-full bg-white border-2 border-pink-900 rounded p-2 text-xs text-pink-950 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-pink-900 block mb-1">Category / Tag</label>
                  <input
                    type="text"
                    value={newTag}
                    onChange={e => setNewTag(e.target.value)}
                    className="w-full bg-white border-2 border-pink-900 rounded p-2 text-xs text-pink-950 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-pink-900 block mb-1">Upload Photo or Enter Image URL</label>
                <div className="flex gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 bg-pink-200 hover:bg-pink-300 text-pink-950 text-xs font-semibold rounded border border-pink-900 flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Image</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>
                <input
                  type="url"
                  placeholder="Or paste image URL (https://...)"
                  value={imageUrl}
                  onChange={e => setImageUrl(e.target.value)}
                  className="w-full bg-white border-2 border-pink-900 rounded p-2 text-xs text-pink-950 focus:outline-none"
                />
              </div>

              {imageUrl && (
                <div className="w-20 h-20 rounded border-2 border-pink-900 overflow-hidden bg-pink-100">
                  <img src={imageUrl} alt="Preview" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-pink-900 block mb-1">Love Note / Caption</label>
                <textarea
                  rows={2}
                  placeholder="What made this moment so special?"
                  value={newCaption}
                  onChange={e => setNewCaption(e.target.value)}
                  className="w-full bg-white border-2 border-pink-900 rounded p-2 text-xs text-pink-950 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-pink-200">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3 py-1.5 bg-gray-200 text-gray-800 text-xs rounded border border-gray-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-xs rounded border-2 border-pink-950 pixel-button"
                >
                  Save to Album
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
