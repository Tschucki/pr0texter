<script setup lang="ts">
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ChevronDown } from '@lucide/vue';
import ToolbarButton from './ToolbarButton.vue';

/** Auswahlfeld in der Toolbar. Es zeigt den aktuellen Wert an der Cursorposition. */
defineProps<{ label: string; value: string; width: string }>();
</script>

<template>
    <DropdownMenu>
        <DropdownMenuTrigger as-child>
            <ToolbarButton :label="`${label}: ${value}`" :class="width">
                <span class="grow truncate text-left">{{ value }}</span>
                <ChevronDown class="size-3.5! opacity-60" />
            </ToolbarButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" class="max-h-[60dvh] overflow-y-auto" @close-auto-focus.prevent>
            <slot />
        </DropdownMenuContent>
    </DropdownMenu>
</template>
