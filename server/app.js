import express from 'express';
import { z } from 'zod';
import { createTranslator, MODELS, SAMPLES } from './ai.js';
import { checkNothing, checkPassword, endSession, hashPassword, renewSession, sessionUser, startSession } from './auth.js';

const lang = z.enum(['en', 'ru', 'uz']);
const username = z.string().trim().regex(/^[A-Za-z0-9_.]{3,24}$/);
const password = z.string().min(6).max(100);
const registerInput = z.object({ username, password, learn: lang, ui: lang });
const loginInput = z.object({ username: z.string().trim().max(100), password: z.string().max(100), learn: lang.optional(), ui: lang.optional() });
const profileInput = z.object({ learn: lang.optional(), ui: lang.optional() });
const text = z.string().trim().max(300);
const translations = z.object({ en: text.optional(), ru: text.optional(), uz: text.optional() }).refine((t) => Object.values(t).some(Boolean));
const mistakeInput = z.object({ lang, word: text.min(1).max(80), tr: translations, pos: z.enum(['n', 'v', 'a', 'o']).nullish(), accent: text.max(90).nullish() });
const wordInput = z.object({
  lang,
  word: text.min(1).max(80),
  tr: translations,
  own: z.boolean().default(false),
  known: z.boolean().default(false),
});
const quizInput = z.object({ lang, level: z.enum(['a1', 'a2', 'b1', 'b2', 'c1', 'c2']), score: z.number().int().min(0).max(10) });
const translateInput = z.object({ text: z.string().trim().min(1).max(1000), from: lang, to: lang, auto: z.boolean().default(false) }).refine((t) => t.from !== t.to);
const id = z.string().regex(/^\d{1,18}$/);

const MAX_CHECKS = 40; // AI health checks a day, for everyone together
const MAX_AI = 200; // AI translations a day for one user: the free quota is shared by all
const MAX_WORDS = 5000;
const MAX_MISTAKES = 500; // the oldest go first
// Days until a card returns, by how many times in a row it was known.
export const INTERVALS = [0, 1, 3, 7, 16, 35, 90];
const KNOWN_BOX = 5;

class HttpError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

export function createApp({ db, translator = createTranslator() }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '20kb' }));

  // Counted in the database: serverless instances do not share memory.
  async function limit(key, max, minutes) {
    await db.query("DELETE FROM attempts WHERE at < now() - interval '1 day'");
    const [{ n }] = await db.query(
      "SELECT count(*)::int AS n FROM attempts WHERE key = $1 AND at > now() - make_interval(mins => $2)",
      [key, minutes],
    );
    if (n >= max) throw new HttpError(429, 'TOO_MANY');
  }
  const count = (key) => db.query('INSERT INTO attempts (key) VALUES ($1)', [key]);

  const auth = async (req, _res, next) => {
    req.user = await sessionUser(db, req);
    if (!req.user) throw new HttpError(401, 'LOGIN_REQUIRED');
    // A page left open after another account signed in must not read or change its data.
    const shown = req.get('X-Account');
    if (shown && shown !== req.user.username) throw new HttpError(409, 'OTHER_ACCOUNT');
    next();
  };
  const publicUser = ({ username: name, learn, ui }) => ({ username: name, learn, ui });

  async function updateLanguages(userId, { learn = null, ui = null }) {
    const [user] = await db.query(
      'UPDATE users SET learn = coalesce($2, learn), ui = coalesce($3, ui) WHERE id = $1 RETURNING username, learn, ui',
      [userId, learn, ui],
    );
    return publicUser(user);
  }

  app.get('/api/health', async (_req, res) => {
    await db.query('SELECT 1');
    res.json({ ok: true, ai: Boolean(translator) });
  });

  // Shows whether the AI works and how well, on fixed texts only.
  const checkInput = z.object({ set: z.coerce.number().int().min(0).max(SAMPLES.length - 1).default(0), model: z.coerce.number().int().min(0).max(MODELS.length - 1).optional() });
  app.get('/api/health/ai', async (req, res) => {
    if (!translator) throw new HttpError(503, 'AI_OFF');
    const { set, model } = checkInput.parse(req.query);
    await limit('ai-check', MAX_CHECKS, 24 * 60);
    await count('ai-check');
    const samples = await Promise.all(SAMPLES[set].map(async ([text, from, to, auto]) => {
      const started = Date.now();
      const result = await translator(text, from, to, { auto, model: MODELS[model] }).then(
        (done) => ({ from: done.from, to: done.to, answer: done.text }),
        (err) => {
          console.error('[ai]', err.message);
          return { error: err.codes || err.name };
        },
      );
      return { text, ...result, ms: Date.now() - started };
    }));
    res.json({ ok: samples.every((s) => s.answer), samples });
  });

  app.post('/api/register', async (req, res) => {
    const input = registerInput.parse(req.body);
    // A school or a mobile network shares one address, so this must fit a whole group.
    await limit(`register:${req.ip}`, 200, 60);
    const [user] = await db.query(
      'INSERT INTO users (username, password, learn, ui) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING RETURNING id, username, learn, ui',
      [input.username, await hashPassword(input.password), input.learn, input.ui],
    );
    if (!user) throw new HttpError(409, 'USERNAME_TAKEN');
    await count(`register:${req.ip}`);
    await startSession(db, req, res, user.id);
    res.status(201).json({ user: publicUser(user) });
  });

  /** Returns the id of the user with this name and password, or fails; guessing is limited. */
  async function checkLogin(req, input) {
    const byName = `login:${input.username.toLowerCase()}:${req.ip}`;
    await limit(byName, 8, 15);
    await limit(`login:${req.ip}`, 200, 15);
    const [user] = await db.query('SELECT id, password FROM users WHERE lower(username) = lower($1)', [input.username]);
    const ok = user ? await checkPassword(input.password, user.password) : await checkNothing(input.password);
    if (!ok) {
      await count(byName);
      await count(`login:${req.ip}`);
      throw new HttpError(401, 'WRONG_LOGIN');
    }
    await db.query('DELETE FROM attempts WHERE key = $1', [byName]);
    return user.id;
  }

  app.post('/api/login', async (req, res) => {
    const input = loginInput.parse(req.body);
    const userId = await checkLogin(req, input);
    await startSession(db, req, res, userId);
    res.json({ user: await updateLanguages(userId, input) });
  });

  // Asks for the password even when signed in. Words, scores and sessions go with the user row.
  app.post('/api/delete-account', async (req, res) => {
    const userId = await checkLogin(req, loginInput.parse(req.body));
    const current = await sessionUser(db, req);
    await db.query('DELETE FROM users WHERE id = $1', [userId]);
    if (current?.id === userId) await endSession(db, req, res);
    res.json({ ok: true });
  });

  app.post('/api/logout', async (req, res) => {
    await endSession(db, req, res);
    res.json({ ok: true });
  });

  app.get('/api/me', async (req, res) => {
    const user = await sessionUser(db, req);
    if (user?.renew) await renewSession(db, req, res, user.id);
    res.json({ user: user && publicUser(user) });
  });

  app.patch('/api/me', auth, async (req, res) => {
    res.json({ user: await updateLanguages(req.user.id, profileInput.parse(req.body)) });
  });

  const WORD = 'id::text, lang, word, tr, own, box, due_at <= now() AS due';

  app.get('/api/words', auth, async (req, res) => {
    res.json({ words: await db.query(`SELECT ${WORD} FROM words WHERE user_id = $1 ORDER BY words.id DESC`, [req.user.id]) });
  });

  app.post('/api/words', auth, async (req, res) => {
    const w = wordInput.parse(req.body);
    delete w.tr[w.lang];
    if (!Object.values(w.tr).some(Boolean)) throw new HttpError(400, 'BAD_INPUT');
    const [{ n }] = await db.query('SELECT count(*)::int AS n FROM words WHERE user_id = $1', [req.user.id]);
    if (n >= MAX_WORDS) throw new HttpError(400, 'TOO_MANY_WORDS');
    const box = w.known ? KNOWN_BOX : 0;
    const [word] = await db.query(
      `INSERT INTO words (user_id, lang, word, tr, own, box, due_at)
       VALUES ($1, $2, $3, $4, $5, $6, now() + make_interval(days => $7))
       ON CONFLICT (user_id, lang, lower(word)) DO NOTHING RETURNING ${WORD}`,
      [req.user.id, w.lang, w.word, w.tr, w.own, box, INTERVALS[box]],
    );
    if (!word) throw new HttpError(409, 'WORD_EXISTS');
    res.status(201).json({ word });
  });

  app.delete('/api/words/:id', auth, async (req, res) => {
    const rows = await db.query('DELETE FROM words WHERE id = $1 AND user_id = $2 RETURNING id', [id.parse(req.params.id), req.user.id]);
    if (!rows.length) throw new HttpError(404, 'NOT_FOUND');
    res.json({ ok: true });
  });

  app.post('/api/words/:id/review', auth, async (req, res) => {
    const { known } = z.object({ known: z.boolean() }).parse(req.body);
    const [word] = await db.query(
      `UPDATE words SET box = v.box, due_at = now() + make_interval(days => ($4::int[])[v.box + 1])
       FROM (SELECT CASE WHEN $3 THEN least(box + 1, $5) ELSE 0 END AS box FROM words WHERE id = $1 AND user_id = $2) v
       WHERE id = $1 AND user_id = $2 RETURNING id::text, lang, word, tr, own, words.box, due_at <= now() AS due`,
      [id.parse(req.params.id), req.user.id, known, INTERVALS, INTERVALS.length - 1],
    );
    if (!word) throw new HttpError(404, 'NOT_FOUND');
    res.json({ word });
  });

  // The app falls back to another service on any failure here.
  app.post('/api/translate', auth, async (req, res) => {
    if (!translator) throw new HttpError(503, 'AI_OFF');
    const { text: source, from, to, auto } = translateInput.parse(req.body);
    const key = `ai:${req.user.id}`;
    await limit(key, MAX_AI, 24 * 60);
    await count(key);
    try {
      res.json(await translator(source, from, to, { auto }));
    } catch (err) {
      console.error('[ai]', err.message);
      throw new HttpError(502, 'AI_FAILED');
    }
  });

  const quizResults = (userId) => db.query('SELECT lang, level, best FROM quiz_results WHERE user_id = $1', [userId]);

  app.get('/api/quiz', auth, async (req, res) => {
    res.json({ results: await quizResults(req.user.id) });
  });

  // Keeps the best score for each language and level.
  app.post('/api/quiz', auth, async (req, res) => {
    const { lang: l, level, score } = quizInput.parse(req.body);
    await db.query(
      `INSERT INTO quiz_results (user_id, lang, level, best) VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, lang, level) DO UPDATE SET best = greatest(quiz_results.best, excluded.best)`,
      [req.user.id, l, level, score],
    );
    res.json({ results: await quizResults(req.user.id) });
  });

  // Words missed in the quiz, kept until the user says they are learned.
  const MISTAKE = 'id::text, lang, word, tr, pos, accent';

  app.get('/api/mistakes', auth, async (req, res) => {
    res.json({ mistakes: await db.query(`SELECT ${MISTAKE} FROM mistakes WHERE user_id = $1 ORDER BY mistakes.id DESC`, [req.user.id]) });
  });

  app.post('/api/mistakes', auth, async (req, res) => {
    const m = mistakeInput.parse(req.body);
    const [mistake] = await db.query(
      `INSERT INTO mistakes (user_id, lang, word, tr, pos, accent) VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (user_id, lang, lower(word)) DO UPDATE SET tr = excluded.tr RETURNING ${MISTAKE}`,
      [req.user.id, m.lang, m.word, m.tr, m.pos ?? null, m.accent ?? null],
    );
    await db.query('DELETE FROM mistakes WHERE id IN (SELECT id FROM mistakes WHERE user_id = $1 ORDER BY id DESC OFFSET $2)', [req.user.id, MAX_MISTAKES]);
    res.status(201).json({ mistake });
  });

  app.delete('/api/mistakes/:id', auth, async (req, res) => {
    const rows = await db.query('DELETE FROM mistakes WHERE id = $1 AND user_id = $2 RETURNING id', [id.parse(req.params.id), req.user.id]);
    if (!rows.length) throw new HttpError(404, 'NOT_FOUND');
    res.json({ ok: true });
  });

  app.use('/api', () => {
    throw new HttpError(404, 'NOT_FOUND');
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof z.ZodError || err.type === 'entity.parse.failed') return res.status(400).json({ code: 'BAD_INPUT' });
    if (err instanceof HttpError) return res.status(err.status).json({ code: err.code });
    console.error('[api]', err.message);
    res.status(500).json({ code: 'SERVER_ERROR' });
  });

  return app;
}
