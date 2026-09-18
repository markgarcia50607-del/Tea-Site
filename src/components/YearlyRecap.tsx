import React, { useState } from 'react';
import {
  Gamepad2,
  Film,
  Sparkles,
  ArrowLeft,
  Clock,
  Trophy,
  Star,
  Flame,
  Award,
  Heart,
  X,
  Share2,
  Edit2,
  MessageSquare,
  Check,
} from 'lucide-react';
import { RECAP_GAMES, RECAP_MOVIES, RECAP_STATS } from '../data/recapData';
import { GameStat, MovieStat } from '../types';
import { sounds } from '../utils/audio';

interface YearlyRecapProps {
  onBack: () => void;
}

export const YearlyRecap: React.FC<YearlyRecapProps> = ({ onBack }) => {
  const [activeFilter, setActiveFilter] = useState<'all' | 'games' | 'movies' | 'emojis'>('all');
  const [selectedGame, setSelectedGame] = useState<GameStat | null>(null);
  const [selectedMovie, setSelectedMovie] = useState<MovieStat | null>(null);

  // Tea's custom movie reviews and ratings
  const [teaReviews, setTeaReviews] = useState<Record<string, { rating: number; review: string }>>(() => {
    try {
      const saved = localStorage.getItem('pixel_tea_movie_reviews_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [editingMovieId, setEditingMovieId] = useState<string | null>(null);
  const [draftRating, setDraftRating] = useState<number>(5);
  const [draftReview, setDraftReview] = useState<string>('');

  const handleStartReview = (movieId: string) => {
    sounds.playBlip(600);
    const existing = teaReviews[movieId];
    setDraftRating(existing?.rating || 5);
    setDraftReview(existing?.review || '');
    setEditingMovieId(movieId);
  };

  const handleSaveReview = (movieId: string) => {
    if (!draftReview.trim()) return;
    sounds.playVictory();
    const updated = {
      ...teaReviews,
      [movieId]: {
        rating: draftRating,
        review: draftReview.trim(),
      },
    };
    setTeaReviews(updated);
    localStorage.setItem('pixel_tea_movie_reviews_v1', JSON.stringify(updated));
    setEditingMovieId(null);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16 animate-in fade-in">
      {/* Top Controls */}
      <div className="flex items-center justify-between">
        <button
          id="recap-back-btn"
          onClick={() => {
            sounds.playBlip(500);
            onBack();
          }}
          className="px-3 py-1.5 bg-pink-200 hover:bg-pink-300 text-pink-950 font-pixel text-xs rounded border-2 border-pink-900 pixel-shadow-sm flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Hub</span>
        </button>

        {/* Tab Filters */}
        <div className="flex items-center gap-1.5 bg-pink-100 p-1 rounded-lg border-2 border-pink-900 pixel-shadow-sm overflow-x-auto">
          {(['all', 'games', 'movies', 'emojis'] as const).map(f => (
            <button
              key={f}
              onClick={() => {
                sounds.playBlip(600);
                setActiveFilter(f);
              }}
              className={`px-2.5 py-1 rounded text-[11px] font-pixel transition-all ${
                activeFilter === f
                  ? 'bg-pink-600 text-white border border-pink-950 pixel-shadow-sm'
                  : 'text-pink-900 hover:bg-pink-200'
              }`}
            >
              {f.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Hero Banner: Steam & Discord Wrapped Style */}
      <div className="relative overflow-hidden bg-linear-to-br from-pink-900 via-purple-950 to-pink-950 border-4 border-pink-900 rounded-2xl pixel-shadow-lg p-6 sm:p-8 text-white">
        {/* Ambient Pixel Sparkles */}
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
            From random mining worlds in VRChat to beating gods in Elden Ring, harvesting sweet corn in Stardew, and cozy late-night movie streams—here is our official co-op adventure logbook!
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
                {RECAP_STATS.totalGamesCount}
              </span>
              <span className="text-[10px] font-pixel text-pink-200">Games Played</span>
            </div>

            <div className="bg-black/40 border border-pink-400/30 rounded-xl p-3">
              <span className="text-xl sm:text-2xl font-pixel text-emerald-300 block font-bold">
                {RECAP_STATS.moviesWatchedCount}
              </span>
              <span className="text-[10px] font-pixel text-pink-200">Movie Dates</span>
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
          <div className="flex items-center justify-between border-b-2 border-pink-300 pb-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-pink-600 border-2 border-pink-950 flex items-center justify-center text-white text-base">
                <Gamepad2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-pixel text-sm sm:text-base text-pink-950 font-bold">
                  GAMES WE PLAYED & HOURS LOGGED
                </h3>
                <p className="text-[11px] text-pink-700">
                  Click any game to inspect its poster, hours played, and bony's personal review!
                </p>
              </div>
            </div>

            <span className="font-pixel text-xs bg-pink-200 text-pink-900 px-2.5 py-1 rounded border border-pink-800">
              16 Titles
            </span>
          </div>

          {/* Grid of all games */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {RECAP_GAMES.map((game, idx) => (
              <div
                key={game.id}
                id={`game-card-${game.id}`}
                className="bg-white border-3 border-pink-900 rounded-xl p-3.5 pixel-shadow hover:scale-[1.02] transition-all flex flex-col justify-between group relative overflow-hidden"
              >
                {/* Ranking Badge for Top 3 */}
                {idx < 3 && (
                  <div className="absolute top-2 right-2 bg-amber-400 text-pink-950 font-pixel text-[9px] px-2 py-0.5 rounded-full border border-pink-950 font-bold pixel-shadow-sm flex items-center gap-1 z-10">
                    <Flame className="w-3 h-3 text-red-600 fill-red-500" />
                    <span>#{idx + 1} MOST PLAYED</span>
                  </div>
                )}

                <div>
                  {/* Poster Thumbnail */}
                  <div className="w-full h-36 rounded-lg overflow-hidden border-2 border-pink-950 relative mb-3 bg-pink-100">
                    <img
                      src={game.posterUrl}
                      alt={game.name}
                      referrerPolicy="no-referrer"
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

                  <span className="inline-block text-[10px] text-pink-700 font-medium bg-pink-100 px-2 py-0.5 rounded mb-2">
                    {game.genre}
                  </span>

                  <p className="text-[11px] text-gray-700 line-clamp-2 leading-relaxed mb-3">
                    {game.commentary}
                  </p>
                </div>

                <button
                  id={`view-game-btn-${game.id}`}
                  onClick={() => {
                    sounds.playBlip(650);
                    setSelectedGame(game);
                  }}
                  className="w-full py-1.5 bg-pink-500 hover:bg-pink-600 text-white font-pixel text-[10px] rounded border border-pink-950 pixel-button flex items-center justify-center gap-1"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Show Details & Review</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 2: MOVIES WATCHED */}
      {(activeFilter === 'all' || activeFilter === 'movies') && (
        <div className="space-y-4 pt-4">
          <div className="flex items-center justify-between border-b-2 border-pink-300 pb-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-purple-600 border-2 border-pink-950 flex items-center justify-center text-white text-base">
                <Film className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-pixel text-sm sm:text-base text-pink-950 font-bold">
                  MOVIES WATCHED & BONY'S RATINGS
                </h3>
                <p className="text-[11px] text-pink-700">
                  Every movie watched with Tea earns an undisputed 5/5 score!
                </p>
              </div>
            </div>

            <span className="font-pixel text-xs bg-purple-200 text-purple-950 px-2.5 py-1 rounded border border-purple-900">
              5 Movies
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {RECAP_MOVIES.map(movie => (
              <div
                key={movie.id}
                id={`movie-card-${movie.id}`}
                className="bg-white border-3 border-pink-900 rounded-xl p-4 pixel-shadow hover:scale-[1.02] transition-all flex flex-col justify-between group"
              >
                <div>
                  {/* Poster */}
                  <div className="w-full h-56 rounded-lg overflow-hidden border-2 border-pink-950 relative mb-3 bg-pink-100">
                    <img
                      src={movie.posterUrl}
                      alt={movie.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-2 right-2 bg-amber-400 text-pink-950 font-pixel text-xs px-2 py-0.5 rounded border border-pink-950 font-bold flex items-center gap-1 pixel-shadow-sm">
                      <Star className="w-3.5 h-3.5 fill-pink-950" />
                      <span>{movie.bonyScore}</span>
                    </div>

                    <div className="absolute bottom-2 left-2 bg-pink-950/80 text-pink-100 font-pixel text-[9px] px-2 py-0.5 rounded border border-pink-700">
                      {movie.watchDateNote}
                    </div>
                  </div>

                  <h4 className="font-pixel text-sm text-pink-950 font-bold mb-1">
                    "{movie.title}" {movie.year && `(${movie.year})`}
                  </h4>

                  <div className="flex items-center gap-1 text-amber-500 mb-2">
                    {[1, 2, 3, 4, 5].map(i => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                    ))}
                    <span className="text-[10px] font-pixel text-pink-900 ml-1 font-bold">
                      bony's score: {movie.bonyScore}
                    </span>
                  </div>

                  <p className="text-xs text-gray-700 line-clamp-2 leading-relaxed mb-2">
                    {movie.synopsis}
                  </p>

                  {/* Bony's review snippet */}
                  <div className="bg-purple-50 border border-purple-200 rounded p-2 mb-2 text-[11px] text-purple-950">
                    <span className="font-pixel text-[9px] text-purple-800 font-bold block mb-0.5">
                      BONY'S REVIEW:
                    </span>
                    <p className="line-clamp-2 italic">"{movie.bonyReview}"</p>
                  </div>

                  {/* Tea's Review & Rating Section */}
                  <div className="bg-pink-50 border-2 border-pink-300 rounded-lg p-2.5 mb-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-pixel text-[10px] text-pink-900 font-bold flex items-center gap-1">
                        <Heart className="w-3 h-3 fill-pink-600 text-pink-600" />
                        TEA'S RATING & REVIEW:
                      </span>
                      {teaReviews[movie.id] && editingMovieId !== movie.id && (
                        <button
                          onClick={() => handleStartReview(movie.id)}
                          className="text-[9px] font-pixel text-pink-700 hover:text-pink-950 flex items-center gap-0.5 underline cursor-pointer"
                        >
                          <Edit2 className="w-2.5 h-2.5" />
                          <span>Edit</span>
                        </button>
                      )}
                    </div>

                    {editingMovieId === movie.id ? (
                      <div className="space-y-2 pt-1">
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] font-pixel text-pink-800">Your Stars:</span>
                          {[1, 2, 3, 4, 5].map(star => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setDraftRating(star)}
                              className="p-0.5 hover:scale-125 transition-transform cursor-pointer"
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  star <= draftRating
                                    ? 'fill-amber-400 text-amber-500'
                                    : 'text-gray-300'
                                }`}
                              />
                            </button>
                          ))}
                          <span className="text-[10px] font-pixel text-pink-900 ml-1">
                            ({draftRating}/5)
                          </span>
                        </div>

                        <textarea
                          rows={2}
                          placeholder="Type your date night review here, Tea..."
                          value={draftReview}
                          onChange={e => setDraftReview(e.target.value)}
                          className="w-full bg-white border border-pink-300 rounded p-1.5 text-xs text-pink-950 focus:outline-none focus:border-pink-500"
                        />

                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingMovieId(null)}
                            className="px-2 py-0.5 text-[10px] bg-gray-200 text-gray-700 rounded"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveReview(movie.id)}
                            className="px-2.5 py-0.5 text-[10px] font-pixel bg-pink-600 hover:bg-pink-700 text-white rounded border border-pink-950 flex items-center gap-1"
                          >
                            <Check className="w-3 h-3" />
                            <span>Save 💖</span>
                          </button>
                        </div>
                      </div>
                    ) : teaReviews[movie.id] ? (
                      <div>
                        <div className="flex items-center gap-0.5 text-amber-500 mb-0.5">
                          {[1, 2, 3, 4, 5].map(i => (
                            <Star
                              key={i}
                              className={`w-3 h-3 ${
                                i <= teaReviews[movie.id].rating
                                  ? 'fill-amber-400 text-amber-500'
                                  : 'text-gray-300'
                              }`}
                            />
                          ))}
                          <span className="text-[10px] font-pixel text-pink-900 ml-1 font-bold">
                            ({teaReviews[movie.id].rating}/5)
                          </span>
                        </div>
                        <p className="text-xs text-pink-950 font-medium italic">
                          "{teaReviews[movie.id].review}"
                        </p>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-pink-700 italic">
                          Not reviewed yet! 🍿
                        </span>
                        <button
                          onClick={() => handleStartReview(movie.id)}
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
                    setSelectedMovie(movie);
                  }}
                  className="w-full py-2 bg-purple-600 hover:bg-purple-700 text-white font-pixel text-[11px] rounded border border-pink-950 pixel-button flex items-center justify-center gap-1.5"
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>Show Poster & Date Notes</span>
                </button>
              </div>
            ))}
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
                <div className="text-[11px] font-mono text-pink-700 mt-1 font-bold">{e.count} sent</div>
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
                <p className="text-xs text-pink-800 leading-snug">
                  {hl.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL: GAME DETAILS SHOWCASE */}
      {selectedGame && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-pink-50 border-4 border-pink-900 rounded-2xl pixel-shadow-lg max-w-lg w-full p-6 relative animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setSelectedGame(null)}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-pink-200 hover:bg-pink-300 border-2 border-pink-900 text-pink-950 flex items-center justify-center text-sm font-bold"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Poster Header */}
            <div className="w-full h-52 sm:h-60 rounded-xl overflow-hidden border-3 border-pink-950 relative mb-4 pixel-shadow-sm bg-black">
              <img
                src={selectedGame.posterUrl}
                alt={selectedGame.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 right-3 bg-pink-950/90 text-white font-pixel text-xs px-3 py-1.5 rounded-full border border-pink-400 flex items-center gap-1.5 pixel-shadow">
                <Clock className="w-3.5 h-3.5 text-pink-300" />
                <span className="font-bold">{selectedGame.hoursDisplay} PLAYED</span>
              </div>
            </div>

            <div className="flex items-center gap-2 mb-1">
              <span className="text-2xl">{selectedGame.icon}</span>
              <h3 className="font-pixel text-base sm:text-lg text-pink-950 font-bold">
                {selectedGame.name}
              </h3>
            </div>

            <span className="inline-block bg-pink-200 text-pink-950 font-pixel text-[10px] px-2.5 py-0.5 rounded-full mb-4">
              {selectedGame.genre}
            </span>

            <div className="space-y-3 font-sans text-xs">
              <div className="bg-white p-3 rounded-lg border-2 border-pink-300">
                <h5 className="font-pixel text-[10px] text-pink-900 font-bold mb-1">
                  OUR SHARED MEMORY:
                </h5>
                <p className="text-gray-800 leading-relaxed">
                  {selectedGame.memoryHighlight}
                </p>
              </div>

              <div className="bg-pink-100 p-3 rounded-lg border-2 border-pink-400">
                <h5 className="font-pixel text-[10px] text-pink-900 font-bold mb-1 flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-600" />
                  BONY'S VERDICT & RATING:
                </h5>
                <p className="text-pink-950 font-medium leading-relaxed">
                  {selectedGame.bonyReview}
                </p>
              </div>

              <div className="bg-amber-50 p-3 rounded-lg border-2 border-amber-400 text-amber-950 font-pixel text-[10px]">
                {selectedGame.achievement}
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-pink-200 flex justify-end">
              <button
                onClick={() => setSelectedGame(null)}
                className="px-4 py-1.5 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-xs rounded border border-pink-950 pixel-button"
              >
                Close Showcase
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: MOVIE DETAILS SHOWCASE */}
      {selectedMovie && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-pink-50 border-4 border-pink-900 rounded-2xl pixel-shadow-lg max-w-lg w-full p-6 relative animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setSelectedMovie(null)}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-pink-200 hover:bg-pink-300 border-2 border-pink-900 text-pink-950 flex items-center justify-center text-sm font-bold"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Poster Header */}
            <div className="w-full h-64 sm:h-72 rounded-xl overflow-hidden border-3 border-pink-950 relative mb-4 pixel-shadow-sm bg-black">
              <img
                src={selectedMovie.posterUrl}
                alt={selectedMovie.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 right-3 bg-amber-400 text-pink-950 font-pixel text-xs px-3 py-1 rounded-full border border-pink-950 font-bold flex items-center gap-1 pixel-shadow">
                <Star className="w-3.5 h-3.5 fill-pink-950" />
                <span>BONY'S SCORE: {selectedMovie.bonyScore}</span>
              </div>
            </div>

            <h3 className="font-pixel text-lg text-pink-950 font-bold mb-1">
              "{selectedMovie.title}"
            </h3>

            <div className="flex items-center gap-1 text-amber-500 mb-3">
              {[1, 2, 3, 4, 5].map(i => (
                <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-500" />
              ))}
              <span className="font-pixel text-xs text-pink-900 ml-1 font-bold">
                PERFECT 5/5
              </span>
            </div>

            <div className="space-y-3 font-sans text-xs">
              <div className="bg-white p-3 rounded-lg border-2 border-pink-300">
                <h5 className="font-pixel text-[10px] text-pink-900 font-bold mb-1">
                  SYNOPSIS:
                </h5>
                <p className="text-gray-800 leading-relaxed">
                  {selectedMovie.synopsis}
                </p>
              </div>

              <div className="bg-purple-50 p-3 rounded-lg border-2 border-purple-300">
                <h5 className="font-pixel text-[10px] text-purple-950 font-bold mb-1 flex items-center gap-1">
                  <Film className="w-3.5 h-3.5 text-purple-700" />
                  BONY'S DATE REVIEW:
                </h5>
                <p className="text-purple-950 font-medium leading-relaxed">
                  {selectedMovie.bonyReview}
                </p>
              </div>

              {/* Tea's Review & Rating */}
              <div className="bg-pink-100 p-3.5 rounded-lg border-2 border-pink-400">
                <div className="flex items-center justify-between mb-2">
                  <h5 className="font-pixel text-[11px] text-pink-950 font-bold flex items-center gap-1.5">
                    <Heart className="w-3.5 h-3.5 fill-pink-600 text-pink-600" />
                    TEA'S RATING & REVIEW:
                  </h5>
                  {teaReviews[selectedMovie.id] && editingMovieId !== selectedMovie.id && (
                    <button
                      onClick={() => handleStartReview(selectedMovie.id)}
                      className="text-[10px] font-pixel text-pink-700 hover:text-pink-950 flex items-center gap-1 underline cursor-pointer"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>Edit Review</span>
                    </button>
                  )}
                </div>

                {editingMovieId === selectedMovie.id ? (
                  <div className="space-y-2.5">
                    <div>
                      <span className="text-[11px] font-pixel text-pink-900 block mb-1">
                        Select Tea's Star Rating:
                      </span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map(star => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setDraftRating(star)}
                            className="p-1 hover:scale-125 transition-transform cursor-pointer"
                          >
                            <Star
                              className={`w-5 h-5 ${
                                star <= draftRating
                                  ? 'fill-amber-400 text-amber-500'
                                  : 'text-gray-300'
                              }`}
                            />
                          </button>
                        ))}
                        <span className="text-xs font-pixel text-pink-950 font-bold ml-2">
                          {draftRating} / 5 Stars
                        </span>
                      </div>
                    </div>

                    <div>
                      <span className="text-[11px] font-pixel text-pink-900 block mb-1">
                        Your Personal Thoughts & Reaction:
                      </span>
                      <textarea
                        rows={3}
                        placeholder="Write your reaction to this date night movie with bony..."
                        value={draftReview}
                        onChange={e => setDraftReview(e.target.value)}
                        className="w-full bg-white border-2 border-pink-400 rounded-lg p-2 text-xs text-pink-950 focus:outline-none focus:border-pink-600"
                      />
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingMovieId(null)}
                        className="px-3 py-1 bg-gray-200 text-gray-800 text-xs rounded border border-gray-400"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveReview(selectedMovie.id)}
                        className="px-4 py-1 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-xs rounded border border-pink-950 pixel-button flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Save My Review 💖</span>
                      </button>
                    </div>
                  </div>
                ) : teaReviews[selectedMovie.id] ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1 text-amber-500">
                      {[1, 2, 3, 4, 5].map(i => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${
                            i <= teaReviews[selectedMovie.id].rating
                              ? 'fill-amber-400 text-amber-500'
                              : 'text-gray-300'
                          }`}
                        />
                      ))}
                      <span className="font-pixel text-xs text-pink-950 font-bold ml-1">
                        TEA'S SCORE: {teaReviews[selectedMovie.id].rating}/5
                      </span>
                    </div>
                    <p className="text-pink-950 leading-relaxed font-medium bg-white/70 p-2.5 rounded border border-pink-300 text-xs">
                      "{teaReviews[selectedMovie.id].review}"
                    </p>
                  </div>
                ) : (
                  <div className="text-center py-3 bg-white/60 rounded-lg border border-pink-300 space-y-2">
                    <p className="text-xs text-pink-800 font-medium">
                      Tea hasn't added her personal rating or review for this movie yet! 🍿
                    </p>
                    <button
                      onClick={() => handleStartReview(selectedMovie.id)}
                      className="px-3 py-1.5 bg-pink-600 hover:bg-pink-700 text-white font-pixel text-xs rounded border border-pink-950 pixel-button inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>Rate & Write Review as Tea ✍️</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-pink-200 flex justify-end">
              <button
                onClick={() => setSelectedMovie(null)}
                className="px-4 py-1.5 bg-purple-600 hover:bg-purple-700 text-white font-pixel text-xs rounded border border-pink-950 pixel-button"
              >
                Close Movie Card
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
