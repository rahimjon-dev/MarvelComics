import { Link } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useApp } from '../app-context.jsx';
import { LANGS } from '../i18n.js';
import { InstallCard, ShareApp } from '../install.jsx';
import { UiLanguage } from '../ui.jsx';

export function ProfilePage() {
  const { t, user, words, setLanguages, logout } = useApp();

  return (
    <>
      <div className="who">
        <span aria-hidden>{user.username[0].toUpperCase()}</span>
        <h1>{user.username}</h1>
      </div>
      {words && (
        <dl className="stats">
          <div><dd>{words.length}</dd><dt>{t('statWords')}</dt></div>
          <div><dd>{words.filter((w) => w.box >= 4).length}</dd><dt>{t('statKnown')}</dt></div>
          <div><dd>{words.filter((w) => w.due).length}</dd><dt>{t('statDue')}</dt></div>
        </dl>
      )}
      <InstallCard />
      <ShareApp />
      <section className="panel">
        <h2>{t('learnQuestion')}</h2>
        <div className="choices">
          {LANGS.map((l) => (
            <button key={l} type="button" aria-pressed={user.learn === l} onClick={() => setLanguages({ learn: l })}>
              {t(`learning.${l}`)}
            </button>
          ))}
        </div>
      </section>
      <section className="panel">
        <h2>{t('uiLanguage')}</h2>
        <UiLanguage />
      </section>
      <button type="button" className="btn quiet wide" onClick={logout}><LogOut size={18} aria-hidden /> {t('logout')}</button>
      <p className="fine-links">
        <Link to="/privacy" className="fine">{t('privacy')}</Link>
        <Link to="/delete-account" className="fine">{t('deleteAccount')}</Link>
      </p>
    </>
  );
}
