import { useEffect, useState } from 'react';
import { Check, Globe, Plus } from 'lucide-react';
import { useApp } from './app-context.jsx';
import { LANGS } from './i18n.js';
import { forLearning, guessLanguages, search, wordKey } from './dict.js';
import { translateOnline } from './translate.js';
import { Entry, LangSelect } from './ui.jsx';

/** A found word with an "add" button in place of the heart. */
function Found({ entry }) {
  const { t, words, saved, addWord, notify, fail } = useApp();
  const mine = saved.has(wordKey(entry.lang, entry.word));
  const add = async () => {
    try {
      await addWord(entry);
      notify(t('saved'));
    } catch (err) {
      if (err.code !== 'WORD_EXISTS') fail(err);
    }
  };
  return (
    <Entry
      entry={entry}
      heart={false}
      action={
        <button type="button" className={mine ? 'btn quiet wide' : 'btn wide'} disabled={mine || !words} onClick={add}>
          {mine ? <Check size={18} aria-hidden /> : <Plus size={18} aria-hidden />} {t(mine ? 'added' : 'add')}
        </button>
      }
    />
  );
}

/** The user writes a word in any of the languages; the translations are found for them. */
export function AddWord() {
  const { t, user, fail } = useApp();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [found, setFound] = useState(null); // { q, entries, exact }
  const learn = user.learn;

  useEffect(() => {
    if (!q.trim()) {
      setFound(null);
      return undefined;
    }
    let live = true;
    const timer = setTimeout(async () => {
      try {
        const { results, exact, similar } = await search(q, learn, 4);
        const list = exact ? results.slice(0, exact) : results.length ? results.slice(0, 4) : similar.slice(0, 3);
        const entries = (await Promise.all(list.map((e) => forLearning(e, learn)))).flat();
        const unique = [...new Map(entries.map((e) => [wordKey(e.lang, e.word), e])).values()];
        if (live) setFound({ q: q.trim(), entries: unique, exact: exact > 0 });
      } catch {
        if (live) fail({ code: 'NETWORK' });
      }
    }, 200);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [q, learn, fail]);

  if (!open) {
    return (
      <button type="button" className="btn quiet wide" onClick={() => setOpen(true)}>
        <Plus size={18} aria-hidden /> {t('addWord')}
      </button>
    );
  }

  return (
    <section className="panel reveal">
      <h2>{t('addWord')}</h2>
      <label className="field">
        <span>{t('anyWord')}</span>
        <input
          value={q}
          maxLength={80}
          autoFocus
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder={{ en: 'apple', ru: 'яблоко', uz: 'olma' }[learn]}
          onChange={(e) => setQ(e.target.value)}
        />
      </label>
      {!q.trim() && <p className="hint">{t('anyWordHint')}</p>}
      {q.trim() && found && (
        <>
          {!found.exact && <Online key={found.q} q={found.q} />}
          {found.entries.length > 0 && (
            <>
              {!found.exact && <p className="muted">{t('similar')}</p>}
              <ul className="entries">{found.entries.map((e) => <Found key={wordKey(e.lang, e.word)} entry={e} />)}</ul>
            </>
          )}
        </>
      )}
      <button type="button" className="btn quiet wide" onClick={() => { setOpen(false); setQ(''); }}>{t('close')}</button>
    </section>
  );
}

/** For a word the dictionary does not have. */
export function Online({ q }) {
  const { t, user, errorText } = useApp();
  const guess = guessLanguages(q, user.learn);
  const [from, setFrom] = useState(guess[0]);
  const [entries, setEntries] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    setError(null);
    setEntries(null);
    try {
      const word = q.slice(0, 80);
      const tr = await translateOnline(q, from);
      setEntries(Object.keys(tr).length ? await forLearning({ lang: from, word, tr }, user.learn) : []);
    } catch (err) {
      setError(err);
    }
    setBusy(false);
  };

  return (
    <div className="online">
      <h3>{t('nothing', { q })}</h3>
      {guess.length > 1 && (
        <LangSelect label={t('onlineFrom')} value={from} options={guess} onChange={(l) => { setFrom(l); setEntries(null); setError(null); }} />
      )}
      <button type="button" className="btn wide" disabled={busy} onClick={run}>
        <Globe size={18} aria-hidden /> {busy ? t('loading') : t('online')}
      </button>
      <p className="hint">{t('onlineNote')}</p>
      {error && <p className="error" role="alert">{errorText(error)}</p>}
      {entries?.length > 0 && <ul className="entries">{entries.map((e) => <Found key={wordKey(e.lang, e.word)} entry={e} />)}</ul>}
      {entries?.length === 0 && <p>{t('onlineEmpty')}</p>}
      {(error || entries?.length === 0) && <ByHand key={from} word={q.slice(0, 80)} lang={from} />}
    </div>
  );
}

/** Only when no translation is found anywhere: the user writes it. */
function ByHand({ word, lang }) {
  const { t, ui, saved, addWord, notify, errorText } = useApp();
  const targets = LANGS.filter((l) => l !== lang);
  const [to, setTo] = useState(targets.includes(ui) ? ui : targets[0]);
  const [tr, setTr] = useState('');
  const [error, setError] = useState(null);

  if (saved.has(wordKey(lang, word))) return null;

  const submit = async (e) => {
    e.preventDefault();
    if (!tr.trim()) return setError({ code: 'BAD_INPUT' });
    try {
      await addWord({ lang, word, tr: { [to]: tr.trim() } }, { own: true });
      notify(t('saved'));
    } catch (err) {
      setError(err);
    }
  };

  return (
    <form className="online" onSubmit={submit}>
      <LangSelect label={t('trLang')} value={to} options={targets} onChange={setTo} />
      <label className="field">
        <span>{t('translation')}</span>
        <input value={tr} maxLength={300} required autoCapitalize="none" onChange={(e) => setTr(e.target.value)} />
      </label>
      {error && <p className="error" role="alert">{errorText(error)}</p>}
      <button className="btn wide"><Plus size={18} aria-hidden /> {t('add')}</button>
    </form>
  );
}
