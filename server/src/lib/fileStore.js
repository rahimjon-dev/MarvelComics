// Image storage for admin uploads and AI-generated panels.
// - AI images (folder "generated"): Supabase Storage when SUPABASE_URL and
//   SUPABASE_SECRET_KEY are set (see lib/supabaseStorage.js).
// - Local / VPS: files on disk under server/uploads (served by express.static).
// - Vercel (read-only, ephemeral filesystem): rows in the StoredFile table,
//   served by serveStoredFile at the same /uploads/<folder>/<name> URLs.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { prisma } from './prisma.js';
import { UPLOAD_ROOT } from '../middleware/upload.js';
import { isSupabaseStorageConfigured, uploadToSupabase } from './supabaseStorage.js';

export const useDatabaseStorage =
  process.env.FILE_STORAGE === 'database' || (Boolean(process.env.VERCEL) && process.env.FILE_STORAGE !== 'disk');

const SAFE_SEGMENT = /^[A-Za-z0-9._-]+$/;
const SUPABASE_FOLDERS = new Set(['generated']);

/** Where new files of a folder are written: supabase, database or disk. */
export function storageBackend(folder = 'generated') {
  if (SUPABASE_FOLDERS.has(folder) && isSupabaseStorageConfigured()) return 'supabase';
  return useDatabaseStorage ? 'database' : 'disk';
}

export function randomFilename(ext = '.png') {
  return `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
}

/** Saves a file and returns its public URL (Supabase URL or /uploads/<folder>/<filename>). */
export async function saveFile({ folder, filename, buffer, mimeType }) {
  if (!SAFE_SEGMENT.test(folder) || !SAFE_SEGMENT.test(filename)) {
    throw new Error('Invalid storage path');
  }
  const relPath = `${folder}/${filename}`;
  const backend = storageBackend(folder);
  if (backend === 'supabase') {
    return uploadToSupabase(relPath, buffer, mimeType);
  }
  if (backend === 'database') {
    await prisma.storedFile.create({
      data: { path: relPath, mimeType, size: buffer.length, data: buffer },
    });
  } else {
    const dir = path.join(UPLOAD_ROOT, folder);
    await fs.promises.mkdir(dir, { recursive: true });
    await fs.promises.writeFile(path.join(dir, filename), buffer);
  }
  return `/uploads/${relPath}`;
}

/** Saves a multer memoryStorage file. */
export function saveUploadedFile(folder, file, ext) {
  return saveFile({ folder, filename: randomFilename(ext), buffer: file.buffer, mimeType: file.mimetype });
}

/** GET /uploads/:folder/:filename from the database (after static files). */
export async function serveStoredFile(req, res, next) {
  if (!useDatabaseStorage) return next();
  const { folder, filename } = req.params;
  if (!SAFE_SEGMENT.test(folder) || !SAFE_SEGMENT.test(filename)) return next();
  try {
    const file = await prisma.storedFile.findUnique({ where: { path: `${folder}/${filename}` } });
    if (!file) return res.status(404).json({ error: 'File not found' });
    res.set({
      'Content-Type': file.mimeType,
      'Content-Length': String(file.size),
      'Cache-Control': 'public, max-age=604800, immutable',
    });
    return res.end(Buffer.from(file.data));
  } catch (err) {
    return next(err);
  }
}
