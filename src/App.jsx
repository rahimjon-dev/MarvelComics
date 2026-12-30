import { useEffect, useMemo, useState } from 'react';
import { Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { Gamepad2, GraduationCap, Heart, House, UserRound } from 'lucide-react';
import { useApp } from './app-context.jsx';
import { PAGE_MS } from './motion.js';
import { LearnSwitch, Logo } from './ui.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { SearchPage } from './pages/SearchPage.jsx';
import { LevelsPage } from './pages/LevelsPage.jsx';
import { QuizPage } from './pages/QuizPage.jsx';
import { MistakesPage } from './pages/MistakesPage.jsx';
import { TranslatePage } from './pages/TranslatePage.jsx';
import { WordPage } from './pages/WordPage.jsx';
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
  const { pathname, state } = useLocation();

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
              <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive || (pathname.startsWith('/word/') && under(state, to)) ? 'active' : undefined)}>
                <span className="tab-icon"><Icon size={22} aria-hidden /></span>
                {t(key)}
              </NavLink>
            ))}
          </nav>
          <LearnSwitch />
        </div>
      </header>
      <Pages />
    </div>
  );
}

const WORD = /^\/word\/(en|ru|uz)\/([^/]+)$/;
const under = (state, to) => (state?.from?.pathname || '/') === to;

/** The old page fades out, then the new one slides in. */
function Pages() {
  const { user } = useApp();
  const real = useLocation();
  // A word lies over the page it was opened from; that page keeps its place and state.
  const now = useMemo(() => (WORD.test(real.pathname) ? real.state?.from || { ...real, pathname: '/', search: '' } : real), [real]);
  const [shown, setShown] = useState(now);
  const leaving = shown.pathname !== now.pathname;

  useEffect(() => {
    if (shown === now) return undefined;
    if (shown.pathname === now.pathname) {
      setShown(now);
      return undefined;
    }
    const timer = setTimeout(() => {
      setShown(now);
      window.scrollTo(0, 0);
    }, PAGE_MS());
    return () => clearTimeout(timer);
  }, [shown, now]);

  const word = WORD.exec(real.pathname) ? real : null;
  const [open, setOpen] = useState(word);
  useEffect(() => {
    if (word) {
      setOpen(word);
      return undefined;
    }
    const timer = setTimeout(() => setOpen(null), PAGE_MS());
    return () => clearTimeout(timer);
  }, [word]);

  return (
    <>
      <main inert={Boolean(word)} className={`page${shown.pathname === '/' ? ' home' : ''}${leaving ? ' leaving' : ''}`} key={shown.pathname}>
        <Routes location={shown}>
          <Route path="/" element={<SearchPage />} />
          <Route path="/levels" element={<LevelsPage key={user.learn} />} />
          <Route path="/quiz" element={<QuizPage key={user.learn} />} />
          <Route path="/quiz/mistakes" element={<MistakesPage />} />
          <Route path="/translate" element={<TranslatePage key={user.learn} />} />
          <Route path="/learn" element={<LearnPage key={user.learn} />} />
          <Route path="/words" element={<WordsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {open && <Word key={open.pathname} at={open} leaving={!word} />}
    </>
  );
}

function Word({ at, leaving }) {
  const [, lang, word] = WORD.exec(at.pathname);
  return <WordPage lang={lang} word={decodeURIComponent(word)} given={at.state?.entry} direct={!at.state?.from} leaving={leaving} />;
}
