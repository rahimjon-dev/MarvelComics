import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { LANGS, makeT } from './i18n.js';
import { LEVELS, wordKey } from './dict.js';
import { onVoices } from './speech.js';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

function firstLevel() {
  try {
    const saved = localStorage.getItem('level');
    if (LEVELS.includes(saved)) return saved;
  } catch { /* storage is blocked */ }
  return 'a1';
}

function firstUi() {
  try {
    const saved = localStorage.getItem('ui');
    if (LANGS.includes(saved)) return saved;
  } catch { /* storage is blocked */ }
  const nav = navigator.language?.slice(0, 2);
  return nav === 'ru' ? 'ru' : nav === 'en' ? 'en' : 'uz';
}

// The last known account data, so the installed app opens without a connection.
function readSaved() {
  try {
    return JSON.parse(localStorage.getItem('saved')) || null;
  } catch {
    return null;
  }
}

function writeSaved(value) {
  try {
    if (value) localStorage.setItem('saved', JSON.stringify(value));
    else localStorage.removeItem('saved');
  } catch { /* storage is blocked or full */ }
}

const KNOWN_BOX = 5; // as in server/app.js
let newWords = 0;
const isNew = (id) => id.startsWith('new-'); // not numbered by the server yet
const plain = ({ lang, word, tr, pos, accent }) => ({ lang, word, tr, pos: pos || null, accent: accent || null });
const sameWord = (a, b) => wordKey(a.lang, a.word) === wordKey(b.lang, b.word);

export function AppProvider({ children }) {
  const [user, setUser] = useState(() => readSaved()?.user); // undefined: not known yet
  const [ui, setUiState] = useState(firstUi);
  const [words, setWords] = useState(null);
  const [level, setLevelState] = useState(firstLevel);
  const [mistakes, setMistakes] = useState(null); // words missed in the quiz
  const [results, setResults] = useState([]); // best quiz scores
  const [failed, setFailed] = useState(false);
  const [toast, setToast] = useState(null);
  const [, setVoices] = useState(0);
  const timer = useRef();
  const languageChanges = useRef(0);
  const pending = useRef(new Map()); // changes to the words the server has not confirmed yet
  const wordChanges = useRef(0);
  const t = useMemo(() => makeT(ui), [ui]);
  const account = useRef();
  account.current = user?.username;
  const startAgain = useRef();

  const request = useCallback(async (method, path, body) => {
    let res, data;
    const headers = { 'Content-Type': 'application/json' };
    // The server refuses if another account has signed in on this device meanwhile.
    if (account.current && !['/me', '/login', '/register', '/logout', '/delete-account'].includes(path)) headers['X-Account'] = account.current;
    try {
      const signal = method === 'GET' ? AbortSignal.timeout?.(15000) : undefined;
      res = await fetch(`/api${path}`, { method, signal, headers, body: body && JSON.stringify(body) });
      data = await res.json();
    } catch {
      throw Object.assign(new Error(), { code: res ? 'OTHER' : 'NETWORK' });
    }
    if (!res.ok) {
      if (data.code === 'LOGIN_REQUIRED') setUser(null);
      if (data.code === 'OTHER_ACCOUNT') startAgain.current();
      throw Object.assign(new Error(), { code: data.code });
    }
    return data;
  }, []);

  const errorText = useCallback(
    (err) => {
      const text = t(`errors.${err.code}`);
      return text.startsWith('errors.') ? t('errors.OTHER') : text;
    },
    [t],
  );
  const notify = useCallback((text, bad = false) => {
    clearTimeout(timer.current);
    setToast({ text, bad });
    timer.current = setTimeout(() => setToast(null), 3000);
  }, []);
  const fail = useCallback((err) => notify(errorText(err), true), [notify, errorText]);

  const setUi = useCallback((value) => {
    setUiState(value);
    try {
      localStorage.setItem('ui', value);
    } catch { /* storage is blocked */ }
  }, []);

  const setLevel = useCallback((value) => {
    setLevelState(value);
    try {
      localStorage.setItem('level', value);
    } catch { /* storage is blocked */ }
  }, []);

  const enter = useCallback(
    (next) => {
      setUser(next);
      setUi(next.ui);
    },
    [setUi],
  );

  const start = useCallback(async () => {
    setFailed(false);
    const before = languageChanges.current;
    try {
      const { user: me } = await request('GET', '/me');
      if (!me) setUser(null);
      else if (before === languageChanges.current) enter(me); // else the answer is older than the choice
    } catch (err) {
      // No connection, or the server is down: go on with what this device has.
      if (!readSaved()) setFailed(true);
    }
  }, [request, enter]);
  startAgain.current = start;

  useEffect(() => void start(), [start]);
  useEffect(() => onVoices(() => setVoices((n) => n + 1)), []);
  useEffect(() => {
    document.documentElement.lang = ui;
  }, [ui]);

  const username = user?.username;
  const readList = useCallback(
    async (path) => {
      // A list read while a word was being saved or removed may miss that change: read it again.
      let data, seen;
      do {
        await Promise.allSettled(pending.current.values());
        seen = wordChanges.current;
        data = await request('GET', path);
      } while (seen !== wordChanges.current);
      return data;
    },
    [request],
  );
  const loadWords = useCallback(async (live) => {
    try {
      const { words: list } = await readList('/words');
      if (live()) setWords(list);
    } catch (err) {
      if (['LOGIN_REQUIRED', 'OTHER_ACCOUNT'].includes(err.code) || !live()) return;
      if (readSaved()?.words) {
        notify(t(err.code === 'NETWORK' ? 'offline' : 'serverDown'));
      } else fail(err);
    }
    // `fail` changes with the interface language; that must not reload the words.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readList]);
  // Quizzes also work offline: what was missed then is sent the next time.
  const loadMistakes = useCallback(
    async (live, unsent) => {
      const left = [];
      for (const m of unsent) await request('POST', '/mistakes', plain(m)).catch(() => left.push(m));
      const { mistakes: list } = await readList('/mistakes');
      if (live()) setMistakes([...left.filter((m) => !list.some((x) => sameWord(x, m))), ...list]);
    },
    [request, readList],
  );
  useEffect(() => {
    const last = readSaved();
    const mine = username && last?.user.username === username;
    setWords((mine && last.words) || null);
    setResults((mine && last.results) || []);
    setMistakes((mine && last.mistakes) || null);
    if (!username) return undefined;
    let live = true; // false once another account is used
    loadWords(() => live);
    loadMistakes(() => live, ((mine && last.mistakes) || []).filter((m) => isNew(m.id))).catch(() => live && setMistakes((list) => list || []));
    request('GET', '/quiz').then((r) => live && setResults(r.results)).catch(() => {}); // only decoration
    return () => {
      live = false;
    };
  }, [username, loadWords, loadMistakes, request]);

  useEffect(() => {
    if (user === null) writeSaved(null); // signed out: leave nothing on the device
    if (!user || !words) return undefined;
    // Not on every tap: the list can be long.
    const save = () => writeSaved({ user, words: words.filter((w) => !isNew(w.id)), results, mistakes });
    const wait = setTimeout(save, 400);
    window.addEventListener('pagehide', save);
    return () => {
      clearTimeout(wait);
      window.removeEventListener('pagehide', save);
    };
  }, [user, words, results, mistakes]);

  const setLanguages = useCallback(
    async (patch) => {
      const before = user;
      languageChanges.current++;
      if (patch.ui) setUi(patch.ui);
      if (!before) return;
      setUser({ ...before, ...patch });
      try {
        setUser((await request('PATCH', '/me', patch)).user);
      } catch (err) {
        setUser((now) => now && before);
        if (patch.ui) setUi(before.ui);
        fail(err);
      }
    },
    [user, request, setUi, fail],
  );

  const saved = useMemo(() => new Map((words || []).map((w) => [wordKey(w.lang, w.word), w])), [words]);

  // Words change on the screen at once. If the server refuses, the change is taken
  // back and the returned promise fails. Changes to one word are sent in order:
  // `run` gets the server's number of the word when the change before it made one.
  const send = useCallback((word, run, kind = 'word') => {
    const key = `${kind}:${wordKey(word.lang, word.word)}`;
    const before = pending.current.get(key);
    wordChanges.current++;
    const job = (async () => run(before && (await before.catch(() => null))))();
    pending.current.set(key, job);
    const end = () => wordChanges.current++;
    job.then(end, end);
    return job;
  }, []);
  // An answer that comes after another account signed in must not change its lists.
  const mine = useCallback((set) => {
    const owner = account.current;
    return (change) => account.current === owner && set(change);
  }, []);
  const addWord = useCallback(
    async (entry, { known = false, own = false } = {}) => {
      const temp = { id: `new-${++newWords}`, lang: entry.lang, word: entry.word, tr: entry.tr, own, box: known ? KNOWN_BOX : 0, due: !known };
      const change = mine(setWords);
      change((list) => [temp, ...(list || [])]);
      try {
        await send(temp, async () => {
          const { word } = await request('POST', '/words', { lang: entry.lang, word: entry.word, tr: entry.tr, own, known });
          change((list) => list && list.map((w) => (w.id === temp.id ? word : w)));
          return word.id;
        });
      } catch (err) {
        change((list) => list && list.filter((w) => w.id !== temp.id));
        throw err;
      }
    },
    [request, send, mine],
  );
  const removeWord = useCallback(
    async (word) => {
      const change = mine(setWords);
      change((list) => list && list.filter((w) => !sameWord(w, word)));
      try {
        await send(word, async (newId) => {
          const id = isNew(word.id) ? newId : word.id;
          if (id) await request('DELETE', `/words/${id}`);
        });
      } catch (err) {
        if (err.code === 'NOT_FOUND') return; // already gone
        change((list) => (list && !list.some((w) => sameWord(w, word)) ? [word, ...list] : list));
        throw err;
      }
    },
    [request, send, mine],
  );
  const addMistake = useCallback(
    async (entry) => {
      const temp = { ...plain(entry), id: `new-${++newWords}` };
      const change = mine(setMistakes);
      change((list) => [temp, ...(list || []).filter((m) => !sameWord(m, temp))]);
      try {
        await send(temp, async () => {
          const { mistake } = await request('POST', '/mistakes', plain(entry));
          change((list) => list && list.map((m) => (m.id === temp.id ? mistake : m)));
          return mistake.id;
        }, 'mistake');
      } catch (err) {
        if (err.code !== 'NETWORK' && err.code !== 'SERVER_ERROR' && err.code !== 'OTHER') throw err;
        // Kept on the device and sent later, see loadMistakes.
      }
    },
    [request, send, mine],
  );
  const removeMistake = useCallback(
    async (mistake) => {
      const change = mine(setMistakes);
      change((list) => list && list.filter((m) => !sameWord(m, mistake)));
      try {
        await send(mistake, async (newId) => {
          const id = isNew(mistake.id) ? newId : mistake.id;
          if (id) await request('DELETE', `/mistakes/${id}`);
        }, 'mistake');
      } catch (err) {
        if (err.code === 'NOT_FOUND') return; // already gone
        change((list) => (list && !list.some((m) => sameWord(m, mistake)) ? [mistake, ...list] : list));
        throw err;
      }
    },
    [request, send, mine],
  );
  const reviewWord = useCallback(
    async (word, known) => {
      const put = (value) => setWords((list) => list && list.map((w) => (sameWord(w, word) ? { ...w, ...value } : w)));
      put({ box: known ? Math.min(word.box + 1, 6) : 0, due: !known });
      try {
        await send(word, async (newId) => {
          const id = isNew(word.id) ? newId : word.id;
          if (!id) throw Object.assign(new Error(), { code: 'NOT_FOUND' });
          const { word: now } = await request('POST', `/words/${id}/review`, { known });
          put({ box: now.box, due: now.due });
          return id;
        });
      } catch (err) {
        put({ box: word.box, due: word.due });
        throw err;
      }
    },
    [request, send],
  );
  const saveScore = useCallback(async (score) => setResults((await request('POST', '/quiz', score)).results), [request]);
  const deleteAccount = useCallback(
    async (input) => {
      await request('POST', '/delete-account', input);
      if (user?.username.toLowerCase() === input.username.trim().toLowerCase()) setUser(null);
    },
    [request, user],
  );
  const logout = useCallback(async () => {
    try {
      await request('POST', '/logout');
      setUser(null);
    } catch (err) {
      fail(err);
    }
  }, [request, fail]);

  const value = {
    level, setLevel, results, saveScore, user, ui, t, words, saved, failed, start, request, enter, setUi, setLanguages, addWord, removeWord, reviewWord, mistakes, addMistake, removeMistake, logout, deleteAccount, notify, fail, errorText,
  };
  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="toast-area" role="status">
        {toast && <p className={toast.bad ? 'toast bad' : 'toast'}>{toast.text}</p>}
      </div>
    </Ctx.Provider>
  );
}
