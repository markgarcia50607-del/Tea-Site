import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Film,
  Tv,
  Gamepad2,
  CalendarHeart,
  Plus,
  Search,
  Check,
  Trash2,
  Edit2,
  X,
  Loader2,
  Sparkles,
  CheckCircle2,
  Circle,
  ArrowLeft,
  ArrowRight,
  Star,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import {
  FuturePlanCategory,
  FuturePlanItem,
  FuturePlanPriority,
  MediaSearchResult,
  WrappedFeedback,
  WrappedMediaItem,
  WrappedMediaType,
  WrappedPersona,
} from '../types';
import { searchMediaCatalog } from '../utils/mediaSearch';
import { sounds } from '../utils/audio';
import {
  deleteFuturePlan,
  saveFuturePlan,
  saveWrappedFeedback,
  saveWrappedItem,
  subscribeToFuturePlans,
} from '../firebase';

const PERSONA_STORAGE_KEY = 'pixel_couple_persona';

const CATEGORY_META: Record<
  FuturePlanCategory,
  { label: string; plural: string; icon: React.ReactNode; badgeEmoji: string }
> = {
  movie: {
    label: 'Movie',
    plural: 'Movies',
    icon: <Film className="w-4 h-4 text-purple-700" />,
    badgeEmoji: '🎬',
  },
  show: {
    label: 'TV Show',
    plural: 'TV Shows',
    icon: <Tv className="w-4 h-4 text-indigo-700" />,
    badgeEmoji: '📺',
  },
  game: {
    label: 'Game',
    plural: 'Games',
    icon: <Gamepad2 className="w-4 h-4 text-pink-700" />,
    badgeEmoji: '🎮',
  },
  plan: {
    label: 'Future Plan',
    plural: 'Plans',
    icon: <CalendarHeart className="w-4 h-4 text-rose-700" />,
    badgeEmoji: '🗓️',
  },
};

const PRIORITY_LABELS: Record<FuturePlanPriority, string> = {
  must: 'Must Do',
  soon: 'Soon',
  dream: 'Dream List',
};

const PLAN_IDEAS = [
  'Cook dinner together on call',
  'Visit Japan together',
  'Build a LEGO set side by side',
  'All-night cozy movie marathon',
  'Arcade & photo booth date',
];

const WHEN_QUICK_PICKS = ['This Weekend', 'Next Date Night', 'Next Visit', '2026', 'Someday'];

interface PlanPosterProps {
  src?: string;
  alt: string;
  category: FuturePlanCategory;
}

const PlanPoster: React.FC<PlanPosterProps> = ({ src, alt, category }) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div className="w-12 h-16 sm:w-14 sm:h-[72px] rounded-lg border-2 border-pink-900 bg-linear-to-br from-pink-100 via-rose-100 to-purple-100 shrink-0 flex flex-col items-center justify-center p-1 text-center">
        {category === 'movie' ? (
          <Film className="w-5 h-5 text-purple-700" />
        ) : category === 'show' ? (
          <Tv className="w-5 h-5 text-indigo-700" />
        ) : category === 'game' ? (
          <Gamepad2 className="w-5 h-5 text-pink-700" />
        ) : (
          <CalendarHeart className="w-5 h-5 text-rose-600" />
        )}
      </div>
    );
  }

  return (
    <div className="w-12 h-16 sm:w-14 sm:h-[72px] rounded-lg overflow-hidden border-2 border-pink-900 bg-pink-100 shrink-0">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
};

interface FutureWatchlistPlansProps {
  onOpenWrapped?: () => void;
}

const HOURS_QUICK_PICKS = ['2 hrs', '5 hrs', '10 hrs', '25 hrs', '50+ hrs'];

export const FutureWatchlistPlans: React.FC<FutureWatchlistPlansProps> = ({
  onOpenWrapped,
}) => {
  const [plans, setPlans] = useState<FuturePlanItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const [activePersona, setActivePersona] = useState<WrappedPersona>(() => {
    try {
      const saved = localStorage.getItem(PERSONA_STORAGE_KEY);
      return saved === 'tea' ? 'tea' : 'bony';
    } catch {
      return 'bony';
    }
  });

  const handleChangePersona = (next: WrappedPersona) => {
    setActivePersona(next);
    try {
      localStorage.setItem(PERSONA_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  // Filters
  const [categoryFilter, setCategoryFilter] = useState<'all' | FuturePlanCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'upcoming' | 'completed' | 'all'>('upcoming');
  const [listSearch, setListSearch] = useState('');

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<FuturePlanItem | null>(null);
  const [modalCategory, setModalCategory] = useState<FuturePlanCategory>('movie');
  const [addedBy, setAddedBy] = useState<'bony' | 'tea' | 'both'>(activePersona);

  // Media search inside modal
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<MediaSearchResult[]>([]);
  const [isSearchingCatalog, setIsSearchingCatalog] = useState(false);
  const [hasSearchedCatalog, setHasSearchedCatalog] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [isManualStep, setIsManualStep] = useState(false);

  // Form fields
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [targetWhen, setTargetWhen] = useState('');
  const [posterUrl, setPosterUrl] = useState('');
  const [genre, setGenre] = useState('');
  const [priority, setPriority] = useState<FuturePlanPriority>('soon');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  // Inline delete confirm
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Completion confirmation modal (for movie / show / game)
  const [completingItem, setCompletingItem] = useState<FuturePlanItem | null>(null);
  const [addToWrapped, setAddToWrapped] = useState(true);
  const [removeAfterComplete, setRemoveAfterComplete] = useState(false);
  const [wrappedHoursDisplay, setWrappedHoursDisplay] = useState('5 hrs');
  const [wrappedWatchNote, setWrappedWatchNote] = useState('');
  const [wrappedRating, setWrappedRating] = useState<number>(5);
  const [wrappedReview, setWrappedReview] = useState('');
  const [wrappedReviewer, setWrappedReviewer] = useState<'bony' | 'tea' | 'both'>(
    activePersona
  );
  const [isConfirmingComplete, setIsConfirmingComplete] = useState(false);
  const [completionBanner, setCompletionBanner] = useState<{
    message: string;
    addedToWrapped: boolean;
  } | null>(null);

  useEffect(() => {
    const unsub = subscribeToFuturePlans(items => {
      setPlans(items);
      setIsLoaded(true);
    });
    return () => unsub();
  }, []);

  // Live catalog search when adding movie / show / game
  useEffect(() => {
    if (!isModalOpen || editingItem || isManualStep || modalCategory === 'plan') return;
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setHasSearchedCatalog(false);
      return;
    }

    const timer = setTimeout(() => {
      runCatalogSearch(trimmed, modalCategory);
    }, 450);

    return () => clearTimeout(timer);
  }, [searchQuery, modalCategory, isModalOpen, editingItem, isManualStep]);

  const runCatalogSearch = async (term: string, cat: 'movie' | 'show' | 'game') => {
    const trimmed = term.trim();
    if (!trimmed) return;
    setIsSearchingCatalog(true);
    setSearchError('');
    try {
      const results = await searchMediaCatalog(trimmed, cat);
      setSearchResults(results);
      setHasSearchedCatalog(true);
    } catch {
      setSearchError('Could not load search results right now. You can add it manually below.');
    } finally {
      setIsSearchingCatalog(false);
    }
  };

  const openAddModal = (defaultCat: FuturePlanCategory = 'movie') => {
    sounds.playBlip(680);
    setEditingItem(null);
    setModalCategory(defaultCat);
    setAddedBy(activePersona);
    setSearchQuery('');
    setSearchResults([]);
    setHasSearchedCatalog(false);
    setSearchError('');
    setIsManualStep(defaultCat === 'plan');
    setTitle('');
    setNotes('');
    setTargetWhen('');
    setPosterUrl('');
    setGenre('');
    setPriority('soon');
    setSaveError('');
    setIsModalOpen(true);
    setTimeout(() => searchInputRef.current?.focus(), 60);
  };

  const openEditModal = (item: FuturePlanItem) => {
    sounds.playBlip(620);
    setEditingItem(item);
    setModalCategory(item.category);
    setAddedBy(item.addedBy);
    setIsManualStep(true);
    setTitle(item.title);
    setNotes(item.notes || '');
    setTargetWhen(item.targetWhen || '');
    setPosterUrl(item.posterUrl || '');
    setGenre(item.genre || '');
    setPriority(item.priority || 'soon');
    setSaveError('');
    setIsModalOpen(true);
  };

  const handleSelectSearchResult = (res: MediaSearchResult) => {
    sounds.playVictory();
    setTitle(res.title);
    setPosterUrl(res.posterUrl || '');
    setGenre(res.genre || '');
    setTargetWhen(res.year || '');
    setNotes(res.synopsis ? res.synopsis.slice(0, 280) : '');
    setIsManualStep(true);
  };

  const handleSwitchModalCategory = (nextCat: FuturePlanCategory) => {
    sounds.playBlip(600);
    setModalCategory(nextCat);
    setSearchResults([]);
    setHasSearchedCatalog(false);
    setSearchError('');
    if (!editingItem) {
      setIsManualStep(nextCat === 'plan');
      setPosterUrl('');
      setGenre('');
    }
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle || isSaving) return;

    setIsSaving(true);
    setSaveError('');
    sounds.playVictory();

    try {
      const now = Date.now();
      const item: FuturePlanItem = editingItem
        ? {
            ...editingItem,
            category: modalCategory,
            title: trimmedTitle,
            notes: notes.trim() || undefined,
            targetWhen: targetWhen.trim() || undefined,
            posterUrl: posterUrl.trim() || undefined,
            genre: genre.trim() || undefined,
            priority,
            updatedAt: now,
          }
        : {
            id: `plan-${modalCategory}-${now}-${Math.random().toString(36).slice(2, 7)}`,
            category: modalCategory,
            title: trimmedTitle,
            notes: notes.trim() || undefined,
            targetWhen: targetWhen.trim() || undefined,
            posterUrl: posterUrl.trim() || undefined,
            genre: genre.trim() || undefined,
            priority,
            addedBy,
            completed: false,
            createdAt: now,
            updatedAt: now,
          };

      await saveFuturePlan(item);
      setIsModalOpen(false);
    } catch {
      setSaveError('Failed to save right now. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const openCompletionModal = (item: FuturePlanItem) => {
    sounds.playBlip(680);
    setCompletingItem(item);
    setAddToWrapped(true);
    setRemoveAfterComplete(false);
    setWrappedHoursDisplay('5 hrs');
    setWrappedWatchNote(
      item.category === 'show' ? 'Series Binge Date' : 'Movie Date Night'
    );
    setWrappedRating(5);
    setWrappedReview('');
    setWrappedReviewer(activePersona);
  };

  const handleToggleComplete = async (item: FuturePlanItem) => {
    // If marking a movie, show, or game as completed for the first time,
    // ask for confirmation and whether to add to Couple Wrapped.
    if (!item.completed && item.category !== 'plan') {
      openCompletionModal(item);
      return;
    }

    const nextCompleted = !item.completed;
    sounds.playBlip(nextCompleted ? 780 : 500);
    if (nextCompleted) {
      sounds.playVictory();
    }
    const updated: FuturePlanItem = {
      ...item,
      completed: nextCompleted,
      completedBy: nextCompleted ? activePersona : '',
      completedAt: nextCompleted ? Date.now() : undefined,
      updatedAt: Date.now(),
    };
    await saveFuturePlan(updated);
  };

  const handleConfirmCompletion = async () => {
    if (!completingItem || isConfirmingComplete) return;
    setIsConfirmingComplete(true);
    sounds.playVictory();

    const item = completingItem;
    const now = Date.now();

    try {
      if (addToWrapped && item.category !== 'plan') {
        const mediaType: WrappedMediaType = item.category;
        const wrappedId = `wrapped-${mediaType}-${now}-${Math.random()
          .toString(36)
          .slice(2, 7)}`;
        const parsedHours = parseFloat(wrappedHoursDisplay.replace(/[^0-9.]/g, ''));
        const extractedYear =
          item.targetWhen && /^\d{4}$/.test(item.targetWhen.trim())
            ? item.targetWhen.trim()
            : undefined;

        const wrappedItem: WrappedMediaItem = {
          id: wrappedId,
          mediaType,
          title: item.title,
          year: extractedYear,
          posterUrl: item.posterUrl || '',
          genre: item.genre || undefined,
          hours:
            mediaType === 'game'
              ? Number.isFinite(parsedHours)
                ? parsedHours
                : 1
              : undefined,
          hoursDisplay:
            mediaType === 'game' ? wrappedHoursDisplay.trim() || '1 hr' : undefined,
          icon: mediaType === 'game' ? '🎮' : mediaType === 'show' ? '📺' : '🎬',
          watchDateNote:
            mediaType !== 'game'
              ? wrappedWatchNote.trim() ||
                (mediaType === 'show' ? 'Series Watchlist' : 'Movie Date Night')
              : undefined,
          synopsis: item.notes?.trim() || undefined,
          addedBy: wrappedReviewer,
          createdAt: now,
        };

        await saveWrappedItem(wrappedItem);

        const trimmedReview = wrappedReview.trim();
        if (trimmedReview || wrappedRating > 0) {
          const patch: Partial<Omit<WrappedFeedback, 'itemId'>> = {};
          if (wrappedReviewer === 'tea' || wrappedReviewer === 'both') {
            patch.teaRating = wrappedRating;
            if (trimmedReview) patch.teaReview = trimmedReview;
            patch.teaUpdatedAt = now;
          }
          if (wrappedReviewer === 'bony' || wrappedReviewer === 'both') {
            patch.bonyRating = wrappedRating;
            if (trimmedReview) patch.bonyReview = trimmedReview;
            patch.bonyUpdatedAt = now;
          }
          await saveWrappedFeedback(wrappedId, patch);
        }
      }

      if (removeAfterComplete) {
        await deleteFuturePlan(item.id);
      } else {
        await saveFuturePlan({
          ...item,
          completed: true,
          completedBy: activePersona,
          completedAt: now,
          updatedAt: now,
        });
      }

      setCompletionBanner({
        addedToWrapped: addToWrapped,
        message: addToWrapped
          ? removeAfterComplete
            ? `Added "${item.title}" to Couple Wrapped and removed it from the Future List.`
            : `Marked "${item.title}" as Done and added it to Couple Wrapped!`
          : removeAfterComplete
          ? `Removed "${item.title}" from the Future List.`
          : `Marked "${item.title}" as Done!`,
      });
      setCompletingItem(null);
    } finally {
      setIsConfirmingComplete(false);
    }
  };

  const handleDelete = async (planId: string) => {
    sounds.playBlip(440);
    setConfirmDeleteId(null);
    await deleteFuturePlan(planId);
  };

  const counts = useMemo(() => {
    const upcoming = plans.filter(p => !p.completed);
    const completed = plans.filter(p => p.completed);
    return {
      upcoming: upcoming.length,
      completed: completed.length,
      movie: upcoming.filter(p => p.category === 'movie').length,
      show: upcoming.filter(p => p.category === 'show').length,
      game: upcoming.filter(p => p.category === 'game').length,
      plan: upcoming.filter(p => p.category === 'plan').length,
    };
  }, [plans]);

  const filteredPlans = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    return plans.filter(item => {
      if (statusFilter === 'upcoming' && item.completed) return false;
      if (statusFilter === 'completed' && !item.completed) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.notes || ''} ${item.targetWhen || ''} ${item.genre || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [plans, statusFilter, categoryFilter, listSearch]);

  const showSearchStep = !editingItem && modalCategory !== 'plan' && !isManualStep;

  return (
    <section
      id="future-watchlist-plans-section"
      className="bg-pink-50 border-4 border-pink-900 rounded-2xl pixel-shadow-lg p-5 sm:p-6 space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-pink-200 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-rose-500 border-2 border-pink-950 flex items-center justify-center text-white pixel-shadow-sm shrink-0">
              <CalendarHeart className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-pixel text-sm sm:text-base text-pink-950 font-bold">
                FUTURE WATCHLIST & PLANS TOGETHER
              </h2>
              <p className="text-xs text-pink-800">
                Movies, TV shows, games to play next, and real-life future plans — synced live for both of us.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Active Persona Switcher */}
          <div className="flex items-center gap-1 bg-white border-2 border-pink-900 rounded-lg p-0.5 pixel-shadow-sm">
            <button
              type="button"
              onClick={() => {
                sounds.playBlip(550);
                handleChangePersona('bony');
              }}
              className={`px-2.5 py-1 rounded text-[11px] font-pixel cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                activePersona === 'bony'
                  ? 'bg-purple-600 text-white'
                  : 'text-pink-950 hover:bg-pink-100'
              }`}
            >
              🦆 bony
            </button>
            <button
              type="button"
              onClick={() => {
                sounds.playBlip(600);
                handleChangePersona('tea');
              }}
              className={`px-2.5 py-1 rounded text-[11px] font-pixel cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                activePersona === 'tea'
                  ? 'bg-pink-600 text-white'
                  : 'text-pink-950 hover:bg-pink-100'
              }`}
            >
              🌸 Tea
            </button>
          </div>

          <button
            id="main-add-future-plan-btn"
            type="button"
            onClick={() =>
              openAddModal(categoryFilter === 'all' ? 'movie' : categoryFilter)
            }
            className="px-4 py-2 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-xs rounded-xl border-2 border-pink-950 pixel-button pixel-shadow-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Movie / Show / Game / Plan</span>
          </button>
        </div>
      </div>

      {/* Category & Status Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Category Tabs */}
        <div className="flex flex-wrap items-center gap-1 bg-pink-100 p-1 rounded-xl border-2 border-pink-900">
          {(
            [
              { id: 'all', label: `All (${plans.length})` },
              { id: 'movie', label: `Movies (${counts.movie})` },
              { id: 'show', label: `TV Shows (${counts.show})` },
              { id: 'game', label: `Games (${counts.game})` },
              { id: 'plan', label: `Future Plans (${counts.plan})` },
            ] as const
          ).map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                sounds.playBlip(600);
                setCategoryFilter(tab.id);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-pixel transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                categoryFilter === tab.id
                  ? 'bg-pink-600 text-white shadow-sm'
                  : 'text-pink-950 hover:bg-pink-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Status Segmented Control + Quick Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border-2 border-pink-900">
            <button
              type="button"
              onClick={() => {
                sounds.playBlip(580);
                setStatusFilter('upcoming');
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-pixel cursor-pointer whitespace-nowrap shrink-0 ${
                statusFilter === 'upcoming'
                  ? 'bg-purple-600 text-white'
                  : 'text-pink-950 hover:bg-pink-100'
              }`}
            >
              Up Next ({counts.upcoming})
            </button>
            <button
              type="button"
              onClick={() => {
                sounds.playBlip(620);
                setStatusFilter('completed');
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-pixel cursor-pointer whitespace-nowrap shrink-0 ${
                statusFilter === 'completed'
                  ? 'bg-emerald-600 text-white'
                  : 'text-pink-950 hover:bg-pink-100'
              }`}
            >
              Done ({counts.completed})
            </button>
            <button
              type="button"
              onClick={() => {
                sounds.playBlip(640);
                setStatusFilter('all');
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-pixel cursor-pointer whitespace-nowrap shrink-0 ${
                statusFilter === 'all'
                  ? 'bg-pink-600 text-white'
                  : 'text-pink-950 hover:bg-pink-100'
              }`}
            >
              All
            </button>
          </div>

          {plans.length > 3 && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-pink-600 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={listSearch}
                onChange={e => setListSearch(e.target.value)}
                placeholder="Filter list..."
                className="w-36 sm:w-44 pl-8 pr-2.5 py-1.5 bg-white border-2 border-pink-900 rounded-xl text-xs text-pink-950 focus:outline-none focus:ring-2 focus:ring-pink-400"
              />
            </div>
          )}
        </div>
      </div>

      {/* Quick Category Shortcuts */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-pixel text-[10px] text-pink-800">Quick add:</span>
        {(['movie', 'show', 'game', 'plan'] as const).map(cat => (
          <button
            key={cat}
            type="button"
            onClick={() => openAddModal(cat)}
            className="px-2.5 py-1 bg-white hover:bg-pink-100 border border-pink-400 rounded-lg text-[11px] font-medium text-pink-950 flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3 h-3 text-pink-600" />
            <span>{CATEGORY_META[cat].label}</span>
          </button>
        ))}
      </div>

      {/* Completion Confirmation Toast Banner */}
      {completionBanner && (
        <div className="bg-emerald-50 border-2 border-emerald-500 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-950 animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-medium">{completionBanner.message}</span>
          </div>
          <div className="flex items-center gap-2">
            {completionBanner.addedToWrapped && onOpenWrapped && (
              <button
                type="button"
                onClick={() => {
                  sounds.playBlip(700);
                  onOpenWrapped();
                }}
                className="px-2.5 py-1 bg-purple-600 hover:bg-purple-700 text-white font-pixel text-[10px] rounded-lg border border-purple-950 flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span>View Couple Wrapped</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setCompletionBanner(null)}
              className="text-emerald-700 hover:text-emerald-950 p-1 cursor-pointer"
              aria-label="Dismiss message"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* List Body */}
      {!isLoaded ? (
        <div className="py-10 text-center space-y-2 text-pink-800">
          <Loader2 className="w-6 h-6 animate-spin mx-auto text-pink-600" />
          <p className="font-pixel text-xs">Loading our shared list...</p>
        </div>
      ) : filteredPlans.length === 0 ? (
        <div className="bg-white/80 border-2 border-dashed border-pink-400 rounded-xl p-8 text-center space-y-3">
          <p className="font-pixel text-xs sm:text-sm text-pink-950">
            {plans.length === 0
              ? 'Nothing on the future list yet!'
              : statusFilter === 'completed'
              ? 'No completed items in this category yet.'
              : 'No matching items in this view.'}
          </p>
          <p className="text-xs text-pink-800 max-w-md mx-auto">
            Add movies to stream, TV shows to binge, co-op games to try, or future date & trip plans so neither of us forgets!
          </p>
          <button
            type="button"
            onClick={() =>
              openAddModal(categoryFilter === 'all' ? 'movie' : categoryFilter)
            }
            className="px-4 py-2 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-xs rounded-xl border-2 border-pink-950 pixel-button inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add First Item</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredPlans.map(item => {
            const meta = CATEGORY_META[item.category] || CATEGORY_META.plan;
            const addedLabel =
              item.addedBy === 'tea'
                ? 'Added by Tea'
                : item.addedBy === 'both'
                ? 'Added by Both'
                : 'Added by bony';

            return (
              <div
                key={item.id}
                className={`bg-white border-2 rounded-xl p-3.5 flex items-start gap-3 transition-all ${
                  item.completed
                    ? 'border-emerald-300 bg-emerald-50/40 opacity-85'
                    : 'border-pink-900 pixel-shadow-sm'
                }`}
              >
                {/* Completion Toggle */}
                <button
                  type="button"
                  onClick={() => handleToggleComplete(item)}
                  title={item.completed ? 'Mark as Up Next' : 'Mark as Completed'}
                  className="mt-0.5 shrink-0 text-pink-700 hover:text-emerald-600 transition-colors cursor-pointer"
                  aria-label={item.completed ? 'Mark as incomplete' : 'Mark as completed'}
                >
                  {item.completed ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 fill-emerald-100" />
                  ) : (
                    <Circle className="w-6 h-6 text-pink-500 hover:text-pink-700" />
                  )}
                </button>

                {/* Poster / Category Thumbnail */}
                <PlanPoster
                  src={item.posterUrl}
                  alt={item.title}
                  category={item.category}
                />

                {/* Content */}
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3
                      className={`font-pixel text-xs sm:text-sm font-bold leading-snug ${
                        item.completed
                          ? 'line-through text-pink-800/70'
                          : 'text-pink-950'
                      }`}
                    >
                      {item.title}
                    </h3>
                  </div>

                  {/* Clean typographic metadata without pill clutter */}
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-pink-700 font-medium">
                    <span className="font-semibold text-pink-900">{meta.label}</span>
                    {item.targetWhen && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{item.targetWhen}</span>
                      </>
                    )}
                    {item.priority && !item.completed && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            item.priority === 'must'
                              ? 'text-rose-700 font-semibold'
                              : undefined
                          }
                        >
                          {PRIORITY_LABELS[item.priority]}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{addedLabel}</span>
                    {item.completed && item.completedBy && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-700 font-semibold">
                          Done by {item.completedBy === 'tea' ? 'Tea' : 'bony'}
                        </span>
                      </>
                    )}
                  </div>

                  {item.notes && (
                    <p className="text-xs text-gray-700 line-clamp-2 leading-relaxed">
                      {item.notes}
                    </p>
                  )}

                  {/* Row Actions */}
                  <div className="flex items-center justify-end gap-2 pt-1">
                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-1.5 bg-red-50 border border-red-300 rounded-lg px-2 py-0.5">
                        <span className="text-[10px] font-pixel text-red-900">Remove?</span>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="px-2 py-0.5 bg-red-600 text-white rounded text-[10px] font-pixel cursor-pointer"
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-0.5 bg-gray-200 text-gray-800 rounded text-[10px] font-pixel cursor-pointer"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <>
                        {item.completed && item.category !== 'plan' && (
                          <button
                            type="button"
                            onClick={() => openCompletionModal(item)}
                            className="text-[11px] font-medium text-purple-700 hover:text-purple-950 flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-purple-100 cursor-pointer"
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>Add to Wrapped</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="text-[11px] font-medium text-pink-700 hover:text-pink-950 flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-pink-100 cursor-pointer"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="text-[11px] font-medium text-gray-500 hover:text-red-700 flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remove</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ADD / EDIT FUTURE ITEM MODAL */}
      {isModalOpen && (
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-pink-50 border-4 border-pink-950 rounded-2xl pixel-shadow-lg max-w-2xl w-full p-5 sm:p-6 my-auto max-h-[92vh] overflow-y-auto animate-in fade-in zoom-in-95"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b-2 border-pink-200 pb-3 mb-4">
              <h3 className="font-pixel text-sm sm:text-base text-pink-950 font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-pink-600" />
                <span>
                  {editingItem ? 'Edit Watchlist / Plan' : 'Add to Future Watchlist & Plans'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-pink-200 hover:bg-pink-300 border-2 border-pink-900 text-pink-950 flex items-center justify-center cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Category & Who Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
              <div>
                <span className="text-[10px] font-pixel text-pink-900 font-bold block mb-1.5">
                  What are we adding?
                </span>
                <div className="grid grid-cols-4 gap-1 bg-pink-100 p-1 rounded-xl border-2 border-pink-900">
                  {(['movie', 'show', 'game', 'plan'] as const).map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleSwitchModalCategory(cat)}
                      className={`py-1.5 px-1 rounded-lg text-[10px] font-pixel flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                        modalCategory === cat
                          ? 'bg-pink-600 text-white shadow-sm'
                          : 'text-pink-950 hover:bg-pink-200'
                      }`}
                    >
                      <span>{cat === 'show' ? 'TV' : cat === 'plan' ? 'Plan' : CATEGORY_META[cat].label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {!editingItem && (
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
                        handleChangePersona('bony');
                      }}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-pixel flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                        addedBy === 'bony'
                          ? 'bg-purple-600 text-white shadow-sm'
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
                        handleChangePersona('tea');
                      }}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-pixel flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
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
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-pixel flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                        addedBy === 'both'
                          ? 'bg-pink-600 text-white shadow-sm'
                          : 'text-pink-950 hover:bg-pink-200'
                      }`}
                    >
                      <span>💖</span>
                      <span>Both</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {showSearchStep ? (
              <div className="space-y-3">
                <form
                  onSubmit={e => {
                    e.preventDefault();
                    sounds.playBlip(600);
                    runCatalogSearch(
                      searchQuery,
                      modalCategory as 'movie' | 'show' | 'game'
                    );
                  }}
                  className="flex gap-2"
                >
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-pink-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      placeholder={
                        modalCategory === 'game'
                          ? 'Search a Steam or video game (e.g. R.E.P.O., PEAK)...'
                          : modalCategory === 'show'
                          ? 'Search a TV show to watch...'
                          : 'Search a movie to watch...'
                      }
                      className="w-full pl-9 pr-3 py-2.5 bg-white border-2 border-pink-900 rounded-xl text-xs sm:text-sm text-pink-950 focus:outline-none focus:ring-2 focus:ring-pink-400"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!searchQuery.trim() || isSearchingCatalog}
                    className="px-4 py-2 bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white font-pixel text-xs rounded-xl border-2 border-pink-950 pixel-button cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    {isSearchingCatalog ? (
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

                {isSearchingCatalog && searchResults.length === 0 && (
                  <div className="py-8 text-center text-pink-800 space-y-2">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-pink-600" />
                    <p className="font-pixel text-xs">Searching catalog...</p>
                  </div>
                )}

                {!isSearchingCatalog && searchResults.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-pixel text-pink-800 px-1">
                      <span>Tap a title to add it:</span>
                      <span>{searchResults.length} found</span>
                    </div>
                    <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                      {searchResults.map(res => (
                        <button
                          key={res.externalId}
                          type="button"
                          onClick={() => handleSelectSearchResult(res)}
                          className="w-full text-left bg-white hover:bg-pink-100/80 border-2 border-pink-300 hover:border-pink-700 rounded-xl p-2.5 flex items-start gap-3 transition-all cursor-pointer group"
                        >
                          <PlanPoster
                            src={res.posterUrl}
                            alt={res.title}
                            category={modalCategory}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="font-pixel text-xs sm:text-sm text-pink-950 font-bold truncate group-hover:text-pink-700">
                                {res.title}
                              </h4>
                              <span className="text-[10px] font-pixel text-pink-700 shrink-0">
                                Select →
                              </span>
                            </div>
                            <div className="text-[11px] text-pink-700 font-medium mt-0.5 truncate">
                              {res.year ? `${res.year} · ` : ''}
                              {res.genre || res.sourceLabel}
                            </div>
                            {res.synopsis && (
                              <p className="text-xs text-gray-600 line-clamp-2 mt-1 leading-snug">
                                {res.synopsis}
                              </p>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {!isSearchingCatalog && hasSearchedCatalog && searchResults.length === 0 && (
                  <div className="py-5 text-center bg-white border-2 border-dashed border-pink-300 rounded-xl p-4 space-y-2">
                    <p className="text-xs text-pink-900">
                      No matches found for "{searchQuery}".
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setTitle(searchQuery.trim());
                        setIsManualStep(true);
                      }}
                      className="px-3 py-1.5 bg-pink-200 hover:bg-pink-300 text-pink-950 font-pixel text-xs rounded-lg border border-pink-900 cursor-pointer"
                    >
                      Add "{searchQuery.trim() || 'Custom Title'}" Manually
                    </button>
                  </div>
                )}

                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setTitle(searchQuery.trim());
                      setIsManualStep(true);
                    }}
                    className="text-[11px] font-pixel text-pink-700 hover:text-pink-950 underline cursor-pointer"
                  >
                    Or enter title manually without searching
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveItem} className="space-y-3.5 animate-in fade-in">
                {!editingItem && modalCategory !== 'plan' && (
                  <button
                    type="button"
                    onClick={() => setIsManualStep(false)}
                    className="text-xs font-pixel text-pink-700 hover:text-pink-950 flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Search</span>
                  </button>
                )}

                {/* Plan Quick Ideas */}
                {modalCategory === 'plan' && !editingItem && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-pixel text-pink-800 block">
                      Quick plan ideas (optional):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {PLAN_IDEAS.map(idea => (
                        <button
                          key={idea}
                          type="button"
                          onClick={() => {
                            sounds.playBlip(640);
                            setTitle(idea);
                          }}
                          className="px-2.5 py-1 bg-white hover:bg-pink-100 border border-pink-300 rounded-lg text-[11px] text-pink-950 cursor-pointer"
                        >
                          {idea}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-3">
                  {posterUrl && (
                    <PlanPoster
                      src={posterUrl}
                      alt={title || 'Selected title'}
                      category={modalCategory}
                    />
                  )}
                  <div className="flex-1 space-y-1">
                    <label className="text-[11px] font-pixel text-pink-950 font-bold block">
                      {modalCategory === 'plan' ? 'Plan / Goal Title *' : 'Title *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={e => setTitle(e.target.value)}
                      placeholder={
                        modalCategory === 'plan'
                          ? 'e.g. Visit Shanghai Disneyland, Build LEGO flowers...'
                          : 'Enter title...'
                      }
                      maxLength={200}
                      className="w-full bg-white border-2 border-pink-900 rounded-xl px-3 py-2 text-xs sm:text-sm text-pink-950 focus:outline-none focus:ring-2 focus:ring-pink-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-pixel text-pink-900 font-bold block mb-1">
                      {modalCategory === 'plan' ? 'When / Timeframe' : 'Year or Target Night'}
                    </label>
                    <input
                      type="text"
                      value={targetWhen}
                      onChange={e => setTargetWhen(e.target.value)}
                      placeholder={
                        modalCategory === 'plan'
                          ? 'e.g. Next Visit, Summer 2026'
                          : 'e.g. 2025, Friday Stream'
                      }
                      maxLength={80}
                      className="w-full bg-white border border-pink-400 rounded-xl px-3 py-1.5 text-xs text-pink-950 focus:outline-none focus:border-pink-700"
                    />
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {WHEN_QUICK_PICKS.map(when => (
                        <button
                          key={when}
                          type="button"
                          onClick={() => setTargetWhen(when)}
                          className="px-2 py-0.5 bg-white hover:bg-pink-100 border border-pink-300 rounded text-[10px] text-pink-900 cursor-pointer"
                        >
                          {when}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-pixel text-pink-900 font-bold block mb-1">
                      Priority
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 bg-pink-100 p-1 rounded-xl border border-pink-400">
                      {(['must', 'soon', 'dream'] as const).map(p => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => {
                            sounds.playBlip(600);
                            setPriority(p);
                          }}
                          className={`py-1.5 px-2 rounded-lg text-[10px] font-pixel cursor-pointer whitespace-nowrap ${
                            priority === p
                              ? 'bg-pink-600 text-white shadow-sm'
                              : 'text-pink-950 hover:bg-pink-200'
                          }`}
                        >
                          {PRIORITY_LABELS[p]}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-pixel text-pink-900 font-bold block mb-1">
                    Notes / Details (optional)
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    placeholder={
                      modalCategory === 'plan'
                        ? 'Where we want to go, ideas, things to pack or remember...'
                        : 'Why we want to watch/play this together...'
                    }
                    maxLength={1000}
                    className="w-full bg-white border border-pink-400 rounded-xl p-2.5 text-xs text-pink-950 focus:outline-none focus:border-pink-700"
                  />
                </div>

                {saveError && (
                  <p className="text-xs text-rose-700 bg-rose-50 border border-rose-300 rounded-lg p-2">
                    {saveError}
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-2 border-t border-pink-200">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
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
                    <span>
                      {isSaving
                        ? 'Saving...'
                        : editingItem
                        ? 'Save Changes'
                        : 'Add to Shared List'}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* COMPLETION CONFIRMATION & COUPLE WRAPPED MODAL */}
      {completingItem && (
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => !isConfirmingComplete && setCompletingItem(null)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-pink-50 border-4 border-pink-950 rounded-2xl pixel-shadow-lg max-w-lg w-full p-5 sm:p-6 my-auto max-h-[92vh] overflow-y-auto animate-in fade-in zoom-in-95 space-y-4"
          >
            <div className="flex items-center justify-between border-b-2 border-pink-200 pb-3">
              <h3 className="font-pixel text-sm sm:text-base text-pink-950 font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>
                  Finished {CATEGORY_META[completingItem.category].label}?
                </span>
              </h3>
              <button
                type="button"
                disabled={isConfirmingComplete}
                onClick={() => setCompletingItem(null)}
                className="w-8 h-8 rounded-full bg-pink-200 hover:bg-pink-300 border-2 border-pink-900 text-pink-950 flex items-center justify-center cursor-pointer"
                aria-label="Close confirmation modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Item Summary */}
            <div className="bg-white border-2 border-pink-900 rounded-xl p-3 flex items-center gap-3 pixel-shadow-sm">
              <PlanPoster
                src={completingItem.posterUrl}
                alt={completingItem.title}
                category={completingItem.category}
              />
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-pixel text-pink-700 font-bold">
                  {CATEGORY_META[completingItem.category].label}
                  {completingItem.targetWhen ? ` · ${completingItem.targetWhen}` : ''}
                </div>
                <h4 className="font-pixel text-sm text-pink-950 font-bold truncate">
                  {completingItem.title}
                </h4>
                {completingItem.notes && (
                  <p className="text-xs text-gray-600 line-clamp-2 mt-0.5">
                    {completingItem.notes}
                  </p>
                )}
              </div>
            </div>

            {/* Question 1: Add to Couple Wrapped? */}
            <div className="bg-purple-50 border-2 border-purple-300 rounded-xl p-3.5 space-y-3">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={addToWrapped}
                  onChange={e => {
                    sounds.playBlip(620);
                    setAddToWrapped(e.target.checked);
                  }}
                  className="mt-0.5 w-4 h-4 accent-purple-600 rounded cursor-pointer"
                />
                <div>
                  <span className="font-pixel text-xs text-purple-950 font-bold block">
                    Add "{completingItem.title}" to Couple Wrapped?
                  </span>
                  <span className="text-[11px] text-purple-800">
                    Saves it to our Couple Wrapped showcase with optional rating & review.
                  </span>
                </div>
              </label>

              {addToWrapped && (
                <div className="space-y-3 pt-2 border-t border-purple-200">
                  {/* Who is logging/reviewing */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-pixel text-purple-900 mr-1">
                      Reviewing as:
                    </span>
                    {(['bony', 'tea', 'both'] as const).map(who => (
                      <button
                        key={who}
                        type="button"
                        onClick={() => {
                          sounds.playBlip(580);
                          setWrappedReviewer(who);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-pixel border cursor-pointer ${
                          wrappedReviewer === who
                            ? 'bg-purple-600 text-white border-purple-950'
                            : 'bg-white text-purple-950 border-purple-300'
                        }`}
                      >
                        {who === 'bony' ? '🦆 bony' : who === 'tea' ? '🌸 Tea' : '💖 Both'}
                      </button>
                    ))}
                  </div>

                  {/* Hours (for games) OR Watch Note (for movies/shows) */}
                  {completingItem.category === 'game' ? (
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-pixel text-purple-950 font-bold flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>Hours Played Together</span>
                      </label>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <input
                          type="text"
                          value={wrappedHoursDisplay}
                          onChange={e => setWrappedHoursDisplay(e.target.value)}
                          placeholder="e.g. 12 hrs"
                          maxLength={40}
                          className="w-28 bg-white border border-purple-400 rounded-lg px-2 py-1 text-xs font-pixel text-purple-950"
                        />
                        {HOURS_QUICK_PICKS.map(preset => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setWrappedHoursDisplay(preset)}
                            className={`px-2 py-1 rounded text-[10px] font-pixel border cursor-pointer ${
                              wrappedHoursDisplay === preset
                                ? 'bg-purple-600 text-white border-purple-950'
                                : 'bg-white text-purple-900 border-purple-300'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="text-[10px] font-pixel text-purple-950 font-bold block mb-1">
                        Watch Date Note (optional)
                      </label>
                      <input
                        type="text"
                        value={wrappedWatchNote}
                        onChange={e => setWrappedWatchNote(e.target.value)}
                        placeholder="e.g. Late Night Stream"
                        maxLength={120}
                        className="w-full bg-white border border-purple-400 rounded-lg px-2.5 py-1.5 text-xs text-purple-950"
                      />
                    </div>
                  )}

                  {/* Rating + Review */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] font-pixel text-purple-950 font-bold">
                        Rating:
                      </span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map(star => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => {
                              sounds.playBlip(550 + star * 40);
                              setWrappedRating(star);
                            }}
                            className="p-0.5 hover:scale-125 transition-transform cursor-pointer"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                star <= Math.floor(wrappedRating)
                                  ? 'fill-amber-400 text-amber-500'
                                  : star - 0.5 === wrappedRating
                                  ? 'fill-amber-300 text-amber-500'
                                  : 'text-gray-300'
                              }`}
                            />
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            setWrappedRating(prev =>
                              prev % 1 === 0
                                ? Math.max(0.5, prev - 0.5)
                                : Math.min(5, Math.ceil(prev))
                            )
                          }
                          className="ml-1 px-1.5 py-0.5 bg-white border border-purple-300 rounded text-[10px] font-pixel text-purple-950 cursor-pointer"
                        >
                          {wrappedRating}/5
                        </button>
                      </div>
                    </div>

                    <textarea
                      rows={2}
                      value={wrappedReview}
                      onChange={e => setWrappedReview(e.target.value)}
                      placeholder="Optional review or thoughts..."
                      maxLength={1000}
                      className="w-full bg-white border border-purple-400 rounded-lg p-2 text-xs text-purple-950 focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Question 2: Keep in Done list OR Confirm removal from Future Watchlist */}
            <div className="bg-white border-2 border-pink-300 rounded-xl p-3.5 space-y-2.5">
              <span className="font-pixel text-[11px] text-pink-950 font-bold block">
                What should happen to it on the Future List?
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    sounds.playBlip(600);
                    setRemoveAfterComplete(false);
                  }}
                  className={`p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                    !removeAfterComplete
                      ? 'bg-emerald-50 border-emerald-600 text-emerald-950'
                      : 'bg-pink-50/40 border-pink-200 text-pink-900 hover:bg-pink-50'
                  }`}
                >
                  <div className="font-pixel text-[11px] font-bold">
                    Keep in "Done" List
                  </div>
                  <div className="text-[11px] opacity-80 mt-0.5">
                    Checks it off so you can still see it under Done.
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sounds.playBlip(520);
                    setRemoveAfterComplete(true);
                  }}
                  className={`p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                    removeAfterComplete
                      ? 'bg-rose-50 border-rose-600 text-rose-950'
                      : 'bg-pink-50/40 border-pink-200 text-pink-900 hover:bg-pink-50'
                  }`}
                >
                  <div className="font-pixel text-[11px] font-bold">
                    Remove from Future List
                  </div>
                  <div className="text-[11px] opacity-80 mt-0.5">
                    Clears it off the Future Watchlist once confirmed.
                  </div>
                </button>
              </div>

              {removeAfterComplete && (
                <div className="bg-amber-50 border border-amber-400 rounded-lg p-2.5 flex items-start gap-2 text-xs text-amber-950">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Confirm removal:</strong> Confirming below will remove "
                    {completingItem.title}" from your Future Watchlist
                    {addToWrapped ? ' after adding it to Couple Wrapped' : ''}.
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-pink-200">
              <button
                type="button"
                disabled={isConfirmingComplete}
                onClick={() => setCompletingItem(null)}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 font-pixel text-xs rounded-xl border border-gray-400 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isConfirmingComplete}
                onClick={handleConfirmCompletion}
                className={`px-4 py-2 text-white font-pixel text-xs rounded-xl border-2 border-pink-950 pixel-button flex items-center gap-1.5 cursor-pointer ${
                  removeAfterComplete
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-pink-600 hover:bg-pink-700'
                }`}
              >
                {isConfirmingComplete ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                <span>
                  {isConfirmingComplete
                    ? 'Saving...'
                    : addToWrapped && removeAfterComplete
                    ? 'Confirm: Add to Wrapped & Remove'
                    : addToWrapped
                    ? 'Add to Wrapped & Mark Done'
                    : removeAfterComplete
                    ? 'Confirm: Remove from List'
                    : 'Mark as Done'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
