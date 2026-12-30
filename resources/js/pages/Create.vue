<script setup lang="ts">
import type { EditorMode } from '@/components/editor/types';
import ExportPanel from '@/components/ExportPanel.vue';
import SegmentedControl from '@/components/SegmentedControl.vue';
import { Button } from '@/components/ui/button';
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { useExport } from '@/composables/useExport';
import { useKeyboardInset } from '@/composables/useKeyboardInset';
import AppLayout from '@/layouts/AppLayout.vue';
import { Head } from '@inertiajs/vue3';
import { FilePlus2 } from '@lucide/vue';
import { useMediaQuery } from '@vueuse/core';
import { computed, defineAsyncComponent, ref, useTemplateRef, watch } from 'vue';

// Der Editor ist der größte Teil der Seite und lädt parallel, damit das Grundgerüst sofort sichtbar ist.
const editorModule = import('@/components/editor/Editor.vue');
const Editor = defineAsyncComponent(() => editorModule);

const props = defineProps<{ template: { title: string; slug: string } }>();

const editor = useTemplateRef<InstanceType<typeof import('@/components/editor/Editor.vue').default>>('editor');
const compact = useMediaQuery('(max-width: 767px)');
const wide = useMediaQuery('(min-width: 1280px)');
const mode = ref<EditorMode>('text');
const exportOpen = ref(false);

useKeyboardInset();
const exporting = useExport(
    props.template.slug,
    computed(() => wide.value || exportOpen.value),
    async () => (await editor.value?.snapshot()) ?? null,
);

watch(wide, () => (exportOpen.value = false));
</script>

<template>
    <Head>
        <title>Post erstellen</title>
        <meta
            name="description"
            content="Text und Bilder für pr0gramm-Posts gestalten: frei platzieren, als Bild speichern oder teilen. Auch offline."
        />
    </Head>
    <AppLayout>
        <template #center>
            <SegmentedControl
                v-if="compact"
                v-model="mode"
                label="Ansicht"
                :options="[
                    { value: 'text', name: 'Text' },
                    { value: 'layout', name: 'Layout' },
                ]"
            />
        </template>
        <template #actions>
            <Button class="px-3 xl:hidden" @click="exportOpen = true">Fertig</Button>
        </template>
        <template #menu>
            <DropdownMenuItem class="cursor-pointer" @select="editor?.reset()"><FilePlus2 />Neuer Post</DropdownMenuItem>
            <DropdownMenuSeparator />
        </template>

        <h1 class="sr-only">Post erstellen</h1>
        <div class="mx-auto flex w-full max-w-[1460px] grow gap-6 pb-14 md:px-6 md:py-4 md:pb-0">
            <div class="mx-auto w-full max-w-[1054px] min-w-0">
                <Editor
                    ref="editor"
                    v-model:mode="mode"
                    :compact="compact"
                    :storage-key="template.slug"
                    placeholder="<h1>Der neue pr0texter</h1><p>Schreib einfach los. Bilder kannst du frei platzieren, der Text weicht ihnen aus.</p>"
                    @change="exporting.invalidate"
                />
            </div>
            <aside v-if="wide" aria-label="Fertiges Bild" class="sticky top-[calc(4.5rem+env(safe-area-inset-top))] w-72 shrink-0 self-start">
                <ExportPanel :state="exporting" />
            </aside>
        </div>

        <Sheet v-if="!wide" v-model:open="exportOpen">
            <SheetContent
                side="bottom"
                class="mx-auto max-h-[92dvh] max-w-lg overflow-y-auto rounded-t-2xl border-x px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
                @open-auto-focus.prevent
            >
                <SheetTitle class="mb-4 text-lg">Fertiges Bild</SheetTitle>
                <SheetDescription class="sr-only">Vorschau ansehen, Bild teilen, speichern oder kopieren.</SheetDescription>
                <ExportPanel :state="exporting" />
            </SheetContent>
        </Sheet>
    </AppLayout>
</template>
