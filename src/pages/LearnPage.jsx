import { useState } from 'react';
import { useApp } from '../app-context.jsx';
import { levelWords, shuffle, wordKey } from '../dict.js';
import { LevelPicker, Speak, Translations } from '../ui.jsx';

const NEW_COUNT = 10;
const REVIEW_COUNT = 20;

export function LearnPage() {
  const { t, user, level, words, saved, addWord, reviewWord, fail } = useApp();
  const [deck, setDeck] = useState(null); // { kind: 'review' | 'new', cards, i, open, yes }
  const [busy, setBusy] = useState(false);
  const due = (words || []).filter((w) => w.due && w.lang === user.learn);

  const startReview = () => setDeck({ kind: 'review', cards: shuffle(due).slice(0, REVIEW_COUNT), i: 0, open: false, yes: 0 });
  const startNew = async () => {
    try {
      const list = await levelWords(user.learn, level);
      const cards = list.filter((e) => !saved.has(wordKey(e.lang, e.word))).slice(0, NEW_COUNT);
      setDeck({ kind: 'new', cards, i: 0, open: false, yes: 0 });
    } catch {
      fail({ code: 'NETWORK' });
    }
  };

  const answer = async (yes) => {
    const card = deck.cards[deck.i];
    setBusy(true);
    try {
      if (deck.kind === 'review') await reviewWord(card.id, yes);
      else await addWord(card, { known: !yes }); // for new words, "yes" is "I'll learn it"
    } catch (err) {
      if (err.code !== 'WORD_EXISTS' && err.code !== 'NOT_FOUND') {
        fail(err);
        setBusy(false);
        return;
      }
    }
    setBusy(false);
    setDeck((d) => d && { ...d, i: d.i + 1, open: false, yes: d.yes + (yes ? 1 : 0) });
  };

  if (!deck) {
    return (
      <>
        <h1>{t('tabLearn')}: {t(`learning.${user.learn}`)}</h1>
        <section className="panel">
          <h2>{t('reviewTitle')}</h2>
          <p>{!words ? t('loading') : due.length ? t('reviewCount', { n: due.length }) : t('reviewNone')}</p>
          {due.length > 0 && <button type="button" className="btn wide" onClick={startReview}>{t('start')}</button>}
        </section>
        <section className="panel">
          <h2>{t('newTitle')}</h2>
          <p>{t('newText')}</p>
          <LevelPicker />
          <button type="button" className={due.length ? 'btn quiet wide' : 'btn wide'} disabled={!words} onClick={startNew}>{t('start')}</button>
        </section>
      </>
    );
  }

  const isNew = deck.kind === 'new';
  const card = deck.cards[deck.i];
  if (!card) {
    const n = deck.cards.length;
    return (
      <div className="finish">
        <h1>{t('done')}</h1>
        <p>{isNew ? (n ? t('doneNew', { n: deck.yes }) : t('newAll')) : t('doneReview', { n, k: deck.yes })}</p>
        <button type="button" className="btn wide" onClick={() => setDeck(null)}>{t('back')}</button>
        {isNew && n > 0 && <button type="button" className="btn quiet wide" onClick={startNew}>{t('again')}</button>}
      </div>
    );
  }

  return (
    <div className="deck">
      <div className="deck-top">
        <progress max={deck.cards.length} value={deck.i} aria-label={`${deck.i + 1} / ${deck.cards.length}`} />
        <span>{deck.i + 1} / {deck.cards.length}</span>
        <button type="button" className="link" onClick={() => setDeck(null)}>{t('quit')}</button>
      </div>
      <div className="card" key={deck.i}>
        <p className="card-word" lang={card.lang}>{card.accent || card.word}</p>
        <Speak text={card.word} lang={card.lang} />
        {deck.open && <Translations tr={card.tr} />}
      </div>
      {deck.open ? (
        <div className="two">
          <button type="button" className="btn quiet" disabled={busy} onClick={() => answer(false)}>{isNew ? t('know') : t('dontKnow')}</button>
          <button type="button" className="btn" disabled={busy} onClick={() => answer(true)}>{isNew ? t('learnIt') : t('know')}</button>
        </div>
      ) : (
        <button type="button" className="btn wide" onClick={() => setDeck({ ...deck, open: true })}>{t('flip')}</button>
      )}
    </div>
  );
}
