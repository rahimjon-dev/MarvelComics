import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useApp } from '../app-context.jsx';
import { LANGS } from '../i18n.js';
import { Friends } from '../Illustration.jsx';
import { InstallCard } from '../install.jsx';
import { Logo, UiLanguage } from '../ui.jsx';

const HELLO = { en: 'Hello', ru: 'Привет', uz: 'Salom' };

export function AuthPage({ mode }) {
  const { t, ui, request, enter, errorText } = useApp();
  const isNew = mode === 'register';
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [learn, setLearn] = useState(null);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState(null); // an error code, so it follows the interface language
  const [busy, setBusy] = useState(false);

  const choose = (l) => {
    // On the login page the choice is optional, so it can be taken back.
    setLearn(!isNew && learn === l ? null : l);
    setError(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (isNew && !learn) return setError('chooseLearn');
    setBusy(true);
    setError(null);
    try {
      const { user } = await request('POST', isNew ? '/register' : '/login', { username, password, ui, ...(learn && { learn }) });
      enter(user);
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <main className="auth">
      <div className="auth-head">
        <Logo />
        <p>{t('tagline')}</p>
        <Friends />
        <InstallCard />
      </div>
      <form className="auth-form" onSubmit={submit}>
        <UiLanguage />
        <h1>{t(mode)}</h1>

        <fieldset>
          <legend>{isNew ? t('learnQuestion') : t('learnLogin')}</legend>
          <div className="hello">
            {LANGS.map((l) => (
              <button key={l} type="button" data-lang={l} aria-pressed={learn === l} onClick={() => choose(l)}>
                <b lang={l}>{HELLO[l]}</b>
                <span>{t(`learning.${l}`)}</span>
              </button>
            ))}
          </div>
          {isNew && <p className="hint">{t('learnLater')}</p>}
        </fieldset>

        <label className="field">
          <span>{t('username')}</span>
          <input
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            {...(isNew && { minLength: 3, maxLength: 24, pattern: '[A-Za-z0-9_.]{3,24}', title: t('usernameHint') })}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          {isNew && <small className="hint">{t('usernameHint')}</small>}
        </label>

        <div className="field">
          <label htmlFor="password">{t('password')}</label>
          <div className="with-btn">
            <input
              id="password"
              name="password"
              type={visible ? 'text' : 'password'}
              autoComplete={isNew ? 'new-password' : 'current-password'}
              required
              {...(isNew && { minLength: 6, maxLength: 100 })}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button type="button" className="icon-btn" aria-label={visible ? t('hidePassword') : t('showPassword')} onClick={() => setVisible(!visible)}>
              {visible ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
            </button>
          </div>
          {isNew && <small className="hint">{t('passwordHint')}</small>}
        </div>

        {error && <p className="error" role="alert">{typeof error === 'string' ? t(error) : errorText(error)}</p>}
        <button className="btn wide" disabled={busy}>{t(mode)}</button>
        <p className="switch">
          {isNew ? t('haveAccount') : t('noAccount')}{' '}
          <Link to={isNew ? '/login' : '/register'}>{isNew ? t('login') : t('register')}</Link>
        </p>
        <p className="fine-links">
          <Link to="/privacy" className="fine">{t('privacy')}</Link>
          <Link to="/sources" className="fine">{t('sources')}</Link>
        </p>
      </form>
    </main>
  );
}
