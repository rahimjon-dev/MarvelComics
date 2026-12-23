import { getTelegramInitData } from './telegram.js';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  constructor(message, status, code, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(path, options = {}) {
  const initData = getTelegramInitData();
  const headers = new Headers(options.headers || {});

  if (initData) {
    headers.set('x-telegram-init-data', initData);
  }

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const method = (options.method || 'GET').toUpperCase();
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch (err) {
    console.warn(`[API] ${method} ${path} -> network error`);
    throw new ApiError(err?.message || 'Network error', 0, 'NETWORK_ERROR');
  }

  const text = await res.text();
  const isJson = (res.headers.get('content-type') || '').includes('application/json');
  let json = null;
  try {
    json = text && isJson ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  // An HTML page instead of JSON means the request never reached the API
  // (e.g. the host serves the SPA for /api/*, or answers 405 for POST).
  if (!isJson && (res.status === 405 || (res.ok && text.trimStart().startsWith('<')))) {
    console.warn(`[API] ${method} ${path} -> ${res.status} non-JSON response: API not reachable at ${API_BASE}`);
    throw new ApiError(`API is not reachable (${res.status})`, res.status, 'API_UNREACHABLE');
  }

  if (!res.ok) {
    // Never log initData or other auth material; status and code only.
    console.warn(`[API] ${method} ${path} -> ${res.status}${json?.code ? ` ${json.code}` : ''}`);
    throw new ApiError(
      json?.error || `Request failed (${res.status})`,
      res.status,
      json?.code,
      json?.details,
    );
  }

  return json;
}

export const api = {
  get: (path) => request(path, { method: 'GET' }),
  post: (path, body) =>
    request(path, {
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body ?? {}),
    }),
  put: (path, body) =>
    request(path, {
      method: 'PUT',
      body: JSON.stringify(body ?? {}),
    }),
  patch: (path, body) =>
    request(path, {
      method: 'PATCH',
      body: JSON.stringify(body ?? {}),
    }),
  delete: (path) => request(path, { method: 'DELETE' }),
};

