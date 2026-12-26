import { useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';
import { useApp } from '../app-context.jsx';
import { LANGS } from '../i18n.js';
import { stats } from '../dict.js';
import { UiLanguage } from '../ui.jsx';

const SOURCES = [
  ['OpenRussian', 'https://github.com/Badestrand/russian-dictionary', 'CC BY-SA 4.0'],
  ['German–Uzbek Dictionary (DeutschUz)', 'https://github.com/DavronJamoliddinov/german-uzbek-dictionary', 'CC BY-SA 4.0'],
  ['Wiktionary', 'https://github.com/Vuizur/Wiktionary-Dictionaries', 'CC BY-SA 3.0'],
];

export function ProfilePage() {
  const { t, ui, user, words, setLanguages, logout } = useApp();
  const [size, setSize] = useState(null);
  useEffect(() => void stats().then(setSize).catch(() => {}), []);
  const nf = (n) => n.toLocaleString(ui === 'en' ? 'en' : 'ru');

  return (
    <>
      <h1>{user.username}</h1>
      {words && (
        <dl className="stats">
          <div><dd>{words.length}</dd><dt>{t('statWords')}</dt></div>
          <div><dd>{words.filter((w) => w.box >= 4).length}</dd><dt>{t('statKnown')}</dt></div>
          <div><dd>{words.filter((w) => w.due).length}</dd><dt>{t('statDue')}</dt></div>
        </dl>
      )}
      <section className="panel">
        <h2>{t('learnQuestion')}</h2>
        <div className="choices">
          {LANGS.map((l) => (
            <button key={l} type="button" data-lang={l} aria-pressed={user.learn === l} onClick={() => setLanguages({ learn: l })}>
              {t(`learning.${l}`)}
            </button>
          ))}
        </div>
      </section>
      <section className="panel">
        <h2>{t('uiLanguage')}</h2>
        <UiLanguage />
      </section>
      <section className="panel">
        <h2>{t('sources')}</h2>
        {size?.en && <p>{t('sourcesText', { en: nf(size.en), ru: nf(size.ru), uz: nf(size.uz) })}</p>}
        <ul className="sources">
          {SOURCES.map(([name, url, license]) => (
            <li key={url}><a href={url} target="_blank" rel="noreferrer">{name}</a> · {license}</li>
          ))}
        </ul>
      </section>
      <button type="button" className="btn quiet wide" onClick={logout}><LogOut size={18} aria-hidden /> {t('logout')}</button>
    </>
  );
}
