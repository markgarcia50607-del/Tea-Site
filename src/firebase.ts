import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  doc,
  getDocFromServer,
  collection,
  onSnapshot,
  setDoc,
  deleteDoc,
} from 'firebase/firestore';
import {
  FuturePlanItem,
  PhotoMemory,
  VideoComment,
  VideoEntry,
  VideoGroup,
  WrappedComment,
  WrappedFeedback,
  WrappedMediaItem,
} from './types';
import firebaseConfig from '../firebase-applet-config.json';

// Initialize Firebase App
export const app = initializeApp(firebaseConfig);

// CRITICAL: Initialize Firestore with firestoreDatabaseId
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: null,
      email: null,
      emailVerified: null,
      isAnonymous: true,
      tenantId: null,
      providerInfo: [],
    },
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
}

// Critical validation constraint: Test connection on app boot
export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase client is currently offline or connecting...');
    }
  }
}
testConnection();

// Collection References
const MEMORIES_COLLECTION = 'shared_memories';
const DELETED_PRESETS_COLLECTION = 'deleted_presets';
const WRAPPED_ITEMS_COLLECTION = 'wrapped_items';
const WRAPPED_FEEDBACK_COLLECTION = 'wrapped_feedback';
const WRAPPED_COMMENTS_COLLECTION = 'wrapped_comments';
const FUTURE_PLANS_COLLECTION = 'future_plans';
const VIDEO_GROUPS_COLLECTION = 'video_groups';
const VIDEO_ENTRIES_COLLECTION = 'video_entries';
const VIDEO_COMMENTS_COLLECTION = 'video_comments';

/**
 * Real-time listener for shared memories and deleted presets.
 * Triggers callback immediately and on every cross-device update.
 */
export function subscribeToCloudMemories(
  onUpdate: (cloudMemories: PhotoMemory[], deletedPresetIds: string[]) => void
): () => void {
  let cachedMemories: PhotoMemory[] = [];
  let cachedDeletedIds: string[] = [];

  const unsubMemories = onSnapshot(
    collection(db, MEMORIES_COLLECTION),
    snapshot => {
      const memories: PhotoMemory[] = [];
      snapshot.forEach(docSnap => {
        const data = docSnap.data();
        memories.push({
          id: docSnap.id,
          url: data.url,
          caption: data.caption,
          uploader: data.uploader,
          uploaderName: data.uploaderName,
          date: data.date,
          createdAt: data.createdAt,
        });
      });
      memories.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      cachedMemories = memories;
      onUpdate(cachedMemories, cachedDeletedIds);
    },
    err => {
      handleFirestoreError(err, OperationType.GET, MEMORIES_COLLECTION);
    }
  );

  const unsubDeleted = onSnapshot(
    collection(db, DELETED_PRESETS_COLLECTION),
    snapshot => {
      const ids: string[] = [];
      snapshot.forEach(docSnap => {
        ids.push(docSnap.id);
      });
      cachedDeletedIds = ids;
      onUpdate(cachedMemories, cachedDeletedIds);
    },
    err => {
      handleFirestoreError(err, OperationType.GET, DELETED_PRESETS_COLLECTION);
    }
  );

  return () => {
    unsubMemories();
    unsubDeleted();
  };
}

/**
 * Add or update a shared memory in Firestore
 */
export async function saveCloudMemory(memory: PhotoMemory): Promise<void> {
  const path = `${MEMORIES_COLLECTION}/${memory.id}`;
  try {
    const data: Record<string, any> = {
      url: memory.url.slice(0, 750000),
      createdAt: memory.createdAt || Date.now(),
      updatedAt: Date.now(),
    };
    if (memory.caption !== undefined) data.caption = memory.caption.slice(0, 500);
    if (memory.uploader !== undefined) data.uploader = String(memory.uploader).slice(0, 50);
    if (memory.uploaderName !== undefined) data.uploaderName = memory.uploaderName.slice(0, 100);
    if (memory.date !== undefined) data.date = memory.date.slice(0, 50);

    await setDoc(doc(db, MEMORIES_COLLECTION, memory.id), data, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
    throw err;
  }
}

/**
 * Delete a memory from Firestore and track in deleted presets if applicable
 */
export async function deleteCloudMemory(id: string): Promise<void> {
  try {
    if (id.startsWith('mem-ss') || id.startsWith('mem-preset')) {
      await setDoc(doc(db, DELETED_PRESETS_COLLECTION, id), {
        memoryId: id,
        deletedAt: Date.now(),
      });
    }

    await deleteDoc(doc(db, MEMORIES_COLLECTION, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${MEMORIES_COLLECTION}/${id}`);
    throw err;
  }
}

/**
 * Real-time listener for Couple Wrapped items, reviews, and comments.
 */
export function subscribeToWrappedData(
  onItems: (items: WrappedMediaItem[]) => void,
  onFeedback: (feedbackMap: Record<string, WrappedFeedback>) => void,
  onComments: (commentsByItem: Record<string, WrappedComment[]>) => void
): () => void {
  const unsubItems = onSnapshot(
    collection(db, WRAPPED_ITEMS_COLLECTION),
    snapshot => {
      const items: WrappedMediaItem[] = [];
      snapshot.forEach(docSnap => {
        const d = docSnap.data();
        items.push({
          id: docSnap.id,
          mediaType: d.mediaType || 'movie',
          title: d.title || 'Untitled',
          year: d.year,
          posterUrl: d.posterUrl || '',
          genre: d.genre,
          hours: d.hours,
          hoursDisplay: d.hoursDisplay,
          icon: d.icon,
          watchDateNote: d.watchDateNote,
          synopsis: d.synopsis,
          addedBy: d.addedBy || 'bony',
          createdAt: d.createdAt || 0,
          updatedAt: d.updatedAt,
        });
      });
      items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      onItems(items);
    },
    err => {
      handleFirestoreError(err, OperationType.GET, WRAPPED_ITEMS_COLLECTION);
    }
  );

  const unsubFeedback = onSnapshot(
    collection(db, WRAPPED_FEEDBACK_COLLECTION),
    snapshot => {
      const map: Record<string, WrappedFeedback> = {};
      snapshot.forEach(docSnap => {
        const d = docSnap.data();
        map[docSnap.id] = {
          itemId: docSnap.id,
          teaRating: d.teaRating,
          teaReview: d.teaReview,
          teaUpdatedAt: d.teaUpdatedAt,
          bonyRating: d.bonyRating,
          bonyReview: d.bonyReview,
          bonyUpdatedAt: d.bonyUpdatedAt,
          hoursOverride: d.hoursOverride,
          updatedAt: d.updatedAt,
        };
      });
      onFeedback(map);
    },
    err => {
      handleFirestoreError(err, OperationType.GET, WRAPPED_FEEDBACK_COLLECTION);
    }
  );

  const unsubComments = onSnapshot(
    collection(db, WRAPPED_COMMENTS_COLLECTION),
    snapshot => {
      const grouped: Record<string, WrappedComment[]> = {};
      snapshot.forEach(docSnap => {
        const d = docSnap.data();
        const itemId = String(d.itemId || '');
        if (!itemId) return;
        if (!grouped[itemId]) grouped[itemId] = [];
        grouped[itemId].push({
          id: docSnap.id,
          itemId,
          author: d.author === 'tea' ? 'tea' : 'bony',
          text: String(d.text || ''),
          createdAt: Number(d.createdAt || 0),
        });
      });
      Object.values(grouped).forEach(list => {
        list.sort((a, b) => a.createdAt - b.createdAt);
      });
      onComments(grouped);
    },
    err => {
      handleFirestoreError(err, OperationType.GET, WRAPPED_COMMENTS_COLLECTION);
    }
  );

  return () => {
    unsubItems();
    unsubFeedback();
    unsubComments();
  };
}

/**
 * Save a newly added movie, show, or game to Couple Wrapped in Firestore
 */
export async function saveWrappedItem(item: WrappedMediaItem): Promise<void> {
  const path = `${WRAPPED_ITEMS_COLLECTION}/${item.id}`;
  try {
    const payload: Record<string, any> = {
      mediaType: item.mediaType,
      title: item.title.trim().slice(0, 200),
      posterUrl: (item.posterUrl || '').trim().slice(0, 2000),
      addedBy: item.addedBy,
      createdAt: item.createdAt || Date.now(),
      updatedAt: Date.now(),
    };
    if (item.year) payload.year = item.year.trim().slice(0, 40);
    if (item.genre) payload.genre = item.genre.trim().slice(0, 120);
    if (typeof item.hours === 'number' && !Number.isNaN(item.hours)) {
      payload.hours = Math.max(0, Math.min(100000, item.hours));
    }
    if (item.hoursDisplay) payload.hoursDisplay = item.hoursDisplay.trim().slice(0, 40);
    if (item.icon) payload.icon = item.icon.slice(0, 20);
    if (item.watchDateNote) payload.watchDateNote = item.watchDateNote.trim().slice(0, 120);
    if (item.synopsis) payload.synopsis = item.synopsis.trim().slice(0, 1500);

    await setDoc(doc(db, WRAPPED_ITEMS_COLLECTION, item.id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
    throw err;
  }
}

/**
 * Delete a custom Couple Wrapped item (and optionally its feedback doc)
 */
export async function deleteWrappedItem(itemId: string): Promise<void> {
  const path = `${WRAPPED_ITEMS_COLLECTION}/${itemId}`;
  try {
    await deleteDoc(doc(db, WRAPPED_ITEMS_COLLECTION, itemId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
    throw err;
  }
}

/**
 * Save or merge bony/Tea ratings, reviews, or game hours override in Firestore
 */
export async function saveWrappedFeedback(
  itemId: string,
  patch: Partial<Omit<WrappedFeedback, 'itemId'>>
): Promise<void> {
  const path = `${WRAPPED_FEEDBACK_COLLECTION}/${itemId}`;
  try {
    const payload: Record<string, any> = {
      updatedAt: Date.now(),
    };
    if (typeof patch.teaRating === 'number') {
      payload.teaRating = Math.max(0, Math.min(5, patch.teaRating));
    }
    if (patch.teaReview !== undefined) {
      payload.teaReview = patch.teaReview.trim().slice(0, 1000);
    }
    if (typeof patch.teaUpdatedAt === 'number') {
      payload.teaUpdatedAt = patch.teaUpdatedAt;
    }
    if (typeof patch.bonyRating === 'number') {
      payload.bonyRating = Math.max(0, Math.min(5, patch.bonyRating));
    }
    if (patch.bonyReview !== undefined) {
      payload.bonyReview = patch.bonyReview.trim().slice(0, 1000);
    }
    if (typeof patch.bonyUpdatedAt === 'number') {
      payload.bonyUpdatedAt = patch.bonyUpdatedAt;
    }
    if (patch.hoursOverride !== undefined) {
      payload.hoursOverride = patch.hoursOverride.trim().slice(0, 40);
    }

    await setDoc(doc(db, WRAPPED_FEEDBACK_COLLECTION, itemId), payload, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
    throw err;
  }
}

/**
 * Post a comment on any Couple Wrapped game, movie, or show
 */
export async function addWrappedComment(comment: WrappedComment): Promise<void> {
  const path = `${WRAPPED_COMMENTS_COLLECTION}/${comment.id}`;
  try {
    await setDoc(doc(db, WRAPPED_COMMENTS_COLLECTION, comment.id), {
      itemId: comment.itemId.slice(0, 128),
      author: comment.author === 'tea' ? 'tea' : 'bony',
      text: comment.text.trim().slice(0, 1000),
      createdAt: comment.createdAt || Date.now(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
    throw err;
  }
}

/**
 * Delete a comment from Couple Wrapped
 */
export async function deleteWrappedComment(commentId: string): Promise<void> {
  const path = `${WRAPPED_COMMENTS_COLLECTION}/${commentId}`;
  try {
    await deleteDoc(doc(db, WRAPPED_COMMENTS_COLLECTION, commentId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
    throw err;
  }
}

/**
 * Real-time listener for shared Future Watchlist & Plans on the main page.
 */
export function subscribeToFuturePlans(
  onPlans: (plans: FuturePlanItem[]) => void
): () => void {
  const unsub = onSnapshot(
    collection(db, FUTURE_PLANS_COLLECTION),
    snapshot => {
      const plans: FuturePlanItem[] = [];
      snapshot.forEach(docSnap => {
        const d = docSnap.data();
        plans.push({
          id: docSnap.id,
          category: d.category || 'plan',
          title: String(d.title || 'Untitled'),
          notes: d.notes,
          targetWhen: d.targetWhen,
          posterUrl: d.posterUrl,
          genre: d.genre,
          priority: d.priority,
          addedBy: d.addedBy || 'bony',
          completed: Boolean(d.completed),
          completedBy: d.completedBy || '',
          completedAt: typeof d.completedAt === 'number' ? d.completedAt : undefined,
          createdAt: Number(d.createdAt || 0),
          updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : undefined,
        });
      });
      plans.sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
      onPlans(plans);
    },
    err => {
      handleFirestoreError(err, OperationType.GET, FUTURE_PLANS_COLLECTION);
    }
  );

  return () => unsub();
}

/**
 * Add or update a Future Watchlist / Plan item in Firestore
 */
export async function saveFuturePlan(item: FuturePlanItem): Promise<void> {
  const path = `${FUTURE_PLANS_COLLECTION}/${item.id}`;
  try {
    const payload: Record<string, any> = {
      category: item.category,
      title: item.title.trim().slice(0, 200),
      addedBy: item.addedBy,
      completed: Boolean(item.completed),
      createdAt: item.createdAt || Date.now(),
      updatedAt: Date.now(),
    };
    if (item.notes && item.notes.trim()) payload.notes = item.notes.trim().slice(0, 1000);
    if (item.targetWhen && item.targetWhen.trim()) {
      payload.targetWhen = item.targetWhen.trim().slice(0, 80);
    }
    if (item.posterUrl && item.posterUrl.trim()) {
      payload.posterUrl = item.posterUrl.trim().slice(0, 2000);
    }
    if (item.genre && item.genre.trim()) payload.genre = item.genre.trim().slice(0, 120);
    if (item.priority) payload.priority = item.priority;
    if (item.completed && item.completedBy) payload.completedBy = item.completedBy;
    if (item.completed && typeof item.completedAt === 'number') {
      payload.completedAt = item.completedAt;
    }

    await setDoc(doc(db, FUTURE_PLANS_COLLECTION, item.id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
    throw err;
  }
}

/**
 * Delete a Future Watchlist / Plan item from Firestore
 */
export async function deleteFuturePlan(planId: string): Promise<void> {
  const path = `${FUTURE_PLANS_COLLECTION}/${planId}`;
  try {
    await deleteDoc(doc(db, FUTURE_PLANS_COLLECTION, planId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
    throw err;
  }
}

/**
 * Real-time listener for video groups/series and their YouTube/Bilibili entries.
 */
export function subscribeToVideosData(
  onGroups: (groups: VideoGroup[]) => void,
  onEntries: (entries: VideoEntry[]) => void
): () => void {
  const unsubGroups = onSnapshot(
    collection(db, VIDEO_GROUPS_COLLECTION),
    snapshot => {
      const groups: VideoGroup[] = [];
      snapshot.forEach(docSnap => {
        const d = docSnap.data();
        groups.push({
          id: docSnap.id,
          title: String(d.title || 'Untitled'),
          subtitle: typeof d.subtitle === 'string' ? d.subtitle : undefined,
          description: typeof d.description === 'string' ? d.description : undefined,
          thumbnailUrl: typeof d.thumbnailUrl === 'string' ? d.thumbnailUrl : undefined,
          category:
            d.category === 'series' ||
            d.category === 'single' ||
            d.category === 'edit' ||
            d.category === 'surprise'
              ? d.category
              : 'series',
          sortOrder: typeof d.sortOrder === 'number' ? d.sortOrder : undefined,
          isDeleted: typeof d.isDeleted === 'boolean' ? d.isDeleted : undefined,
          createdAt: Number(d.createdAt || 0),
          updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : undefined,
        });
      });
      groups.sort((a, b) => {
        const orderA = typeof a.sortOrder === 'number' ? a.sortOrder : 9999;
        const orderB = typeof b.sortOrder === 'number' ? b.sortOrder : 9999;
        if (orderA !== orderB) return orderA - orderB;
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
      onGroups(groups);
    },
    err => {
      handleFirestoreError(err, OperationType.GET, VIDEO_GROUPS_COLLECTION);
    }
  );

  const unsubEntries = onSnapshot(
    collection(db, VIDEO_ENTRIES_COLLECTION),
    snapshot => {
      const entries: VideoEntry[] = [];
      snapshot.forEach(docSnap => {
        const d = docSnap.data();
        entries.push({
          id: docSnap.id,
          groupId: String(d.groupId || ''),
          title: String(d.title || 'Untitled Video'),
          platform: d.platform === 'bilibili' ? 'bilibili' : 'youtube',
          url: String(d.url || ''),
          episodeNumber: typeof d.episodeNumber === 'number' ? d.episodeNumber : undefined,
          notes: typeof d.notes === 'string' ? d.notes : undefined,
          isDeleted: typeof d.isDeleted === 'boolean' ? d.isDeleted : undefined,
          createdAt: Number(d.createdAt || 0),
          updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : undefined,
        });
      });
      entries.sort((a, b) => {
        const epA = typeof a.episodeNumber === 'number' ? a.episodeNumber : Number.MAX_SAFE_INTEGER;
        const epB = typeof b.episodeNumber === 'number' ? b.episodeNumber : Number.MAX_SAFE_INTEGER;
        if (epA !== epB) return epA - epB;
        return (a.createdAt || 0) - (b.createdAt || 0);
      });
      onEntries(entries);
    },
    err => {
      handleFirestoreError(err, OperationType.GET, VIDEO_ENTRIES_COLLECTION);
    }
  );

  return () => {
    unsubGroups();
    unsubEntries();
  };
}

/**
 * Create or update a video group/series in Firestore.
 * Strictly mirrors isValidVideoGroup in firestore.rules (omits client-only isPreset).
 */
export async function saveVideoGroup(group: VideoGroup): Promise<void> {
  const path = `${VIDEO_GROUPS_COLLECTION}/${group.id}`;
  try {
    const payload: Record<string, any> = {
      title: group.title.trim().slice(0, 160),
      category: group.category,
      createdAt: group.createdAt || Date.now(),
      updatedAt: Date.now(),
    };
    if (group.subtitle !== undefined && group.subtitle.trim()) {
      payload.subtitle = group.subtitle.trim().slice(0, 160);
    }
    if (group.description !== undefined && group.description.trim()) {
      payload.description = group.description.trim().slice(0, 1000);
    }
    if (group.thumbnailUrl !== undefined && group.thumbnailUrl.trim()) {
      payload.thumbnailUrl = group.thumbnailUrl.trim().slice(0, 750000);
    }
    if (typeof group.sortOrder === 'number' && !Number.isNaN(group.sortOrder)) {
      payload.sortOrder = group.sortOrder;
    }
    if (typeof group.isDeleted === 'boolean') {
      payload.isDeleted = group.isDeleted;
    }

    await setDoc(doc(db, VIDEO_GROUPS_COLLECTION, group.id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
    throw err;
  }
}

/**
 * Delete a video group (soft-deletes preset groups so they stay hidden across devices).
 */
export async function deleteVideoGroup(group: VideoGroup): Promise<void> {
  const path = `${VIDEO_GROUPS_COLLECTION}/${group.id}`;
  try {
    if (group.isPreset) {
      await saveVideoGroup({
        ...group,
        isDeleted: true,
        updatedAt: Date.now(),
      });
      return;
    }
    await deleteDoc(doc(db, VIDEO_GROUPS_COLLECTION, group.id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
    throw err;
  }
}

/**
 * Create or update a YouTube/Bilibili video entry belonging to a group.
 * Strictly mirrors isValidVideoEntry in firestore.rules.
 */
export async function saveVideoEntry(entry: VideoEntry): Promise<void> {
  const path = `${VIDEO_ENTRIES_COLLECTION}/${entry.id}`;
  try {
    const payload: Record<string, any> = {
      groupId: entry.groupId.trim().slice(0, 128),
      title: entry.title.trim().slice(0, 200),
      platform: entry.platform === 'bilibili' ? 'bilibili' : 'youtube',
      url: entry.url.trim().slice(0, 1000),
      createdAt: entry.createdAt || Date.now(),
      updatedAt: Date.now(),
    };
    if (
      typeof entry.episodeNumber === 'number' &&
      !Number.isNaN(entry.episodeNumber) &&
      entry.episodeNumber >= 0
    ) {
      payload.episodeNumber = Math.min(9999, Math.round(entry.episodeNumber));
    }
    if (entry.notes !== undefined && entry.notes.trim()) {
      payload.notes = entry.notes.trim().slice(0, 800);
    }
    if (typeof entry.isDeleted === 'boolean') {
      payload.isDeleted = entry.isDeleted;
    }

    await setDoc(doc(db, VIDEO_ENTRIES_COLLECTION, entry.id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
    throw err;
  }
}

/**
 * Delete a single video entry from Firestore (soft-deletes preset entries so they stay hidden across devices).
 */
export async function deleteVideoEntry(entryOrId: VideoEntry | string): Promise<void> {
  const id = typeof entryOrId === 'string' ? entryOrId : entryOrId.id;
  const path = `${VIDEO_ENTRIES_COLLECTION}/${id}`;
  try {
    if (typeof entryOrId !== 'string' && entryOrId.isPreset) {
      await saveVideoEntry({
        ...entryOrId,
        isDeleted: true,
        updatedAt: Date.now(),
      });
      return;
    }
    await deleteDoc(doc(db, VIDEO_ENTRIES_COLLECTION, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
    throw err;
  }
}

/**
 * Real-time listener for per-video comments grouped by videoId.
 */
export function subscribeToVideoComments(
  onComments: (commentsByVideo: Record<string, VideoComment[]>) => void
): () => void {
  const unsub = onSnapshot(
    collection(db, VIDEO_COMMENTS_COLLECTION),
    snapshot => {
      const grouped: Record<string, VideoComment[]> = {};
      snapshot.forEach(docSnap => {
        const d = docSnap.data();
        const videoId = String(d.videoId || '');
        if (!videoId) return;
        if (!grouped[videoId]) grouped[videoId] = [];
        grouped[videoId].push({
          id: docSnap.id,
          videoId,
          author: d.author === 'tea' ? 'tea' : 'bony',
          text: String(d.text || ''),
          createdAt: Number(d.createdAt || 0),
        });
      });
      Object.values(grouped).forEach(list => {
        list.sort((a, b) => a.createdAt - b.createdAt);
      });
      onComments(grouped);
    },
    err => {
      handleFirestoreError(err, OperationType.GET, VIDEO_COMMENTS_COLLECTION);
    }
  );

  return () => unsub();
}

/**
 * Post a comment on a specific video or episode.
 * Strictly mirrors isValidVideoComment in firestore.rules.
 */
export async function addVideoComment(comment: VideoComment): Promise<void> {
  const path = `${VIDEO_COMMENTS_COLLECTION}/${comment.id}`;
  try {
    await setDoc(doc(db, VIDEO_COMMENTS_COLLECTION, comment.id), {
      videoId: comment.videoId.trim().slice(0, 128),
      author: comment.author === 'tea' ? 'tea' : 'bony',
      text: comment.text.trim().slice(0, 1000),
      createdAt: comment.createdAt || Date.now(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
    throw err;
  }
}

/**
 * Delete a comment from a video.
 */
export async function deleteVideoComment(commentId: string): Promise<void> {
  const path = `${VIDEO_COMMENTS_COLLECTION}/${commentId}`;
  try {
    await deleteDoc(doc(db, VIDEO_COMMENTS_COLLECTION, commentId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
    throw err;
  }
}


