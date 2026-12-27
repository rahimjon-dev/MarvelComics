import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(crypto.scrypt);
// The app's first name; changing it would sign everyone out.
const COOKIE = 'sozdon_session';
const DAYS = 180;

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password.normalize('NFKC'), salt, 64);
  return `${salt.toString('base64')}.${key.toString('base64')}`;
}

export async function checkPassword(password, stored) {
  const [salt, key] = stored.split('.').map((s) => Buffer.from(s, 'base64'));
  return crypto.timingSafeEqual(await scrypt(password.normalize('NFKC'), salt, 64), key);
}

// Compared against when the user does not exist, so both cases take equally long.
const dummyHash = hashPassword(crypto.randomBytes(12).toString('hex'));
export const checkNothing = async (password) => void (await checkPassword(password, await dummyHash));

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

function cookie(req, value, maxAge) {
  const secure = req.secure ? '; Secure' : '';
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

function readToken(req) {
  return new RegExp(`(?:^|;\\s*)${COOKIE}=([A-Za-z0-9_-]{43})(?:;|$)`).exec(req.headers.cookie || '')?.[1];
}

export async function startSession(db, req, res, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  await db.query('DELETE FROM sessions WHERE expires_at < now()');
  await db.query(`INSERT INTO sessions VALUES ($1, $2, now() + interval '${DAYS} days')`, [sha256(token), userId]);
  res.set('Set-Cookie', cookie(req, token, DAYS * 86400));
}

/** Starts the period again, so people who keep using the app are never signed out. */
export async function renewSession(db, req, res) {
  const token = readToken(req);
  await db.query(`UPDATE sessions SET expires_at = now() + interval '${DAYS} days' WHERE token_hash = $1`, [sha256(token)]);
  res.set('Set-Cookie', cookie(req, token, DAYS * 86400));
}

export async function endSession(db, req, res) {
  const token = readToken(req);
  if (token) await db.query('DELETE FROM sessions WHERE token_hash = $1', [sha256(token)]);
  res.set('Set-Cookie', cookie(req, '', 0));
}

export async function sessionUser(db, req) {
  const token = readToken(req);
  if (!token) return null;
  const [user] = await db.query(
    `SELECT u.id, u.username, u.learn, u.ui, s.expires_at < now() + interval '${DAYS - 7} days' AS renew
     FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [sha256(token)],
  );
  return user || null;
}
