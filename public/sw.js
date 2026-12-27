// Lets the installed app open and work without a connection.
// The page comes from the network first, so a new version shows up at once;
// word files come from the cache first and are refreshed in the background.
const SHELL = 'shell-1';
const WORDS = 'words-1';
const LEVELS = ['en', 'ru', 'uz'].flatMap((l) => ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'].map((v) => `/dict/levels/${l}-${v}.json`));

/** Stores the page with the scripts, styles and fonts it uses, and drops those of older versions. */
async function saveShell(response) {
  const cache = await caches.open(SHELL);
  const html = await response.clone().text();
  const old = await cache.match('/');
  if (old && (await old.text()) === html) return;
  const files = [...html.matchAll(/(?:src|href)="(\/(?:assets|icons)\/[^"]+|\/icon\.svg|\/manifest\.webmanifest)"/g)].map((m) => m[1]);
  files.push('/icons/icon-192.png'); // shown on the install card
  for (const css of files.filter((f) => f.endsWith('.css'))) {
    const text = await (await fetch(css)).text();
    files.push(...[...text.matchAll(/url\((\/assets\/[^)]+\.woff2)\)/g)].map((m) => m[1]));
  }
  await cache.addAll([...new Set(files)]);
  await cache.put('/', response); // last: the page is saved only when everything it needs is
  for (const request of await cache.keys()) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/assets/') && !files.includes(pathname)) await cache.delete(request);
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
  if (event.data !== 'save-levels') return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(WORDS);
      for (const url of LEVELS) if (!(await cache.match(url))) await cache.add(url).catch(() => {});
    })(),
  );
});

async function page(event) {
  const saved = () => caches.match('/');
  const network = fetch(event.request).then((res) => {
    if (res.ok) event.waitUntil(saveShell(res.clone()).catch(() => {}));
    return res;
  });
  // On a very slow connection the saved page is shown after four seconds.
  const slow = new Promise((resolve) => setTimeout(resolve, 4000)).then(saved);
  try {
    return (await Promise.race([network, slow])) || (await network);
  } catch {
    return (await saved()) || Response.error();
  }
}

async function words(event) {
  const cache = await caches.open(WORDS);
  const saved = await cache.match(event.request);
  const network = fetch(event.request).then(async (res) => {
    if (res.ok) await cache.put(event.request, res.clone());
    return res;
  });
  if (!saved) return network;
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
