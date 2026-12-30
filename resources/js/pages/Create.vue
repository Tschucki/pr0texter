<script setup lang="ts">
import { renderLocally } from '@/canvas/render';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import AppLayout from '@/layouts/AppLayout.vue';
import { post } from '@/lib/http';
import type { BreadcrumbItem } from '@/types';
import { Head, usePage } from '@inertiajs/vue3';
import { Loader2 } from '@lucide/vue';
import { useDebounceFn } from '@vueuse/core';
import { computed, defineAsyncComponent, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue';

// Der Editor ist der größte Teil der Seite und lädt parallel, damit das Grundgerüst sofort sichtbar ist.
const editorModule = import('@/components/editor/Editor.vue');
const Editor = defineAsyncComponent(() => editorModule);

const props = defineProps<{ template: { title: string; slug: string } }>();

const breadcrumbs: BreadcrumbItem[] = [{ title: `Template ${props.template.title}`, href: usePage().url }];

const editor = useTemplateRef<InstanceType<typeof import('@/components/editor/Editor.vue').default>>('editor');
const loading = ref(true);
const error = ref('');
const preview = ref<{ url: string; size: number } | null>(null);
const autoGeneratePreview = ref(true);
const useLocalGeneration = ref(true);
const resize = ref(true);

const fileSize = computed(() => {
    const size = preview.value?.size ?? 0;
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(2)} KB`;

    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
});

let controller: AbortController | null = null;

async function renderOnServer(signal: AbortSignal): Promise<Blob> {
    const { element, images } = editor.value!.snapshot()!;
    const url = route('preview', { template: props.template.slug, resize: resize.value ? 1 : 0 });
    const response = await post(url, { tipTapContent: element.innerHTML, images: images.map(({ data }) => data) }, signal);

    return response.blob();
}

async function render(signal: AbortSignal): Promise<Blob> {
    if (!useLocalGeneration.value) return renderOnServer(signal);

    try {
        return await renderLocally(editor.value!.snapshot()!, resize.value ? 1 : 3);
    } catch (reason) {
        console.warn('Lokale Generierung nicht möglich, weiche auf den Server aus', reason);

        return renderOnServer(signal);
    }
}

async function generate() {
    if (!editor.value?.snapshot()) return;
    controller?.abort();
    const { signal } = (controller = new AbortController());
    loading.value = true;
    error.value = '';

    try {
        const blob = await render(signal);
        if (signal.aborted) return;
        if (preview.value) URL.revokeObjectURL(preview.value.url);
        preview.value = { url: URL.createObjectURL(blob), size: blob.size };
    } catch (reason) {
        if (!signal.aborted) error.value = `Vorschau konnte nicht erzeugt werden: ${(reason as Error).message}`;
    } finally {
        if (!signal.aborted) loading.value = false;
    }
}

const generateSoon = useDebounceFn(generate, 300);

function onEditorChange() {
    if (autoGeneratePreview.value) generateSoon();
    else loading.value = false;
}

watch([resize, useLocalGeneration], generate);

onBeforeUnmount(() => {
    controller?.abort();
    if (preview.value) URL.revokeObjectURL(preview.value.url);
});

function downloadImage() {
    if (!preview.value) return;
    const link = document.createElement('a');
    link.href = preview.value.url;
    link.download = `preview_${props.template.slug}.png`;
    link.click();
}
</script>

<template>
    <Head>
        <title>Post erstellen - Template {{ template.title }}</title>
    </Head>
    <AppLayout :breadcrumbs="breadcrumbs">
        <div class="flex h-full flex-1 flex-col gap-4 rounded-xl p-4">
            <div class="border-sidebar-border relative space-y-4 overflow-clip rounded-xl border p-4">
                <h1 class="scroll-m-20 text-2xl font-semibold tracking-tight">Post erstellen</h1>
                <Alert class="mx-auto max-w-[1054px]">
                    <AlertTitle>Bilder frei platzieren</AlertTitle>
                    <AlertDescription>
                        Bild über die Toolbar einfügen, aus der Zwischenablage einfügen oder auf die Leinwand ziehen. Danach kannst du es frei
                        verschieben und an den Ecken skalieren, der Text weicht automatisch aus. Mit gedrückter Alt-Taste rastet das Bild nicht an den
                        Hilfslinien ein.
                    </AlertDescription>
                </Alert>
                <div class="mx-auto min-h-96 max-w-[1054px]">
                    <Editor
                        ref="editor"
                        :storage-key="template.slug"
                        placeholder="<p>Der neue pr0texter für das pr0gramm</p>"
                        @change="onEditorChange"
                    />
                </div>
            </div>

            <div class="border-sidebar-border relative space-y-4 overflow-hidden rounded-xl border p-4">
                <h1 class="scroll-m-20 text-2xl font-semibold tracking-tight">Vorschau</h1>
                <div class="mx-auto flex max-w-[1052px] flex-col gap-4">
                    <div class="flex flex-wrap items-center justify-between gap-4">
                        <div class="flex items-center gap-2">
                            <Label for="local-generation">Lokal generieren</Label>
                            <Switch id="local-generation" v-model="useLocalGeneration" />
                        </div>
                        <div class="flex items-center gap-2">
                            <Label for="auto-preview">Vorschau automatisch generieren</Label>
                            <Switch id="auto-preview" v-model="autoGeneratePreview" />
                        </div>
                        <div class="flex items-center gap-2">
                            <Label for="resize">Maximale Breite 1052px</Label>
                            <Switch id="resize" v-model="resize" />
                        </div>
                    </div>

                    <Button type="button" @click="generate">
                        <Loader2 v-if="loading" class="animate-spin" />
                        <span v-else>Aktuelle Vorschau generieren</span>
                    </Button>
                    <Button type="button" :disabled="loading || !preview" @click="downloadImage">Bild herunterladen</Button>

                    <p v-if="error" role="alert" class="text-destructive text-sm">{{ error }}</p>

                    <div v-if="preview" :aria-busy="loading">
                        <div class="mb-2 text-sm text-gray-500">Bildgröße: {{ fileSize }} (Max: 20MB für pr0gramm)</div>
                        <img :src="preview.url" alt="Vorschau des Posts" class="w-full" />
                    </div>
                    <div v-else-if="loading" class="flex h-[30dvh] flex-col items-center justify-center gap-4">
                        <Loader2 class="animate-spin" />
                        <p>Vorschau wird geladen...</p>
                    </div>
                </div>
            </div>

            <div class="border-sidebar-border relative space-y-4 overflow-hidden rounded-xl border p-4">
                <h1 class="scroll-m-20 text-2xl font-semibold tracking-tight">Ein neuer pr0texter für das pr0gramm</h1>
                <div>
                    Mit diesem Tool kannst du einfach und schnell Posts für pr0gramm erstellen. Ich habe geplant, mehrere Templates zu erstellen, aus
                    denen du wählen kannst. Bspw. soll es ein zukünftig ein Template geben, bei dem du ein Hintergrundbild auswählen kannst, das dann
                    hinter dem Post dargestellt wird.<br />
                    Vorerst gibt es allerdings nur das Standard-Template, das du hier siehst.
                    <br />
                    <br />
                    Du kannst den Inhalt direkt im Editor bearbeiten und die Vorschau wird automatisch aktualisiert.
                    <br />
                    <br />
                    Folgende Features sind verfügbar:
                    <ul class="list-disc pl-5">
                        <li>Bilder hochladen, frei platzieren und skalieren, der Text weicht aus</li>
                        <li>Textformatierung (Fett, Kursiv, Unterstrichen)</li>
                        <li>Listen erstellen (nummeriert und unnummeriert)</li>
                        <li>Schriftarten wechseln</li>
                        <li>Codeblöcke einfügen</li>
                        <li>Automatische Vorschau des Posts</li>
                        <li>Download der Vorschau als Bild</li>
                        <li>Überschriften und Absätze formatieren</li>
                        <li>pr0gramm-Farbpalette für den Editor</li>
                        <li>Automatisches Speichern des Inhalts im Browser</li>
                        <li>Tabellen erstellen</li>
                        <li>Zitate</li>
                        <li>Horizontal-Linien</li>
                        <li>Undo/Redo-Funktion</li>
                    </ul>
                    <br />
                    Deine hochgeladenen Bilder werden automatisch nach 48 Stunden vom Server gelöscht.<br />
                    Der fertige Post wird standardmäßig lokal in deinem Browser erzeugt.<br />
                </div>
                <h2 class="scroll-m-20 text-2xl font-semibold tracking-tight">Wie funktioniert das Tool?</h2>
                <div>
                    Das Projekt ist Open Source und du kannst dir den Code auf
                    <a href="https://github.com/Tschucki/pr0texter" target="_blank">GitHub</a> ansehen.<br /><br />
                    Den Editor, den du hier siehst, ist ein <a href="https://tiptap.dev/" target="_blank">TipTap-Editor</a>, mit einigen
                    pr0gramm-spezifischen Extensions. Aus seinem Inhalt zeichnet dein Browser direkt das fertige Bild.<br />
                    Schaltest du "Lokal generieren" aus, geht der Inhalt an den Server. Dort lädt
                    <a href="https://pptr.dev/" target="_blank">Puppeteer</a> ihn in das Template, macht einen Screenshot und der Server sendet das
                    Bild zurück.
                </div>
            </div>
        </div>
    </AppLayout>
</template>
