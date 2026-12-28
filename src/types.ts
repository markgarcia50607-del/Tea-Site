export type HubTab =
  | 'home'
  | 'timer'
  | 'album'
  | 'bouquet'
  | 'letters'
  | 'clicker'
  | 'distance'
  | 'recap'
  | 'cookie'
  | 'videos'
  | 'storybook';

export type JokeTrickType = 'runaway' | 'growth' | 'teleport' | 'riddle' | 'ultimate_choice';

export interface JokeQuestion {
  id: number;
  prompt: string;
  subtext?: string;
  yesLabel: string;
  noLabel: string;
  trickType: JokeTrickType;
  riddle?: {
    question: string;
    hint: string;
    answer: string;
    options: string[];
  };
}

export interface PhotoMemory {
  id: string;
  url: string;
  title?: string;
  date?: string;
  caption?: string; // Message displayed on the bottom part of the polaroid
  tag?: string;
  likes?: number;
  uploader?: 'bony' | 'tea' | 'both' | 'custom' | string;
  uploaderName?: string;
  createdAt?: number;
}

export interface FlowerItem {
  id: string;
  name: string;
  color: string;
  petalCount: number;
  message: string;
  couponTitle: string;
  couponDescription: string;
  isRevealed: boolean;
}

export interface StickyNote {
  id: string;
  content: string;
  author: string;
  color: 'pink' | 'yellow' | 'green' | 'purple' | 'blue';
  timestamp: string;
  sticker?: string;
}

export interface ClickerUpgrade {
  id: string;
  name: string;
  icon: string;
  baseCost: number;
  cost: number;
  kps: number; // kisses per second
  count: number;
  description: string;
}

export interface RelationshipConfig {
  partnerName: string;
  senderName: string;
  anniversaryDate: string; // ISO format or YYYY-MM-DD
  customTitle: string;
}

export interface GameStat {
  id: string;
  name: string;
  hours: number | string;
  hoursDisplay: string;
  genre: string;
  icon: string;
  posterUrl: string;
  commentary: string;
  bonyReview: string;
  memoryHighlight: string;
  achievement: string;
  isCustom?: boolean;
  addedBy?: 'bony' | 'tea' | 'both';
  createdAt?: number;
}

export interface MovieStat {
  id: string;
  title: string;
  year?: string;
  posterUrl: string;
  bonyScore: string;
  watchDateNote: string;
  synopsis: string;
  bonyReview: string;
  teaReaction?: string;
  teaRating?: number;
  teaReview?: string;
  mediaType?: 'movie' | 'show';
  genre?: string;
  isCustom?: boolean;
  addedBy?: 'bony' | 'tea' | 'both';
  createdAt?: number;
}

export type WrappedMediaType = 'movie' | 'show' | 'game';
export type WrappedPersona = 'bony' | 'tea';

export interface WrappedMediaItem {
  id: string;
  mediaType: WrappedMediaType;
  title: string;
  year?: string;
  posterUrl: string;
  genre?: string;
  hours?: number;
  hoursDisplay?: string;
  icon?: string;
  watchDateNote?: string;
  synopsis?: string;
  addedBy: 'bony' | 'tea' | 'both';
  createdAt: number;
  updatedAt?: number;
}

export interface WrappedFeedback {
  itemId: string;
  teaRating?: number;
  teaReview?: string;
  teaUpdatedAt?: number;
  bonyRating?: number;
  bonyReview?: string;
  bonyUpdatedAt?: number;
  hoursOverride?: string;
  updatedAt?: number;
}

export interface WrappedComment {
  id: string;
  itemId: string;
  author: WrappedPersona;
  text: string;
  createdAt: number;
}

export interface MediaSearchResult {
  externalId: string;
  mediaType: WrappedMediaType;
  title: string;
  year?: string;
  posterUrl: string;
  genre?: string;
  synopsis: string;
  sourceLabel: string;
}

export type FuturePlanCategory = 'movie' | 'show' | 'game' | 'plan';
export type FuturePlanPriority = 'must' | 'soon' | 'dream';

export interface FuturePlanItem {
  id: string;
  category: FuturePlanCategory;
  title: string;
  notes?: string;
  targetWhen?: string;
  posterUrl?: string;
  genre?: string;
  priority?: FuturePlanPriority;
  addedBy: 'bony' | 'tea' | 'both';
  completed: boolean;
  completedBy?: 'bony' | 'tea' | 'both' | '';
  completedAt?: number;
  createdAt: number;
  updatedAt?: number;
}

export type VideoGroupCategory = 'series' | 'single' | 'edit' | 'surprise';
export type VideoPlatform = 'youtube' | 'bilibili';

export interface VideoGroup {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  thumbnailUrl?: string;
  category: VideoGroupCategory;
  sortOrder?: number;
  isDeleted?: boolean;
  isPreset?: boolean;
  createdAt: number;
  updatedAt?: number;
}

export interface VideoEntry {
  id: string;
  groupId: string;
  title: string;
  platform: VideoPlatform;
  url: string;
  episodeNumber?: number;
  notes?: string;
  isDeleted?: boolean;
  isPreset?: boolean;
  createdAt: number;
  updatedAt?: number;
}

export interface VideoComment {
  id: string;
  videoId: string;
  author: WrappedPersona;
  text: string;
  createdAt: number;
}


