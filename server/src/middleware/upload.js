import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import multer from 'multer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// On Vercel the deployment filesystem is read-only; only /tmp is writable
// (and it is not persistent between invocations).
export const UPLOAD_ROOT = process.env.VERCEL
  ? '/tmp/uploads'
  : path.resolve(__dirname, '../../uploads');
// Seed artwork shipped with the client (also served statically by Vercel/Vite).
export const SEED_ASSETS_ROOT = path.resolve(__dirname, '../../../client/public/uploads');
export const COVERS_DIR = path.join(UPLOAD_ROOT, 'covers');
export const PAGES_DIR = path.join(UPLOAD_ROOT, 'pages');
export const GENERATED_DIR = path.join(UPLOAD_ROOT, 'generated');

for (const dir of [UPLOAD_ROOT, COVERS_DIR, PAGES_DIR, GENERATED_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/svg+xml',
]);

const MIME_TO_EXT = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/svg+xml': '.svg',
};

function makeStorage(targetDir) {
  return multer.diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdirSync(targetDir, { recursive: true });
      cb(null, targetDir);
    },
    filename: (_req, file, cb) => {
      const ext = MIME_TO_EXT[file.mimetype] || '.png';
      const randomName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
      cb(null, randomName);
    },
  });
}

function fileFilter(_req, file, cb) {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    const err = new Error('Only PNG, JPEG, WEBP, or SVG images are allowed');
    err.status = 400;
    return cb(err, false);
  }
  cb(null, true);
}

export const uploadCover = multer({
  storage: makeStorage(COVERS_DIR),
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});

export const uploadPages = multer({
  storage: makeStorage(PAGES_DIR),
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024, files: 30 },
});

