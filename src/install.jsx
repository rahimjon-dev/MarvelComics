import { useEffect, useState } from 'react';
import { Download, ExternalLink, Share2, X } from 'lucide-react';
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

// Our Android app opens "/?app=1". Kept for the visit, because the address changes.
const isOurApp = (() => {
  const opened = new URLSearchParams(window.location.search).has('app');
  try {
    if (opened) sessionStorage.setItem('app', '1');
    return opened || sessionStorage.getItem('app') === '1';
  } catch {
    return opened;
  }
})();
const isInstalled = () => isOurApp || window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const isAndroid = () => /Android/.test(navigator.userAgent);

// Telegram, Instagram and others open links in a window of their own, which cannot install apps.
const isInsideApp = () => isAndroid() && (/; wv\)|Telegram|Instagram|FBAN|FBAV/.test(navigator.userAgent) || Boolean(window.TelegramWebview || window.TelegramWebviewProxy));
const chromeLink = () => `intent://${window.location.host}/#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(window.location.origin)};end`;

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
        <p>{t(isInsideApp() ? 'openChromeText' : 'installText')}</p>
      </div>
      {closable && <button type="button" className="icon-btn" aria-label={t('close')} onClick={close}><X size={20} aria-hidden /></button>}
      {isInsideApp() ? (
        <a className="btn wide" href={chromeLink()}><ExternalLink size={20} aria-hidden /> {t('openChrome')}</a>
      ) : help ? (
        <ol>{t(isApple() ? 'installApple' : 'installAndroid').split(' | ').map((step) => <li key={step}>{step}</li>)}</ol>
      ) : (
        <button type="button" className="btn wide" onClick={install}><Download size={20} aria-hidden /> {t('install')}</button>
      )}
    </section>
  );
}

export function ShareApp() {
  const { t, notify } = useApp();
  const url = window.location.origin;
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ text: t('shareAppText'), url });
      else {
        await navigator.clipboard.writeText(`${t('shareAppText')}\n${url}`);
        notify(t('copied'));
      }
    } catch { /* the window was closed */ }
  };
  return <button type="button" className="btn wide" onClick={share}><Share2 size={18} aria-hidden /> {t('shareApp')}</button>;
}

export function startServiceWorker() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('/sw.js');
      const { active } = await navigator.serviceWorker.ready;
      setTimeout(() => active.postMessage('save-levels'), 3000);
      if (isInstalled()) await navigator.storage?.persist?.(); // so the phone does not clear it when space is low
    } catch { /* the site works without it */ }
  });
}
