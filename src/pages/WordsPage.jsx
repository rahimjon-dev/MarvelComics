import { useState } from 'react';
import { useApp } from '../app-context.jsx';
import { LANG_NAMES, LANGS } from '../i18n.js';
import { norm } from '../dict.js';
import { AddWord } from '../add-word.jsx';
import { Entry } from '../ui.jsx';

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
