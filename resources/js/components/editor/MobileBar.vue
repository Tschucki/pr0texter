<script setup lang="ts">
import { alignImage, type CanvasImage, fillWidth } from '@/canvas/layout';
import {
    AlignHorizontalJustifyCenter,
    AlignHorizontalJustifyEnd,
    AlignHorizontalJustifyStart,
    AlignLeft,
    ImagePlus,
    Loader2,
    StretchHorizontal,
    TableIcon,
    TextWrap,
    Trash2,
    Type,
} from '@lucide/vue';
import type { Editor } from '@tiptap/vue-3';
import { useEventListener } from '@vueuse/core';
import { type Component, computed, ref, useTemplateRef, watch } from 'vue';
import ColorIcon from './ColorIcon.vue';
import { colorOptions, fontFamilyOptions, fontSizeOptions, wrapOptions } from './options';
import { alignments, blocks, clearFormatting, deleteTable, history, insertTable, marks, runTool, styles, tableActions, useToolState } from './tools';
import ToolbarButton from './ToolbarButton.vue';
import { useCanvasImages } from './useCanvasImages';
import type { EditorMode } from './types';

/** Werkzeuge am unteren Rand, in Daumenreichweite und direkt über der Bildschirmtastatur. */
type Panel = 'text' | 'color' | 'block' | 'table' | 'wrap';

const props = defineProps<{ editor: Editor; mode: EditorMode; importing: boolean }>();
const emit = defineEmits<{ pickImages: [] }>();
const selectedId = defineModel<string | null>('selected', { required: true });

const { editor } = props;
const state = useToolState(editor);
const { images, update, remove } = useCanvasImages(editor);
const image = computed(() => images.value.find(({ id }) => id === selectedId.value) ?? null);

const bar = useTemplateRef<HTMLElement>('bar');
const panel = ref<Panel | null>(null);
const toggle = (name: Panel) => {
    panel.value = panel.value === name ? null : name;
};

watch(
    () => [props.mode, selectedId.value],
    () => (panel.value = null),
);
useEventListener('pointerdown', ({ target }) => {
    if (!bar.value?.contains(target as Node)) panel.value = null;
});

const panels: { name: Panel; label: string; icon: Component | null }[] = [
    { name: 'text', label: 'Schrift', icon: Type },
    { name: 'color', label: 'Schriftfarbe', icon: null },
    { name: 'block', label: 'Ausrichtung und Listen', icon: AlignLeft },
    { name: 'table', label: 'Tabelle', icon: TableIcon },
];
const placements: { label: string; icon: Component; apply: (image: CanvasImage) => CanvasImage }[] = [
    { label: 'Links ausrichten', icon: AlignHorizontalJustifyStart, apply: (current) => alignImage(current, 'left') },
    { label: 'Zentrieren', icon: AlignHorizontalJustifyCenter, apply: (current) => alignImage(current, 'center') },
    { label: 'Rechts ausrichten', icon: AlignHorizontalJustifyEnd, apply: (current) => alignImage(current, 'right') },
    { label: 'Volle Breite', icon: StretchHorizontal, apply: fillWidth },
];
</script>

<template>
    <!-- mousedown abfangen, damit der Text den Fokus behält und die Tastatur offen bleibt. -->
    <div ref="bar" class="mobile-bar" @mousedown.prevent>
        <div v-if="panel" class="max-h-[42dvh] overflow-y-auto overscroll-contain border-b p-3">
            <div v-if="panel === 'text'" class="space-y-3">
                <div class="grid grid-cols-4 gap-1.5">
                    <button
                        v-for="tool in styles"
                        :key="tool.name"
                        type="button"
                        class="chip h-12 px-1 text-xs"
                        :aria-pressed="state.active[tool.name]"
                        :aria-label="tool.label"
                        @click="runTool(editor, tool)"
                    >
                        {{ tool.name === 'paragraph' ? 'Absatz' : `Titel ${tool.name.slice(1)}` }}
                    </button>
                </div>
                <div class="grid grid-cols-5 gap-1.5">
                    <button
                        v-for="tool in [...marks, clearFormatting]"
                        :key="tool.name"
                        type="button"
                        class="chip h-11"
                        :aria-pressed="state.active[tool.name]"
                        :aria-label="tool.label"
                        @click="runTool(editor, tool)"
                    >
                        <component :is="tool.icon" />
                    </button>
                </div>
                <div class="grid grid-cols-5 gap-1.5" role="group" aria-label="Schriftgröße">
                    <button
                        v-for="size in fontSizeOptions"
                        :key="size.value"
                        type="button"
                        class="chip h-11 px-0.5 text-xs"
                        :aria-pressed="state.size === size.name"
                        @click="editor.chain().focus().setFontSize(size.value).run()"
                    >
                        {{ size.name }}
                    </button>
                </div>
                <div class="grid grid-cols-3 gap-1.5" role="group" aria-label="Schriftart">
                    <button
                        v-for="font in fontFamilyOptions"
                        :key="font.value"
                        type="button"
                        class="chip h-11 px-1 text-xs"
                        :style="{ fontFamily: font.value }"
                        :aria-pressed="state.font === font.name"
                        @click="editor.chain().focus().setFontFamily(font.value).run()"
                    >
                        {{ font.name }}
                    </button>
                </div>
            </div>

            <div v-else-if="panel === 'color'" class="grid grid-cols-7 justify-items-center gap-y-1" role="group" aria-label="Schriftfarbe">
                <button
                    v-for="color in colorOptions"
                    :key="color.name"
                    type="button"
                    class="flex size-11 items-center justify-center"
                    :aria-label="color.name"
                    :aria-pressed="state.color === color.value"
                    @click="editor.chain().focus().setColor(color.value).run()"
                >
                    <span
                        :class="[
                            'size-8 rounded-full border border-white/15',
                            { 'outline-brand outline-2 outline-offset-2': state.color === color.value },
                        ]"
                        :style="{ backgroundColor: color.value }"
                    />
                </button>
            </div>

            <div v-else-if="panel === 'block'" class="space-y-3">
                <div class="grid grid-cols-4 gap-1.5">
                    <button
                        v-for="tool in alignments"
                        :key="tool.name"
                        type="button"
                        class="chip h-11"
                        :aria-pressed="state.active[tool.name]"
                        :aria-label="tool.label"
                        @click="runTool(editor, tool)"
                    >
                        <component :is="tool.icon" />
                    </button>
                </div>
                <div class="grid grid-cols-2 gap-1.5">
                    <button
                        v-for="tool in blocks"
                        :key="tool.name"
                        type="button"
                        class="chip h-11 justify-start px-3 text-sm"
                        :aria-pressed="state.active[tool.name]"
                        @click="runTool(editor, tool)"
                    >
                        <component :is="tool.icon" />{{ tool.label }}
                    </button>
                </div>
            </div>

            <div v-else-if="panel === 'table'" class="space-y-3">
                <button type="button" class="chip h-11 w-full text-sm" @click="runTool(editor, insertTable)">{{ insertTable.label }}</button>
                <template v-if="state.table">
                    <div class="grid grid-cols-3 gap-1.5">
                        <button
                            v-for="action in tableActions.flat()"
                            :key="action.label"
                            type="button"
                            class="chip h-11 px-1 text-xs"
                            @click="runTool(editor, action)"
                        >
                            {{ action.label }}
                        </button>
                    </div>
                    <button type="button" class="chip text-destructive h-11 w-full text-sm" @click="runTool(editor, deleteTable)">
                        <Trash2 />{{ deleteTable.label }}
                    </button>
                </template>
            </div>

            <div v-else-if="panel === 'wrap' && image" class="space-y-2">
                <p class="text-muted-foreground text-xs">Wo steht Text neben dem Bild?</p>
                <div class="grid grid-cols-2 gap-1.5">
                    <button
                        v-for="option in wrapOptions"
                        :key="option.value"
                        type="button"
                        class="chip h-11 text-sm"
                        :aria-pressed="image.wrap === option.value"
                        @click="update({ ...image, wrap: option.value })"
                    >
                        {{ option.name }}
                    </button>
                </div>
            </div>
        </div>

        <div role="toolbar" :aria-label="mode === 'layout' ? 'Bilder anordnen' : 'Text formatieren'" class="flex h-14 items-center gap-0.5 px-1.5">
            <template v-if="mode === 'layout' && image">
                <ToolbarButton
                    v-for="placement in placements"
                    :key="placement.label"
                    :label="placement.label"
                    class="bar-button"
                    @click="update(placement.apply(image))"
                >
                    <component :is="placement.icon" />
                </ToolbarButton>
                <ToolbarButton label="Textumfluss" class="bar-button" :active="panel === 'wrap'" @click="toggle('wrap')"><TextWrap /></ToolbarButton>
                <span class="grow" />
                <ToolbarButton label="Bild löschen" class="bar-button text-destructive" @click="remove(image.id)"><Trash2 /></ToolbarButton>
            </template>
            <template v-else>
                <ToolbarButton
                    label="Bild einfügen"
                    :class="mode === 'layout' ? 'text-foreground h-11 px-3' : 'bar-button'"
                    :disabled="importing"
                    @click="emit('pickImages')"
                >
                    <Loader2 v-if="importing" class="animate-spin" />
                    <ImagePlus v-else class="text-brand" />
                    <template v-if="mode === 'layout'">Bild einfügen</template>
                </ToolbarButton>
                <template v-if="mode === 'text'">
                    <ToolbarButton
                        v-for="{ name, label, icon } in panels"
                        :key="name"
                        :label="label"
                        class="bar-button"
                        :active="panel === name"
                        @click="toggle(name)"
                    >
                        <component :is="icon" v-if="icon" />
                        <ColorIcon v-else :color="state.color" />
                    </ToolbarButton>
                </template>
                <span class="grow" />
            </template>
            <ToolbarButton
                v-for="tool in history"
                :key="tool.name"
                :label="tool.label"
                class="bar-button"
                :disabled="!state[tool.name as 'undo' | 'redo']"
                @click="mode === 'layout' ? tool.run(editor.chain(), editor).run() : runTool(editor, tool)"
            >
                <component :is="tool.icon" />
            </ToolbarButton>
        </div>
    </div>
</template>
