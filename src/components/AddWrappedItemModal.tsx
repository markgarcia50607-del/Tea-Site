import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  X,
  Film,
  Tv,
  Gamepad2,
  Star,
  Check,
  Sparkles,
  Loader2,
  Clock,
  Edit3,
  ArrowLeft,
} from 'lucide-react';
import {
  MediaSearchResult,
  WrappedMediaItem,
  WrappedMediaType,
  WrappedPersona,
} from '../types';
import { searchMediaCatalog } from '../utils/mediaSearch';
import { sounds } from '../utils/audio';

interface AddWrappedItemModalProps {
  isOpen: boolean;
  initialMediaType?: WrappedMediaType;
  activePersona: WrappedPersona;
  onPersonaChange: (persona: WrappedPersona) => void;
  onClose: () => void;
  onAdd: (
    item: WrappedMediaItem,
    initialReview?: { rating: number; review: string; author: 'bony' | 'tea' | 'both' }
  ) => Promise<void>;
}

const HOURS_QUICK_PICKS = ['2 hrs', '5 hrs', '10 hrs', '25 hrs', '50+ hrs'];

export const AddWrappedItemModal: React.FC<AddWrappedItemModalProps> = ({
  isOpen,
  initialMediaType = 'movie',
  activePersona,
  onPersonaChange,
  onClose,
  onAdd,
}) => {
  const [mediaType, setMediaType] = useState<WrappedMediaType>(initialMediaType);
  const [addedBy, setAddedBy] = useState<'bony' | 'tea' | 'both'>(activePersona);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MediaSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState('');

  const [selectedResult, setSelectedResult] = useState<MediaSearchResult | null>(null);
  const [isManualMode, setIsManualMode] = useState(false);
  const [showEditFields, setShowEditFields] = useState(false);

  // Editable fields for the selected/manual item
  const [title, setTitle] = useState('');
  const [year, setYear] = useState('');
  const [genre, setGenre] = useState('');
  const [posterUrl, setPosterUrl] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [hoursDisplay, setHoursDisplay] = useState('5 hrs');
  const [watchDateNote, setWatchDateNote] = useState('');

  // Optional initial review
  const [rating, setRating] = useState<number>(5);
  const [reviewText, setReviewText] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setMediaType(initialMediaType);
      setAddedBy(activePersona);
      setQuery('');
      setResults([]);
      setHasSearched(false);
      setSearchError('');
      setSelectedResult(null);
      setIsManualMode(false);
      setShowEditFields(false);
      setTitle('');
      setYear('');
      setGenre('');
      setPosterUrl('');
      setSynopsis('');
      setHoursDisplay('5 hrs');
      setWatchDateNote(
        initialMediaType === 'show'
          ? 'Cozy Series Binge'
          : initialMediaType === 'movie'
          ? 'Movie Stream Date Night'
          : ''
      );
      setRating(5);
      setReviewText('');
      setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, [isOpen, initialMediaType, activePersona]);

  // Debounced auto-search while typing
  useEffect(() => {
    if (!isOpen || selectedResult || isManualMode) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setHasSearched(false);
      return;
    }

    const timer = setTimeout(() => {
      runSearch(trimmed, mediaType);
    }, 450);

    return () => clearTimeout(timer);
  }, [query, mediaType, isOpen, selectedResult, isManualMode]);

  const runSearch = async (searchTerm: string, type: WrappedMediaType) => {
    const trimmed = searchTerm.trim();
    if (!trimmed) return;
    setIsSearching(true);
    setSearchError('');
    try {
      const found = await searchMediaCatalog(trimmed, type);
      setResults(found);
      setHasSearched(true);
    } catch (err) {
      console.error('Search failed:', err);
      setSearchError('Could not reach search catalog right now. You can add it manually below!');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sounds.playBlip(600);
    runSearch(query, mediaType);
  };

  const handleSelectResult = (item: MediaSearchResult) => {
    sounds.playVictory();
    setSelectedResult(item);
    setIsManualMode(false);
    setShowEditFields(false);
    setTitle(item.title);
    setYear(item.year || '');
    setGenre(
      item.genre ||
        (mediaType === 'game' ? 'Co-op Adventure' : mediaType === 'show' ? 'TV Series' : 'Feature Film')
    );
    setPosterUrl(item.posterUrl || '');
    setSynopsis(item.synopsis || '');
    if (mediaType === 'show') {
      setWatchDateNote('Cozy Series Binge');
    } else if (mediaType === 'movie') {
      setWatchDateNote('Movie Stream Date Night');
    }
  };

  const handleEnterManual = () => {
    sounds.playBlip(550);
    setIsManualMode(true);
    setSelectedResult(null);
    setShowEditFields(true);
    setTitle(query.trim());
    setYear('');
    setGenre(mediaType === 'game' ? 'Video Game' : mediaType === 'show' ? 'TV Series' : 'Feature Movie');
    setPosterUrl('');
    setSynopsis('');
  };

  const handleSwitchType = (nextType: WrappedMediaType) => {
    sounds.playBlip(600);
    setMediaType(nextType);
    setSelectedResult(null);
    setIsManualMode(false);
    if (nextType === 'show') setWatchDateNote('Cozy Series Binge');
    if (nextType === 'movie') setWatchDateNote('Movie Stream Date Night');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalTitle = title.trim();
    if (!finalTitle || isSaving) return;

    setIsSaving(true);
    sounds.playVictory();

    try {
      const parsedHours = parseFloat(hoursDisplay.replace(/[^0-9.]/g, ''));
      const newId = `wrapped-${mediaType}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      const item: WrappedMediaItem = {
        id: newId,
        mediaType,
        title: finalTitle,
        year: year.trim() || undefined,
        posterUrl: posterUrl.trim(),
        genre: genre.trim() || undefined,
        hours: mediaType === 'game' ? (Number.isFinite(parsedHours) ? parsedHours : 1) : undefined,
        hoursDisplay: mediaType === 'game' ? hoursDisplay.trim() || '1 hr' : undefined,
        icon: mediaType === 'game' ? '🎮' : mediaType === 'show' ? '📺' : '🎬',
        watchDateNote:
          mediaType !== 'game'
            ? watchDateNote.trim() || (mediaType === 'show' ? 'Series Watchlist' : 'Movie Date Night')
            : undefined,
        synopsis: synopsis.trim() || undefined,
        addedBy,
        createdAt: Date.now(),
      };

      const trimmedReview = reviewText.trim();
      await onAdd(
        item,
        trimmedReview
          ? { rating, review: trimmedReview, author: addedBy }
          : undefined
      );

      onClose();
    } catch (err) {
      console.error('Failed to add wrapped item:', err);
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  const isSelectingStep = !selectedResult && !isManualMode;

  return (
    <div
      className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="bg-pink-50 border-4 border-pink-950 rounded-2xl pixel-shadow-lg max-w-2xl w-full p-5 sm:p-6 my-auto max-h-[92vh] overflow-y-auto animate-in fade-in zoom-in-95"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b-2 border-pink-200 pb-3 mb-4">
          <h3 className="font-pixel text-sm sm:text-base text-pink-950 font-bold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-pink-600" />
            <span>Add Movie, Show, or Game</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-pink-200 hover:bg-pink-300 border-2 border-pink-900 text-pink-950 flex items-center justify-center cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category & Persona Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          <div>
            <span className="text-[10px] font-pixel text-pink-900 font-bold block mb-1.5">
              Category
            </span>
            <div className="grid grid-cols-3 gap-1.5 bg-pink-100 p-1 rounded-xl border-2 border-pink-900">
              <button
                type="button"
                onClick={() => handleSwitchType('movie')}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-pixel flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                  mediaType === 'movie'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-pink-950 hover:bg-pink-200'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>Movie</span>
              </button>

              <button
                type="button"
                onClick={() => handleSwitchType('show')}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-pixel flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                  mediaType === 'show'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-pink-950 hover:bg-pink-200'
                }`}
              >
                <Tv className="w-3.5 h-3.5" />
                <span>Show</span>
              </button>

              <button
                type="button"
                onClick={() => handleSwitchType('game')}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-pixel flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                  mediaType === 'game'
                    ? 'bg-pink-600 text-white shadow-sm'
                    : 'text-pink-950 hover:bg-pink-200'
                }`}
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>Game</span>
              </button>
            </div>
          </div>

          <div>
            <span className="text-[10px] font-pixel text-pink-900 font-bold block mb-1.5">
              Who is adding this?
            </span>
            <div className="grid grid-cols-3 gap-1.5 bg-pink-100 p-1 rounded-xl border-2 border-pink-900">
              <button
                type="button"
                onClick={() => {
                  sounds.playBlip(550);
                  setAddedBy('bony');
                  onPersonaChange('bony');
                }}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-pixel flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                  addedBy === 'bony'
                    ? 'bg-pink-600 text-white shadow-sm'
                    : 'text-pink-950 hover:bg-pink-200'
                }`}
              >
                <span>🦆</span>
                <span>bony</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sounds.playBlip(600);
                  setAddedBy('tea');
                  onPersonaChange('tea');
                }}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-pixel flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                  addedBy === 'tea'
                    ? 'bg-rose-500 text-white shadow-sm'
                    : 'text-pink-950 hover:bg-pink-200'
                }`}
              >
                <span>🌸</span>
                <span>Tea</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sounds.playBlip(650);
                  setAddedBy('both');
                }}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-pixel flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                  addedBy === 'both'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-pink-950 hover:bg-pink-200'
                }`}
              >
                <span>💖</span>
                <span>Both</span>
              </button>
            </div>
          </div>
        </div>

        {/* STEP 1: SEARCH & PICK */}
        {isSelectingStep ? (
          <div className="space-y-3">
            <form onSubmit={handleSearchSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-pink-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder={
                    mediaType === 'game'
                      ? 'Search a Steam or video game (e.g. R.E.P.O., PEAK, It Takes Two)...'
                      : mediaType === 'show'
                      ? 'Search a TV show (e.g. Arcane, Stranger Things)...'
                      : 'Search a movie (e.g. Spirited Away, Interstellar)...'
                  }
                  className="w-full pl-9 pr-3 py-2.5 bg-white border-2 border-pink-900 rounded-xl text-xs sm:text-sm text-pink-950 focus:outline-none focus:ring-2 focus:ring-pink-400"
                />
              </div>
              <button
                type="submit"
                disabled={!query.trim() || isSearching}
                className="px-4 py-2 bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white font-pixel text-xs rounded-xl border-2 border-pink-950 pixel-button cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                {isSearching ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                <span>Search</span>
              </button>
            </form>

            {searchError && (
              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-300 rounded-lg p-2.5">
                {searchError}
              </div>
            )}

            {/* Results List */}
            {isSearching && results.length === 0 && (
              <div className="py-10 text-center text-pink-800 space-y-2">
                <Loader2 className="w-7 h-7 animate-spin mx-auto text-pink-600" />
                <p className="font-pixel text-xs">Searching catalog...</p>
              </div>
            )}

            {!isSearching && results.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-pixel text-pink-800 px-1">
                  <span>Tap a result to select it:</span>
                  <span>{results.length} found</span>
                </div>

                <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                  {results.map(item => (
                    <button
                      key={item.externalId}
                      type="button"
                      onClick={() => handleSelectResult(item)}
                      className="w-full text-left bg-white hover:bg-pink-100/80 border-2 border-pink-300 hover:border-pink-700 rounded-xl p-2.5 flex items-start gap-3 transition-all cursor-pointer group"
                    >
                      <div className="w-14 h-20 rounded-lg overflow-hidden border border-pink-900 bg-linear-to-br from-pink-200 to-purple-200 shrink-0 flex items-center justify-center">
                        {item.posterUrl ? (
                          <img
                            src={item.posterUrl}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                            onError={e => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : mediaType === 'game' ? (
                          <Gamepad2 className="w-6 h-6 text-pink-700" />
                        ) : mediaType === 'show' ? (
                          <Tv className="w-6 h-6 text-indigo-700" />
                        ) : (
                          <Film className="w-6 h-6 text-purple-700" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-pixel text-xs sm:text-sm text-pink-950 font-bold truncate group-hover:text-pink-700">
                            {item.title}
                          </h4>
                          <span className="text-[10px] font-pixel text-pink-700 shrink-0">
                            Select →
                          </span>
                        </div>

                        <div className="text-[11px] text-pink-700 font-medium mt-0.5 truncate">
                          {item.year ? `${item.year} · ` : ''}
                          {item.genre || item.sourceLabel}
                        </div>

                        {item.synopsis && (
                          <p className="text-xs text-gray-600 line-clamp-2 mt-1 leading-snug">
                            {item.synopsis}
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {!isSearching && hasSearched && results.length === 0 && (
              <div className="py-6 text-center bg-white border-2 border-dashed border-pink-300 rounded-xl p-4 space-y-2">
                <p className="text-xs text-pink-900 font-medium">
                  No matches found for "{query}". Try another spelling or add it manually!
                </p>
                <button
                  type="button"
                  onClick={handleEnterManual}
                  className="px-3 py-1.5 bg-pink-200 hover:bg-pink-300 text-pink-950 font-pixel text-xs rounded-lg border border-pink-900 cursor-pointer"
                >
                  Add "{query.trim() || 'Custom Title'}" Manually
                </button>
              </div>
            )}

            {!hasSearched && !isSearching && (
              <div className="bg-white/70 border border-pink-200 rounded-xl p-4 text-center space-y-2">
                <p className="text-xs text-pink-800">
                  Type a movie, TV show, or game name above to search posters & details automatically.
                </p>
                <button
                  type="button"
                  onClick={handleEnterManual}
                  className="text-[11px] font-pixel text-pink-700 hover:text-pink-950 underline cursor-pointer"
                >
                  Or enter details manually without searching
                </button>
              </div>
            )}

            {hasSearched && results.length > 0 && (
              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={handleEnterManual}
                  className="text-[11px] font-pixel text-pink-700 hover:text-pink-950 underline cursor-pointer"
                >
                  Don't see the right one? Enter manually
                </button>
              </div>
            )}
          </div>
        ) : (
          /* STEP 2: SELECTED ITEM + RATING & REVIEW */
          <form onSubmit={handleSubmit} className="space-y-4 animate-in fade-in">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setSelectedResult(null);
                  setIsManualMode(false);
                }}
                className="text-xs font-pixel text-pink-700 hover:text-pink-950 flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Search</span>
              </button>

              {!isManualMode && (
                <button
                  type="button"
                  onClick={() => setShowEditFields(v => !v)}
                  className="text-[11px] font-pixel text-pink-700 hover:text-pink-950 flex items-center gap-1 cursor-pointer underline"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>{showEditFields ? 'Hide Details' : 'Edit Title / Poster'}</span>
                </button>
              )}
            </div>

            {/* Selected Card Summary */}
            <div className="bg-white border-2 border-pink-900 rounded-xl p-3 flex items-start gap-3.5 pixel-shadow-sm">
              <div className="w-20 h-28 rounded-lg overflow-hidden border-2 border-pink-950 bg-linear-to-br from-pink-200 to-purple-200 shrink-0 flex items-center justify-center">
                {posterUrl ? (
                  <img
                    src={posterUrl}
                    alt={title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    onError={e => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : mediaType === 'game' ? (
                  <Gamepad2 className="w-8 h-8 text-pink-700" />
                ) : mediaType === 'show' ? (
                  <Tv className="w-8 h-8 text-indigo-700" />
                ) : (
                  <Film className="w-8 h-8 text-purple-700" />
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="text-[10px] font-pixel text-pink-700 font-bold">
                  {mediaType === 'game' ? '🎮 GAME' : mediaType === 'show' ? '📺 TV SHOW' : '🎬 MOVIE'}
                  {year ? ` · ${year}` : ''}
                </div>
                <h4 className="font-pixel text-sm sm:text-base text-pink-950 font-bold">
                  {title || 'Untitled'}
                </h4>
                {genre && <p className="text-xs text-pink-700 font-medium">{genre}</p>}
                {synopsis && (
                  <p className="text-xs text-gray-600 line-clamp-3 leading-relaxed">{synopsis}</p>
                )}
              </div>
            </div>

            {/* Editable Metadata Fields (manual mode or toggled) */}
            {(isManualMode || showEditFields) && (
              <div className="bg-white/90 border-2 border-pink-300 rounded-xl p-3 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="sm:col-span-2">
                    <label className="text-[10px] font-pixel text-pink-900 font-bold block mb-1">
                      Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={e => setTitle(e.target.value)}
                      placeholder="Enter title..."
                      maxLength={200}
                      className="w-full bg-white border border-pink-400 rounded-lg px-2.5 py-1.5 text-xs text-pink-950 focus:outline-none focus:border-pink-700"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-pixel text-pink-900 font-bold block mb-1">
                      Year
                    </label>
                    <input
                      type="text"
                      value={year}
                      onChange={e => setYear(e.target.value)}
                      placeholder="e.g. 2024"
                      maxLength={40}
                      className="w-full bg-white border border-pink-400 rounded-lg px-2.5 py-1.5 text-xs text-pink-950 focus:outline-none focus:border-pink-700"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-pixel text-pink-900 font-bold block mb-1">
                      Genre
                    </label>
                    <input
                      type="text"
                      value={genre}
                      onChange={e => setGenre(e.target.value)}
                      placeholder="e.g. Co-op RPG, Romance"
                      maxLength={120}
                      className="w-full bg-white border border-pink-400 rounded-lg px-2.5 py-1.5 text-xs text-pink-950 focus:outline-none focus:border-pink-700"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-pixel text-pink-900 font-bold block mb-1">
                      Poster Image URL (optional)
                    </label>
                    <input
                      type="url"
                      value={posterUrl}
                      onChange={e => setPosterUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full bg-white border border-pink-400 rounded-lg px-2.5 py-1.5 text-xs text-pink-950 focus:outline-none focus:border-pink-700"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-pixel text-pink-900 font-bold block mb-1">
                    Description / Synopsis
                  </label>
                  <textarea
                    rows={2}
                    value={synopsis}
                    onChange={e => setSynopsis(e.target.value)}
                    placeholder="Short description..."
                    maxLength={1200}
                    className="w-full bg-white border border-pink-400 rounded-lg px-2.5 py-1.5 text-xs text-pink-950 focus:outline-none focus:border-pink-700"
                  />
                </div>
              </div>
            )}

            {/* Game Hours OR Movie Watch Note */}
            {mediaType === 'game' ? (
              <div className="bg-white border-2 border-pink-300 rounded-xl p-3 space-y-2">
                <label className="text-[11px] font-pixel text-pink-950 font-bold flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-pink-600" />
                  <span>Hours Played Together</span>
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={hoursDisplay}
                    onChange={e => setHoursDisplay(e.target.value)}
                    placeholder="e.g. 12 hrs"
                    maxLength={40}
                    className="w-32 bg-pink-50 border-2 border-pink-900 rounded-lg px-2.5 py-1.5 text-xs font-pixel text-pink-950 focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {HOURS_QUICK_PICKS.map(preset => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          sounds.playBlip(650);
                          setHoursDisplay(preset);
                        }}
                        className={`px-2 py-1 rounded-md text-[10px] font-pixel border cursor-pointer transition-colors ${
                          hoursDisplay === preset
                            ? 'bg-pink-600 text-white border-pink-950'
                            : 'bg-pink-100 text-pink-900 border-pink-300 hover:bg-pink-200'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <label className="text-[11px] font-pixel text-pink-950 font-bold block mb-1">
                  Watch Date Note (optional)
                </label>
                <input
                  type="text"
                  value={watchDateNote}
                  onChange={e => setWatchDateNote(e.target.value)}
                  placeholder="e.g. Late Night Stream, Cozy Weekend Binge"
                  maxLength={120}
                  className="w-full bg-white border-2 border-pink-300 rounded-lg px-3 py-1.5 text-xs text-pink-950 focus:outline-none focus:border-pink-600"
                />
              </div>
            )}

            {/* Initial Rating & Review */}
            <div className="bg-pink-100/80 border-2 border-pink-400 rounded-xl p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-pixel text-pink-950 font-bold">
                  Rate & Review (Optional)
                </span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map(star => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => {
                        sounds.playBlip(550 + star * 40);
                        setRating(star);
                      }}
                      className="p-0.5 hover:scale-125 transition-transform cursor-pointer"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= Math.floor(rating)
                            ? 'fill-amber-400 text-amber-500'
                            : star - 0.5 === rating
                            ? 'fill-amber-300 text-amber-500'
                            : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const next = rating % 1 === 0 ? Math.max(0.5, rating - 0.5) : Math.min(5, Math.ceil(rating));
                      setRating(next);
                    }}
                    className="ml-1.5 px-1.5 py-0.5 bg-white border border-pink-400 rounded text-[10px] font-pixel text-pink-900 cursor-pointer hover:bg-pink-200"
                    title="Toggle half star"
                  >
                    {rating}/5
                  </button>
                </div>
              </div>

              <textarea
                rows={2}
                value={reviewText}
                onChange={e => setReviewText(e.target.value)}
                placeholder={`Write ${addedBy === 'tea' ? "Tea's" : addedBy === 'bony' ? "bony's" : 'your'} thoughts or review... (you can also review & comment anytime after adding!)`}
                maxLength={1000}
                className="w-full bg-white border border-pink-400 rounded-lg p-2 text-xs text-pink-950 focus:outline-none focus:border-pink-600"
              />
            </div>

            {/* Submit Actions */}
            <div className="flex justify-end gap-2 pt-2 border-t border-pink-200">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 font-pixel text-xs rounded-xl border border-gray-400 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!title.trim() || isSaving}
                className="px-5 py-2 bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white font-pixel text-xs rounded-xl border-2 border-pink-950 pixel-button flex items-center gap-1.5 cursor-pointer"
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                <span>{isSaving ? 'Adding...' : 'Add to Couple Wrapped'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
