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
import { PhotoMemory } from './types';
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

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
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
    (snapshot) => {
      const memories: PhotoMemory[] = [];
      snapshot.forEach((docSnap) => {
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
      // Sort newest first
      memories.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      cachedMemories = memories;
      onUpdate(cachedMemories, cachedDeletedIds);
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, MEMORIES_COLLECTION);
    }
  );

  const unsubDeleted = onSnapshot(
    collection(db, DELETED_PRESETS_COLLECTION),
    (snapshot) => {
      const ids: string[] = [];
      snapshot.forEach((docSnap) => {
        ids.push(docSnap.id);
      });
      cachedDeletedIds = ids;
      onUpdate(cachedMemories, cachedDeletedIds);
    },
    (err) => {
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
      url: memory.url,
      createdAt: memory.createdAt || Date.now(),
      updatedAt: Date.now(),
    };
    if (memory.caption !== undefined) data.caption = memory.caption;
    if (memory.uploader !== undefined) data.uploader = memory.uploader;
    if (memory.uploaderName !== undefined) data.uploaderName = memory.uploaderName;
    if (memory.date !== undefined) data.date = memory.date;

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
    // If it's a default preset memory (e.g., mem-ss01), track in deleted_presets
    if (id.startsWith('mem-ss') || id.startsWith('mem-preset')) {
      await setDoc(doc(db, DELETED_PRESETS_COLLECTION, id), {
        memoryId: id,
        deletedAt: Date.now(),
      });
    }

    // Delete document from shared_memories collection
    await deleteDoc(doc(db, MEMORIES_COLLECTION, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${MEMORIES_COLLECTION}/${id}`);
    throw err;
  }
}
