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

