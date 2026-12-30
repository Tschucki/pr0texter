<script setup lang="ts" generic="T extends string | number">
import type { Component } from 'vue';

defineProps<{ label: string; options: { value: T; name: string; hint?: string; icon?: Component; disabled?: boolean }[] }>();
const model = defineModel<T>({ required: true });
</script>

<template>
    <div role="radiogroup" :aria-label="label" class="bg-muted flex rounded-lg p-0.5">
        <button
            v-for="option in options"
            :key="option.value"
            type="button"
            role="radio"
            :aria-checked="model === option.value"
            :disabled="option.disabled"
            class="text-muted-foreground focus-visible:ring-ring aria-checked:bg-accent aria-checked:text-foreground flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:outline-hidden disabled:opacity-40 aria-checked:shadow-sm"
            @click="model = option.value"
        >
            <component :is="option.icon" v-if="option.icon" class="size-4" />
            {{ option.name }}
            <span v-if="option.hint" class="text-xs opacity-60">{{ option.hint }}</span>
        </button>
    </div>
</template>
