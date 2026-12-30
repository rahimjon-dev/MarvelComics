import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookX, Check, ChevronRight, Languages, Lightbulb, Shuffle, SpellCheck, X } from 'lucide-react';
import { useApp } from '../app-context.jsx';
import { levelWords, shuffle, wordKey } from '../dict.js';
import { answerLang, makeQuiz } from '../quiz.js';
import { Friends } from '../Illustration.jsx';
import { Entry, LevelPicker, Speak } from '../ui.jsx';

const HINTS = 3;
const MODES = [
  { id: 'mix', key: 'modeMix', icon: Shuffle },
  { id: 'choice', key: 'modeChoice', icon: Languages },
  { id: 'letter', key: 'modeLetter', icon: SpellCheck },
];

export function QuizPage() {
  const { t, ui, user, level, saveScore, mistakes, addMistake, fail } = useApp();
  const [mode, setMode] = useState('mix');
  const [game, setGame] = useState(null); // { questions, i, picked, hidden, hints, wrong }
  const [busy, setBusy] = useState(false);

  const start = async () => {
    setBusy(true);
    try {
      const questions = makeQuiz(await levelWords(user.learn, level), { ui, mode });
      setGame({ questions, i: 0, picked: null, hidden: [], hints: HINTS, wrong: [] });
      window.scrollTo(0, 0);
    } catch {
      fail({ code: 'NETWORK' });
    }
    setBusy(false);
  };

  const q = game?.questions[game.i];

  const pick = (option) => {
    if (game.picked !== null) return;
    const missed = option !== q.answer;
    setGame((g) => ({ ...g, picked: option, wrong: missed ? [...g.wrong, q.entry] : g.wrong }));
    if (missed) addMistake(q.entry).catch(fail);
  };
  const next = () => {
    if (game.i + 1 === game.questions.length) {
      saveScore({ lang: user.learn, level, score: game.questions.length - game.wrong.length }).catch(fail);
    }
    setGame((g) => ({ ...g, i: g.i + 1, picked: null, hidden: [] }));
  };
  const hint = () =>
    setGame((g) => ({ ...g, hints: g.hints - 1, hidden: shuffle(q.options.filter((o) => o !== q.answer)).slice(0, 2) }));

  // On a computer: 1–4 choose an answer. Enter works on the focused "next" button.
  useEffect(() => {
    if (!q || game.picked !== null) return undefined;
    const onKey = (e) => {
      const option = q.options[Number(e.key) - 1];
      if (option && !game.hidden.includes(option) && !e.ctrlKey && !e.metaKey && !e.altKey) pick(option);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!game) {
    const missed = mistakes?.filter((m) => m.lang === user.learn).length || 0;
    const missedLink = (
      <Link to="/quiz/mistakes" className="row-link">
        <span className="row-icon"><BookX size={24} aria-hidden /></span>
        <span className="grow"><b>{t('missed')}</b><small>{missed ? t('missedCount', { n: missed }) : t('missedEmptyText')}</small></span>
        <ChevronRight size={22} aria-hidden />
      </Link>
    );
    return (
      <>
        <h1>{t('quiz')}: {t(`learning.${user.learn}`)}</h1>
        {missed > 0 && missedLink}
        <section className="panel">
          <h2>{t('chooseLevel')}</h2>
          <LevelPicker scores />
        </section>
        <section className="panel">
          <h2>{t('chooseGame')}</h2>
          <div className="modes" role="group" aria-label={t('chooseGame')}>
            {MODES.map(({ id, key, icon: Icon }) => (
              <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)}>
                <Icon size={22} aria-hidden /> {t(key)}
              </button>
            ))}
          </div>
          <button type="button" className="btn wide" disabled={busy} onClick={start}>{t('startQuiz')}</button>
        </section>
        {missed === 0 && missedLink}
      </>
    );
  }

  if (!q) return <Result game={game} onAgain={start} onBack={() => setGame(null)} />;

  const done = game.picked !== null;
  const right = game.picked === q.answer;
  return (
    <div className="quiz">
      <div className="deck-top">
        <span className="badge">{level.toUpperCase()}</span>
        <progress max={game.questions.length} value={game.i} aria-label={`${game.i + 1} / ${game.questions.length}`} />
        <span>{game.i + 1} / {game.questions.length}</span>
        <button type="button" className="link" onClick={() => setGame(null)}>{t('quit')}</button>
      </div>
      <section className="question" key={game.i}>
        <h1>{q.kind === 'choice' ? t('askChoice') : t('askLetter')}</h1>
        <p className="card-word" lang={q.entry.lang}>
          {q.kind === 'choice' ? q.entry.accent || q.entry.word : <>{q.before}<u className={done ? 'filled' : ''}>{done ? q.answer : '\u00a0'}</u>{q.after}</>}
        </p>
        {q.kind === 'choice' ? <Speak text={q.entry.word} lang={q.entry.lang} /> : <p className="clue">{q.entry.tr[answerLang(q.entry.lang, ui)].split('; ')[0]}</p>}
        <div className={q.kind === 'choice' ? 'options' : 'options letters'}>
          {q.options.map((o) => {
            const state = done && o === q.answer ? 'right' : done && o === game.picked ? 'wrong' : '';
            return (
              <button key={o} type="button" className={state} disabled={done || game.hidden.includes(o)} onClick={() => pick(o)}>
                {o}
                {state === 'right' && <Check size={20} aria-hidden />}
                {state === 'wrong' && <X size={20} aria-hidden />}
              </button>
            );
          })}
        </div>
        <p className={right ? 'verdict ok' : 'verdict'} role="status">{done && (right ? t('right') : t('wrong', { a: q.answer }))}</p>
      </section>
      {done ? (
        <button key="next" type="button" className="btn wide" autoFocus onClick={next}>{game.i + 1 === game.questions.length ? t('result') : t('next')}</button>
      ) : (
        <button key="hint" type="button" className="btn hint-btn" disabled={!game.hints || game.hidden.length > 0} onClick={hint}>
          <Lightbulb size={20} aria-hidden /> {t('hint')} <small>{t('hintsLeft', { n: game.hints })}</small>
        </button>
      )}
    </div>
  );
}

function Result({ game, onAgain, onBack }) {
  const { t, saved, addWord, fail } = useApp();
  const [busy, setBusy] = useState(false);
  const n = game.questions.length;
  const k = n - game.wrong.length;
  const unsaved = game.wrong.filter((e) => !saved.has(wordKey(e.lang, e.word)));

  const saveAll = async () => {
    setBusy(true);
    const failed = (await Promise.allSettled(unsaved.map((e) => addWord(e)))).find((r) => r.status === 'rejected');
    if (failed) fail(failed.reason);
    setBusy(false);
  };

  return (
    <div className="quiz">
      <section className="question result">
        {k >= 8 && <Friends />}
        <p className="score">{t('score', { k, n })}</p>
        <h1>{k >= 8 ? t('scoreGreat') : k >= 5 ? t('scoreGood') : t('scoreLow')}</h1>
        <div className="two">
          <button type="button" className="btn quiet" onClick={onBack}>{t('otherLevel')}</button>
          <button type="button" className="btn" onClick={onAgain}>{t('playAgain')}</button>
        </div>
      </section>
      {game.wrong.length > 0 && (
        <section className="mistakes">
          <div className="section-head">
            <h2>{t('mistakes')}</h2>
            {unsaved.length > 0 && <button type="button" className="link" disabled={busy} onClick={saveAll}>{t('saveMistakes')}</button>}
          </div>
          <p className="muted">{t('missedSaved')} <Link to="/quiz/mistakes">{t('open')}</Link></p>
          <ul className="entries">{game.wrong.map((e) => <Entry key={e.word} entry={e} />)}</ul>
        </section>
      )}
    </div>
  );
}
