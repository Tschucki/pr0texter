import { shallowReactive } from 'vue';

/**
 * Bilder liegen im Browser (IndexedDB) und nicht auf dem Server. Dadurch funktioniert das Einfügen offline und
 * gespeicherte Entwürfe behalten ihre Bilder. Im Dokument steht nur der Verweis `local:<id>`.
 */
const PREFIX = 'local:';
const STORE = 'images';
/** So lange bleiben Bilder liegen, auf die kein Entwurf mehr verweist (z. B. wegen Undo in einem anderen Tab). */
const GRACE_PERIOD = 24 * 60 * 60 * 1000;

type StoredImage = { blob: Blob; createdAt: number };

const blobs = new Map<string, Blob>();
const loading = new Map<string, Promise<string | null>>();
const urls = shallowReactive(new Map<string, string | null>());
let database: Promise<IDBDatabase> | undefined;

function open(): Promise<IDBDatabase> {
    return (database ??= new Promise((resolve, reject) => {
        const request = indexedDB.open('pr0texter', 1);
        request.onupgradeneeded = () => request.result.createObjectStore(STORE);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    }));
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const transaction = (await open()).transaction(STORE, mode);
    const request = action(transaction.objectStore(STORE));

    return new Promise((resolve, reject) => {
        transaction.oncomplete = () => resolve(request.result);
        transaction.onerror = transaction.onabort = () => reject(transaction.error);
    });
}

export const isLocal = (src: string) => src.startsWith(PREFIX);

/** Speichert ein Bild. Ohne Speicherplatz bleibt es bis zum Neuladen nutzbar, `persisted` ist dann false. */
export async function storeImage(blob: Blob): Promise<{ src: string; persisted: boolean }> {
    const src = PREFIX + Math.random().toString(36).slice(2) + Date.now().toString(36);
    blobs.set(src, blob);
    urls.set(src, URL.createObjectURL(blob));

    const persisted = await run('readwrite', (store) => store.put({ blob, createdAt: Date.now() } satisfies StoredImage, src)).then(
        () => true,
        () => false,
    );

    return { src, persisted };
}

export async function readImage(src: string): Promise<Blob | null> {
    const known = blobs.get(src);
    if (known) return known;

    const stored: StoredImage | undefined = await run('readonly', (store) => store.get(src)).catch(() => undefined);
    if (stored) blobs.set(src, stored.blob);

    return stored?.blob ?? null;
}

/** Macht ein Bild anzeigbar. `null`, wenn es auf diesem Gerät nicht mehr existiert. */
export function loadUrl(src: string): Promise<string | null> {
    let promise = loading.get(src);
    if (!promise) {
        promise = readImage(src).then((blob) => {
            if (!urls.has(src)) urls.set(src, blob ? URL.createObjectURL(blob) : null);

            return urls.get(src) ?? null;
        });
        loading.set(src, promise);
    }

    return promise;
}

/** Reaktive URL für die Anzeige: `undefined`, solange das Bild lädt, `null`, wenn es fehlt. */
export function imageUrl(src: string): string | null | undefined {
    if (!isLocal(src)) return src;
    loadUrl(src);

    return urls.get(src);
}

/** Löscht Bilder, die in keinem gespeicherten Entwurf mehr vorkommen. */
export async function removeUnusedImages() {
    const drafts = Object.keys(localStorage)
        .filter((key) => key.startsWith('canvas_'))
        .map((key) => localStorage.getItem(key))
        .join();
    const keys = (await run('readonly', (store) => store.getAllKeys())) as string[];

    for (const key of keys.filter((key) => !drafts.includes(key))) {
        const image: StoredImage | undefined = await run('readonly', (store) => store.get(key));
        if (image && Date.now() - image.createdAt > GRACE_PERIOD) await run('readwrite', (store) => store.delete(key));
    }
}
