// Lets the installed app open and work without a connection.
// Everything saved is shown at once and refreshed in the background, so the app
// never waits for a slow connection. A new version appears at the next start.
const SHELL = 'shell-1';
const WORDS = 'words-1';
const WEEK = 7 * 86_400_000;
const LEVELS = ['en', 'ru', 'uz'].flatMap((l) => ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'].map((v) => `/dict/levels/${l}-${v}.json`));

const filesOf = (html) => [...html.matchAll(/(?:src|href)="(\/(?:assets|icons)\/[^"]+|\/icon\.svg|\/manifest\.webmanifest)"/g)].map((m) => m[1]);

/** Stores the page with the scripts, styles and fonts it uses. The files of the version
    before it stay too, because a page that is still opening may ask for them. */
async function saveShell(response) {
  const cache = await caches.open(SHELL);
  const html = await response.clone().text();
  const old = await cache.match('/');
  const oldHtml = old ? await old.text() : '';
  if (oldHtml === html) return;
  const files = filesOf(html);
  files.push('/icons/icon-192.png'); // shown on the install card
  for (const css of files.filter((f) => f.endsWith('.css'))) {
    const text = await (await fetch(css)).text();
    files.push(...[...text.matchAll(/url\((\/assets\/[^)]+\.woff2)\)/g)].map((m) => m[1]));
  }
  await cache.addAll([...new Set(files)]);
  await cache.put('/', response); // last: the page is saved only when everything it needs is
  if (oldHtml) for (const client of await self.clients.matchAll()) client.postMessage('new-version');
  for (const request of await cache.keys()) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/assets/') && !files.includes(pathname) && !filesOf(oldHtml).includes(pathname)) await cache.delete(request);
  }
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(fetch('/', { cache: 'no-cache' }).then(saveShell));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (![SHELL, WORDS].includes(name)) await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});

// Sent by the page once it is idle: the level lists make quizzes and cards work offline.
self.addEventListener('message', (event) => {
  if (event.data === 'check-version') event.waitUntil(fetch('/', { cache: 'no-cache' }).then((res) => res.ok && saveShell(res)).catch(() => {}));
  if (event.data !== 'save-levels') return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(WORDS);
      for (const url of LEVELS) if (!(await cache.match(url))) await cache.add(url).catch(() => {});
    })(),
  );
});

async function page(event) {
  const saved = await caches.match('/');
  const network = fetch(event.request).then((res) => {
    if (res.ok) event.waitUntil(saveShell(res.clone()).catch(() => {}));
    return res;
  });
  if (!saved) return network;
  event.waitUntil(network.catch(() => {}));
  return saved;
}

async function words(event) {
  const cache = await caches.open(WORDS);
  const saved = await cache.match(event.request);
  if (saved && Date.now() - Date.parse(saved.headers.get('date')) < WEEK) return saved;
  const network = fetch(event.request).then(async (res) => {
    if (res.ok) {
      await cache.delete(event.request, { ignoreSearch: true }); // the version before it
      await cache.put(event.request, res.clone());
    }
    return res;
  });
  if (!saved) {
    return network.catch(async (error) => (await cache.match(event.request, { ignoreSearch: true })) || Promise.reject(error));
  }
  event.waitUntil(network.catch(() => {}));
  return saved;
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  if (event.request.mode === 'navigate') event.respondWith(page(event));
  else if (url.pathname.startsWith('/dict/')) event.respondWith(words(event));
  else event.respondWith(caches.match(event.request).then((saved) => saved || fetch(event.request)));
});
