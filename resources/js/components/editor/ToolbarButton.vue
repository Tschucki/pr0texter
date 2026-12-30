<script setup lang="ts">
import { cn } from '@/lib/utils';

defineProps<{ label: string; active?: boolean; class?: string }>();
</script>

<template>
    <button
        type="button"
        :class="
            cn(
                'text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-ring aria-pressed:bg-accent aria-pressed:text-brand inline-flex h-9 min-w-9 shrink-0 items-center justify-center gap-1.5 rounded-md px-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-35 [&_svg]:size-[18px] [&_svg]:shrink-0',
                $props.class,
            )
        "
        :title="label"
        :aria-label="label"
        :aria-pressed="active"
    >
        <slot />
    </button>
</template>
