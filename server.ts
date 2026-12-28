import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { fetchSteamSearchResults } from './api/steam-search';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Setup persistent data directories
const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const MEMORIES_FILE = path.resolve(DATA_DIR, 'shared_memories.json');
const DELETED_MEMORIES_FILE = path.resolve(DATA_DIR, 'deleted_memories.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
if (!fs.existsSync(MEMORIES_FILE)) {
  fs.writeFileSync(MEMORIES_FILE, JSON.stringify([], null, 2), 'utf-8');
}
if (!fs.existsSync(DELETED_MEMORIES_FILE)) {
  fs.writeFileSync(DELETED_MEMORIES_FILE, JSON.stringify([], null, 2), 'utf-8');
}

function readMemories(): any[] {
  try {
    const raw = fs.readFileSync(MEMORIES_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Failed to read shared_memories.json:', err);
    return [];
  }
}

function writeMemories(memories: any[]): void {
  try {
    fs.writeFileSync(MEMORIES_FILE, JSON.stringify(memories, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to write shared_memories.json:', err);
  }
}

function readDeletedIds(): string[] {
  try {
    const raw = fs.readFileSync(DELETED_MEMORIES_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Failed to read deleted_memories.json:', err);
    return [];
  }
}

function writeDeletedIds(ids: string[]): void {
  try {
    fs.writeFileSync(DELETED_MEMORIES_FILE, JSON.stringify(ids, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to write deleted_memories.json:', err);
  }
}

// Support large payload for base64 image uploads
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve uploaded polaroid photos
app.get('/api/uploads/:filename', (req, res) => {
  const safeFilename = path.basename(req.params.filename);
  const filePath = path.join(UPLOADS_DIR, safeFilename);

  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: 'Image not found' });
    return;
  }

  // Set long-term cache for immutable user uploaded photos
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.sendFile(filePath);
});

// API endpoint: Search Steam Store catalog directly for games
app.get('/api/steam-search', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  if (!q.trim()) {
    res.json({ success: true, items: [] });
    return;
  }
  try {
    const items = await fetchSteamSearchResults(q);
    res.json({ success: true, items });
  } catch (err) {
    console.error('Error in GET /api/steam-search:', err);
    res.json({ success: false, items: [] });
  }
});

// API endpoint: Get all custom uploaded shared memories + list of deleted memory IDs
app.get('/api/shared-memories', (_req, res) => {
  const memories = readMemories();
  const deletedIds = readDeletedIds();
  res.json({ success: true, memories, deletedIds });
});

// API endpoint: Upload a new shared memory
app.post('/api/shared-memories', (req, res) => {
  try {
    const { imageBase64, url, caption, uploader, uploaderName, date } = req.body;

    let savedUrl = '';

    if (imageBase64 && typeof imageBase64 === 'string') {
      const match = imageBase64.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
      let ext = 'jpg';
      let base64Data = imageBase64;

      if (match) {
        ext = match[1] === 'png' ? 'png' : match[1] === 'webp' ? 'webp' : 'jpg';
        base64Data = match[2];
      }

      const filename = `mem_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const filePath = path.join(UPLOADS_DIR, filename);
      const buffer = Buffer.from(base64Data, 'base64');
      fs.writeFileSync(filePath, buffer);

      savedUrl = `/api/uploads/${filename}`;
    } else if (url && typeof url === 'string') {
      savedUrl = url.trim();
    } else {
      res.status(400).json({ error: 'Either imageBase64 or url is required' });
      return;
    }

    const newMemory = {
      id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      url: savedUrl,
      caption: caption ? String(caption).trim() : undefined,
      uploader: uploader || 'bony',
      uploaderName: uploaderName ? String(uploaderName).trim() : undefined,
      date: date || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      createdAt: Date.now(),
    };

    const currentMemories = readMemories();
    const updated = [newMemory, ...currentMemories];
    writeMemories(updated);

    res.json({ success: true, memory: newMemory });
  } catch (error) {
    console.error('Error in POST /api/shared-memories:', error);
    res.status(500).json({ error: 'Internal server error while uploading memory' });
  }
});

// API endpoint: Update an existing shared memory (message, uploader, image)
app.put('/api/shared-memories/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { caption, uploader, uploaderName, imageBase64, url } = req.body;

    const currentMemories = readMemories();
    const index = currentMemories.findIndex(m => m.id === id);

    let savedUrl = url || '';

    // If new image file is provided
    if (imageBase64 && typeof imageBase64 === 'string') {
      const match = imageBase64.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
      let ext = 'jpg';
      let base64Data = imageBase64;

      if (match) {
        ext = match[1] === 'png' ? 'png' : match[1] === 'webp' ? 'webp' : 'jpg';
        base64Data = match[2];
      }

      const filename = `mem_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const filePath = path.join(UPLOADS_DIR, filename);
      const buffer = Buffer.from(base64Data, 'base64');
      fs.writeFileSync(filePath, buffer);

      savedUrl = `/api/uploads/${filename}`;
    }

    if (index === -1) {
      // Memory was an initial preset photo now being customized
      const newEntry = {
        id,
        url: savedUrl || url,
        caption: caption !== undefined ? (caption ? String(caption).trim() : undefined) : undefined,
        uploader: uploader || 'bony',
        uploaderName: uploaderName ? String(uploaderName).trim() : undefined,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        updatedAt: Date.now(),
      };
      const updated = [newEntry, ...currentMemories];
      writeMemories(updated);

      // Remove from deleted list if present
      const deletedIds = readDeletedIds().filter(dId => dId !== id);
      writeDeletedIds(deletedIds);

      res.json({ success: true, memory: newEntry });
      return;
    }

    const existing = currentMemories[index];
    const updatedMemory = {
      ...existing,
      url: savedUrl || existing.url,
      caption: caption !== undefined ? (caption ? String(caption).trim() : undefined) : existing.caption,
      uploader: uploader !== undefined ? uploader : existing.uploader,
      uploaderName:
        uploaderName !== undefined ? (uploaderName ? String(uploaderName).trim() : undefined) : existing.uploaderName,
      updatedAt: Date.now(),
    };

    currentMemories[index] = updatedMemory;
    writeMemories(currentMemories);

    res.json({ success: true, memory: updatedMemory });
  } catch (error) {
    console.error('Error in PUT /api/shared-memories/:id:', error);
    res.status(500).json({ error: 'Failed to update memory' });
  }
});

// API endpoint: Delete a shared memory
app.delete('/api/shared-memories/:id', (req, res) => {
  try {
    const { id } = req.params;
    const currentMemories = readMemories();
    const target = currentMemories.find(m => m.id === id);

    // If it has a local uploaded image file, delete it
    if (target && target.url && target.url.startsWith('/api/uploads/')) {
      const filename = path.basename(target.url);
      const filePath = path.join(UPLOADS_DIR, filename);
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (e) {
          console.warn('Failed to delete file from disk:', e);
        }
      }
    }

    // Filter out from active memories
    const filtered = currentMemories.filter(m => m.id !== id);
    writeMemories(filtered);

    // Track in deleted list so preset default memories don't resurrect
    const deletedIds = readDeletedIds();
    if (!deletedIds.includes(id)) {
      deletedIds.push(id);
      writeDeletedIds(deletedIds);
    }

    res.json({ success: true, deletedId: id });
  } catch (error) {
    console.error('Error deleting memory:', error);
    res.status(500).json({ error: 'Failed to delete memory' });
  }
});

// Serve The Duck and the Frog interactive 3D love book & voice MP3s directly
// (prevents Vite SPA fallback from intercepting /duck-and-frog/index.html or /voice/*.mp3)
const DUCK_BOOK_PUBLIC_DIR = path.resolve(process.cwd(), 'public', 'duck-and-frog');
const DUCK_BOOK_DIST_DIR = path.resolve(process.cwd(), 'dist', 'duck-and-frog');
app.get('/duck-and-frog', (_req, res) => {
  res.redirect(302, '/duck-and-frog/index.html');
});
app.use(
  '/duck-and-frog',
  express.static(
    fs.existsSync(DUCK_BOOK_PUBLIC_DIR) ? DUCK_BOOK_PUBLIC_DIR : DUCK_BOOK_DIST_DIR,
    {
      index: 'index.html',
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.mp3')) {
          res.setHeader('Content-Type', 'audio/mpeg');
          res.setHeader('Accept-Ranges', 'bytes');
        }
      },
    }
  )
);

// Setup Vite middleware in dev or static server in prod
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (isProd) {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`✨ Love Sanctuary Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
