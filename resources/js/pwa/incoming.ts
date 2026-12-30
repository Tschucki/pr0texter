/** Muss zum Service Worker passen (resources/pwa/service-worker.js). */
const SHARE_CACHE = 'pr0texter-share';

type LaunchQueue = { setConsumer: (consumer: (params: { files?: FileSystemFileHandle[] }) => void) => void };

/** Inhalte, die über das Teilen-Menü des Geräts gekommen sind. Der Service Worker legt sie im Cache ab. */
async function takeShared(): Promise<{ files: File[]; text: string }> {
    if (!('caches' in window) || !(await caches.has(SHARE_CACHE))) return { files: [], text: '' };

    const cache = await caches.open(SHARE_CACHE);
    const files: File[] = [];
    let text = '';
    for (const request of await cache.keys()) {
        const response = (await cache.match(request))!;
        const name = new URL(request.url).searchParams.get('name');
        if (name === null) text = await response.text();
        else files.push(new File([await response.blob()], name, { type: response.headers.get('Content-Type') ?? '' }));
    }
    await caches.delete(SHARE_CACHE);

    return { files, text };
}

/** Meldet geteilte Inhalte und Dateien, die mit "Öffnen mit pr0texter" gestartet wurden. */
export async function receiveIncoming(onFiles: (files: File[]) => void, onText: (text: string) => void) {
    (window as { launchQueue?: LaunchQueue }).launchQueue?.setConsumer(async ({ files = [] }) => {
        if (files.length) onFiles(await Promise.all(files.map((handle) => handle.getFile())));
    });

    const shared = await takeShared();
    if (shared.text) onText(shared.text);
    if (shared.files.length) onFiles(shared.files);
}
