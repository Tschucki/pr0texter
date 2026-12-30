<script setup lang="ts">
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import type { Editor } from '@tiptap/vue-3';
import ColorIcon from './ColorIcon.vue';
import { colorOptions } from './options';
import ToolbarButton from './ToolbarButton.vue';

defineProps<{ editor: Editor; color: string }>();
</script>

<template>
    <DropdownMenu>
        <DropdownMenuTrigger as-child>
            <ToolbarButton label="Schriftfarbe"><ColorIcon :color="color" /></ToolbarButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent @close-auto-focus.prevent>
            <div class="grid max-h-[50dvh] grid-cols-7 gap-1 overflow-y-auto p-1">
                <DropdownMenuItem
                    v-for="option in colorOptions"
                    :key="option.name"
                    class="cursor-pointer justify-center p-1"
                    :title="option.name"
                    :aria-label="option.name"
                    @select="editor.chain().focus().setColor(option.value).run()"
                >
                    <span class="size-7 rounded-full border border-white/15" :style="{ backgroundColor: option.value }" />
                </DropdownMenuItem>
            </div>
        </DropdownMenuContent>
    </DropdownMenu>
</template>
