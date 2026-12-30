import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Gamepad2 } from 'lucide-react';
import { useApp } from '../app-context.jsx';
import { wordKey } from '../dict.js';
import { LEAVE_MS } from '../motion.js';
import { Entry } from '../ui.jsx';

const STEP = 30;

export function MistakesPage() {
  const { t, user, mistakes } = useApp();
  const [shown, setShown] = useState(STEP);
  const list = mistakes?.filter((m) => m.lang === user.learn);

  return (
    <>
      <h1>{t('missed')}: {t(`learning.${user.learn}`)}</h1>
      {!list && <p className="muted">{t('loading')}</p>}
      {list?.length === 0 && (
        <div className="panel empty">
          <h2>{t('missedEmpty')}</h2>
          <p>{t('missedEmptyText')}</p>
          <Link to="/quiz" className="btn wide"><Gamepad2 size={20} aria-hidden /> {t('startQuiz')}</Link>
        </div>
      )}
      {list?.length > 0 && (
        <>
          <p className="muted">{t('missedText')}</p>
          <ul className="entries">{list.slice(0, shown).map((m) => <Mistake key={wordKey(m.lang, m.word)} mistake={m} />)}</ul>
          {list.length > shown && <button type="button" className="btn quiet wide" onClick={() => setShown(shown + STEP)}>{t('showMore')}</button>}
        </>
      )}
    </>
  );
}

function Mistake({ mistake }) {
  const { t, removeMistake, fail } = useApp();
  const [leaving, setLeaving] = useState(false);
  const learned = () => {
    setLeaving(true);
    setTimeout(() => {
      removeMistake(mistake).catch((err) => {
        setLeaving(false);
        fail(err);
      });
    }, LEAVE_MS());
  };
  return (
    <Entry
      entry={mistake}
      className={leaving ? 'leaving' : ''}
      action={<button type="button" className="btn wide" disabled={leaving} onClick={learned}><Check size={18} aria-hidden /> {t('learned')}</button>}
    />
  );
}
