// Supabase Storage for AI-generated comic images (server-side only).
//
// Needs SUPABASE_URL and a server key: SUPABASE_SECRET_KEY (sb_secret_...) or
// the legacy SUPABASE_SERVICE_ROLE_KEY. The publishable key is not enough and
// must not be used for uploads: it would need a bucket policy that lets anyone
// upload. Files go to a public bucket (SUPABASE_STORAGE_BUCKET, default
// "ai-images") that is created on first upload.

const DEFAULT_BUCKET = 'ai-images';
const ALLOWED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const FILE_SIZE_LIMIT = 10 * 1024 * 1024;

function config() {
  const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || DEFAULT_BUCKET;
  return { url, key, bucket };
}

export function isSupabaseStorageConfigured() {
  const { url, key } = config();
  return url.startsWith('https://') && Boolean(key);
}

function headers(key, extra = {}) {
  // Storage requires Authorization. For new sb_ keys the Supabase gateway
  // accepts the key there when it matches `apikey`; legacy keys are JWTs.
  return { apikey: key, Authorization: `Bearer ${key}`, ...extra };
}

function encodePath(objectPath) {
  return objectPath.split('/').map(encodeURIComponent).join('/');
}

export function supabasePublicUrl(objectPath) {
  const { url, bucket } = config();
  return `${url}/storage/v1/object/public/${bucket}/${encodePath(objectPath)}`;
}

async function createBucket({ url, key, bucket }) {
  const res = await fetch(`${url}/storage/v1/bucket`, {
    method: 'POST',
    headers: headers(key, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      id: bucket,
      name: bucket,
      public: true,
      file_size_limit: FILE_SIZE_LIMIT,
      allowed_mime_types: ALLOWED_MIME_TYPES,
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    // Created concurrently by another upload: fine.
    if (/already exists/i.test(text)) return;
    throw new Error(`Supabase Storage bucket create failed (${res.status}): ${text.slice(0, 200)}`);
  }
}

/** Uploads an image and returns its public URL. */
export async function uploadToSupabase(objectPath, buffer, mimeType) {
  const cfg = config();
  const put = () =>
    fetch(`${cfg.url}/storage/v1/object/${cfg.bucket}/${encodePath(objectPath)}`, {
      method: 'POST',
      headers: headers(cfg.key, {
        'Content-Type': mimeType,
        'Cache-Control': 'max-age=31536000',
        'x-upsert': 'false',
      }),
      body: buffer,
    });

  let res = await put();
  if (!res.ok) {
    const text = await res.text();
    if (!/bucket not found/i.test(text)) {
      throw new Error(`Supabase Storage upload failed (${res.status}): ${text.slice(0, 200)}`);
    }
    await createBucket(cfg);
    res = await put();
    if (!res.ok) {
      const retryText = await res.text();
      throw new Error(`Supabase Storage upload failed (${res.status}): ${retryText.slice(0, 200)}`);
    }
  }
  return supabasePublicUrl(objectPath);
}

/** Best-effort removal of images this app stored in its bucket (by public URL). */
export async function removeSupabaseImages(urls) {
  if (!isSupabaseStorageConfigured()) return;
  const prefix = supabasePublicUrl('');
  const paths = [...new Set(urls)]
    .filter((u) => typeof u === 'string' && u.startsWith(prefix))
    .map((u) => decodeURIComponent(u.slice(prefix.length)));
  if (paths.length === 0) return;
  const { url, key, bucket } = config();
  try {
    const res = await fetch(`${url}/storage/v1/object/${bucket}`, {
      method: 'DELETE',
      headers: headers(key, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({ prefixes: paths }),
    });
    if (!res.ok) console.warn(`[storage] Supabase delete failed (${res.status})`);
  } catch (err) {
    console.warn('[storage] Supabase delete failed:', err.message);
  }
}
