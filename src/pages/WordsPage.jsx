import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useApp } from '../app-context.jsx';
import { LANG_NAMES, LANGS } from '../i18n.js';
import { norm } from '../dict.js';
import { Entry, LangSelect } from '../ui.jsx';

export function AddWord({ word: initial = '', lang: initialLang }) {
  const { t, ui, user, addWord, notify, errorText } = useApp();
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState(initialLang || user.learn);
  const [to, setTo] = useState(ui);
  const [word, setWord] = useState(initial);
  const [tr, setTr] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const targets = LANGS.filter((l) => l !== lang);
  const target = targets.includes(to) ? to : targets[0];

  if (!open) {
    return (
      <button type="button" className="btn quiet wide" onClick={() => setOpen(true)}>
        <Plus size={18} aria-hidden /> {t('addWord')}
      </button>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    if (!word.trim() || !tr.trim()) return setError({ code: 'BAD_INPUT' });
    setBusy(true);
    setError(null);
    try {
      await addWord({ lang, word: word.trim(), tr: { [target]: tr.trim() } }, { own: true });
      notify(t('saved'));
      setWord('');
      setTr('');
      setOpen(false);
    } catch (err) {
      setError(err);
    }
    setBusy(false);
  };

  return (
    <form className="panel" onSubmit={submit}>
      <h2>{t('addWord')}</h2>
      <div className="two">
        <LangSelect label={t('wordLang')} value={lang} onChange={setLang} />
        <LangSelect label={t('trLang')} value={target} options={targets} onChange={setTo} />
      </div>
      <label className="field">
        <span>{t('word')}</span>
        <input value={word} maxLength={80} required autoCapitalize="none" onChange={(e) => setWord(e.target.value)} />
      </label>
      <label className="field">
        <span>{t('translation')}</span>
        <input value={tr} maxLength={300} required autoCapitalize="none" onChange={(e) => setTr(e.target.value)} />
      </label>
      {error && <p className="error" role="alert">{errorText(error)}</p>}
      <div className="two">
        <button type="button" className="btn quiet" onClick={() => setOpen(false)}>{t('cancel')}</button>
        <button className="btn" disabled={busy}>{t('add')}</button>
      </div>
    </form>
  );
}

export function WordsPage() {
  const { t, words } = useApp();
  const [lang, setLang] = useState('all');
  const [q, setQ] = useState('');
  const [shown, setShown] = useState(50);
  const query = norm(q);
  const list = (words || []).filter(
    (w) => (lang === 'all' || w.lang === lang) && (!query || norm([w.word, ...Object.values(w.tr)].join(' ')).includes(query)),
  );

  return (
    <>
      <h1>{t('favourites')}</h1>
      <AddWord />
      {!words && <p className="muted">{t('loading')}</p>}
      {words?.length === 0 && (
        <div className="panel empty">
          <h2>{t('myEmpty')}</h2>
          <p>{t('myEmptyText')}</p>
        </div>
      )}
      {words?.length > 0 && (
        <>
          <div className="filters" role="group">
            {['all', ...LANGS].map((l) => (
              <button key={l} type="button" aria-pressed={lang === l} aria-label={l === 'all' ? undefined : LANG_NAMES[l]} onClick={() => setLang(l)}>
                {l === 'all' ? t('allLangs') : l.toUpperCase()}
              </button>
            ))}
          </div>
          {words.length > 8 && (
            <input className="plain" type="search" aria-label={t('filter')} placeholder={t('filter')} value={q} onChange={(e) => setQ(e.target.value)} />
          )}
          <ul className="entries">
            {list.slice(0, shown).map((w) => (
              <Entry key={w.id} entry={w}>{w.own && <span className="pos">{t('own')}</span>}</Entry>
            ))}
          </ul>
          {list.length === 0 && <p className="muted">{t('noMatch')}</p>}
          {list.length > shown && (
            <button type="button" className="btn quiet wide" onClick={() => setShown(shown + 50)}>{t('showMore')}</button>
          )}
        </>
      )}
    </>
  );
}
