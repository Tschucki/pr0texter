<script setup lang="ts">
import { Button } from '@/components/ui/button';

defineProps<{ label: string; active?: boolean }>();
</script>

<template>
    <Button variant="ghost" type="button" size="sm" :class="{ 'bg-accent': active }" :title="label" :aria-label="label" :aria-pressed="active">
        <slot />
    </Button>
</template>
