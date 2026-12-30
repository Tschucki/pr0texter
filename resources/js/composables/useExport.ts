import { renderLocally, type Snapshot } from '@/canvas/render';
import { serverUrl } from '@/canvas/upload';
import { post } from '@/lib/http';
import { suggestInstall } from '@/pwa/install';
import { useDebounceFn } from '@vueuse/core';
import { computed, onBeforeUnmount, ref, type Ref, shallowRef, watch } from 'vue';
import { toast } from './useToast';

export type Engine = 'local' | 'server';
export type ExportState = ReturnType<typeof useExport>;

/** Größer nimmt pr0gramm nicht an. */
export const MAX_FILE_SIZE = 20 * 1024 * 1024;

/**
 * Erzeugt das fertige Bild und gibt es weiter. `active` sagt, ob die Vorschau gerade zu sehen ist: Nur dann wird sie
 * nach Änderungen automatisch neu gezeichnet. Speichern, Teilen und Kopieren liefern immer den aktuellen Stand.
 */
export function useExport(template: string, active: Ref<boolean>, snapshot: () => Promise<Snapshot | null>) {
    const scale = ref<1 | 3>(1);
    const engine = ref<Engine>('local');
    const loading = ref(false);
    const stale = ref(true);
    const error = ref('');
    const result = shallowRef<{ blob: Blob; url: string } | null>(null);
    let pending: { promise: Promise<Blob>; controller: AbortController } | null = null;

    async function renderOnServer({ element, images }: Snapshot, signal: AbortSignal): Promise<Blob> {
        const uploaded = await Promise.all(images.map(async ({ data }) => ({ ...data, src: await serverUrl(data.src) })));
        const url = route('preview', { template, resize: scale.value === 1 ? 1 : 0 });

        return (await post(url, { tipTapContent: element.innerHTML, images: uploaded }, signal)).blob();
    }

    async function draw(signal: AbortSignal): Promise<Blob> {
        const content = await snapshot();
        if (!content) throw new Error('Der Editor lädt noch');

        // Scheitert das Gerät, entscheidet der Nutzer über den Server: Ungefragt verlässt nichts das Gerät.
        return engine.value === 'server' ? renderOnServer(content, signal) : renderLocally(content, scale.value);
    }

    function render(): Promise<Blob> {
        if (pending && !stale.value) return pending.promise;
        if (result.value && !stale.value) return Promise.resolve(result.value.blob);

        pending?.controller.abort();
        const controller = new AbortController();
        stale.value = false;
        loading.value = true;
        error.value = '';

        const promise = draw(controller.signal)
            .then((blob) => {
                if (controller.signal.aborted) return pending?.promise ?? blob;
                if (result.value) URL.revokeObjectURL(result.value.url);
                result.value = { blob, url: URL.createObjectURL(blob) };

                return blob;
            })
            .catch((reason: Error) => {
                if (controller.signal.aborted && pending) return pending.promise;
                stale.value = true;
                error.value = reason.message;
                throw reason;
            })
            .finally(() => {
                if (pending?.controller !== controller) return;
                pending = null;
                loading.value = false;
            });
        pending = { promise, controller };

        return promise;
    }

    /** Fehler stehen bereits in `error`. */
    const refresh = () => render().catch(() => undefined);
    const refreshSoon = useDebounceFn(refresh, 300);

    function invalidate() {
        stale.value = true;
        // Der Server startet für jedes Bild einen Browser, dort wird nur auf Wunsch neu gezeichnet.
        if (active.value && engine.value === 'local') refreshSoon();
    }

    watch([scale, engine], () => {
        stale.value = true;
        if (active.value) refresh();
    });
    watch(active, (isActive) => isActive && stale.value && refresh());
    onBeforeUnmount(() => {
        pending?.controller.abort();
        if (result.value) URL.revokeObjectURL(result.value.url);
    });

    const fileName = () => `pr0texter-${new Date().toLocaleString('sv').replace(/\D/g, '-')}.png`;

    async function save() {
        const blob = await render();
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = fileName();
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
        suggestInstall();
    }

    async function share() {
        const file = new File([await render()], fileName(), { type: 'image/png' });
        try {
            await navigator.share({ files: [file] });
            suggestInstall();
        } catch (reason) {
            if ((reason as Error).name !== 'AbortError') toast('Teilen hat nicht geklappt. Speichere das Bild stattdessen.', { tone: 'error' });
        }
    }

    async function copy() {
        try {
            // Safari verlangt das Versprechen direkt im Klick, nicht erst das fertige Bild.
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': render() })]);
            toast('Bild kopiert.');
            suggestInstall();
        } catch {
            if (!error.value) toast('Kopieren hat nicht geklappt. Speichere das Bild stattdessen.', { tone: 'error' });
        }
    }

    const canShare = ref(false);
    const canCopy = ref(false);
    if (typeof navigator !== 'undefined') {
        const probe = typeof File === 'undefined' ? null : new File([''], 'probe.png', { type: 'image/png' });
        canShare.value = !!probe && !!navigator.canShare?.({ files: [probe] });
        canCopy.value = 'clipboard' in navigator && typeof ClipboardItem !== 'undefined';
    }

    return {
        scale,
        engine,
        loading,
        stale,
        error,
        canShare,
        canCopy,
        url: computed(() => result.value?.url ?? null),
        size: computed(() => result.value?.blob.size ?? 0),
        refresh,
        invalidate,
        save: () => save().catch(() => undefined),
        share: () => share().catch(() => undefined),
        copy,
    };
}
