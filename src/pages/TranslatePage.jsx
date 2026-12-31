import { useEffect, useState } from 'react';
import { ArrowLeftRight, Copy, X } from 'lucide-react';
import { useApp } from '../app-context.jsx';
import { forLearning, search } from '../dict.js';
import { languageOf } from '../known.js';
import { answerLang } from '../quiz.js';
import { MAX_TEXT, translateFrom } from '../translate.js';
import { Entry, Save, Speak } from '../ui.jsx';

/** Between the language being learned and the user's own one; the direction follows what is typed. */
export function TranslatePage() {
  const { t, ui, user, errorText, notify } = useApp();
  const mine = answerLang(user.learn, ui);
  const pair = [user.learn, mine];
  const [text, setText] = useState('');
  const [from, setFrom] = useState(user.learn);
  const [chosen, setChosen] = useState(false); // the direction was set by hand
  const [words, setWords] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const to = pair.find((l) => l !== from);
  const q = text.trim();

  useEffect(() => {
    setResult(null);
    setError(null);
    setWords([]);
    if (!q) return undefined;
    let live = true;
    const timer = setTimeout(async () => {
      const source = chosen ? from : await languageOf(q, [user.learn, mine]).catch(() => from);
      if (!live) return;
      setFrom(source);
      // One word is in the dictionary: no need to go online.
      if (q.length > 40) return;
      const { results, exact } = await search(q, user.learn).catch(() => ({ results: [], exact: 0 }));
      const list = await Promise.all(results.slice(0, exact).filter((e) => e.lang === source).slice(0, 3).map((e) => forLearning(e, user.learn)));
      if (live) setWords(list.flat().slice(0, 4));
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [q, chosen, from, user.learn, mine]);

  const run = async (e) => {
    e.preventDefault();
    if (!q) return;
    setBusy(true);
    setError(null);
    try {
      const source = chosen ? from : await languageOf(q, pair).catch(() => from);
      const target = pair.find((l) => l !== source);
      const done = await translateFrom(q, source, target);
      setFrom(source);
      setResult({ q, from: source, to: target, ...done });
    } catch (err) {
      setError(err);
    }
    setBusy(false);
  };
  const swap = () => {
    setChosen(true);
    setFrom(to);
    if (result) setText(result.text);
  };
  const clear = () => {
    setText('');
    setChosen(false);
    setFrom(user.learn);
  };
  const copy = () => navigator.clipboard.writeText(result.text).then(() => notify(t('copied'))).catch(() => {});
  const answer = result?.q === q ? result : null;
  // Short enough to learn: the heart keeps it among the saved words.
  const short = answer && !q.includes('\n') && q.length <= 80 && answer.text.length <= 80;
  const phrase = short && (answer.from === user.learn ? { lang: answer.from, word: q, tr: { [answer.to]: answer.text } } : { lang: answer.to, word: answer.text, tr: { [answer.from]: q } });

  return (
    <>
      <h1>{t('translate')}</h1>
      <div className="direction">
        <b>{t(`langs.${from}`)}</b>
        <button type="button" className="icon-btn" aria-label={t('swap')} onClick={swap}><ArrowLeftRight size={24} aria-hidden /></button>
        <b>{t(`langs.${to}`)}</b>
      </div>
      <form className="panel" onSubmit={run}>
        <div className="with-btn">
          <textarea
            rows={4}
            maxLength={MAX_TEXT}
            aria-label={t('translateLabel')}
            placeholder={t('translateHint', { a: t(`langs.${user.learn}`), b: t(`langs.${mine}`) })}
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
