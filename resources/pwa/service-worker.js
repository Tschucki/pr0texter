/* global PRECACHE -- setzt ServiceWorkerController voran: { version, assets, editors, pages, home } */

const CACHE = `pr0texter-${PRECACHE.version}`;
const SHARE_CACHE = 'pr0texter-share';

/** Antworten, die über eine Weiterleitung kamen, lehnt der Browser für Seitenaufrufe ab. Eine Kopie nicht. */
const unredirected = async (response) => new Response(await response.blob(), { status: response.status, headers: response.headers });

/** Die Daten, mit denen die App startet. Fehlen sie oder haben sie das Format einer anderen Version, bleibt die Seite leer. */
const PAGE_DATA = /<script[^>]*data-page[^>]*>([\s\S]*?)<\/script>/;
const canStart = async (response) => PAGE_DATA.test(await response.clone().text());

const load = async (request) => {
    const response = await fetch(request);
    if (!response.ok) throw new Error(`${response.status} ${request.url ?? request}`);

    return response;
};

/** Hat die laufende Version eine leere Seite gespeichert, kann dort niemand das Update bestätigen. */
async function isStuck() {
    const names = (await caches.keys()).filter((name) => name.startsWith('pr0texter-') && ![CACHE, SHARE_CACHE].includes(name));
    const pages = await Promise.all(names.flatMap((name) => PRECACHE.editors.map(async (path) => (await caches.open(name)).match(path))));
    const usable = await Promise.all(pages.filter(Boolean).map(canStart));

    return usable.includes(false);
}

self.addEventListener('install', (event) => {
    event.waitUntil(
        (async () => {
            const cache = await caches.open(CACHE);
            await Promise.all([
                // Dateinamen enthalten einen Hash: Was die alte Version schon hat, muss nicht noch einmal übertragen werden.
                ...PRECACHE.assets.map(async (url) => cache.put(url, (await caches.match(url)) ?? (await load(url)))),
                ...[...PRECACHE.editors, ...PRECACHE.pages].map(async (path) => {
                    const response = await load(new Request(path, { cache: 'no-store', credentials: 'omit' }));
                    // Ohne Installation bleibt alles beim Alten, und der Browser versucht es später wieder.
                    if (!(await canStart(response))) throw new Error(`${path} enthält keine Seitendaten`);
                    await cache.put(path, await unredirected(response));
                }),
            ]);
            if (await isStuck()) await self.skipWaiting();
        })(),
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        (async () => {
            const outdated = (await caches.keys()).filter((name) => name.startsWith('pr0texter-') && ![CACHE, SHARE_CACHE].includes(name));
            await Promise.all(outdated.map((name) => caches.delete(name)));
        })(),
    );
});

self.addEventListener('message', ({ data }) => {
    if (data === 'skip-waiting') self.skipWaiting();
});

async function asset(request) {
    const cached = await caches.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) (await caches.open(CACHE)).put(request, response.clone());

    return response;
}

const cachedPage = (path) => caches.open(CACHE).then((cache) => cache.match(path));

async function page(request, { pathname }) {
    if (pathname === '/' && PRECACHE.home !== '/') return Response.redirect(PRECACHE.home);
    if (PRECACHE.editors.includes(pathname)) return (await cachedPage(pathname)) ?? fetch(request);

    try {
        return await fetch(request);
    } catch (error) {
        const cached = (await cachedPage(pathname)) ?? (await cachedPage(PRECACHE.home));
        if (cached) return cached;
        throw error;
    }
}

/** Interne Seitenwechsel holen nur JSON. Offline steckt dasselbe JSON in der zwischengespeicherten Seite. */
async function inertia(request, { pathname }) {
    try {
        return await fetch(request);
    } catch (error) {
        const html = await (await cachedPage(pathname))?.text();
        const json = html?.match(PAGE_DATA)?.[1];
        if (!json) throw error;

        return new Response(json, { headers: { 'Content-Type': 'application/json', 'X-Inertia': 'true', Vary: 'X-Inertia' } });
    }
}

/** Nimmt geteilte Bilder und Texte entgegen. Der Editor holt sie beim Start ab (resources/js/pwa/incoming.ts). */
async function receiveShare(request) {
    const form = await request.formData();
    const cache = await caches.open(SHARE_CACHE);
    const files = form.getAll('images').filter((file) => file instanceof File && file.size);
    const text = ['title', 'text', 'url']
        .map((field) => form.get(field))
        .filter(Boolean)
        .join('\n');

    await Promise.all(
        files.map((file, index) =>
            cache.put(`/teilen/${index}?name=${encodeURIComponent(file.name)}`, new Response(file, { headers: { 'Content-Type': file.type } })),
        ),
    );
    if (text) await cache.put('/teilen/text', new Response(text));

    return Response.redirect(PRECACHE.home, 303);
}

self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    if (request.method === 'POST' && url.pathname === '/teilen') event.respondWith(receiveShare(request));
    if (request.method !== 'GET') return;

    if (url.pathname.startsWith('/build/assets/')) event.respondWith(asset(request));
    else if (request.mode === 'navigate') event.respondWith(page(request, url));
    else if (request.headers.has('X-Inertia')) event.respondWith(inertia(request, url));
});
