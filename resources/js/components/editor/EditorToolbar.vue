<script setup lang="ts">
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import {
    AlignCenter,
    AlignJustify,
    AlignLeft,
    AlignRight,
    Bold,
    Code,
    Grid2X2,
    Heading1,
    Heading2,
    Heading3,
    ImageIcon,
    Italic,
    List,
    ListOrdered,
    Loader2,
    Minus,
    PilcrowSquare,
    Quote,
    Redo,
    Strikethrough,
    TableIcon,
    Trash2,
    Underline,
    Undo,
    X,
} from '@lucide/vue';
import type { ChainedCommands, Editor } from '@tiptap/vue-3';
import { type Component, useTemplateRef } from 'vue';
import ColorMenu from './ColorMenu.vue';
import { fontFamilyOptions, fontSizeOptions } from './options';
import ToolbarButton from './ToolbarButton.vue';
import { useEditorState } from './useEditorState';

const props = defineProps<{ editor: Editor; uploading: boolean }>();
const emit = defineEmits<{ images: [files: File[]]; reset: [] }>();

type Tool = { name: string; label: string; icon: Component; active?: () => boolean; run: (chain: ChainedCommands) => ChainedCommands };

const { editor } = props;
const fileInput = useTemplateRef<HTMLInputElement>('fileInput');

const marks: Tool[] = [
    { name: 'bold', label: 'Fett', icon: Bold, active: () => editor.isActive('bold'), run: (c) => c.toggleBold() },
    { name: 'italic', label: 'Kursiv', icon: Italic, active: () => editor.isActive('italic'), run: (c) => c.toggleItalic() },
    { name: 'underline', label: 'Unterstrichen', icon: Underline, active: () => editor.isActive('underline'), run: (c) => c.toggleUnderline() },
    { name: 'strike', label: 'Durchgestrichen', icon: Strikethrough, active: () => editor.isActive('strike'), run: (c) => c.toggleStrike() },
    { name: 'codeBlock', label: 'Codeblock', icon: Code, active: () => editor.isActive('codeBlock'), run: (c) => c.toggleCodeBlock() },
];
const heading = (level: 1 | 2 | 3, icon: Component): Tool => ({
    name: `h${level}`,
    label: `Überschrift ${level}`,
    icon,
    active: () => editor.isActive('heading', { level }),
    run: (c) => c.toggleHeading({ level }),
});
const blocks: Tool[] = [
    { name: 'paragraph', label: 'Absatz', icon: PilcrowSquare, active: () => editor.isActive('paragraph'), run: (c) => c.setParagraph() },
    heading(1, Heading1),
    heading(2, Heading2),
    heading(3, Heading3),
];
const alignment = (name: string, label: string, icon: Component): Tool => ({
    name: `align-${name}`,
    label,
    icon,
    active: () => editor.isActive({ textAlign: name }),
    run: (c) => c.setTextAlign(name),
});
const alignments: Tool[] = [
    alignment('left', 'Linksbündig', AlignLeft),
    alignment('center', 'Zentriert', AlignCenter),
    alignment('right', 'Rechtsbündig', AlignRight),
    alignment('justify', 'Blocksatz', AlignJustify),
];
const inserts: Tool[] = [
    { name: 'bulletList', label: 'Aufzählung', icon: List, active: () => editor.isActive('bulletList'), run: (c) => c.toggleBulletList() },
    {
        name: 'orderedList',
        label: 'Nummerierung',
        icon: ListOrdered,
        active: () => editor.isActive('orderedList'),
        run: (c) => c.toggleOrderedList(),
    },
    { name: 'blockquote', label: 'Zitat', icon: Quote, active: () => editor.isActive('blockquote'), run: (c) => c.toggleBlockquote() },
    { name: 'rule', label: 'Trennlinie', icon: Minus, run: (c) => c.setHorizontalRule() },
];
const history: Tool[] = [
    { name: 'undo', label: 'Rückgängig', icon: Undo, run: (c) => c.undo() },
    { name: 'redo', label: 'Wiederholen', icon: Redo, run: (c) => c.redo() },
    { name: 'clear', label: 'Formatierung entfernen', icon: X, run: (c) => c.clearNodes().unsetAllMarks() },
];
const tableActions: { label: string; run: (chain: ChainedCommands) => ChainedCommands }[][] = [
    [
        { label: 'Spalte davor einfügen', run: (c) => c.addColumnBefore() },
        { label: 'Spalte danach einfügen', run: (c) => c.addColumnAfter() },
        { label: 'Spalte löschen', run: (c) => c.deleteColumn() },
    ],
    [
        { label: 'Zeile davor einfügen', run: (c) => c.addRowBefore() },
        { label: 'Zeile danach einfügen', run: (c) => c.addRowAfter() },
        { label: 'Zeile löschen', run: (c) => c.deleteRow() },
    ],
    [
        { label: 'Header umschalten', run: (c) => c.toggleHeaderCell() },
        { label: 'Zellen verbinden/teilen', run: (c) => c.mergeOrSplit() },
        { label: 'Tabellenränder umschalten', run: (c) => c.updateAttributes('table', { borderless: !editor.getAttributes('table').borderless }) },
    ],
];

const toggles = [...marks, ...blocks, ...alignments, ...inserts].filter((tool) => tool.active);
const state = useEditorState<Record<string, boolean>>(editor, () => ({
    ...Object.fromEntries(toggles.map((tool) => [tool.name, tool.active!()])),
    table: editor.isActive('table'),
}));

const run = (tool: Pick<Tool, 'run'>) => tool.run(editor.chain().focus()).run();

function onFiles(event: Event) {
    const input = event.target as HTMLInputElement;
    emit('images', [...(input.files ?? [])]);
    input.value = '';
}
</script>

<template>
    <div class="bg-background sticky top-0 z-10 flex flex-wrap gap-1 border-b px-1 py-4">
        <template v-for="group in [marks, blocks]" :key="group[0].name">
            <div class="flex shrink-0 gap-1">
                <ToolbarButton v-for="tool in group" :key="tool.name" :label="tool.label" :active="state[tool.name]" @click="run(tool)">
                    <component :is="tool.icon" class="size-4" />
                </ToolbarButton>
            </div>
            <Separator orientation="vertical" class="mx-1 h-8" />
        </template>

        <ColorMenu :editor="editor" />

        <DropdownMenu>
            <DropdownMenuTrigger as-child>
                <ToolbarButton label="Schriftgröße"><span class="size-4">A</span></ToolbarButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent @close-auto-focus.prevent>
                <DropdownMenuItem
                    v-for="size in fontSizeOptions"
                    :key="size.value"
                    class="cursor-pointer justify-center"
                    @select="editor.chain().focus().setFontSize(size.value).run()"
                >
                    {{ size.name }}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
            <DropdownMenuTrigger as-child>
                <ToolbarButton label="Schriftart"><span class="size-4">F</span></ToolbarButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent @close-auto-focus.prevent>
                <DropdownMenuItem
                    v-for="family in fontFamilyOptions"
                    :key="family.value"
                    class="cursor-pointer justify-center"
                    :style="{ fontFamily: family.value }"
                    @select="editor.chain().focus().setFontFamily(family.value).run()"
                >
                    {{ family.name }}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>

        <div class="flex shrink-0 gap-1">
            <ToolbarButton v-for="tool in alignments" :key="tool.name" :label="tool.label" :active="state[tool.name]" @click="run(tool)">
                <component :is="tool.icon" class="size-4" />
            </ToolbarButton>
        </div>

        <Separator orientation="vertical" class="mx-1 h-8" />

        <DropdownMenu>
            <DropdownMenuTrigger as-child>
                <ToolbarButton label="Tabelle" :active="state.table"><TableIcon class="size-4" /></ToolbarButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent @close-auto-focus.prevent>
                <div class="flex flex-col gap-1 p-2">
                    <Button variant="outline" size="sm" @click="run({ run: (c) => c.insertTable({ rows: 3, cols: 3, withHeaderRow: true }) })">
                        <Grid2X2 class="mr-2 size-4" />
                        Tabelle einfügen
                    </Button>
                    <template v-if="state.table">
                        <template v-for="group in tableActions" :key="group[0].label">
                            <Separator class="my-1" />
                            <Button v-for="action in group" :key="action.label" variant="outline" size="sm" @click="run(action)">
                                {{ action.label }}
                            </Button>
                        </template>
                        <Separator class="my-1" />
                        <Button variant="destructive" size="sm" @click="run({ run: (c) => c.deleteTable() })">
                            <Trash2 class="mr-2 size-4" />
                            Tabelle löschen
                        </Button>
                    </template>
                </div>
            </DropdownMenuContent>
        </DropdownMenu>

        <div class="flex shrink-0 gap-1">
            <ToolbarButton v-for="tool in inserts" :key="tool.name" :label="tool.label" :active="state[tool.name]" @click="run(tool)">
                <component :is="tool.icon" class="size-4" />
            </ToolbarButton>
            <ToolbarButton label="Bild einfügen" :disabled="uploading" @click="fileInput?.click()">
                <Loader2 v-if="uploading" class="size-4 animate-spin" />
                <ImageIcon v-else class="size-4" />
            </ToolbarButton>
            <input ref="fileInput" type="file" accept="image/*" multiple class="hidden" data-testid="image-input" @change="onFiles" />
        </div>

        <div class="grow" />

        <div class="flex gap-1">
            <ToolbarButton v-for="tool in history" :key="tool.name" :label="tool.label" @click="run(tool)">
                <component :is="tool.icon" class="size-4" />
            </ToolbarButton>
            <Button variant="ghost" type="button" size="sm" @click="emit('reset')">Zurücksetzen</Button>
        </div>
    </div>
</template>
