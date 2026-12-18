import crypto from 'node:crypto';
import { env } from '../config/env.js';

const MARVEL_BASE_URL = 'https://gateway.marvel.com/v1/public';

export function getMarvelApiStatus(config = env) {
  return {
    configured: Boolean(config.marvelPublicKey && config.marvelPrivateKey),
    endpoint: MARVEL_BASE_URL,
    requiredEnvVars: ['MARVEL_PUBLIC_KEY', 'MARVEL_PRIVATE_KEY'],
  };
}

function buildAuthParams(config = env) {
  if (!config.marvelPublicKey || !config.marvelPrivateKey) {
    const err = new Error(
      'Official Marvel Comics API keys are not configured. Set MARVEL_PUBLIC_KEY and MARVEL_PRIVATE_KEY in .env.',
    );
    err.status = 503;
    err.code = 'MARVEL_API_NOT_CONFIGURED';
    throw err;
  }

  const ts = String(Date.now());
  const hash = crypto
    .createHash('md5')
    .update(ts + config.marvelPrivateKey + config.marvelPublicKey)
    .digest('hex');

  return new URLSearchParams({
    ts,
    apikey: config.marvelPublicKey,
    hash,
  });
}

export async function searchMarvelOfficialComics({ titleStartsWith, limit = 10 }, config = env) {
  const params = buildAuthParams(config);
  if (titleStartsWith) params.set('titleStartsWith', titleStartsWith);
  params.set('limit', String(Math.min(20, Math.max(1, limit))));
  params.set('orderBy', '-onsaleDate');

  const res = await fetch(`${MARVEL_BASE_URL}/comics?${params.toString()}`);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Marvel API request failed (${res.status}): ${text.slice(0, 200)}`);
  }

  const json = await res.json();
  const results = json?.data?.results || [];
  return {
    attributionText: json?.attributionText || 'Data provided by Marvel. © 2026 MARVEL',
    items: results.map((item) => ({
      marvelId: item.id,
      title: item.title,
      issueNumber: item.issueNumber || 1,
      description: item.description || 'Official Marvel catalog entry.',
      coverUrl: item.thumbnail
        ? `${item.thumbnail.path}.${item.thumbnail.extension}`.replace('http://', 'https://')
        : null,
      series: item.series?.name || 'Marvel Series',
      releaseYear: Number(
        (item.dates?.find((d) => d.type === 'onsaleDate')?.date || '').slice(0, 4) || 2024,
      ),
      creators: (item.creators?.items || []).map((c) => `${c.name} (${c.role})`),
    })),
  };
}

