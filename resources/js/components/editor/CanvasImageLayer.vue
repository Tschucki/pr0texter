<script setup lang="ts">
import { canvasImages, previewWrap } from '@/canvas/extension';
import {
    CANVAS_WIDTH,
    type CanvasImage,
    CONTENT_WIDTH,
    type Corner,
    type Guides,
    moveImage,
    PADDING_X,
    resizeImage,
    type Wrap,
} from '@/canvas/layout';
import { AlignHorizontalJustifyCenter, AlignHorizontalJustifyEnd, AlignHorizontalJustifyStart, StretchHorizontal, Trash2 } from '@lucide/vue';
import type { Editor } from '@tiptap/vue-3';
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, shallowRef, useTemplateRef } from 'vue';

const props = defineProps<{ editor: Editor; zoom: number }>();

const SNAP_DISTANCE = 8;
const TOOLBAR_WIDTH = 372;
const TOOLBAR_HEIGHT = 48;
const corners: Corner[] = ['nw', 'ne', 'sw', 'se'];
const wrapOptions: { value: Wrap; label: string }[] = [
    { value: 'auto', label: 'Text: automatisch' },
    { value: 'left', label: 'Text nur links' },
    { value: 'right', label: 'Text nur rechts' },
    { value: 'none', label: 'Text nicht daneben' },
];

const layer = useTemplateRef<HTMLElement>('layer');
const images = shallowRef(canvasImages(props.editor));
const selectedId = ref<string | null>(null);
const draft = shallowRef<CanvasImage | null>(null);
const guides = shallowRef<Guides>({ x: null, y: null });
const broken = reactive(new Set<string>());

const visible = computed(() => images.value.map((image) => (image.id === draft.value?.id ? draft.value : image)));
const selected = computed(() => visible.value.find(({ id }) => id === selectedId.value) ?? null);
const toolbar = computed(() => {
    if (!selected.value) return null;
    const { x, y, width, height } = selected.value;
    const size = { width: Math.min(TOOLBAR_WIDTH / props.zoom, CANVAS_WIDTH), height: TOOLBAR_HEIGHT / props.zoom };

    return {
        width: `${size.width}px`,
        left: `${Math.min(Math.max(x + width / 2 - size.width / 2, 0), CANVAS_WIDTH - size.width)}px`,
        top: `${y >= size.height ? y - size.height : y + height + 8 / props.zoom}px`,
    };
});

const syncImages = () => {
    images.value = canvasImages(props.editor);
};
const deselect = (event: PointerEvent) => {
    if (!layer.value?.contains(event.target as Node)) selectedId.value = null;
};

let cancelDrag: (() => void) | null = null;

onMounted(() => {
    props.editor.on('transaction', syncImages);
    document.addEventListener('pointerdown', deselect);
});
onBeforeUnmount(() => {
    cancelDrag?.();
    props.editor.off('transaction', syncImages);
    document.removeEventListener('pointerdown', deselect);
});

const others = (id: string) => images.value.filter((image) => image.id !== id);

function update(image: CanvasImage) {
    props.editor.commands.setCanvasImages(images.value.map((current) => (current.id === image.id ? image : current)));
}

function remove(id: string) {
    selectedId.value = null;
    props.editor.chain().setCanvasImages(others(id)).focus().run();
}

async function select(id: string) {
    selectedId.value = id;
    await nextTick();
    layer.value?.querySelector<HTMLElement>(`[data-image-id="${id}"]`)?.focus({ preventScroll: true });
}

/** Verschieben (ohne Ecke) oder Skalieren (mit Ecke). Erst beim Loslassen entsteht ein Undo-Schritt. */
function startDrag(event: PointerEvent, image: CanvasImage, corner?: Corner) {
    if (event.button !== 0 || !layer.value) return;
    event.stopPropagation();
    cancelDrag?.();
    select(image.id);

    const target = event.currentTarget as HTMLElement;
    const toCanvas = ({ clientX, clientY }: PointerEvent) => {
        const box = layer.value!.getBoundingClientRect();
        const scale = box.width / CANVAS_WIDTH;

        return { x: (clientX - box.left) / scale, y: (clientY - box.top) / scale };
    };
    const start = toCanvas(event);
    let last = event;
    let frame = 0;
    let moved = false;

    const apply = () => {
        frame = 0;
        const pointer = toCanvas(last);
        const threshold = last.altKey ? 0 : SNAP_DISTANCE / props.zoom;
        const result = corner
            ? resizeImage(image, corner, pointer, others(image.id), threshold)
            : moveImage(image, image.x + pointer.x - start.x, image.y + pointer.y - start.y, others(image.id), threshold);
        draft.value = result.image;
        guides.value = result.guides;
        previewWrap(props.editor, visible.value);
    };
    const schedule = () => {
        frame ||= requestAnimationFrame(apply);
    };
    const onMove = (move: PointerEvent) => {
        if (!moved && Math.hypot(move.clientX - event.clientX, move.clientY - event.clientY) < 4) return;
        moved = true;
        last = move;
        schedule();
    };
    const onScroll = () => moved && schedule();
    const finish = (commit: boolean) => {
        if (frame) {
            cancelAnimationFrame(frame);
            if (commit) apply();
        }
        target.removeEventListener('pointermove', onMove);
        target.removeEventListener('pointerup', onUp);
        target.removeEventListener('pointercancel', onCancel);
        window.removeEventListener('scroll', onScroll, true);
        cancelDrag = null;

        const result = draft.value;
        draft.value = null;
        guides.value = { x: null, y: null };
        if (commit && result) update(result);
        else if (moved) previewWrap(props.editor, images.value);
    };
    const onUp = () => finish(true);
    const onCancel = () => finish(false);

    cancelDrag = onCancel;
    target.setPointerCapture(event.pointerId);
    target.addEventListener('pointermove', onMove);
    target.addEventListener('pointerup', onUp);
    target.addEventListener('pointercancel', onCancel);
    window.addEventListener('scroll', onScroll, true);
}

const keyMoves: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

function onKeydown(event: KeyboardEvent, image: CanvasImage) {
    const mod = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();

    if (keyMoves[event.key]) {
        const [x, y] = keyMoves[event.key].map((direction) => direction * (event.shiftKey ? 10 : 1));
        update(moveImage(image, image.x + x, image.y + y, []).image);
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
        remove(image.id);
    } else if (event.key === 'Escape') {
        if (cancelDrag) cancelDrag();
        else {
            selectedId.value = null;
            props.editor.commands.focus();
        }
    } else if (mod && (key === 'y' || (key === 'z' && event.shiftKey))) {
        props.editor.commands.redo();
    } else if (mod && key === 'z') {
        props.editor.commands.undo();
    } else {
        return;
    }
    event.preventDefault();
}

function align(image: CanvasImage, position: 'left' | 'center' | 'right') {
    const x = { left: PADDING_X, center: Math.round((CANVAS_WIDTH - image.width) / 2), right: CANVAS_WIDTH - PADDING_X - image.width }[position];
    update({ ...image, x: Math.max(0, x) });
}

function fillWidth(image: CanvasImage) {
    update({ ...image, x: PADDING_X, width: CONTENT_WIDTH, height: Math.round((image.height / image.width) * CONTENT_WIDTH) });
}

defineExpose({
    select,
    /** Geladene Bilder samt DOM-Element, damit die Bildgenerierung nichts erneut laden muss. */
    loadedImages: () =>
        images.value.flatMap((data) => {
            const element = layer.value?.querySelector<HTMLImageElement>(`[data-image-id="${data.id}"] img`);

            return element && !broken.has(data.src) ? [{ data, element }] : [];
        }),
});
</script>

<template>
    <div ref="layer" class="canvas-layer">
        <div
            v-for="image in visible"
            :key="image.id"
            :data-image-id="image.id"
            :class="['canvas-layer-image', { 'is-selected': image.id === selectedId }]"
            :style="{ left: `${image.x}px`, top: `${image.y}px`, width: `${image.width}px`, height: `${image.height}px` }"
            tabindex="0"
            role="group"
            :aria-label="`Bild ${image.alt}. Mit Pfeiltasten verschieben, mit Entf löschen.`"
            @focus="selectedId = image.id"
            @pointerdown="startDrag($event, image)"
            @keydown="onKeydown($event, image)"
        >
            <div v-if="broken.has(image.src)" class="canvas-layer-missing">Bild nicht mehr auf dem Server. Bitte löschen und neu hochladen.</div>
            <img v-else :src="image.src" :alt="image.alt" draggable="false" @error="broken.add(image.src)" />
            <template v-if="image.id === selectedId">
                <span
                    v-for="corner in corners"
                    :key="corner"
                    :data-corner="corner"
                    :class="['canvas-layer-handle', corner]"
                    @pointerdown="startDrag($event, image, corner)"
                />
            </template>
        </div>

        <div v-if="guides.x !== null" class="canvas-layer-guide inset-y-0 w-px" :style="{ left: `${guides.x}px` }" />
        <div v-if="guides.y !== null" class="canvas-layer-guide inset-x-0 h-px" :style="{ top: `${guides.y}px` }" />

        <div v-if="selected && toolbar && !draft" class="absolute" :style="toolbar">
            <div class="canvas-layer-toolbar" role="toolbar" aria-label="Bild bearbeiten">
                <button type="button" title="Links ausrichten" aria-label="Links ausrichten" @click="align(selected, 'left')">
                    <AlignHorizontalJustifyStart class="size-4" />
                </button>
                <button type="button" title="Zentrieren" aria-label="Zentrieren" @click="align(selected, 'center')">
                    <AlignHorizontalJustifyCenter class="size-4" />
                </button>
                <button type="button" title="Rechts ausrichten" aria-label="Rechts ausrichten" @click="align(selected, 'right')">
                    <AlignHorizontalJustifyEnd class="size-4" />
                </button>
                <button type="button" title="Volle Breite" aria-label="Volle Breite" @click="fillWidth(selected)">
                    <StretchHorizontal class="size-4" />
                </button>
                <select
                    :value="selected.wrap"
                    aria-label="Textumfluss"
                    @change="update({ ...selected, wrap: ($event.target as HTMLSelectElement).value as Wrap })"
                >
                    <option v-for="option in wrapOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
                </select>
                <button type="button" title="Bild löschen" aria-label="Bild löschen" class="text-destructive" @click="remove(selected.id)">
                    <Trash2 class="size-4" />
                </button>
            </div>
        </div>
    </div>
</template>
