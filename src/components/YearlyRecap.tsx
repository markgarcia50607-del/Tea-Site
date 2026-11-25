import React, { useState, useEffect, useMemo } from 'react';
import {
  Gamepad2,
  Film,
  Tv,
  Sparkles,
  ArrowLeft,
  Clock,
  Trophy,
  Star,
  Flame,
  Heart,
  X,
  Edit2,
  MessageSquare,
  Check,
  Plus,
  Trash2,
  Send,
  Loader2,
} from 'lucide-react';
import { RECAP_GAMES, RECAP_MOVIES, RECAP_STATS } from '../data/recapData';
import {
  GameStat,
  MovieStat,
  WrappedComment,
  WrappedFeedback,
  WrappedMediaItem,
  WrappedMediaType,
  WrappedPersona,
} from '../types';
import { sounds } from '../utils/audio';
import {
  addWrappedComment,
  deleteWrappedComment,
  deleteWrappedItem,
  saveWrappedFeedback,
  saveWrappedItem,
  subscribeToWrappedData,
} from '../firebase';
import { AddWrappedItemModal } from './AddWrappedItemModal';

interface YearlyRecapProps {
  onBack: () => void;
}

const PERSONA_STORAGE_KEY = 'pixel_couple_persona';
const LEGACY_TEA_REVIEWS_KEY = 'pixel_tea_movie_reviews_v1';

function parseNumericScore(score?: string, fallback = 5): number {
  if (!score) return fallback;
  const match = score.match(/(\d+(?:\.\d+)?)/);
  if (!match) return fallback;
  const parsed = parseFloat(match[1]);
  return Number.isFinite(parsed) ? Math.max(0, Math.min(5, parsed)) : fallback;
}

function formatShortTime(ts?: number): string {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

interface PosterImageProps {
  src?: string;
  alt: string;
  mediaType?: WrappedMediaType;
  className?: string;
}

const PosterImage: React.FC<PosterImageProps> = ({
  src,
  alt,
  mediaType = 'movie',
  className = 'w-full h-full object-cover',
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div className="w-full h-full bg-linear-to-br from-pink-200 via-purple-200 to-rose-200 flex flex-col items-center justify-center p-3 text-center">
        {mediaType === 'game' ? (
          <Gamepad2 className="w-9 h-9 text-pink-800 mb-1.5" />
        ) : mediaType === 'show' ? (
          <Tv className="w-9 h-9 text-indigo-800 mb-1.5" />
        ) : (
          <Film className="w-9 h-9 text-purple-800 mb-1.5" />
        )}
        <span className="font-pixel text-[10px] text-pink-950 font-bold line-clamp-2 leading-tight">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
};

interface StarRatingDisplayProps {
  rating: number;
  size?: 'xs' | 'sm' | 'md';
}

const StarRatingDisplay: React.FC<StarRatingDisplayProps> = ({ rating, size = 'sm' }) => {
  const iconCls =
    size === 'xs' ? 'w-3 h-3' : size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';

  return (
    <div className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => {
        const filled = i <= Math.floor(rating);
        const half = !filled && i - 0.5 <= rating;
        return (
          <span key={i} className="relative inline-block">
            <Star
              className={`${iconCls} ${
                filled ? 'fill-amber-400 text-amber-500' : 'text-gray-300'
              }`}
            />
            {half && (
              <span className="absolute inset-0 overflow-hidden w-1/2">
                <Star className={`${iconCls} fill-amber-400 text-amber-500`} />
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
};

interface StarPickerProps {
  value: number;
  onChange: (val: number) => void;
}

const StarPicker: React.FC<StarPickerProps> = ({ value, onChange }) => {
  return (
    <div className="flex items-center gap-1 flex-wrap">
      {[1, 2, 3, 4, 5].map(star => {
        const filled = star <= Math.floor(value);
        const half = !filled && star - 0.5 <= value;
        return (
          <button
            key={star}
            type="button"
            onClick={() => {
              sounds.playBlip(550 + star * 40);
              onChange(star);
            }}
            className="p-0.5 hover:scale-125 transition-transform cursor-pointer relative"
            aria-label={`Rate ${star} stars`}
          >
            <Star
              className={`w-5 h-5 ${
                filled ? 'fill-amber-400 text-amber-500' : 'text-gray-300'
              }`}
            />
            {half && (
              <span className="absolute inset-0.5 overflow-hidden w-1/2 pointer-events-none">
                <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
              </span>
            )}
          </button>
        );
      })}
      <button
        type="button"
        onClick={() => {
          const next =
            value % 1 === 0 ? Math.max(0.5, value - 0.5) : Math.min(5, Math.ceil(value));
          onChange(next);
        }}
        className="ml-1.5 px-1.5 py-0.5 bg-white border border-pink-400 rounded text-[10px] font-pixel text-pink-900 cursor-pointer hover:bg-pink-100"
        title="Toggle half-star"
      >
        {value}/5 (±0.5)
      </button>
    </div>
  );
};

export const YearlyRecap: React.FC<YearlyRecapProps> = ({ onBack }) => {
  const [activeFilter, setActiveFilter] = useState<'all' | 'games' | 'movies' | 'emojis'>('all');
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [selectedMovieId, setSelectedMovieId] = useState<string | null>(null);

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

  // Real-time Firestore state
  const [customItems, setCustomItems] = useState<WrappedMediaItem[]>([]);
  const [feedbackMap, setFeedbackMap] = useState<Record<string, WrappedFeedback>>({});
  const [commentsMap, setCommentsMap] = useState<Record<string, WrappedComment[]>>({});

  // Legacy localStorage fallback for Tea's reviews
  const [legacyTeaReviews, setLegacyTeaReviews] = useState<
    Record<string, { rating: number; review: string }>
  >(() => {
    try {
      const saved = localStorage.getItem(LEGACY_TEA_REVIEWS_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    const unsubscribe = subscribeToWrappedData(
      items => setCustomItems(items),
      fb => setFeedbackMap(fb),
      cmts => setCommentsMap(cmts)
    );
    return () => unsubscribe();
  }, []);

  // Add Item Modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addModalType, setAddModalType] = useState<WrappedMediaType>('movie');

  const openAddModal = (defaultType: WrappedMediaType) => {
    sounds.playBlip(650);
    setAddModalType(defaultType);
    setIsAddModalOpen(true);
  };

  // Inline card editing state (for Tea's quick review on movie card)
  const [inlineCardEditId, setInlineCardEditId] = useState<string | null>(null);
  const [inlineCardRating, setInlineCardRating] = useState<number>(5);
  const [inlineCardReview, setInlineCardReview] = useState<string>('');
  const [isSavingFeedback, setIsSavingFeedback] = useState(false);

  // Modal review editing state (supports both 'bony' and 'tea' in Game & Movie modals)
  const [editingReviewTarget, setEditingReviewTarget] = useState<{
    itemId: string;
    who: WrappedPersona;
  } | null>(null);
  const [modalDraftRating, setModalDraftRating] = useState<number>(5);
  const [modalDraftReview, setModalDraftReview] = useState<string>('');

  // Game hours edit state inside modal
  const [isEditingHours, setIsEditingHours] = useState(false);
  const [draftHoursDisplay, setDraftHoursDisplay] = useState('');

  // Comment composer state inside modals
  const [commentText, setCommentText] = useState('');
  const [isPostingComment, setIsPostingComment] = useState(false);
  const [confirmDeleteCommentId, setConfirmDeleteCommentId] = useState<string | null>(null);

  // Custom item inline delete confirmation
  const [confirmDeleteItemId, setConfirmDeleteItemId] = useState<string | null>(null);
  const [isDeletingItem, setIsDeletingItem] = useState(false);

  // Merge preset games + custom games (custom games placed first so additions appear immediately!)
  const allGames: GameStat[] = useMemo(() => {
    const customGames: GameStat[] = customItems
      .filter(item => item.mediaType === 'game')
      .map(item => {
        const fb = feedbackMap[item.id];
        const bonyR = fb?.bonyReview || 'Added to our co-op adventure log! Ready for more memories.';
        const bonyStars = typeof fb?.bonyRating === 'number' ? `★ ${fb.bonyRating}/5` : '';
        return {
          id: item.id,
          name: item.title,
          hours: item.hours || 1,
          hoursDisplay: fb?.hoursOverride || item.hoursDisplay || '1 hr',
          genre: item.genre || (item.year ? `Game · ${item.year}` : 'Co-op Adventure'),
          icon: item.icon || '🎮',
          posterUrl: item.posterUrl,
          commentary:
            item.synopsis ||
            `Added by ${item.addedBy === 'tea' ? 'Tea' : item.addedBy === 'both' ? 'Tea & bony' : 'bony'}.`,
          bonyReview: bonyStars && fb?.bonyReview ? `${bonyStars} · ${fb.bonyReview}` : bonyR,
          memoryHighlight:
            item.synopsis || 'New co-op memory unlocked together in Couple Wrapped!',
          achievement: `✨ Added by ${
            item.addedBy === 'tea' ? 'Tea 🌸' : item.addedBy === 'both' ? 'Tea & bony 💖' : 'bony 🦆'
          }`,
          isCustom: true,
          addedBy: item.addedBy,
          createdAt: item.createdAt,
        };
      });

    const presetGames: GameStat[] = RECAP_GAMES.map(game => {
      const fb = feedbackMap[game.id];
      return {
        ...game,
        hoursDisplay: fb?.hoursOverride || game.hoursDisplay,
        bonyReview: fb?.bonyReview
          ? `${typeof fb.bonyRating === 'number' ? `★ ${fb.bonyRating}/5 · ` : ''}${fb.bonyReview}`
          : game.bonyReview,
      };
    });

    return [...customGames, ...presetGames];
  }, [customItems, feedbackMap]);

  // Merge preset movies + custom movies/shows (custom placed first for instant visibility)
  const allMoviesAndShows: MovieStat[] = useMemo(() => {
    const customMedia: MovieStat[] = customItems
      .filter(item => item.mediaType === 'movie' || item.mediaType === 'show')
      .map(item => {
        const fb = feedbackMap[item.id];
        const bonyScore =
          typeof fb?.bonyRating === 'number'
            ? `${fb.bonyRating}/5`
            : typeof fb?.teaRating === 'number'
            ? `${fb.teaRating}/5`
            : 'Unrated';
        return {
          id: item.id,
          title: item.title,
          year: item.year,
          posterUrl: item.posterUrl,
          bonyScore,
          watchDateNote:
            item.watchDateNote ||
            (item.mediaType === 'show' ? 'TV Show Date Night' : 'Movie Date Night'),
          synopsis: item.synopsis || 'Added to our shared Couple Wrapped watch log!',
          bonyReview: fb?.bonyReview || '',
          teaRating: fb?.teaRating,
          teaReview: fb?.teaReview,
          mediaType: item.mediaType === 'show' ? 'show' : 'movie',
          genre: item.genre,
          isCustom: true,
          addedBy: item.addedBy,
          createdAt: item.createdAt,
        };
      });

    const presetMedia: MovieStat[] = RECAP_MOVIES.map(movie => {
      const fb = feedbackMap[movie.id];
      const legacyTea = legacyTeaReviews[movie.id];
      return {
        ...movie,
        mediaType: 'movie',
        bonyScore: typeof fb?.bonyRating === 'number' ? `${fb.bonyRating}/5` : movie.bonyScore,
        bonyReview: fb?.bonyReview || movie.bonyReview,
        teaRating: fb?.teaRating ?? legacyTea?.rating,
        teaReview: fb?.teaReview ?? legacyTea?.review,
      };
    });

    return [...customMedia, ...presetMedia];
  }, [customItems, feedbackMap, legacyTeaReviews]);

  const selectedGame = useMemo(
    () => allGames.find(g => g.id === selectedGameId) || null,
    [allGames, selectedGameId]
  );

  const selectedMovie = useMemo(
    () => allMoviesAndShows.find(m => m.id === selectedMovieId) || null,
    [allMoviesAndShows, selectedMovieId]
  );

  // Helpers to resolve effective ratings & reviews for bony / Tea on any item
  const getPersonaFeedback = (
    itemId: string,
    who: WrappedPersona,
    presetGame?: GameStat | null,
    presetMovie?: MovieStat | null
  ): { rating?: number; review?: string } => {
    const fb = feedbackMap[itemId];
    if (who === 'tea') {
      const legacy = legacyTeaReviews[itemId];
      return {
        rating: fb?.teaRating ?? legacy?.rating,
        review: fb?.teaReview ?? legacy?.review,
      };
    }

    // bony
    if (fb?.bonyRating !== undefined || fb?.bonyReview !== undefined) {
      return {
        rating: fb.bonyRating,
        review: fb.bonyReview,
      };
    }
    if (presetGame && !presetGame.isCustom) {
      return {
        rating: 5,
        review: presetGame.bonyReview,
      };
    }
    if (presetMovie && !presetMovie.isCustom) {
      return {
        rating: parseNumericScore(presetMovie.bonyScore, 5),
        review: presetMovie.bonyReview,
      };
    }
    return {};
  };

  // Add new item handler (writes to Firestore)
  const handleAddWrappedItem = async (
    item: WrappedMediaItem,
    initialReview?: { rating: number; review: string; author: 'bony' | 'tea' | 'both' }
  ) => {
    await saveWrappedItem(item);
    if (initialReview && initialReview.review.trim()) {
      const now = Date.now();
      const patch: Partial<Omit<WrappedFeedback, 'itemId'>> = {};
      if (initialReview.author === 'tea' || initialReview.author === 'both') {
        patch.teaRating = initialReview.rating;
        patch.teaReview = initialReview.review.trim();
        patch.teaUpdatedAt = now;
      }
      if (initialReview.author === 'bony' || initialReview.author === 'both') {
        patch.bonyRating = initialReview.rating;
        patch.bonyReview = initialReview.review.trim();
        patch.bonyUpdatedAt = now;
      }
      await saveWrappedFeedback(item.id, patch);
    }

    // Automatically switch filter so the newly added item is visible if user was on another tab
    if (item.mediaType === 'game' && activeFilter !== 'all' && activeFilter !== 'games') {
      setActiveFilter('games');
    } else if (
      (item.mediaType === 'movie' || item.mediaType === 'show') &&
      activeFilter !== 'all' &&
      activeFilter !== 'movies'
    ) {
      setActiveFilter('movies');
    }
  };

  // Quick inline Tea review on movie cards
  const handleStartInlineTeaReview = (movie: MovieStat) => {
    sounds.playBlip(600);
    const existing = getPersonaFeedback(movie.id, 'tea', null, movie);
    setInlineCardRating(existing.rating ?? 5);
    setInlineCardReview(existing.review || '');
    setInlineCardEditId(movie.id);
  };

  const handleSaveInlineTeaReview = async (movieId: string) => {
    if (!inlineCardReview.trim() || isSavingFeedback) return;
    setIsSavingFeedback(true);
    sounds.playVictory();
    try {
      const trimmed = inlineCardReview.trim();
      await saveWrappedFeedback(movieId, {
        teaRating: inlineCardRating,
        teaReview: trimmed,
        teaUpdatedAt: Date.now(),
      });
      const updatedLegacy = {
        ...legacyTeaReviews,
        [movieId]: { rating: inlineCardRating, review: trimmed },
      };
      setLegacyTeaReviews(updatedLegacy);
      try {
        localStorage.setItem(LEGACY_TEA_REVIEWS_KEY, JSON.stringify(updatedLegacy));
      } catch {
        // Ignore storage error
      }
      setInlineCardEditId(null);
    } finally {
      setIsSavingFeedback(false);
    }
  };

  // Modal review editing (for either bony or Tea)
  const handleStartModalReview = (
    itemId: string,
    who: WrappedPersona,
    presetGame?: GameStat | null,
    presetMovie?: MovieStat | null
  ) => {
    sounds.playBlip(600);
    const existing = getPersonaFeedback(itemId, who, presetGame, presetMovie);
    setModalDraftRating(existing.rating ?? 5);
    setModalDraftReview(existing.review || '');
    setEditingReviewTarget({ itemId, who });
  };

  const handleSaveModalReview = async () => {
    if (!editingReviewTarget || !modalDraftReview.trim() || isSavingFeedback) return;
    setIsSavingFeedback(true);
    sounds.playVictory();
    const { itemId, who } = editingReviewTarget;
    const trimmed = modalDraftReview.trim();
    const now = Date.now();
    try {
      if (who === 'tea') {
        await saveWrappedFeedback(itemId, {
          teaRating: modalDraftRating,
          teaReview: trimmed,
          teaUpdatedAt: now,
        });
        const updatedLegacy = {
          ...legacyTeaReviews,
          [itemId]: { rating: modalDraftRating, review: trimmed },
        };
        setLegacyTeaReviews(updatedLegacy);
        try {
          localStorage.setItem(LEGACY_TEA_REVIEWS_KEY, JSON.stringify(updatedLegacy));
        } catch {
          // Ignore storage error
        }
      } else {
        await saveWrappedFeedback(itemId, {
          bonyRating: modalDraftRating,
          bonyReview: trimmed,
          bonyUpdatedAt: now,
        });
      }
      setEditingReviewTarget(null);
    } finally {
      setIsSavingFeedback(false);
    }
  };

  const handleSaveHoursOverride = async (gameId: string) => {
    const trimmed = draftHoursDisplay.trim();
    if (!trimmed || isSavingFeedback) return;
    setIsSavingFeedback(true);
    sounds.playVictory();
    try {
      await saveWrappedFeedback(gameId, { hoursOverride: trimmed });
      setIsEditingHours(false);
    } finally {
      setIsSavingFeedback(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent, itemId: string) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed || isPostingComment) return;
    setIsPostingComment(true);
    sounds.playBlip(680);
    try {
      const comment: WrappedComment = {
        id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        itemId,
        author: activePersona,
        text: trimmed,
        createdAt: Date.now(),
      };
      await addWrappedComment(comment);
      setCommentText('');
    } finally {
      setIsPostingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    sounds.playBlip(450);
    await deleteWrappedComment(commentId);
    setConfirmDeleteCommentId(null);
  };

  const handleDeleteCustomItem = async (itemId: string) => {
    if (isDeletingItem) return;
    setIsDeletingItem(true);
    sounds.playBlip(420);
    try {
      await deleteWrappedItem(itemId);
      setConfirmDeleteItemId(null);
      setSelectedGameId(null);
      setSelectedMovieId(null);
    } finally {
      setIsDeletingItem(false);
    }
  };

  const closeModals = () => {
    setSelectedGameId(null);
    setSelectedMovieId(null);
    setEditingReviewTarget(null);
    setIsEditingHours(false);
    setCommentText('');
    setConfirmDeleteCommentId(null);
    setConfirmDeleteItemId(null);
  };

  // Shared Comments Section renderer inside modals
  const renderCommentsSection = (itemId: string) => {
    const itemComments = commentsMap[itemId] || [];
    return (
      <div className="bg-white border-2 border-pink-300 rounded-xl p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <h5 className="font-pixel text-[11px] text-pink-950 font-bold flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-pink-600" />
            <span>COUPLE COMMENTS ({itemComments.length})</span>
          </h5>
          <span className="text-[10px] font-pixel text-pink-700">Synced live</span>
        </div>

        {itemComments.length === 0 ? (
          <p className="text-xs text-pink-700 italic bg-pink-50/70 rounded-lg p-2.5 text-center border border-pink-200">
            No comments yet — leave a cute note, inside joke, or reaction below!
          </p>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {itemComments.map(cmt => {
              const isTea = cmt.author === 'tea';
              return (
                <div
                  key={cmt.id}
                  className={`rounded-lg p-2.5 border text-xs flex items-start justify-between gap-2 ${
                    isTea
                      ? 'bg-rose-50 border-rose-200 text-rose-950'
                      : 'bg-purple-50 border-purple-200 text-purple-950'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="font-pixel text-[10px] font-bold">
                        {isTea ? '🌸 Tea' : '🦆 bony'}
                      </span>
                      {cmt.createdAt > 0 && (
                        <span className="text-[10px] opacity-60">
                          · {formatShortTime(cmt.createdAt)}
                        </span>
                      )}
                    </div>
                    <p className="leading-snug wrap-break-word">{cmt.text}</p>
                  </div>

                  {confirmDeleteCommentId === cmt.id ? (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(cmt.id)}
                        className="px-1.5 py-0.5 bg-red-600 text-white rounded text-[9px] font-pixel cursor-pointer"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteCommentId(null)}
                        className="px-1.5 py-0.5 bg-gray-200 text-gray-700 rounded text-[9px] font-pixel cursor-pointer"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteCommentId(cmt.id)}
                      className="text-gray-400 hover:text-red-600 p-0.5 cursor-pointer shrink-0"
                      title="Delete comment"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Composer */}
        <form onSubmit={e => handlePostComment(e, itemId)} className="space-y-2 pt-1">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-pixel text-pink-800">Comment as:</span>
            <button
              type="button"
              onClick={() => {
                sounds.playBlip(550);
                handleChangePersona('bony');
              }}
              className={`px-2 py-0.5 rounded-md text-[10px] font-pixel border cursor-pointer ${
                activePersona === 'bony'
                  ? 'bg-purple-600 text-white border-purple-900'
                  : 'bg-pink-50 text-pink-900 border-pink-300'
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
              className={`px-2 py-0.5 rounded-md text-[10px] font-pixel border cursor-pointer ${
                activePersona === 'tea'
                  ? 'bg-pink-600 text-white border-pink-900'
                  : 'bg-pink-50 text-pink-900 border-pink-300'
              }`}
            >
              🌸 Tea
            </button>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={commentText}
              onChange={e => setCommentText(e.target.value)}
              placeholder={`Write a comment as ${activePersona === 'tea' ? 'Tea' : 'bony'}...`}
              maxLength={1000}
              className="flex-1 bg-pink-50/70 border border-pink-400 rounded-lg px-2.5 py-1.5 text-xs text-pink-950 focus:outline-none focus:border-pink-600"
            />
            <button
              type="submit"
              disabled={!commentText.trim() || isPostingComment}
              className="px-3 py-1.5 bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white font-pixel text-[11px] rounded-lg border border-pink-950 flex items-center gap-1 cursor-pointer shrink-0"
            >
              {isPostingComment ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>Post</span>
            </button>
          </div>
        </form>
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16 animate-in fade-in">
      {/* Top Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <button
            id="recap-back-btn"
            onClick={() => {
              sounds.playBlip(500);
              onBack();
            }}
            className="px-3 py-1.5 bg-pink-200 hover:bg-pink-300 text-pink-950 font-pixel text-xs rounded border-2 border-pink-900 pixel-shadow-sm flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Hub</span>
          </button>

          {/* Persona Selector */}
          <div className="hidden sm:flex items-center gap-1 bg-white border-2 border-pink-900 rounded-lg p-0.5 pixel-shadow-sm">
            <button
              type="button"
              onClick={() => {
                sounds.playBlip(550);
                handleChangePersona('bony');
              }}
              className={`px-2 py-1 rounded text-[10px] font-pixel cursor-pointer transition-colors ${
                activePersona === 'bony'
                  ? 'bg-purple-600 text-white'
                  : 'text-pink-950 hover:bg-pink-100'
              }`}
              title="Acting as bony"
            >
              🦆 bony
            </button>
            <button
              type="button"
              onClick={() => {
                sounds.playBlip(600);
                handleChangePersona('tea');
              }}
              className={`px-2 py-1 rounded text-[10px] font-pixel cursor-pointer transition-colors ${
                activePersona === 'tea'
                  ? 'bg-pink-600 text-white'
                  : 'text-pink-950 hover:bg-pink-100'
              }`}
              title="Acting as Tea"
            >
              🌸 Tea
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Tab Filters */}
          <div className="flex items-center gap-1 bg-pink-100 p-1 rounded-lg border-2 border-pink-900 pixel-shadow-sm overflow-x-auto">
            {(['all', 'games', 'movies', 'emojis'] as const).map(f => (
              <button
                key={f}
                onClick={() => {
                  sounds.playBlip(600);
                  setActiveFilter(f);
                }}
                className={`px-2.5 py-1 rounded text-[11px] font-pixel transition-all cursor-pointer whitespace-nowrap ${
                  activeFilter === f
                    ? 'bg-pink-600 text-white border border-pink-950 pixel-shadow-sm'
                    : 'text-pink-900 hover:bg-pink-200'
                }`}
              >
                {f === 'movies' ? 'MOVIES & SHOWS' : f.toUpperCase()}
              </button>
            ))}
          </div>

          {/* Primary Add CTA */}
          <button
            id="recap-add-media-btn"
            type="button"
            onClick={() => openAddModal(activeFilter === 'games' ? 'game' : 'movie')}
            className="px-3.5 py-1.5 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-xs rounded-lg border-2 border-pink-950 pixel-button pixel-shadow-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Movie / Show / Game</span>
          </button>
        </div>
      </div>

      {/* Hero Banner: Steam & Discord Wrapped Style */}
      <div className="relative overflow-hidden bg-linear-to-br from-pink-900 via-purple-950 to-pink-950 border-4 border-pink-900 rounded-2xl pixel-shadow-lg p-6 sm:p-8 text-white">
        <div className="absolute -right-6 -bottom-6 w-48 h-48 bg-pink-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-6 -top-6 w-48 h-48 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 bg-pink-500/30 border border-pink-400/50 px-3.5 py-1 rounded-full text-xs font-pixel text-pink-200">
            <Sparkles className="w-4 h-4 text-amber-300 animate-spin" />
            <span>ANNUAL COUPLE WRAPPED • STEAM & DISCORD EDITION</span>
          </div>

          <h2 className="font-pixel text-2xl sm:text-4xl font-extrabold tracking-tight text-white drop-shadow-md">
            TEA & BONY'S YEAR IN REVIEW
          </h2>

          <p className="text-xs sm:text-sm text-pink-200 leading-relaxed font-sans max-w-xl mx-auto">
            From random mining worlds in VRChat to beating gods in Elden Ring, cozy late-night streams, and our shared watchlist—add new movies, shows, or games and drop your reviews & comments anytime!
          </p>

          {/* Quick Metrics Bar */}
          <div className="pt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="bg-black/40 border border-pink-400/30 rounded-xl p-3">
              <span className="text-xl sm:text-2xl font-pixel text-amber-300 block font-bold">
                {RECAP_STATS.totalGamingHours}
              </span>
              <span className="text-[10px] font-pixel text-pink-200">Co-Op Gaming Time</span>
            </div>

            <div className="bg-black/40 border border-pink-400/30 rounded-xl p-3">
              <span className="text-xl sm:text-2xl font-pixel text-rose-300 block font-bold">
                {allGames.length}
              </span>
              <span className="text-[10px] font-pixel text-pink-200">Games Played</span>
            </div>

            <div className="bg-black/40 border border-pink-400/30 rounded-xl p-3">
              <span className="text-xl sm:text-2xl font-pixel text-emerald-300 block font-bold">
                {allMoviesAndShows.length}
              </span>
              <span className="text-[10px] font-pixel text-pink-200">Movies & Shows</span>
            </div>

            <div className="bg-black/40 border border-pink-400/30 rounded-xl p-3">
              <span className="text-xl sm:text-2xl font-pixel text-sky-300 block font-bold">
                100%
              </span>
              <span className="text-[10px] font-pixel text-pink-200">Favorite Player 2</span>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 1: GAMES PLAYED & HOURS */}
      {(activeFilter === 'all' || activeFilter === 'games') && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-pink-300 pb-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-pink-600 border-2 border-pink-950 flex items-center justify-center text-white text-base">
                <Gamepad2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-pixel text-sm sm:text-base text-pink-950 font-bold">
                  GAMES WE PLAYED & HOURS LOGGED
                </h3>
                <p className="text-[11px] text-pink-700">
                  Click any game to rate, review, comment, or update hours together!
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openAddModal('game')}
                className="px-2.5 py-1 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-[11px] rounded border border-pink-950 flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Game</span>
              </button>
              <span className="font-pixel text-xs bg-pink-200 text-pink-900 px-2.5 py-1 rounded border border-pink-800">
                {allGames.length} Titles
              </span>
            </div>
          </div>

          {/* Grid of all games */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {allGames.map(game => {
              const isTopRank =
                game.id === 'vrchat'
                  ? 1
                  : game.id === 'palworld'
                  ? 2
                  : game.id === 'peak'
                  ? 3
                  : 0;
              const commentCount = (commentsMap[game.id] || []).length;
              const teaFb = getPersonaFeedback(game.id, 'tea', game, null);
              const bonyFb = getPersonaFeedback(game.id, 'bony', game, null);

              return (
                <div
                  key={game.id}
                  id={`game-card-${game.id}`}
                  className="bg-white border-3 border-pink-900 rounded-xl p-3.5 pixel-shadow hover:scale-[1.02] transition-all flex flex-col justify-between group relative overflow-hidden"
                >
                  {isTopRank > 0 ? (
                    <div className="absolute top-2 right-2 bg-amber-400 text-pink-950 font-pixel text-[9px] px-2 py-0.5 rounded-full border border-pink-950 font-bold pixel-shadow-sm flex items-center gap-1 z-10">
                      <Flame className="w-3 h-3 text-red-600 fill-red-500" />
                      <span>#{isTopRank} MOST PLAYED</span>
                    </div>
                  ) : game.isCustom ? (
                    <div className="absolute top-2 right-2 bg-purple-600 text-white font-pixel text-[9px] px-2 py-0.5 rounded-full border border-pink-950 font-bold pixel-shadow-sm z-10">
                      Added by{' '}
                      {game.addedBy === 'tea'
                        ? 'Tea'
                        : game.addedBy === 'both'
                        ? 'Both'
                        : 'bony'}
                    </div>
                  ) : null}

                  <div>
                    {/* Poster Thumbnail */}
                    <div className="w-full h-36 rounded-lg overflow-hidden border-2 border-pink-950 relative mb-3 bg-pink-100">
                      <PosterImage
                        src={game.posterUrl}
                        alt={game.name}
                        mediaType="game"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute bottom-2 left-2 bg-pink-950/90 text-white font-pixel text-xs px-2.5 py-1 rounded border border-pink-400 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-pink-300" />
                        <span>{game.hoursDisplay}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="text-base">{game.icon}</span>
                      <h4 className="font-pixel text-xs sm:text-sm text-pink-950 font-bold truncate">
                        {game.name}
                      </h4>
                    </div>

                    <span className="inline-block text-[10px] text-pink-700 font-medium bg-pink-100 px-2 py-0.5 rounded mb-2 max-w-full truncate">
                      {game.genre}
                    </span>

                    <p className="text-[11px] text-gray-700 line-clamp-2 leading-relaxed mb-2.5">
                      {bonyFb.review || game.commentary}
                    </p>

                    {/* Ratings & comments strip */}
                    <div className="flex items-center justify-between text-[10px] font-pixel text-pink-800 mb-2.5 pt-1 border-t border-pink-100">
                      <div className="flex items-center gap-2">
                        {typeof bonyFb.rating === 'number' && (
                          <span>🦆 {bonyFb.rating}/5</span>
                        )}
                        {typeof teaFb.rating === 'number' && (
                          <span>🌸 {teaFb.rating}/5</span>
                        )}
                      </div>
                      <span className="flex items-center gap-1 text-pink-700">
                        <MessageSquare className="w-3 h-3" />
                        <span>{commentCount}</span>
                      </span>
                    </div>
                  </div>

                  <button
                    id={`view-game-btn-${game.id}`}
                    onClick={() => {
                      sounds.playBlip(650);
                      setSelectedGameId(game.id);
                    }}
                    className="w-full py-1.5 bg-pink-500 hover:bg-pink-600 text-white font-pixel text-[10px] rounded border border-pink-950 pixel-button flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Details, Review & Comments</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 2: MOVIES & SHOWS WATCHED */}
      {(activeFilter === 'all' || activeFilter === 'movies') && (
        <div className="space-y-4 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-pink-300 pb-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-purple-600 border-2 border-pink-950 flex items-center justify-center text-white text-base">
                <Film className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-pixel text-sm sm:text-base text-pink-950 font-bold">
                  MOVIES & SHOWS WATCHED TOGETHER
                </h3>
                <p className="text-[11px] text-pink-700">
                  Search & add movies or TV series, leave bony & Tea reviews, and chat in the comments!
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openAddModal('movie')}
                className="px-2.5 py-1 bg-purple-600 hover:bg-purple-700 text-white font-pixel text-[11px] rounded border border-pink-950 flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Movie / Show</span>
              </button>
              <span className="font-pixel text-xs bg-purple-200 text-purple-950 px-2.5 py-1 rounded border border-purple-900">
                {allMoviesAndShows.length} Titles
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {allMoviesAndShows.map(movie => {
              const bonyFb = getPersonaFeedback(movie.id, 'bony', null, movie);
              const teaFb = getPersonaFeedback(movie.id, 'tea', null, movie);
              const commentCount = (commentsMap[movie.id] || []).length;
              const isShow = movie.mediaType === 'show';

              return (
                <div
                  key={movie.id}
                  id={`movie-card-${movie.id}`}
                  className="bg-white border-3 border-pink-900 rounded-xl p-4 pixel-shadow hover:scale-[1.02] transition-all flex flex-col justify-between group"
                >
                  <div>
                    {/* Poster */}
                    <div className="w-full h-56 rounded-lg overflow-hidden border-2 border-pink-950 relative mb-3 bg-pink-100">
                      <PosterImage
                        src={movie.posterUrl}
                        alt={movie.title}
                        mediaType={isShow ? 'show' : 'movie'}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />

                      {/* Type badge */}
                      <div className="absolute top-2 left-2 bg-pink-950/85 text-white font-pixel text-[9px] px-2 py-0.5 rounded border border-pink-400 flex items-center gap-1">
                        {isShow ? <Tv className="w-3 h-3" /> : <Film className="w-3 h-3" />}
                        <span>{isShow ? 'TV SHOW' : 'MOVIE'}</span>
                      </div>

                      {/* Score Badge */}
                      <div className="absolute top-2 right-2 bg-amber-400 text-pink-950 font-pixel text-xs px-2 py-0.5 rounded border border-pink-950 font-bold flex items-center gap-1 pixel-shadow-sm">
                        <Star className="w-3.5 h-3.5 fill-pink-950" />
                        <span>
                          {typeof bonyFb.rating === 'number'
                            ? `${bonyFb.rating}/5`
                            : typeof teaFb.rating === 'number'
                            ? `${teaFb.rating}/5`
                            : movie.bonyScore}
                        </span>
                      </div>

                      <div className="absolute bottom-2 left-2 bg-pink-950/80 text-pink-100 font-pixel text-[9px] px-2 py-0.5 rounded border border-pink-700 max-w-[85%] truncate">
                        {movie.isCustom
                          ? `Added by ${
                              movie.addedBy === 'tea'
                                ? 'Tea 🌸'
                                : movie.addedBy === 'both'
                                ? 'Both 💖'
                                : 'bony 🦆'
                            }`
                          : movie.watchDateNote}
                      </div>
                    </div>

                    <h4 className="font-pixel text-sm text-pink-950 font-bold mb-1">
                      "{movie.title}" {movie.year && `(${movie.year})`}
                    </h4>

                    {typeof bonyFb.rating === 'number' ? (
                      <div className="flex items-center gap-1.5 mb-2">
                        <StarRatingDisplay rating={bonyFb.rating} size="sm" />
                        <span className="text-[10px] font-pixel text-pink-900 font-bold">
                          bony: {bonyFb.rating}/5
                        </span>
                      </div>
                    ) : (
                      <div className="text-[10px] font-pixel text-pink-700 mb-2">
                        {movie.genre || (isShow ? 'TV Series' : 'Movie')}
                      </div>
                    )}

                    <p className="text-xs text-gray-700 line-clamp-2 leading-relaxed mb-2">
                      {movie.synopsis}
                    </p>

                    {/* Bony's review snippet */}
                    {bonyFb.review && (
                      <div className="bg-purple-50 border border-purple-200 rounded p-2 mb-2 text-[11px] text-purple-950">
                        <span className="font-pixel text-[9px] text-purple-800 font-bold block mb-0.5">
                          🦆 BONY'S REVIEW:
                        </span>
                        <p className="line-clamp-2 italic">"{bonyFb.review}"</p>
                      </div>
                    )}

                    {/* Tea's Review & Rating Section */}
                    <div className="bg-pink-50 border-2 border-pink-300 rounded-lg p-2.5 mb-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-pixel text-[10px] text-pink-900 font-bold flex items-center gap-1">
                          <Heart className="w-3 h-3 fill-pink-600 text-pink-600" />
                          🌸 TEA'S RATING & REVIEW:
                        </span>
                        {(teaFb.review || typeof teaFb.rating === 'number') &&
                          inlineCardEditId !== movie.id && (
                            <button
                              type="button"
                              onClick={() => handleStartInlineTeaReview(movie)}
                              className="text-[9px] font-pixel text-pink-700 hover:text-pink-950 flex items-center gap-0.5 underline cursor-pointer"
                            >
                              <Edit2 className="w-2.5 h-2.5" />
                              <span>Edit</span>
                            </button>
                          )}
                      </div>

                      {inlineCardEditId === movie.id ? (
                        <div className="space-y-2 pt-1">
                          <StarPicker value={inlineCardRating} onChange={setInlineCardRating} />

                          <textarea
                            rows={2}
                            placeholder="Type your date night review here, Tea..."
                            value={inlineCardReview}
                            onChange={e => setInlineCardReview(e.target.value)}
                            className="w-full bg-white border border-pink-300 rounded p-1.5 text-xs text-pink-950 focus:outline-none focus:border-pink-500"
                          />

                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setInlineCardEditId(null)}
                              className="px-2 py-0.5 text-[10px] bg-gray-200 text-gray-700 rounded cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={!inlineCardReview.trim() || isSavingFeedback}
                              onClick={() => handleSaveInlineTeaReview(movie.id)}
                              className="px-2.5 py-0.5 text-[10px] font-pixel bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white rounded border border-pink-950 flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3 h-3" />
                              <span>Save 💖</span>
                            </button>
                          </div>
                        </div>
                      ) : teaFb.review ? (
                        <div>
                          <div className="flex items-center gap-1 mb-0.5">
                            <StarRatingDisplay rating={teaFb.rating ?? 5} size="xs" />
                            <span className="text-[10px] font-pixel text-pink-900 font-bold">
                              ({teaFb.rating ?? 5}/5)
                            </span>
                          </div>
                          <p className="text-xs text-pink-950 font-medium italic line-clamp-2">
                            "{teaFb.review}"
                          </p>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-pink-700 italic">
                            Not reviewed yet! 🍿
                          </span>
                          <button
                            type="button"
                            onClick={() => handleStartInlineTeaReview(movie)}
                            className="px-2 py-0.5 bg-pink-200 hover:bg-pink-300 text-pink-900 font-pixel text-[10px] rounded border border-pink-400 flex items-center gap-1 cursor-pointer"
                          >
                            <MessageSquare className="w-2.5 h-2.5" />
                            <span>Rate & Review</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    id={`view-movie-btn-${movie.id}`}
                    onClick={() => {
                      sounds.playBlip(650);
                      setSelectedMovieId(movie.id);
                    }}
                    className="w-full py-2 bg-purple-600 hover:bg-purple-700 text-white font-pixel text-[11px] rounded border border-pink-950 pixel-button flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>
                      Reviews & Comments{commentCount > 0 ? ` (${commentCount})` : ''}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 3: MOST USED EMOJIS & DISCORD RECAP */}
      {(activeFilter === 'all' || activeFilter === 'emojis') && (
        <div className="space-y-4 pt-4">
          <div className="flex items-center justify-between border-b-2 border-pink-300 pb-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-rose-500 border-2 border-pink-950 flex items-center justify-center text-white text-base">
                <Heart className="w-5 h-5 fill-white" />
              </div>
              <div>
                <h3 className="font-pixel text-sm sm:text-base text-pink-950 font-bold">
                  OUR MOST USED EMOJIS & DISCORD STATS
                </h3>
                <p className="text-[11px] text-pink-700">
                  The symbols that defined our voice calls, late night chats, and playful banter!
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto">
            {RECAP_STATS.topEmojis.map((e, idx) => (
              <div
                key={idx}
                className="bg-white border-3 border-pink-900 rounded-xl p-4 text-center pixel-shadow hover:scale-105 transition-transform"
              >
                <div className="text-4xl mb-1.5">{e.emoji}</div>
                <div className="font-pixel text-xs text-pink-950 font-bold">{e.label}</div>
                <div className="text-[11px] font-mono text-pink-700 mt-1 font-bold">
                  {e.count} sent
                </div>
              </div>
            ))}
          </div>

          {/* Fun couple trophies */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2">
            {RECAP_STATS.funHighlights.map((hl, idx) => (
              <div
                key={idx}
                className="bg-pink-100/90 border-2 border-pink-900 rounded-xl p-3.5 pixel-shadow-sm"
              >
                <div className="flex items-center gap-1.5 text-pink-900 font-pixel text-xs font-bold mb-1">
                  <Trophy className="w-4 h-4 text-amber-600" />
                  <span>{hl.title}</span>
                </div>
                <p className="text-xs text-pink-800 leading-snug">{hl.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL: GAME DETAILS SHOWCASE */}
      {selectedGame && (
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={closeModals}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-pink-50 border-4 border-pink-900 rounded-2xl pixel-shadow-lg max-w-lg w-full p-5 sm:p-6 relative animate-in zoom-in-95 max-h-[90vh] overflow-y-auto"
          >
            <button
              onClick={closeModals}
              className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-pink-200 hover:bg-pink-300 border-2 border-pink-900 text-pink-950 flex items-center justify-center text-sm font-bold cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Poster Header */}
            <div className="w-full h-52 sm:h-60 rounded-xl overflow-hidden border-3 border-pink-950 relative mb-4 pixel-shadow-sm bg-black">
              <PosterImage
                src={selectedGame.posterUrl}
                alt={selectedGame.name}
                mediaType="game"
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 left-3 bg-pink-950/90 text-white font-pixel text-xs px-3 py-1.5 rounded-full border border-pink-400 flex items-center gap-1.5 pixel-shadow">
                <Clock className="w-3.5 h-3.5 text-pink-300" />
                <span className="font-bold">{selectedGame.hoursDisplay} PLAYED</span>
              </div>
            </div>

            <div className="flex items-start justify-between gap-2 mb-1">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-2xl shrink-0">{selectedGame.icon}</span>
                <h3 className="font-pixel text-base sm:text-lg text-pink-950 font-bold truncate">
                  {selectedGame.name}
                </h3>
              </div>

              {!isEditingHours && (
                <button
                  type="button"
                  onClick={() => {
                    setDraftHoursDisplay(selectedGame.hoursDisplay);
                    setIsEditingHours(true);
                  }}
                  className="text-[10px] font-pixel text-pink-700 hover:text-pink-950 underline flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Edit2 className="w-3 h-3" />
                  <span>Edit Hours</span>
                </button>
              )}
            </div>

            {isEditingHours && (
              <div className="bg-white border-2 border-pink-400 rounded-xl p-2.5 mb-3 flex items-center gap-2">
                <input
                  type="text"
                  value={draftHoursDisplay}
                  onChange={e => setDraftHoursDisplay(e.target.value)}
                  placeholder="e.g. 24 hrs"
                  maxLength={40}
                  className="flex-1 bg-pink-50 border border-pink-400 rounded px-2 py-1 text-xs font-pixel text-pink-950"
                />
                <button
                  type="button"
                  onClick={() => handleSaveHoursOverride(selectedGame.id)}
                  className="px-2.5 py-1 bg-pink-600 text-white font-pixel text-[10px] rounded border border-pink-950 cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingHours(false)}
                  className="px-2 py-1 bg-gray-200 text-gray-700 font-pixel text-[10px] rounded cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}

            <span className="inline-block bg-pink-200 text-pink-950 font-pixel text-[10px] px-2.5 py-0.5 rounded-full mb-4">
              {selectedGame.genre}
            </span>

            <div className="space-y-3 font-sans text-xs">
              <div className="bg-white p-3 rounded-lg border-2 border-pink-300">
                <h5 className="font-pixel text-[10px] text-pink-900 font-bold mb-1">
                  OUR SHARED MEMORY:
                </h5>
                <p className="text-gray-800 leading-relaxed">{selectedGame.memoryHighlight}</p>
              </div>

              {/* Dual Reviews: bony & Tea */}
              {(['bony', 'tea'] as const).map(who => {
                const fb = getPersonaFeedback(selectedGame.id, who, selectedGame, null);
                const isEditingThis =
                  editingReviewTarget?.itemId === selectedGame.id &&
                  editingReviewTarget?.who === who;
                const isTea = who === 'tea';

                return (
                  <div
                    key={who}
                    className={`p-3 rounded-lg border-2 ${
                      isTea
                        ? 'bg-pink-100/90 border-pink-400'
                        : 'bg-purple-50 border-purple-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <h5 className="font-pixel text-[10px] text-pink-950 font-bold flex items-center gap-1">
                        <span>{isTea ? '🌸' : '🦆'}</span>
                        <span>
                          {isTea ? "TEA'S REVIEW & RATING:" : "BONY'S VERDICT & RATING:"}
                        </span>
                      </h5>
                      {!isEditingThis && (
                        <button
                          type="button"
                          onClick={() =>
                            handleStartModalReview(selectedGame.id, who, selectedGame, null)
                          }
                          className="text-[10px] font-pixel text-pink-700 hover:text-pink-950 flex items-center gap-1 underline cursor-pointer"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>{fb.review ? 'Edit' : 'Rate & Review'}</span>
                        </button>
                      )}
                    </div>

                    {isEditingThis ? (
                      <div className="space-y-2 pt-1">
                        <StarPicker value={modalDraftRating} onChange={setModalDraftRating} />
                        <textarea
                          rows={2}
                          value={modalDraftReview}
                          onChange={e => setModalDraftReview(e.target.value)}
                          placeholder={`Write ${isTea ? "Tea's" : "bony's"} review for ${selectedGame.name}...`}
                          maxLength={1000}
                          className="w-full bg-white border border-pink-400 rounded-lg p-2 text-xs text-pink-950 focus:outline-none"
                        />
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingReviewTarget(null)}
                            className="px-2.5 py-1 bg-gray-200 text-gray-700 text-[10px] rounded cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={!modalDraftReview.trim() || isSavingFeedback}
                            onClick={handleSaveModalReview}
                            className="px-3 py-1 bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white font-pixel text-[10px] rounded border border-pink-950 cursor-pointer"
                          >
                            Save Review
                          </button>
                        </div>
                      </div>
                    ) : fb.review ? (
                      <div className="space-y-1">
                        {typeof fb.rating === 'number' && (
                          <div className="flex items-center gap-1">
                            <StarRatingDisplay rating={fb.rating} size="xs" />
                            <span className="font-pixel text-[10px] text-pink-900 font-bold">
                              {fb.rating}/5
                            </span>
                          </div>
                        )}
                        <p className="text-pink-950 font-medium leading-relaxed">{fb.review}</p>
                      </div>
                    ) : (
                      <p className="text-[11px] text-pink-700 italic">
                        {isTea
                          ? "Tea hasn't added her review for this game yet!"
                          : "bony hasn't written a review yet!"}
                      </p>
                    )}
                  </div>
                );
              })}

              <div className="bg-amber-50 p-3 rounded-lg border-2 border-amber-400 text-amber-950 font-pixel text-[10px]">
                {selectedGame.achievement}
              </div>

              {/* Couple Comments */}
              {renderCommentsSection(selectedGame.id)}
            </div>

            <div className="mt-5 pt-3 border-t border-pink-200 flex flex-wrap items-center justify-between gap-2">
              {selectedGame.isCustom ? (
                confirmDeleteItemId === selectedGame.id ? (
                  <div className="flex items-center gap-2 bg-red-50 border border-red-300 rounded-lg px-2.5 py-1">
                    <span className="text-[10px] font-pixel text-red-900">Remove entry?</span>
                    <button
                      type="button"
                      disabled={isDeletingItem}
                      onClick={() => handleDeleteCustomItem(selectedGame.id)}
                      className="px-2 py-0.5 bg-red-600 text-white font-pixel text-[10px] rounded cursor-pointer"
                    >
                      {isDeletingItem ? 'Removing...' : 'Yes'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteItemId(null)}
                      className="px-2 py-0.5 bg-gray-200 text-gray-800 font-pixel text-[10px] rounded cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteItemId(selectedGame.id)}
                    className="px-3 py-1.5 bg-red-100 hover:bg-red-200 text-red-900 font-pixel text-[11px] rounded border border-red-400 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Entry</span>
                  </button>
                )
              ) : (
                <div />
              )}

              <button
                onClick={closeModals}
                className="px-4 py-1.5 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-xs rounded border border-pink-950 pixel-button cursor-pointer"
              >
                Close Showcase
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: MOVIE / SHOW DETAILS SHOWCASE */}
      {selectedMovie && (
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={closeModals}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-pink-50 border-4 border-pink-900 rounded-2xl pixel-shadow-lg max-w-lg w-full p-5 sm:p-6 relative animate-in zoom-in-95 max-h-[90vh] overflow-y-auto"
          >
            <button
              onClick={closeModals}
              className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-pink-200 hover:bg-pink-300 border-2 border-pink-900 text-pink-950 flex items-center justify-center text-sm font-bold cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Poster Header */}
            <div className="w-full h-64 sm:h-72 rounded-xl overflow-hidden border-3 border-pink-950 relative mb-4 pixel-shadow-sm bg-black">
              <PosterImage
                src={selectedMovie.posterUrl}
                alt={selectedMovie.title}
                mediaType={selectedMovie.mediaType === 'show' ? 'show' : 'movie'}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 left-3 bg-pink-950/85 text-white font-pixel text-[10px] px-2.5 py-1 rounded-full border border-pink-400 flex items-center gap-1">
                {selectedMovie.mediaType === 'show' ? (
                  <Tv className="w-3.5 h-3.5" />
                ) : (
                  <Film className="w-3.5 h-3.5" />
                )}
                <span>{selectedMovie.mediaType === 'show' ? 'TV SHOW' : 'MOVIE'}</span>
              </div>
              <div className="absolute bottom-3 left-3 bg-amber-400 text-pink-950 font-pixel text-xs px-3 py-1 rounded-full border border-pink-950 font-bold flex items-center gap-1 pixel-shadow">
                <Star className="w-3.5 h-3.5 fill-pink-950" />
                <span>
                  {(() => {
                    const bonyFb = getPersonaFeedback(
                      selectedMovie.id,
                      'bony',
                      null,
                      selectedMovie
                    );
                    return typeof bonyFb.rating === 'number'
                      ? `BONY'S SCORE: ${bonyFb.rating}/5`
                      : selectedMovie.watchDateNote;
                  })()}
                </span>
              </div>
            </div>

            <h3 className="font-pixel text-lg text-pink-950 font-bold mb-1">
              "{selectedMovie.title}" {selectedMovie.year && `(${selectedMovie.year})`}
            </h3>

            {selectedMovie.genre && (
              <span className="inline-block bg-purple-200 text-purple-950 font-pixel text-[10px] px-2.5 py-0.5 rounded-full mb-3">
                {selectedMovie.genre}
              </span>
            )}

            <div className="space-y-3 font-sans text-xs">
              <div className="bg-white p-3 rounded-lg border-2 border-pink-300">
                <h5 className="font-pixel text-[10px] text-pink-900 font-bold mb-1">
                  SYNOPSIS:
                </h5>
                <p className="text-gray-800 leading-relaxed">{selectedMovie.synopsis}</p>
              </div>

              {/* Dual Reviews: bony & Tea */}
              {(['bony', 'tea'] as const).map(who => {
                const fb = getPersonaFeedback(selectedMovie.id, who, null, selectedMovie);
                const isEditingThis =
                  editingReviewTarget?.itemId === selectedMovie.id &&
                  editingReviewTarget?.who === who;
                const isTea = who === 'tea';

                return (
                  <div
                    key={who}
                    className={`p-3.5 rounded-lg border-2 ${
                      isTea
                        ? 'bg-pink-100 border-pink-400'
                        : 'bg-purple-50 border-purple-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h5
                        className={`font-pixel text-[11px] font-bold flex items-center gap-1.5 ${
                          isTea ? 'text-pink-950' : 'text-purple-950'
                        }`}
                      >
                        <span>{isTea ? '🌸' : '🦆'}</span>
                        <span>
                          {isTea ? "TEA'S RATING & REVIEW:" : "BONY'S DATE REVIEW:"}
                        </span>
                      </h5>
                      {!isEditingThis && (
                        <button
                          type="button"
                          onClick={() =>
                            handleStartModalReview(selectedMovie.id, who, null, selectedMovie)
                          }
                          className="text-[10px] font-pixel text-pink-700 hover:text-pink-950 flex items-center gap-1 underline cursor-pointer"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>{fb.review ? 'Edit Review' : 'Rate & Review'}</span>
                        </button>
                      )}
                    </div>

                    {isEditingThis ? (
                      <div className="space-y-2.5">
                        <StarPicker value={modalDraftRating} onChange={setModalDraftRating} />
                        <textarea
                          rows={3}
                          placeholder={`Write ${isTea ? "Tea's" : "bony's"} thoughts on "${selectedMovie.title}"...`}
                          value={modalDraftReview}
                          onChange={e => setModalDraftReview(e.target.value)}
                          maxLength={1000}
                          className="w-full bg-white border-2 border-pink-400 rounded-lg p-2 text-xs text-pink-950 focus:outline-none focus:border-pink-600"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingReviewTarget(null)}
                            className="px-3 py-1 bg-gray-200 text-gray-800 text-xs rounded border border-gray-400 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={!modalDraftReview.trim() || isSavingFeedback}
                            onClick={handleSaveModalReview}
                            className="px-4 py-1 bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white font-pixel text-xs rounded border border-pink-950 pixel-button flex items-center gap-1.5 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Save Review 💖</span>
                          </button>
                        </div>
                      </div>
                    ) : fb.review ? (
                      <div className="space-y-1.5">
                        {typeof fb.rating === 'number' && (
                          <div className="flex items-center gap-1.5">
                            <StarRatingDisplay rating={fb.rating} size="md" />
                            <span className="font-pixel text-xs text-pink-950 font-bold">
                              {fb.rating}/5
                            </span>
                          </div>
                        )}
                        <p className="text-pink-950 leading-relaxed font-medium bg-white/70 p-2.5 rounded border border-pink-300 text-xs">
                          "{fb.review}"
                        </p>
                      </div>
                    ) : (
                      <div className="text-center py-2.5 bg-white/60 rounded-lg border border-pink-300 space-y-1.5">
                        <p className="text-xs text-pink-800 font-medium">
                          {isTea
                            ? "Tea hasn't added her rating or review yet! 🍿"
                            : "bony hasn't added his rating or review yet!"}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            handleStartModalReview(selectedMovie.id, who, null, selectedMovie)
                          }
                          className="px-3 py-1 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-[11px] rounded border border-pink-950 pixel-button inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Rate & Write Review as {isTea ? 'Tea' : 'bony'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Couple Comments */}
              {renderCommentsSection(selectedMovie.id)}
            </div>

            <div className="mt-5 pt-3 border-t border-pink-200 flex flex-wrap items-center justify-between gap-2">
              {selectedMovie.isCustom ? (
                confirmDeleteItemId === selectedMovie.id ? (
                  <div className="flex items-center gap-2 bg-red-50 border border-red-300 rounded-lg px-2.5 py-1">
                    <span className="text-[10px] font-pixel text-red-900">Remove entry?</span>
                    <button
                      type="button"
                      disabled={isDeletingItem}
                      onClick={() => handleDeleteCustomItem(selectedMovie.id)}
                      className="px-2 py-0.5 bg-red-600 text-white font-pixel text-[10px] rounded cursor-pointer"
                    >
                      {isDeletingItem ? 'Removing...' : 'Yes'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteItemId(null)}
                      className="px-2 py-0.5 bg-gray-200 text-gray-800 font-pixel text-[10px] rounded cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteItemId(selectedMovie.id)}
                    className="px-3 py-1.5 bg-red-100 hover:bg-red-200 text-red-900 font-pixel text-[11px] rounded border border-red-400 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Entry</span>
                  </button>
                )
              ) : (
                <div />
              )}

              <button
                onClick={closeModals}
                className="px-4 py-1.5 bg-purple-600 hover:bg-purple-700 text-white font-pixel text-xs rounded border border-pink-950 pixel-button cursor-pointer"
              >
                Close Card
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SEARCH & ADD NEW MOVIE / SHOW / GAME */}
      <AddWrappedItemModal
        isOpen={isAddModalOpen}
        initialMediaType={addModalType}
        activePersona={activePersona}
        onPersonaChange={handleChangePersona}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddWrappedItem}
      />
    </div>
  );
};
