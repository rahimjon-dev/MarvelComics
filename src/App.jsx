import { useEffect } from 'react';
import { Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { BookOpenText, Bookmark, Layers, UserRound } from 'lucide-react';
import { useApp } from './app-context.jsx';
import { LearnSwitch, Logo } from './ui.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { SearchPage } from './pages/SearchPage.jsx';
import { LearnPage } from './pages/LearnPage.jsx';
import { WordsPage } from './pages/WordsPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';

const TABS = [
  { to: '/', key: 'tabSearch', icon: BookOpenText, end: true },
  { to: '/learn', key: 'tabLearn', icon: Layers },
  { to: '/words', key: 'tabWords', icon: Bookmark },
  { to: '/profile', key: 'tabProfile', icon: UserRound },
];

export function App() {
  const { user, failed, start, t, words } = useApp();
  const { pathname } = useLocation();

  // The whole app takes the color of the language being learned.
  useEffect(() => {
    if (user) document.documentElement.dataset.lang = user.learn;
  }, [user]);

  if (user === undefined) {
    return (
      <main className="splash">
        <Logo />
        {failed ? (
          <>
            <p>{t('pageError')}</p>
            <button className="btn" onClick={start}>{t('retry')}</button>
          </>
        ) : (
          <p className="muted">{t('loading')}</p>
        )}
      </main>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<AuthPage key="login" mode="login" />} />
        <Route path="/register" element={<AuthPage key="register" mode="register" />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  const due = words?.filter((w) => w.due && w.lang === user.learn).length || 0;
  return (
    <div className="shell">
      <header className="top">
        <Logo small />
        <LearnSwitch />
      </header>
      <main className="page" key={pathname}>
        <Routes>
          <Route path="/" element={<SearchPage />} />
          <Route path="/learn" element={<LearnPage key={user.learn} />} />
          <Route path="/words" element={<WordsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <nav className="tabs">
        {TABS.map(({ to, key, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end}>
            <span className="tab-icon">
              <Icon size={22} aria-hidden />
              {to === '/learn' && due > 0 && <b>{due > 99 ? '99+' : due}</b>}
            </span>
            {t(key)}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
