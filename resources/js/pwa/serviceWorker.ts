import { toast } from '@/composables/useToast';

const UPDATE_INTERVAL = 60 * 60 * 1000;

function offerUpdate(worker: ServiceWorker) {
    toast('Eine neue Version ist da.', { action: { label: 'Neu laden', run: () => worker.postMessage('skip-waiting') }, duration: null });
}

export async function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;

    // Beim allerersten Besuch gibt es noch keinen Worker, dann ist auch nichts neu zu laden.
    if (navigator.serviceWorker.controller) {
        navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    }

    // Im privaten Modus mancher Browser nicht erlaubt. Die Seite funktioniert dann wie gewohnt, nur nicht offline.
    const registration = await navigator.serviceWorker
        .register(route('service-worker', undefined, false), { updateViaCache: 'none' })
        .catch(() => undefined);
    if (!registration) return;
    if (registration.waiting && navigator.serviceWorker.controller) offerUpdate(registration.waiting);

    registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        worker?.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) offerUpdate(worker);
        });
    });

    let checkedAt = Date.now();
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible' || Date.now() - checkedAt < UPDATE_INTERVAL) return;
        checkedAt = Date.now();
        registration.update().catch(() => undefined);
    });
}
