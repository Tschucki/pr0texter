import { toast } from '@/composables/useToast';
import { shallowRef } from 'vue';

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };

const HINT_KEY = 'install_hint_shown';

/** `prompt`: Der Browser kann direkt installieren. `ios`: Nur über das Teilen-Menü. `null`: installiert oder nicht möglich. */
export const installable = shallowRef<'prompt' | 'ios' | null>(null);
export const helpOpen = shallowRef(false);

let promptEvent: InstallPromptEvent | null = null;

export const isInstalled = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

export function watchInstallability() {
    if (isInstalled()) {
        // Schützt Entwürfe und Bilder davor, dass der Browser sie bei wenig Speicherplatz löscht.
        navigator.storage?.persist?.();

        return;
    }
    if ((navigator as { standalone?: boolean }).standalone === false) installable.value = 'ios';

    window.addEventListener('beforeinstallprompt', (event) => {
        event.preventDefault();
        promptEvent = event as InstallPromptEvent;
        installable.value = 'prompt';
    });
    window.addEventListener('appinstalled', () => {
        installable.value = null;
        navigator.storage?.persist?.();
    });
}

export async function install() {
    if (installable.value === 'ios') {
        helpOpen.value = true;

        return;
    }
    if (!promptEvent) return;
    const event = promptEvent;
    // Der Browser erlaubt jedes Ereignis nur einmal. Nach einer Absage meldet er sich bei Bedarf erneut.
    promptEvent = null;
    installable.value = null;
    await event.prompt();
}

/** Einmaliger Hinweis nach dem ersten fertigen Bild. */
export function suggestInstall() {
    if (!installable.value || localStorage.getItem(HINT_KEY)) return;
    localStorage.setItem(HINT_KEY, '1');
    toast('pr0texter läuft auch als App, sogar offline.', { action: { label: 'Installieren', run: install }, duration: 12000 });
}
