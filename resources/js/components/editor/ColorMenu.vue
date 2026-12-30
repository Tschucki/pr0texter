<script setup lang="ts">
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Palette } from '@lucide/vue';
import type { Editor } from '@tiptap/vue-3';
import { colorOptions } from './options';
import ToolbarButton from './ToolbarButton.vue';

defineProps<{ editor: Editor }>();
</script>

<template>
    <DropdownMenu>
        <DropdownMenuTrigger as-child>
            <ToolbarButton label="Schriftfarbe"><Palette class="size-4" /></ToolbarButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent @close-auto-focus.prevent>
            <div class="grid max-h-[40dvh] grid-cols-6 gap-2 overflow-y-auto p-2">
                <DropdownMenuItem
                    v-for="color in colorOptions"
                    :key="color.name"
                    class="cursor-pointer justify-center p-1"
                    :title="color.name"
                    :aria-label="color.name"
                    @select="editor.chain().focus().setColor(color.value).run()"
                >
                    <span class="size-8 rounded-full border" :style="{ backgroundColor: color.value }" />
                </DropdownMenuItem>
            </div>
        </DropdownMenuContent>
    </DropdownMenu>
</template>
