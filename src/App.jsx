import { Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { Gamepad2, GraduationCap, Heart, House, UserRound } from 'lucide-react';
import { useApp } from './app-context.jsx';
import { LearnSwitch, Logo } from './ui.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { SearchPage } from './pages/SearchPage.jsx';
import { LevelsPage } from './pages/LevelsPage.jsx';
import { QuizPage } from './pages/QuizPage.jsx';
import { LearnPage } from './pages/LearnPage.jsx';
import { WordsPage } from './pages/WordsPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { SourcesPage } from './pages/SourcesPage.jsx';
import { PrivacyPage } from './pages/PrivacyPage.jsx';
import { DeleteAccountPage } from './pages/DeleteAccountPage.jsx';

const TABS = [
  { to: '/', key: 'home', icon: House, end: true },
  { to: '/levels', key: 'levels', icon: GraduationCap },
  { to: '/quiz', key: 'quiz', icon: Gamepad2 },
  { to: '/words', key: 'favourites', icon: Heart },
  { to: '/profile', key: 'tabProfile', icon: UserRound },
];

export function App() {
  const { user, failed, start, t } = useApp();
  const { pathname } = useLocation();

  if (pathname === '/sources') return <SourcesPage />;
  if (pathname === '/privacy') return <PrivacyPage />;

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

  if (pathname === '/delete-account') return <DeleteAccountPage />;

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<AuthPage key="login" mode="login" />} />
        <Route path="/register" element={<AuthPage key="register" mode="register" />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <div className="shell">
      <header className="top">
        <div className="top-in">
          <Logo />
          <nav className="tabs">
            {TABS.map(({ to, key, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end}>
                <span className="tab-icon"><Icon size={22} aria-hidden /></span>
                {t(key)}
              </NavLink>
            ))}
          </nav>
          <LearnSwitch />
        </div>
      </header>
      <main className={pathname === '/' ? 'page home' : 'page'} key={pathname}>
        <Routes>
          <Route path="/" element={<SearchPage />} />
          <Route path="/levels" element={<LevelsPage key={user.learn} />} />
          <Route path="/quiz" element={<QuizPage key={user.learn} />} />
          <Route path="/learn" element={<LearnPage key={user.learn} />} />
          <Route path="/words" element={<WordsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
