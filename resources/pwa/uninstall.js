/* Ohne Produktions-Build (z. B. mit laufendem Vite-Server) räumt der Worker sich und seine Caches weg. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
    event.waitUntil(
        (async () => {
            await Promise.all((await caches.keys()).map((name) => caches.delete(name)));
            await self.registration.unregister();
            for (const client of await self.clients.matchAll({ type: 'window' })) client.navigate(client.url);
        })(),
    );
});
