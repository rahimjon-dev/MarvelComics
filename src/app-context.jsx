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

export function AppProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined: not known yet
  const [ui, setUiState] = useState(firstUi);
  const [words, setWords] = useState(null);
  const [level, setLevelState] = useState(firstLevel);
  const [results, setResults] = useState([]); // best quiz scores
  const [failed, setFailed] = useState(false);
  const [toast, setToast] = useState(null);
  const [, setVoices] = useState(0);
  const timer = useRef();
  const t = useMemo(() => makeT(ui), [ui]);

  const request = useCallback(async (method, path, body) => {
    let res, data;
    try {
      const signal = method === 'GET' ? AbortSignal.timeout?.(15000) : undefined;
      res = await fetch(`/api${path}`, { method, signal, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
      data = await res.json();
    } catch {
      throw Object.assign(new Error(), { code: res ? 'OTHER' : 'NETWORK' });
    }
    if (!res.ok) {
      if (data.code === 'LOGIN_REQUIRED') setUser(null);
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
    try {
      const { user: me } = await request('GET', '/me');
      if (me) enter(me);
      else setUser(null);
    } catch (err) {
      // No connection, or the server is down: go on with what this device has.
      const last = readSaved();
      if (last) enter(last.user);
      else setFailed(true);
    }
  }, [request, enter]);

  useEffect(() => void start(), [start]);
  useEffect(() => onVoices(() => setVoices((n) => n + 1)), []);
  useEffect(() => {
    document.documentElement.lang = ui;
  }, [ui]);

  const username = user?.username;
  const loadWords = useCallback(async () => {
    try {
      setWords((await request('GET', '/words')).words);
    } catch (err) {
      const last = err.code !== 'LOGIN_REQUIRED' && readSaved();
      if (last?.words) {
        setWords(last.words);
        setResults(last.results);
        notify(t(err.code === 'NETWORK' ? 'offline' : 'serverDown'));
      } else fail(err);
    }
    // `fail` changes with the interface language; that must not reload the words.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request]);
  useEffect(() => {
    setWords(null);
    setResults([]);
    if (!username) return;
    loadWords();
    request('GET', '/quiz').then((r) => setResults(r.results)).catch(() => {}); // only decoration
  }, [username, loadWords, request]);

  useEffect(() => {
    if (user === null) writeSaved(null); // signed out: leave nothing on the device
    else if (user && words) writeSaved({ user, words, results });
  }, [user, words, results]);

  const setLanguages = useCallback(
    async (patch) => {
      const before = user;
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

  const addWord = useCallback(
    async (entry, extra = {}) => {
      const { word } = await request('POST', '/words', { lang: entry.lang, word: entry.word, tr: entry.tr, ...extra });
      setWords((list) => [word, ...(list || [])]);
      return word;
    },
    [request],
  );
  const removeWord = useCallback(
    async (id) => {
      await request('DELETE', `/words/${id}`);
      setWords((list) => list.filter((w) => w.id !== id));
    },
    [request],
  );
  const reviewWord = useCallback(
    async (id, known) => {
      const { word } = await request('POST', `/words/${id}/review`, { known });
      setWords((list) => list.map((w) => (w.id === id ? word : w)));
    },
    [request],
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
    level, setLevel, results, saveScore, user, ui, t, words, saved, failed, start, request, enter, setUi, setLanguages, addWord, removeWord, reviewWord, logout, deleteAccount, notify, fail, errorText,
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
