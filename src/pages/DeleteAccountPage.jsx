import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../app-context.jsx';
import { UiLanguage } from '../ui.jsx';

// Works signed in or not: Google Play needs a web address where anyone can delete their account.
export function DeleteAccountPage() {
  const { t, user, deleteAccount, errorText } = useApp();
  const [username, setUsername] = useState(user?.username || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await deleteAccount({ username, password });
      setDone(true);
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <main className="page narrow">
      <Link to="/" className="logo">Uchtil</Link>
      <UiLanguage />
      <h1>{t('deleteAccount')}</h1>
      {done ? (
        <section className="panel" role="status">
          <p>{t('deleteDone')}</p>
        </section>
      ) : (
        <form className="panel" onSubmit={submit}>
          <p>{t('deleteText')}</p>
          <label className="field">
            <span>{t('username')}</span>
            <input name="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required value={username} onChange={(e) => setUsername(e.target.value)} />
          </label>
          <label className="field">
            <span>{t('password')}</span>
            <input name="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          {error && <p className="error" role="alert">{errorText(error)}</p>}
          <button className="btn danger wide" disabled={busy}>{t('deleteForever')}</button>
        </form>
      )}
      <Link to="/privacy" className="link">{t('privacy')}</Link>
    </main>
  );
}
