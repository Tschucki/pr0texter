<script setup lang="ts">
import { Type } from '@lucide/vue';
</script>

<template>
    <span class="flex items-center gap-2.5">
        <span class="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-lg">
            <Type class="size-5" aria-hidden="true" />
        </span>
        <span class="flex items-baseline gap-2 max-sm:sr-only">
            <span class="text-lg font-bold tracking-tight">pr0texter</span>
            <span class="text-muted-foreground text-xs font-medium">Beta</span>
        </span>
    </span>
</template>
