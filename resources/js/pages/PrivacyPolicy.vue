<script setup lang="ts">
import { Head, usePage } from '@inertiajs/vue3';
import AppLayout from '@/layouts/AppLayout.vue';
import type { BreadcrumbItem } from '@/types';

defineProps({
    content: String,
});

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Editor',
        href: route('dashboard'),
    },
    {
        title: 'Datenschutzerklärung',
        href: usePage().url,
    },
];
</script>

<template>
    <Head>
        <title>Datenschutzerklärung - pr0texter</title>
        <meta content="Datenschutzerklärung für pr0texter" name="description" />
    </Head>
    <AppLayout :breadcrumbs="breadcrumbs">
        <div class="legal-text" v-html="content"></div>
    </AppLayout>
</template>
