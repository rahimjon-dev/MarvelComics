import { useEffect, useState } from 'react';
import { ArrowLeftRight, Copy, X } from 'lucide-react';
import { useApp } from '../app-context.jsx';
import { forLearning, search } from '../dict.js';
import { detect } from '../known.js';
import { answerLang } from '../quiz.js';
import { LANGS } from '../i18n.js';
import { MAX_TEXT, translateFrom } from '../translate.js';
import { Entry, Save, Speak } from '../ui.jsx';

/** Any of the three languages to any other; the one typed is found out unless it is chosen. */
export function TranslatePage() {
  const { t, ui, user, errorText, notify } = useApp();
  const mine = answerLang(user.learn, ui);
  const other = (l) => (l === user.learn ? mine : user.learn);
  const [text, setText] = useState('');
  const [chosen, setChosen] = useState('auto'); // the language typed
  const [found, setFound] = useState(null); // the language it seems to be
  const [target, setTarget] = useState(null); // null: follows the language typed
  const [words, setWords] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const from = chosen === 'auto' ? found : chosen;
  const targetFor = (source) => (target && target !== source ? target : other(source));
  const to = from ? targetFor(from) : target || mine;
  const q = text.trim();

  useEffect(() => {
    setResult(null);
    setError(null);
    setWords([]);
    if (!q) return undefined;
    let live = true;
    const timer = setTimeout(async () => {
      const source = chosen === 'auto' ? await Promise.resolve(detect(q, user.learn)).catch(() => user.learn) : chosen;
      if (!live) return;
      setFound(source);
      if (q.length > 40) return;
      const { results, exact } = await search(q, user.learn).catch(() => ({ results: [], exact: 0 }));
      const list = await Promise.all(results.slice(0, exact).filter((e) => e.lang === source).slice(0, 3).map((e) => forLearning(e, user.learn)));
      if (live) setWords(list.flat().slice(0, 4));
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [q, chosen, target, user.learn, mine]);

  const run = async (e) => {
    e.preventDefault();
    if (!q) return;
    setBusy(true);
    setError(null);
    try {
      const source = chosen === 'auto' ? await Promise.resolve(detect(q, user.learn)).catch(() => user.learn) : chosen;
      const done = await translateFrom(q, source, targetFor(source), undefined, true); // a language chosen earlier may not be the one typed now
      setResult({ q, ...done });
      setFound(done.from);
    } catch (err) {
      setError(err);
    }
    setBusy(false);
  };
  const choose = (l) => {
    setChosen(l);
    if (l === target) setTarget(null);
  };
  const chooseTarget = (l) => {
    setTarget(l);
    if (l === chosen) setChosen('auto');
  };
  const swap = () => {
    const [a, b] = answer ? [answer.from, answer.to] : [from || other(to), to];
    setChosen(b);
    setTarget(a);
    if (answer) setText(answer.text);
  };
  const clear = () => {
    setText('');
    setFound(null);
  };
  const copy = () => navigator.clipboard.writeText(result.text).then(() => notify(t('copied'))).catch(() => {});
  const answer = result?.q === q ? result : null;
  // Short enough to learn: the heart keeps it among the saved words.
  const short = answer && !q.includes('\n') && q.length <= 80 && answer.text.length <= 80;
  const phrase = short && [answer.from, answer.to].includes(user.learn) && (answer.from === user.learn ? { lang: answer.from, word: q, tr: { [answer.to]: answer.text } } : { lang: answer.to, word: answer.text, tr: { [answer.from]: q } });

  return (
    <>
      <h1>{t('translate')}</h1>
      <div className="direction">
        <select aria-label={t('fromLang')} value={chosen} onChange={(e) => choose(e.target.value)}>
          <option value="auto">{chosen === 'auto' && found ? t('autoFound', { l: t(`langs.${found}`) }) : t('auto')}</option>
          {LANGS.map((l) => <option key={l} value={l}>{t(`langs.${l}`)}</option>)}
        </select>
        <button type="button" className="icon-btn" aria-label={t('swap')} onClick={swap}><ArrowLeftRight size={24} aria-hidden /></button>
        <select aria-label={t('toLang')} value={to} onChange={(e) => chooseTarget(e.target.value)}>
          {LANGS.map((l) => <option key={l} value={l}>{t(`langs.${l}`)}</option>)}
        </select>
      </div>
      <form className="panel" onSubmit={run}>
        <div className="with-btn">
          <textarea
            rows={4}
            maxLength={MAX_TEXT}
            aria-label={t('translateLabel')}
            placeholder={t('translateHint')}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          {text && <button type="button" className="icon-btn" aria-label={t('clear')} onClick={clear}><X size={20} aria-hidden /></button>}
        </div>
        <button className="btn wide" disabled={busy || !q}>{busy ? t('loading') : t('translateDo')}</button>
        {error && <p className="error" role="alert">{errorText(error)}</p>}
      </form>
      <div role="status">
        {answer && (
          <section className="panel reveal">
            <p className="translated" lang={answer.to}>{answer.text}</p>
            {answer.by !== 'known' && <p className="hint">{t(answer.by === 'ai' ? 'byAi' : 'byOnline')}</p>}
            <div className="today-actions">
              <Speak text={answer.text} lang={answer.to} />
              <button type="button" className="icon-btn" aria-label={t('copy')} onClick={copy}><Copy size={20} aria-hidden /></button>
              {phrase && <Save entry={phrase} />}
            </div>
          </section>
        )}
      </div>
      {words.length > 0 && (
        <section>
          <h2>{t('inDictionary')}</h2>
          <ul className="entries">{words.map((e) => <Entry key={e.word} entry={e} />)}</ul>
        </section>
      )}
      <p className="hint">{t('onlineNote')}</p>
    </>
  );
}
