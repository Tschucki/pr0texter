<script setup lang="ts">
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Grid2X2, ImagePlus, Loader2, TableIcon, Trash2 } from '@lucide/vue';
import type { Editor } from '@tiptap/vue-3';
import { computed } from 'vue';
import ColorMenu from './ColorMenu.vue';
import { fontFamilyOptions, fontSizeOptions } from './options';
import ToolbarButton from './ToolbarButton.vue';
import ToolbarSelect from './ToolbarSelect.vue';
import { alignments, blocks, clearFormatting, deleteTable, history, insertTable, marks, runTool, styles, tableActions, useToolState } from './tools';

const props = defineProps<{ editor: Editor; importing: boolean }>();
const emit = defineEmits<{ pickImages: [] }>();

const { editor } = props;
const state = useToolState(editor);
const alignment = computed(() => alignments.find(({ name }) => state.active[name]) ?? alignments[0]);
</script>

<template>
    <div role="toolbar" aria-label="Text formatieren" class="flex flex-wrap items-center gap-x-0.5 gap-y-1 p-1.5">
        <ToolbarButton
            v-for="tool in history"
            :key="tool.name"
            :label="tool.label"
            :disabled="!state[tool.name as 'undo' | 'redo']"
            @click="runTool(editor, tool)"
        >
            <component :is="tool.icon" />
        </ToolbarButton>
        <span class="toolbar-divider" />

        <ToolbarSelect label="Absatzformat" :value="state.style" width="w-32">
            <DropdownMenuItem v-for="tool in styles" :key="tool.name" class="cursor-pointer" @select="runTool(editor, tool)">
                <component :is="tool.icon" />{{ tool.label }}
            </DropdownMenuItem>
        </ToolbarSelect>
        <ToolbarSelect label="Schriftart" :value="state.font" width="w-28">
            <DropdownMenuItem
                v-for="font in fontFamilyOptions"
                :key="font.value"
                class="cursor-pointer"
                :style="{ fontFamily: font.value }"
                @select="editor.chain().focus().setFontFamily(font.value).run()"
            >
                {{ font.name }}
            </DropdownMenuItem>
        </ToolbarSelect>
        <ToolbarSelect label="Schriftgröße" :value="state.size" width="w-24">
            <DropdownMenuItem
                v-for="size in fontSizeOptions"
                :key="size.value"
                class="cursor-pointer"
                @select="editor.chain().focus().setFontSize(size.value).run()"
            >
                {{ size.name }}
            </DropdownMenuItem>
        </ToolbarSelect>
        <span class="toolbar-divider" />

        <ToolbarButton v-for="tool in marks" :key="tool.name" :label="tool.label" :active="state.active[tool.name]" @click="runTool(editor, tool)">
            <component :is="tool.icon" />
        </ToolbarButton>
        <ColorMenu :editor="editor" :color="state.color" />
        <ToolbarButton :label="clearFormatting.label" @click="runTool(editor, clearFormatting)">
            <component :is="clearFormatting.icon" />
        </ToolbarButton>
        <span class="toolbar-divider" />

        <DropdownMenu>
            <DropdownMenuTrigger as-child>
                <ToolbarButton :label="`Ausrichtung: ${alignment.label}`"><component :is="alignment.icon" /></ToolbarButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent @close-auto-focus.prevent>
                <DropdownMenuItem v-for="tool in alignments" :key="tool.name" class="cursor-pointer" @select="runTool(editor, tool)">
                    <component :is="tool.icon" />{{ tool.label }}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
        <ToolbarButton v-for="tool in blocks" :key="tool.name" :label="tool.label" :active="state.active[tool.name]" @click="runTool(editor, tool)">
            <component :is="tool.icon" />
        </ToolbarButton>

        <DropdownMenu>
            <DropdownMenuTrigger as-child>
                <ToolbarButton label="Tabelle" :active="state.table"><TableIcon /></ToolbarButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent @close-auto-focus.prevent>
                <DropdownMenuItem class="cursor-pointer" @select="runTool(editor, insertTable)"><Grid2X2 />{{ insertTable.label }}</DropdownMenuItem>
                <template v-if="state.table">
                    <template v-for="group in tableActions" :key="group[0].label">
                        <DropdownMenuSeparator />
                        <!-- Menü offen lassen: Spalten und Zeilen fügt man meist mehrfach ein. -->
                        <DropdownMenuItem
                            v-for="action in group"
                            :key="action.label"
                            class="cursor-pointer"
                            @select.prevent="runTool(editor, action)"
                        >
                            {{ action.label }}
                        </DropdownMenuItem>
                    </template>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem class="text-destructive cursor-pointer" @select="runTool(editor, deleteTable)">
                        <Trash2 />{{ deleteTable.label }}
                    </DropdownMenuItem>
                </template>
            </DropdownMenuContent>
        </DropdownMenu>
        <span class="toolbar-divider" />

        <ToolbarButton label="Bild einfügen" class="text-foreground px-3" :disabled="importing" @click="emit('pickImages')">
            <Loader2 v-if="importing" class="animate-spin" />
            <ImagePlus v-else class="text-brand" />
            Bild
        </ToolbarButton>
    </div>
</template>
