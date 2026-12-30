<script setup lang="ts">
import AppLayout from '@/layouts/AppLayout.vue';
import { Head, Link } from '@inertiajs/vue3';
import { ChevronRight } from '@lucide/vue';

defineProps<{ templates: { title: string; description: string | null; slug: string }[] }>();
</script>

<template>
    <Head title="Template auswählen" />

    <AppLayout>
        <div class="mx-auto w-full max-w-5xl px-4 py-8 md:px-6">
            <h1 class="mb-6 text-2xl font-bold tracking-tight">Womit möchtest du anfangen?</h1>
            <div class="grid gap-3 md:grid-cols-2">
                <Link
                    v-for="template in templates"
                    :key="template.slug"
                    :href="route('post.create', template.slug)"
                    class="bg-card hover:border-brand/60 focus-visible:ring-ring flex items-center gap-4 rounded-lg border p-5 transition-colors focus-visible:ring-2 focus-visible:outline-hidden"
                >
                    <span class="grow">
                        <span class="block text-lg font-semibold">{{ template.title }}</span>
                        <span class="text-muted-foreground">{{ template.description }}</span>
                    </span>
                    <ChevronRight class="text-muted-foreground size-5 shrink-0" />
                </Link>
            </div>
        </div>
    </AppLayout>
</template>
