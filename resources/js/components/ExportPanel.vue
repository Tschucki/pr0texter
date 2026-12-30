<script setup lang="ts">
import { Button } from '@/components/ui/button';
import { type ExportState, MAX_FILE_SIZE } from '@/composables/useExport';
import { Copy, Download, Loader2, RefreshCw, Share2 } from '@lucide/vue';
import { useOnline } from '@vueuse/core';
import { computed, reactive } from 'vue';
import SegmentedControl from './SegmentedControl.vue';

const props = defineProps<{ state: ExportState }>();

// Refs auspacken, damit das Template ohne .value auskommt.
const state = reactive(props.state);
const online = useOnline();

const fileSize = computed(() =>
    state.size < 1024 * 1024
        ? `${Math.ceil(state.size / 1024)} KB`
        : `${(state.size / 1024 / 1024).toLocaleString('de', { maximumFractionDigits: 1 })} MB`,
);
const tooLarge = computed(() => state.size > MAX_FILE_SIZE);
</script>

<template>
    <div class="flex min-h-0 flex-col gap-4">
        <div class="bg-canvas relative min-h-32 overflow-hidden rounded-lg border">
            <div class="max-h-[min(38dvh,26rem)] overflow-y-auto overscroll-contain xl:max-h-[calc(100dvh-27rem)]">
                <img
                    v-if="state.url"
                    :src="state.url"
                    alt="Vorschau des Posts"
                    :class="['w-full transition-opacity', { 'opacity-50': state.loading || state.stale }]"
                />
            </div>
            <div v-if="state.loading && (!state.url || state.engine === 'server')" class="absolute inset-0 flex items-center justify-center">
                <Loader2 class="text-brand size-6 animate-spin" aria-label="Vorschau wird erzeugt" />
            </div>
            <Button
                v-else-if="state.url && state.stale && state.engine === 'server'"
                variant="secondary"
                class="absolute inset-x-0 top-1/2 mx-auto w-fit -translate-y-1/2"
                @click="state.refresh"
            >
                <RefreshCw />Vorschau aktualisieren
            </Button>
        </div>

        <div v-if="state.error" role="alert" class="space-y-2 text-sm">
            <p class="text-destructive">Das Bild konnte nicht erzeugt werden: {{ state.error }}</p>
            <Button v-if="state.engine === 'local' && online" variant="secondary" size="sm" @click="state.engine = 'server'">
                Auf dem Server erzeugen
            </Button>
        </div>
        <p v-else-if="state.url" :class="['text-xs', tooLarge ? 'text-destructive' : 'text-muted-foreground']">
            PNG, {{ fileSize }}{{ tooLarge ? '. Zu groß für pr0gramm, dort sind höchstens 20 MB erlaubt.' : '' }}
        </p>

        <div class="grid grid-cols-2 gap-2">
            <Button v-if="state.canShare" size="touch" class="col-span-2 xl:hidden" @click="state.share"><Share2 />Teilen</Button>
            <Button
                size="touch"
                :variant="state.canShare ? 'secondary' : 'default'"
                :class="['xl:bg-primary xl:text-primary-foreground xl:hover:bg-primary/90 xl:col-span-2', { 'col-span-2': !state.canCopy }]"
                @click="state.save"
            >
                <Download />Speichern
            </Button>
            <Button v-if="state.canCopy" size="touch" variant="secondary" class="xl:col-span-2" @click="state.copy"><Copy />Kopieren</Button>
        </div>

        <div class="space-y-1.5">
            <span class="text-muted-foreground text-xs">Breite</span>
            <SegmentedControl
                v-model="state.scale"
                label="Breite des Bildes"
                :options="[
                    { value: 1, name: 'Normal', hint: '1052 px' },
                    { value: 3, name: 'Scharf', hint: '3156 px' },
                ]"
            />
        </div>
        <div class="space-y-1.5">
            <span class="text-muted-foreground text-xs">Erzeugen</span>
            <SegmentedControl
                v-model="state.engine"
                label="Wo das Bild erzeugt wird"
                :options="[
                    { value: 'local', name: 'Auf dem Gerät' },
                    { value: 'server', name: 'Server', disabled: !online },
                ]"
            />
            <p v-if="state.engine === 'server'" class="text-muted-foreground text-xs">
                Text und Bilder gehen dafür an den Server. Bilder werden dort nach 2 Tagen gelöscht.
            </p>
        </div>
    </div>
</template>
