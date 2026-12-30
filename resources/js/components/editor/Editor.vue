<script setup lang="ts">
import { CanvasDocument, canvasImages, CanvasImages } from '@/canvas/extension';
import { CANVAS_WIDTH, PADDING_Y, placeImage } from '@/canvas/layout';
import { cloneCanvas, type Snapshot } from '@/canvas/render';
import { loadDraft, saveDraft } from '@/canvas/storage';
import { loadImage, type LoadedImage, uploadImage } from '@/canvas/upload';
import { Heading1, ImageIcon, PilcrowSquare } from '@lucide/vue';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import TextAlign from '@tiptap/extension-text-align';
import { Color, FontFamily, FontSize, TextStyle } from '@tiptap/extension-text-style';
import StarterKit from '@tiptap/starter-kit';
import { EditorContent, Editor as TiptapEditor } from '@tiptap/vue-3';
import { BubbleMenu } from '@tiptap/vue-3/menus';
import { useDebounceFn, useElementSize, useEventListener } from '@vueuse/core';
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef } from 'vue';
import CanvasImageLayer from './CanvasImageLayer.vue';
import ColorMenu from './ColorMenu.vue';
import EditorToolbar from './EditorToolbar.vue';
import ToolbarButton from './ToolbarButton.vue';

const props = defineProps<{ storageKey: string; placeholder: string }>();
const emit = defineEmits<{ change: [] }>();

const editor = shallowRef<TiptapEditor>();
const viewport = useTemplateRef<HTMLElement>('viewport');
const layer = useTemplateRef<InstanceType<typeof CanvasImageLayer>>('layer');
const bubbleInput = useTemplateRef<HTMLInputElement>('bubbleInput');
const uploads = ref(0);
const error = ref('');

/** Die Leinwand ist immer 1052px breit und wird auf schmalen Bildschirmen als Ganzes verkleinert. */
const { width: viewportWidth } = useElementSize(viewport);
const zoom = computed(() => (viewportWidth.value ? Math.min(1, viewportWidth.value / CANVAS_WIDTH) : 1));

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
const save = () => {
    if (dirty && editor.value) saveDraft(props.storageKey, editor.value.getJSON());
    dirty = false;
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
        autofocus: 'start',
        editorProps: {
            attributes: { class: 'post-canvas', spellcheck: 'true' },
            handlePaste: (_view, event) => insertFiles(event.clipboardData?.files),
            handleDrop: (_view, event, _slice, moved) => !moved && insertFiles(event.dataTransfer?.files, toCanvas(event)),
        },
        onUpdate: () => {
            dirty = true;
            saveSoon();
            emit('change');
        },
    });
    emit('change');
    importLegacyImages(draft?.legacyImages ?? []);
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

function addImage({ src, width, height }: LoadedImage, alt: string, at: { x?: number; y: number }) {
    if (!editor.value) return;
    const images = canvasImages(editor.value);
    const id = Math.random().toString(36).slice(2, 10);
    editor.value.commands.setCanvasImages([...images, { id, src, alt, wrap: 'auto', ...placeImage(images, width, height, at) }]);
    layer.value?.select(id);
}

/** Lädt Bilddateien hoch und setzt sie an den Ablagepunkt oder neben die Cursorzeile. */
function insertFiles(files: Iterable<File> | null | undefined, at?: { x: number; y: number }): boolean {
    const images = [...(files ?? [])].filter(({ type }) => type.startsWith('image/'));
    if (!images.length) return false;

    const position = at ?? cursorPosition();
    error.value = '';
    images.forEach(async (file) => {
        uploads.value++;
        try {
            addImage(await uploadImage(file), file.name, position);
        } catch (reason) {
            error.value = `"${file.name}" konnte nicht hochgeladen werden: ${(reason as Error).message}`;
        } finally {
            uploads.value--;
        }
    });

    return true;
}

/** Bilder aus alten Entwürfen übernehmen; bereits vom Server gelöschte fallen dabei weg. */
async function importLegacyImages(images: { src: string; alt: string; width: number | null }[]) {
    for (const { src, alt, width } of images) {
        const image = await loadImage(src).catch(() => null);
        if (!image) continue;
        const scale = width ? width / image.width : 1;
        addImage({ src, width: image.width * scale, height: image.height * scale }, alt, { y: PADDING_Y });
    }
}

function onBubbleFiles() {
    insertFiles(bubbleInput.value?.files);
    if (bubbleInput.value) bubbleInput.value.value = '';
}

function reset() {
    if (!confirm('Inhalt zurücksetzen?')) return;
    editor.value?.chain().setCanvasImages([]).setContent('<p></p>').focus().run();
}

defineExpose({
    snapshot: (): Snapshot | null =>
        editor.value ? { element: cloneCanvas(editor.value.view.dom), images: layer.value?.loadedImages() ?? [] } : null,
});
</script>

<template>
    <div class="bg-background overflow-clip rounded-lg border">
        <template v-if="editor">
            <EditorToolbar :editor="editor" :uploading="uploads > 0" @images="insertFiles" @reset="reset" />

            <BubbleMenu :editor="editor" :options="{ placement: 'bottom' }" class="z-20">
                <div class="bg-background flex items-center gap-1 rounded-lg border p-1 shadow-lg">
                    <ToolbarButton label="Fett" @click="editor.chain().focus().toggleBold().run()"
                        ><strong class="size-4 leading-4">B</strong></ToolbarButton
                    >
                    <ToolbarButton label="Absatz" @click="editor.chain().focus().setParagraph().run()"
                        ><PilcrowSquare class="size-4"
                    /></ToolbarButton>
                    <ToolbarButton label="Überschrift 1" @click="editor.chain().focus().toggleHeading({ level: 1 }).run()">
                        <Heading1 class="size-4" />
                    </ToolbarButton>
                    <ColorMenu :editor="editor" />
                    <ToolbarButton label="Bild einfügen" @click="bubbleInput?.click()"><ImageIcon class="size-4" /></ToolbarButton>
                    <input ref="bubbleInput" type="file" accept="image/*" multiple class="hidden" @change="onBubbleFiles" />
                </div>
            </BubbleMenu>
        </template>

        <p v-if="error" role="alert" class="text-destructive border-b px-4 py-2 text-sm">{{ error }}</p>

        <div ref="viewport" class="min-h-60 overflow-hidden bg-[#161618] contain-inline-size">
            <div class="relative" :style="{ width: `${CANVAS_WIDTH}px`, zoom, '--canvas-zoom': zoom }">
                <EditorContent v-if="editor" :editor="editor" />
                <CanvasImageLayer v-if="editor" ref="layer" :editor="editor" :zoom="zoom" />
            </div>
        </div>
    </div>
</template>
