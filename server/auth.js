import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { jwtVerify, SignJWT } from 'jose';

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

// Every user gets a JWT of their own. The signing key is made once and kept in the
// database, so there is nothing to configure and all instances share it.
let signingKey = null;
function key(db) {
  signingKey ??= (async () => {
    await db.query("INSERT INTO secrets VALUES ('jwt', $1) ON CONFLICT DO NOTHING", [crypto.randomBytes(48).toString('base64')]);
    const [row] = await db.query("SELECT value FROM secrets WHERE name = 'jwt'");
    return Buffer.from(row.value, 'base64');
  })().catch((err) => {
    signingKey = null; // try again on the next request
    throw err;
  });
  return signingKey;
}

const signToken = async (db, userId, sid) =>
  new SignJWT({ sid }).setProtectedHeader({ alg: 'HS256' }).setSubject(String(userId)).setIssuedAt().setExpirationTime(`${DAYS}d`).sign(await key(db));

/** Returns { sid, userId } from the cookie, or null. */
async function readToken(db, req) {
  const token = new RegExp(`(?:^|;\\s*)${COOKIE}=([A-Za-z0-9_.-]+)(?:;|$)`).exec(req.headers.cookie || '')?.[1];
  if (!token) return null;
  // People who signed in before JWTs hold the bare session id; /api/me replaces it.
  if (/^[A-Za-z0-9_-]{43}$/.test(token)) return { sid: token, userId: null };
  const secret = await key(db);
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ['HS256'] });
    return { sid: String(payload.sid), userId: payload.sub };
  } catch {
    return null; // forged, damaged or expired
  }
}

export async function startSession(db, req, res, userId) {
  const sid = crypto.randomBytes(32).toString('base64url');
  await db.query('DELETE FROM sessions WHERE expires_at < now()');
  await db.query(`INSERT INTO sessions VALUES ($1, $2, now() + interval '${DAYS} days')`, [sha256(sid), userId]);
  res.set('Set-Cookie', cookie(req, await signToken(db, userId, sid), DAYS * 86400));
}

/** Starts the period again, so people who keep using the app are never signed out. */
export async function renewSession(db, req, res, userId) {
  const { sid } = await readToken(db, req);
  await db.query(`UPDATE sessions SET expires_at = now() + interval '${DAYS} days' WHERE token_hash = $1`, [sha256(sid)]);
  res.set('Set-Cookie', cookie(req, await signToken(db, userId, sid), DAYS * 86400));
}

export async function endSession(db, req, res) {
  const token = await readToken(db, req);
  if (token) await db.query('DELETE FROM sessions WHERE token_hash = $1', [sha256(token.sid)]);
  res.set('Set-Cookie', cookie(req, '', 0));
}

/** The token must be signed, and its session must still exist: signing out ends it at once. */
export async function sessionUser(db, req) {
  const token = await readToken(db, req);
  if (!token) return null;
  const [user] = await db.query(
    `SELECT u.id, u.username, u.learn, u.ui, s.expires_at < now() + interval '${DAYS - 7} days' OR $2::bigint IS NULL AS renew
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now() AND ($2::bigint IS NULL OR u.id = $2::bigint)`,
    [sha256(token.sid), token.userId],
  );
  return user || null;
}
