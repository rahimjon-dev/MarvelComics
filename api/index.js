// Vercel Function entry: the whole Express API (and Telegram webhook).
// vercel.json rewrites /api/* and /uploads/* here.
import { createApp } from '../server/src/app.js';

export default createApp();
