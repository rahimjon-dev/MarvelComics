import { Heart, Volume2 } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useApp } from './app-context.jsx';
import { LANG_NAMES, LANGS } from './i18n.js';
import { LEVELS, wordKey } from './dict.js';
import { canSpeak, speak } from './speech.js';

export function Logo() {
  return <span className="logo">Uchtil</span>;
}

/** Interface language: three short links. */
export function UiLanguage() {
  const { ui, setLanguages, t } = useApp();
  return (
    <div className="ui-lang" role="group" aria-label={t('uiLanguage')}>
      {['uz', 'ru', 'en'].map((l) => (
        <button key={l} type="button" lang={l} aria-pressed={ui === l} onClick={() => setLanguages({ ui: l })}>
          {LANG_NAMES[l]}
        </button>
      ))}
    </div>
  );
}

/** Learning language, switchable from every screen. */
export function LearnSwitch() {
  const { user, setLanguages, t } = useApp();
  return (
    <div className="learn-switch" role="group" aria-label={t('learnQuestion')}>
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          data-lang={l}
          aria-pressed={user.learn === l}
          aria-label={t(`learning.${l}`)}
          onClick={() => user.learn !== l && setLanguages({ learn: l })}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

export function Speak({ text, lang, big = false }) {
  const { t } = useApp();
  if (!canSpeak(lang)) return null;
  return (
    <button type="button" className={big ? 'icon-btn big' : 'icon-btn'} aria-label={`${t('listen')}: ${text}`} onClick={() => speak(text, lang)}>
      <Volume2 size={big ? 28 : 20} aria-hidden />
    </button>
  );
}

/** Translations: the interface language first, then the one being learned. */
export function Translations({ tr }) {
  const { ui, user } = useApp();
  const place = (l) => (l === ui ? 0 : l === user.learn ? 1 : 2);
  const langs = LANGS.filter((l) => tr[l]).sort((a, b) => place(a) - place(b));
  return (
    <dl className="tr">
      {langs.map((l) => (
        <div key={l}>
          <dt data-lang={l}>{l.toUpperCase()}</dt>
          <dd lang={l}>{tr[l].split('; ').join(', ')}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The heart: saves a word or takes it out of the list. */
export function Save({ entry }) {
  const { saved, words, addWord, removeWord, fail, t } = useApp();
  const mine = saved.get(wordKey(entry.lang, entry.word));

  const toggle = async () => {
    try {
      if (mine) await removeWord(mine);
      else await addWord(entry);
    } catch (err) {
      if (err.code !== 'WORD_EXISTS') fail(err);
    }
  };

  return (
    <button
      type="button"
      className="icon-btn save"
      aria-pressed={Boolean(mine)}
      aria-label={`${mine ? t('saved') : t('save')}: ${entry.word}`}
      disabled={!words}
      onClick={toggle}
    >
      <Heart size={20} fill={mine ? 'currentColor' : 'none'} aria-hidden />
    </button>
  );
}

/** Opens the word over the current page, which stays as it is underneath. */
export function WordLink({ entry, children, ...rest }) {
  const here = useLocation();
  const from = here.state?.from || { ...here, search: window.location.search };
  const { lang, word, pos, accent, tr } = entry;
  return (
    <Link to={`/word/${lang}/${encodeURIComponent(word)}`} state={{ from, entry: { lang, word, pos, accent, tr } }} {...rest}>
      {children}
    </Link>
  );
}

export function Entry({ entry, children, action, heart = true, className = '' }) {
  const { t } = useApp();
  return (
    <li className={`entry ${className}`} data-lang={entry.lang}>
      <div className="entry-head">
        <h3 lang={entry.lang}><WordLink entry={entry}>{entry.accent || entry.word}</WordLink></h3>
        {entry.pos && t(`pos.${entry.pos}`) && <span className="pos">{t(`pos.${entry.pos}`)}</span>}
        {children}
        <span className="grow" />
        <Speak text={entry.word} lang={entry.lang} />
        {heart && <Save entry={entry} />}
      </div>
      <Translations tr={entry.tr} />
      {action}
    </li>
  );
}

export function LangSelect({ label, value, onChange, options = LANGS }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((l) => (
          <option key={l} value={l}>{LANG_NAMES[l]}</option>
        ))}
      </select>
    </label>
  );
}

/** A1–C2, with the best quiz score of each level under it. */
export function LevelPicker({ scores = false }) {
  const { t, user, level, setLevel, results } = useApp();
  return (
    <div className="levels" role="group" aria-label={t('chooseLevel')}>
      {LEVELS.map((l) => {
        const best = results.find((r) => r.lang === user.learn && r.level === l)?.best;
        return (
          <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(l)}>
            <b>{l.toUpperCase()}</b>
            <span>{t(`levelNames.${l}`)}</span>
            {scores && best !== undefined && <small>{t('best', { n: best })}</small>}
          </button>
        );
      })}
    </div>
  );
}
