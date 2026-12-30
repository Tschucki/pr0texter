<script setup lang="ts">
import { CanvasDocument, canvasImages, CanvasImages } from '@/canvas/extension';
import { removeUnusedImages } from '@/canvas/files';
import { CANVAS_WIDTH, PADDING_Y, placeImage } from '@/canvas/layout';
import { cloneCanvas, type Snapshot } from '@/canvas/render';
import { loadDraft, saveDraft } from '@/canvas/storage';
import { importImage, type ImportedImage } from '@/canvas/upload';
import { toast } from '@/composables/useToast';
import { receiveIncoming } from '@/pwa/incoming';
import { takeNewPost } from '@/pwa/launch';
import { Images } from '@lucide/vue';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import TextAlign from '@tiptap/extension-text-align';
import { Color, FontFamily, FontSize, TextStyle } from '@tiptap/extension-text-style';
import StarterKit from '@tiptap/starter-kit';
import { EditorContent, Editor as TiptapEditor } from '@tiptap/vue-3';
import { useDebounceFn, useElementSize, useEventListener } from '@vueuse/core';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, watchEffect } from 'vue';
import CanvasImageLayer from './CanvasImageLayer.vue';
import EditorToolbar from './EditorToolbar.vue';
import MobileBar from './MobileBar.vue';
import type { EditorMode } from './types';

const props = defineProps<{ storageKey: string; placeholder: string; compact: boolean }>();
const emit = defineEmits<{ change: [] }>();
const mode = defineModel<EditorMode>('mode', { required: true });

const editor = shallowRef<TiptapEditor>();
const viewport = useTemplateRef<HTMLElement>('viewport');
const layer = useTemplateRef<InstanceType<typeof CanvasImageLayer>>('layer');
const fileInput = useTemplateRef<HTMLInputElement>('fileInput');
const selectedImage = ref<string | null>(null);
const importing = ref(0);

/** Schriftgröße beim Schreiben auf dem Handy: 24px auf der Leinwand werden zu gut lesbaren 17px. */
const WRITING_ZOOM = 0.7;

/**
 * Die Leinwand ist immer 1052px breit und wird auf schmalen Bildschirmen als Ganzes verkleinert. Beim Schreiben auf
 * dem Handy bricht der Text dagegen in Bildschirmbreite um, sonst wäre er unlesbar klein.
 */
const { width: viewportWidth } = useElementSize(viewport);
const writing = computed(() => props.compact && mode.value === 'text');
const zoom = computed(() => {
    if (writing.value) return WRITING_ZOOM;

    return viewportWidth.value ? Math.min(1, viewportWidth.value / CANVAS_WIDTH) : 1;
});
const stageWidth = computed(() => (writing.value ? viewportWidth.value / WRITING_ZOOM : CANVAS_WIDTH));
const imageCount = ref(0);

// Beim Anordnen soll ein Tipp auf Text keine Tastatur öffnen.
watchEffect(() => editor.value?.setEditable(!props.compact || mode.value === 'text', false));

const BorderlessTable = Table.extend({
    addAttributes() {
        return {
            ...this.parent?.(),
            borderless: {
                default: false,
                parseHTML: (element: HTMLElement) => element.classList.contains('no-borders'),
                renderHTML: ({ borderless }: { borderless: boolean }) => (borderless ? { class: 'no-borders' } : {}),
            },
        };
    },
});

let dirty = false;
let saveFailed = false;
const save = () => {
    if (!dirty || !editor.value) return;
    dirty = false;
    const failed = !saveDraft(props.storageKey, editor.value.getJSON());
    if (failed && !saveFailed) toast('Der Entwurf kann nicht gespeichert werden, der Speicher des Browsers ist voll.', { tone: 'error' });
    saveFailed = failed;
};
const saveSoon = useDebounceFn(save, 400);

onMounted(() => {
    const draft = loadDraft(props.storageKey);

    editor.value = new TiptapEditor({
        extensions: [
            CanvasDocument,
            CanvasImages,
            StarterKit.configure({ document: false, heading: { levels: [1, 2, 3] }, link: false, trailingNode: false }),
            TextAlign.configure({ types: ['heading', 'paragraph', 'codeBlock'] }),
            TextStyle.configure({ mergeNestedSpanStyles: true }),
            FontFamily,
            FontSize,
            Color,
            BorderlessTable.configure({ resizable: true, renderWrapper: true }),
            TableRow,
            TableHeader,
            TableCell,
        ],
        content: draft?.content ?? props.placeholder,
        // Am Handy würde der Fokus sofort die Tastatur öffnen.
        autofocus: props.compact ? false : 'start',
        editorProps: {
            // Platz für Kopfzeile und Werkzeugleisten, damit der Cursor beim Tippen nie darunter verschwindet.
            scrollThreshold: { top: 130, right: 0, bottom: 90, left: 0 },
            scrollMargin: { top: 140, right: 0, bottom: 110, left: 0 },
            attributes: { class: 'post-canvas', spellcheck: 'true' },
            handlePaste: (_view, event) => insertFiles(event.clipboardData?.files),
            handleDrop: (_view, event, _slice, moved) => !moved && insertFiles(event.dataTransfer?.files, toCanvas(event)),
        },
        onUpdate: () => {
            dirty = true;
            saveSoon();
            emit('change');
        },
        onTransaction: ({ editor }) => {
            imageCount.value = canvasImages(editor).length;
        },
    });
    imageCount.value = canvasImages(editor.value).length;
    emit('change');
    importLegacyImages(draft?.legacyImages ?? []);
    removeUnusedImages().catch(() => undefined);

    if (takeNewPost()) reset();
    receiveIncoming(insertFiles, insertText);
});

useEventListener('pagehide', save);
onBeforeUnmount(() => {
    save();
    editor.value?.destroy();
});

function toCanvas({ clientX, clientY }: { clientX: number; clientY: number }) {
    const box = editor.value!.view.dom.getBoundingClientRect();
    const scale = box.width / CANVAS_WIDTH;

    return { x: (clientX - box.left) / scale, y: (clientY - box.top) / scale };
}

/** Höhe der Zeile, in der der Cursor steht. */
function cursorPosition() {
    const { view, state } = editor.value!;
    const { left, top } = view.coordsAtPos(state.selection.from);

    return { y: Math.max(PADDING_Y, toCanvas({ clientX: left, clientY: top }).y) };
}

function addImage({ src, width, height, persisted }: ImportedImage, alt: string, at: { x?: number; y: number }) {
    if (!editor.value) return;
    const images = canvasImages(editor.value);
    const id = Math.random().toString(36).slice(2, 10);
    editor.value.commands.setCanvasImages([...images, { id, src, alt, wrap: 'auto', ...placeImage(images, width, height, at) }]);
    if (!persisted) toast('Kein Speicherplatz: Dieses Bild ist nach dem Neuladen weg.', { tone: 'error' });

    return id;
}

/** Übernimmt Bilddateien an den Ablagepunkt oder neben die Cursorzeile. */
function insertFiles(files: Iterable<File> | null | undefined, at?: { x: number; y: number }): boolean {
    const images = [...(files ?? [])].filter(({ type }) => type.startsWith('image/'));
    if (images.length) placeFiles(images, at);

    return images.length > 0;
}

async function placeFiles(files: File[], at?: { x: number; y: number }) {
    // Nur auf der echten Leinwand gibt es eine Position, an der das Bild landen kann.
    if (props.compact) mode.value = 'layout';
    await nextTick();
    const position = at ?? cursorPosition();

    await Promise.all(
        files.map(async (file) => {
            importing.value++;
            try {
                const id = addImage(await importImage(file), file.name, position);
                if (id) (await layer.value?.select(id))?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            } catch (reason) {
                toast(`"${file.name}" konnte nicht eingefügt werden: ${(reason as Error).message}`, { tone: 'error' });
            } finally {
                importing.value--;
            }
        }),
    );
}

/** Hängt geteilten Text ans Ende an. */
function insertText(text: string) {
    const paragraphs = text.split(/\n+/).map((line) => ({ type: 'paragraph', content: line ? [{ type: 'text', text: line }] : [] }));
    editor.value?.commands.insertContentAt(editor.value.state.doc.content.size, paragraphs);
}

/** Bilder aus alten Entwürfen auf das Gerät holen; bereits vom Server gelöschte fallen dabei weg. */
async function importLegacyImages(images: { src: string; alt: string; width: number | null }[]) {
    for (const { src, alt, width } of images) {
        const image = await fetch(src)
            .then((response) => (response.ok ? response.blob() : Promise.reject()))
            .then(importImage)
            .catch(() => null);
        if (!image) continue;
        const scale = width ? width / image.width : 1;
        addImage({ ...image, width: image.width * scale, height: image.height * scale }, alt, { y: PADDING_Y });
    }
}

function pickImages() {
    fileInput.value?.click();
}

function onPicked(event: Event) {
    const input = event.target as HTMLInputElement;
    insertFiles([...(input.files ?? [])]);
    input.value = '';
}

function reset() {
    editor.value?.chain().setCanvasImages([]).setContent('<p></p>').run();
    toast('Neuer Post begonnen.', { action: { label: 'Rückgängig', run: () => editor.value?.commands.undo() } });
}

defineExpose({
    reset,
    snapshot: async (): Promise<Snapshot | null> => {
        const images = (await layer.value?.loadedImages()) ?? [];

        return editor.value ? { element: cloneCanvas(editor.value.view.dom), images } : null;
    },
});
</script>

<template>
    <div>
        <div
            v-if="editor && !compact"
            class="bg-card sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 mb-4 rounded-lg border shadow-lg shadow-black/30"
        >
            <EditorToolbar :editor="editor" :importing="importing > 0" @pick-images="pickImages" />
        </div>
        <input ref="fileInput" type="file" accept="image/*" multiple class="hidden" data-testid="image-input" @change="onPicked" />

        <div
            ref="viewport"
            :class="[
                'min-h-60 overflow-hidden contain-inline-size',
                { 'rounded-lg border': !compact },
                { 'bg-canvas': writing, 'p-3': compact && !writing },
            ]"
        >
            <div :class="['relative', { 'is-writing': writing }]" :style="{ width: `${stageWidth}px`, zoom, '--canvas-zoom': zoom }">
                <EditorContent v-if="editor" :editor="editor" />
                <CanvasImageLayer
                    v-if="editor"
                    v-show="!writing"
                    ref="layer"
                    v-model:selected="selectedImage"
                    :editor="editor"
                    :zoom="zoom"
                    :compact="compact"
                />
            </div>
        </div>

        <template v-if="editor && compact">
            <button
                v-if="writing && imageCount"
                type="button"
                class="text-muted-foreground flex w-full items-center justify-center gap-2 px-4 py-3 text-sm"
                @click="mode = 'layout'"
            >
                <Images class="size-4" />
                {{ imageCount === 1 ? '1 Bild' : `${imageCount} Bilder` }} im Layout ansehen
            </button>
            <MobileBar v-model:selected="selectedImage" :editor="editor" :mode="mode" :importing="importing > 0" @pick-images="pickImages" />
        </template>
    </div>
</template>
