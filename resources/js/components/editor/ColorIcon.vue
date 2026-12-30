<script setup lang="ts">
defineProps<{ color: string }>();
</script>

<template>
    <span class="flex w-[18px] flex-col items-center gap-px" aria-hidden="true">
        <span class="text-[15px] leading-none font-bold">A</span>
        <span class="h-1 w-full rounded-full border border-white/20" :style="{ backgroundColor: color }" />
    </span>
</template>
