import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Globe, RefreshCw, Search, X } from 'lucide-react';
import { useApp } from '../app-context.jsx';
import { LANGS } from '../i18n.js';
import { search, searchLanguages, shuffle, topWords } from '../dict.js';
import { translateOnline } from '../translate.js';
import { AddWord } from './WordsPage.jsx';
import { Entry, LangSelect } from '../ui.jsx';

const STEP = 15;

export function SearchPage() {
  const { t, user, fail } = useApp();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const [found, setFound] = useState(null);
  const [shown, setShown] = useState(STEP);
  const [popular, setPopular] = useState(null);

  const setQ = (value) => setParams(value ? { q: value } : {}, { replace: true });

  useEffect(() => {
    let live = true;
    setShown(STEP);
    if (!q.trim()) {
      setFound(null);
      return undefined;
    }
    const timer = setTimeout(() => {
      search(q, user.learn)
        .then((r) => live && setFound({ ...r, q: q.trim() }))
        .catch(() => live && fail({ code: 'NETWORK' }));
    }, 120);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [q, user.learn, fail]);

  const pickPopular = () =>
    topWords(user.learn).then((list) => setPopular(shuffle(list.slice(0, 600)).slice(0, 8))).catch(() => fail({ code: 'NETWORK' }));
  useEffect(() => {
    pickPopular();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.learn]);

  return (
    <>
      <h1 className="sr">{t('tabSearch')}</h1>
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

      {!q.trim() && popular && (
        <section>
          <div className="section-head">
            <h2>{t('popular')}</h2>
            <button type="button" className="link" onClick={pickPopular}>
              <RefreshCw size={16} aria-hidden /> {t('refresh')}
            </button>
          </div>
          <ul className="entries">{popular.map((e) => <Entry key={e.word} entry={e} />)}</ul>
        </section>
      )}

      {q.trim() && found && (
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
          {!found.exact && <Online key={found.q} q={found.q} />}
        </section>
      )}
    </>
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
