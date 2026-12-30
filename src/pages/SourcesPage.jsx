import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../app-context.jsx';
import { stats } from '../dict.js';
import { Logo } from '../ui.jsx';

// The dictionary's licenses require this list to be available to readers.
const SOURCES = [
  ['OpenRussian', 'https://github.com/Badestrand/russian-dictionary', 'CC BY-SA 4.0'],
  ['German–Uzbek Dictionary (DeutschUz)', 'https://github.com/DavronJamoliddinov/german-uzbek-dictionary', 'CC BY-SA 4.0'],
  ['Wiktionary', 'https://github.com/Vuizur/Wiktionary-Dictionaries', 'CC BY-SA 3.0'],
  ['CEFR-J Wordlist 1.5 (Yukio Tono, TUFS)', 'https://github.com/openlanguageprofiles/olp-en-cefrj', 'A1–B2'],
  ['Octanove Vocabulary Profile', 'https://github.com/openlanguageprofiles/olp-en-cefrj', 'C1–C2, CC BY-SA 4.0'],
  ['Tatoeba', 'https://tatoeba.org', 'CC BY 2.0'],
];

export function SourcesPage() {
  const { t, ui } = useApp();
  const [size, setSize] = useState(null);
  useEffect(() => void stats().then(setSize).catch(() => {}), []);
  const nf = (n) => n.toLocaleString(ui === 'en' ? 'en' : 'ru');
  return (
    <main className="page narrow">
      <Link to="/" className="logo">Uchtil</Link>
      <h1>{t('sources')}</h1>
      <section className="panel">
        {size?.en && <p>{t('sourcesText', { en: nf(size.en), ru: nf(size.ru), uz: nf(size.uz) })}</p>}
        <ul className="sources">
          {SOURCES.map(([name, url, license]) => (
            <li key={name}><a href={url} target="_blank" rel="noreferrer">{name}</a> · {license}</li>
          ))}
        </ul>
        <p className="hint">CC BY-SA 4.0</p>
      </section>
    </main>
  );
}
