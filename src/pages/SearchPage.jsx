import { memo, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Copy, Gamepad2, Globe, GraduationCap, Heart, Layers, Search, Share2, X } from 'lucide-react';
import { useApp } from '../app-context.jsx';
import { LANG_NAMES, LANGS } from '../i18n.js';
import { InstallCard } from '../install.jsx';
import { search, searchLanguages, wordOfDay } from '../dict.js';
import { translateOnline } from '../translate.js';
import { AddWord } from './WordsPage.jsx';
import { Entry, LangSelect, Save, Speak, Translations } from '../ui.jsx';

const STEP = 15;
const inAddress = () => new URLSearchParams(window.location.search).get('q') || '';

export function SearchPage() {
  const { t, user, words, fail, setLanguages } = useApp();
  // The box keeps its own text and only copies it to the address. Reading it back
  // from the router, which is late on slow phones, would lose letters.
  const { key } = useLocation();
  const [q, setQ] = useState(inAddress);
  const visit = useRef(key);
  const [found, setFound] = useState(null);

  useEffect(() => {
    if (visit.current === key) return;
    visit.current = key; // a link or the back button
    setQ(inAddress());
  }, [key]);

  useEffect(() => {
    let live = true;
    const write = () => {
      if (inAddress() !== q) window.history.replaceState(window.history.state, '', q ? `/?${new URLSearchParams({ q })}` : '/');
    };
    if (!q.trim()) {
      setFound(null);
      write();
      return undefined;
    }
    const timer = setTimeout(() => {
      write();
      search(q, user.learn)
        .then((r) => live && setFound({ ...r, q: q.trim() }))
        .catch(() => live && fail({ code: 'NETWORK' }));
    }, 120);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [q, user.learn, fail]);

  const due = words?.filter((w) => w.due && w.lang === user.learn).length || 0;

  return (
    <>
      <h1 className="sr">{t('tabSearch')}</h1>
      <div className="search-area">
      <div className="search">
        <Search size={22} aria-hidden />
        <input
          type="search"
          enterKeyHint="search"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={200}
          aria-label={t('searchLabel')}
          placeholder={t('searchPlaceholder')}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {q && (
          <button type="button" className="icon-btn" aria-label={t('clear')} onClick={() => setQ('')}>
            <X size={20} aria-hidden />
          </button>
        )}
      </div>
      <div className="radios" role="radiogroup" aria-label={t('learnQuestion')}>
        {LANGS.map((l) => (
          <label key={l}>
            <input type="radio" name="learn" checked={user.learn === l} onChange={() => setLanguages({ learn: l })} />
            {LANG_NAMES[l]}
          </label>
        ))}
      </div>
      </div>

      {!q.trim() && (
        <>
          <InstallCard closable />
          <WordOfDay key={user.learn} />
          <nav className="tiles" aria-label={t('home')}>
            <Tile to="/quiz" icon={Gamepad2} title={t('quiz')} text={t('tileQuiz')} />
            <Tile to="/learn" icon={Layers} title={t('tabLearn')} text={due ? t('reviewCount', { n: due }) : t('tileLearn')} />
            <Tile to="/levels" icon={GraduationCap} title={t('levels')} text={t('tileLevels')} />
            <Tile to="/words" icon={Heart} title={t('favourites')} text={t('tileWords')} />
          </nav>
        </>
      )}

      {q.trim() && found && <Results key={found.q} found={found} />}
    </>
  );
}

// Kept apart from the search box, so typing does not redraw the list.
const Results = memo(function Results({ found }) {
  const { t } = useApp();
  const [shown, setShown] = useState(STEP);
  return (
    <section>
      {found.results.length > 0 ? (
        <ul className="entries">
          {found.results.slice(0, shown).map((e, i) => <Entry key={`${e.lang}${e.word}${i}`} entry={e} />)}
        </ul>
      ) : (
        <h2>{t('nothing', { q: found.q })}</h2>
      )}
      {found.results.length > shown && (
        <button type="button" className="btn quiet wide" onClick={() => setShown(shown + STEP)}>{t('showMore')}</button>
      )}
      {found.results.length === 0 && found.similar.length > 0 && (
        <>
          <p className="muted">{t('similar')}</p>
          <ul className="entries">{found.similar.map((e) => <Entry key={e.lang + e.word} entry={e} />)}</ul>
        </>
      )}
      {!found.exact && <Online q={found.q} />}
    </section>
  );
});

function Tile({ to, icon: Icon, title, text }) {
  return (
    <Link to={to} className="tile">
      <span><Icon size={26} aria-hidden /></span>
      <b>{title}</b>
      <small>{text}</small>
    </Link>
  );
}

function WordOfDay() {
  const { t, user, notify } = useApp();
  const [entry, setEntry] = useState(null);
  useEffect(() => {
    let live = true;
    wordOfDay(user.learn).then((e) => live && setEntry(e)).catch(() => {});
    return () => {
      live = false;
    };
  }, [user.learn]);

  if (!entry) return <section className="today" aria-busy="true" />;

  const text = `${entry.word} — ${Object.values(entry.tr).join(' — ')}`;
  const copy = () => navigator.clipboard.writeText(text).then(() => notify(t('copied'))).catch(() => {});
  const share = () => navigator.share({ text: `${text}\n${window.location.origin}` }).catch(() => {}); // closing the dialog is not an error

  return (
    <section className="today">
      <h2 className="ribbon">{t('wordOfDay')}</h2>
      <p className="today-word" lang={entry.lang}>
        {entry.accent || entry.word} <Speak text={entry.word} lang={entry.lang} />
      </p>
      <p className="pos">{t(`pos.${entry.pos}`)}</p>
      <Translations tr={entry.tr} />
      <div className="today-actions">
        <button type="button" className="icon-btn" aria-label={t('copy')} onClick={copy}><Copy size={20} aria-hidden /></button>
        {navigator.share && <button type="button" className="icon-btn" aria-label={t('share')} onClick={share}><Share2 size={20} aria-hidden /></button>}
        <Save entry={entry} />
      </div>
    </section>
  );
}

function Online({ q }) {
  const { t, user, errorText } = useApp();
  const [from, setFrom] = useState(searchLanguages(q, user.learn)[0]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const tr = await translateOnline(q, from);
      setResult({ lang: from, word: q.slice(0, 80), tr });
    } catch (err) {
      setError(err);
    }
    setBusy(false);
  };

  return (
    <div className="panel">
      {!/[а-яё]/i.test(q) && (
        <LangSelect label={t('onlineFrom')} value={from} options={LANGS.filter((l) => l !== 'ru')} onChange={(l) => { setFrom(l); setResult(null); }} />
      )}
      <button type="button" className="btn wide" disabled={busy} onClick={run}>
        <Globe size={18} aria-hidden /> {busy ? t('loading') : t('online')}
      </button>
      <p className="hint">{t('onlineNote')}</p>
      {error && <p className="error" role="alert">{errorText(error)}</p>}
      {result && Object.keys(result.tr).length > 0 && <ul className="entries"><Entry entry={result} /></ul>}
      {result && Object.keys(result.tr).length === 0 && <p>{t('onlineEmpty')}</p>}
      <AddWord word={q.slice(0, 80)} lang={from} />
    </div>
  );
}
