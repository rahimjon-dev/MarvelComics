import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { useApp } from './app-context.jsx';

// Browsers fire this once, often before React has started, so it is kept here.
let promptEvent = null;
const listeners = new Set();
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  promptEvent = e;
  listeners.forEach((fn) => fn());
});
window.addEventListener('appinstalled', () => {
  promptEvent = null;
  listeners.forEach((fn) => fn());
});

const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const isAndroid = () => /Android/.test(navigator.userAgent);

const wasClosed = () => {
  try {
    return localStorage.getItem('install-closed') === '1';
  } catch {
    return false;
  }
};

/** Offers to install the app; where the browser has no install window, says how to do it by hand. */
export function InstallCard({ closable = false }) {
  const { t } = useApp();
  const [, refresh] = useState(0);
  const [help, setHelp] = useState(false);
  const [closed, setClosed] = useState(closable && wasClosed());

  useEffect(() => {
    const fn = () => refresh((n) => n + 1);
    listeners.add(fn);
    return () => listeners.delete(fn);
  }, []);

  if (closed || isInstalled() || !(promptEvent || isApple() || isAndroid())) return null;

  const install = async () => {
    if (!promptEvent) return setHelp(true);
    const event = promptEvent;
    promptEvent = null; // the browser lets each event be used once
    await event.prompt();
    refresh((n) => n + 1);
  };
  const close = () => {
    setClosed(true);
    try {
      localStorage.setItem('install-closed', '1');
    } catch { /* storage is blocked */ }
  };

  return (
    <section className="install">
      <img src="/icons/icon-192.png" alt="" width="52" height="52" />
      <div>
        <h2>{t('installTitle')}</h2>
        <p>{t('installText')}</p>
      </div>
      {closable && <button type="button" className="icon-btn" aria-label={t('close')} onClick={close}><X size={20} aria-hidden /></button>}
      {help ? (
        <ol>{t(isApple() ? 'installApple' : 'installAndroid').split(' | ').map((step) => <li key={step}>{step}</li>)}</ol>
      ) : (
        <button type="button" className="btn wide" onClick={install}><Download size={20} aria-hidden /> {t('install')}</button>
      )}
    </section>
  );
}

export function startServiceWorker() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('/sw.js');
      const { active } = await navigator.serviceWorker.ready;
      setTimeout(() => active.postMessage('save-levels'), 3000);
    } catch { /* the site works without it */ }
  });
}
