import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Languages } from 'lucide-react';
import { useApp } from '../app-context.jsx';
import { examples, exactEntry, wordKey } from '../dict.js';
import { translateOnline } from '../translate.js';
import { Save, Speak, Translations } from '../ui.jsx';

/** One word on a page of its own, laid over the page it was opened from. */
export function WordPage({ lang, word, given, direct, leaving }) {
  const { t, saved, fail } = useApp();
  const navigate = useNavigate();
  const box = useRef();
  const mine = saved.get(wordKey(lang, word));
  const [found, setFound] = useState(given || null);
  const entry = found || mine;

  useEffect(() => {
    if (given) return undefined;
    let live = true;
    exactEntry(lang, word).then((e) => live && setFound(e || false)).catch(() => live && fail({ code: 'NETWORK' }));
    return () => {
      live = false;
    };
  }, [given, lang, word, fail]);

  const back = () => (direct ? navigate('/', { replace: true }) : navigate(-1));
  useEffect(() => {
    const before = document.activeElement;
    box.current.focus({ preventScroll: true });
    document.documentElement.classList.add('covered');
    return () => {
      document.documentElement.classList.remove('covered');
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  return (
    <div
      className={leaving ? 'word-page leaving' : 'word-page'}
      role="dialog"
      aria-modal="true"
      aria-label={word}
      tabIndex={-1}
      ref={box}
      onKeyDown={(e) => e.key === 'Escape' && back()}
    >
      <div className="word-top">
        <button type="button" className="link" onClick={back}><ArrowLeft size={24} aria-hidden /> {t('back')}</button>
        {entry && <Save entry={entry} />}
      </div>
      {entry && (
        <div className="word-body">
          <section className="card word-card">
            <h1 className="card-word" lang={lang}>{entry.accent || entry.word}</h1>
            {entry.pos && t(`pos.${entry.pos}`) && <p className="pos">{t(`pos.${entry.pos}`)}</p>}
            <Speak text={entry.word} lang={lang} big />
            <Translations tr={entry.tr} />
          </section>
          <Examples entry={entry} />
        </div>
      )}
      {found === null && !entry && <p className="muted word-body">{t('loading')}</p>}
      {found === false && !entry && <h2 className="word-body">{t('nothing', { q: word })}</h2>}
    </div>
  );
}

function Examples({ entry }) {
  const { t, user } = useApp();
  const [list, setList] = useState(null);
  const learn = user.learn;
  useEffect(() => {
    let live = true;
    examples(entry, learn).then((l) => live && setList(l)).catch(() => live && setList([]));
    return () => {
      live = false;
    };
  }, [entry, learn]);

  if (!list) return null;
  return (
    <section className="examples">
      <h2>{t('examples')}</h2>
      {list.length === 0 && <p className="muted">{t('noExamples')}</p>}
      <ul>{list.map((e) => <Example key={e.text} example={e} />)}</ul>
    </section>
  );
}

function Example({ example }) {
  const { t, ui, fail } = useApp();
  const { lang, text, bold, tr } = example;
  // The sentence is in the language being learned; under it, the user's own language.
  const [to] = [ui, 'uz', 'ru', 'en'].filter((l) => l !== lang);
  const [online, setOnline] = useState(null);
  const [busy, setBusy] = useState(false);
  const under = tr[to] || online?.[to];
  const other = !under && Object.keys(tr).find((l) => tr[l]);

  const translate = async () => {
    setBusy(true);
    try {
      const done = await translateOnline(text, lang, undefined, [to]);
      if (!done[to]) throw Object.assign(new Error(), { code: 'TRANSLATE_FAILED' });
      setOnline(done);
    } catch (err) {
      fail(err);
    }
    setBusy(false);
  };

  return (
    <li>
      <div>
        <p className="ex-text" lang={lang}>
          {text.split(/([^\p{L}‘’'-]+)/u).map((part, i) => (bold.has(part) ? <b key={i}>{part}</b> : part))}
        </p>
        {under && <p className="ex-tr" lang={to}>{under}</p>}
        {other && <p className="ex-tr" lang={other}>{tr[other]}</p>}
        {!under && (
          <button type="button" className="link" disabled={busy} onClick={translate}>
            <Languages size={18} aria-hidden /> {busy ? t('loading') : t('translateTo', { l: t(`langs.${to}`) })}
          </button>
        )}
      </div>
      <Speak text={text} lang={lang} />
    </li>
  );
}
