import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Gamepad2, Layers } from 'lucide-react';
import { useApp } from '../app-context.jsx';
import { levelWords } from '../dict.js';
import { Entry, LevelPicker } from '../ui.jsx';

const STEP = 30;

export function LevelsPage() {
  const { t, user, level, fail } = useApp();
  const [list, setList] = useState(null);
  const [shown, setShown] = useState(STEP);

  useEffect(() => {
    let live = true;
    setList(null);
    setShown(STEP);
    levelWords(user.learn, level).then((l) => live && setList(l)).catch(() => live && fail({ code: 'NETWORK' }));
    return () => {
      live = false;
    };
  }, [user.learn, level, fail]);

  return (
    <>
      <h1>{t('levels')}: {t(`learning.${user.learn}`)}</h1>
      <LevelPicker />
      <div className="two">
        <Link to="/quiz" className="btn"><Gamepad2 size={20} aria-hidden /> {t('quizLevel')}</Link>
        <Link to="/learn" className="btn quiet"><Layers size={20} aria-hidden /> {t('learnLevel')}</Link>
      </div>
      {!list && <p className="muted">{t('loading')}</p>}
      {list && (
        <section>
          <h2>{level.toUpperCase()} · {t('wordCount', { n: list.length })}</h2>
          <ul className="entries">{list.slice(0, shown).map((e) => <Entry key={e.word} entry={e} />)}</ul>
          {list.length > shown && <button type="button" className="btn quiet wide" onClick={() => setShown(shown + STEP)}>{t('showMore')}</button>}
        </section>
      )}
    </>
  );
}
