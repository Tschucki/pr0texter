<script setup lang="ts">
import AppLogo from '@/components/AppLogo.vue';
import AppMenu from '@/components/AppMenu.vue';
import Breadcrumbs from '@/components/Breadcrumbs.vue';
import HelpSheet from '@/components/HelpSheet.vue';
import Toaster from '@/components/Toaster.vue';
import { Button } from '@/components/ui/button';
import { useAppearance } from '@/composables/useAppearance';
import { helpOpen, install, installable } from '@/pwa/install';
import type { BreadcrumbItemType } from '@/types';
import { Link } from '@inertiajs/vue3';
import { MonitorSmartphone, WifiOff } from '@lucide/vue';
import { useOnline } from '@vueuse/core';

defineProps<{ breadcrumbs?: BreadcrumbItemType[] }>();

const online = useOnline();
const { updateAppearance } = useAppearance();

updateAppearance('dark');
</script>

<template>
    <div class="flex min-h-dvh flex-col">
        <!-- Muss deckend und ohne backdrop-blur bleiben: Sonst legt iOS ab 26 seinen eigenen Weichzeichner über die Kopfzeile. -->
        <header class="bg-background sticky top-0 z-30 border-b pt-[calc(env(safe-area-inset-top)+0.5rem)] md:pt-[env(safe-area-inset-top)]">
            <div
                class="flex h-14 items-center gap-2 pr-[max(0.5rem,env(safe-area-inset-right))] pl-[max(0.75rem,env(safe-area-inset-left))] md:gap-3 md:px-6"
            >
                <Link
                    :href="route('dashboard')"
                    class="focus-visible:ring-ring rounded-lg focus-visible:ring-2 focus-visible:outline-hidden"
                    aria-label="pr0texter Startseite"
                >
                    <AppLogo />
                </Link>
                <span class="grow md:hidden" />
                <slot name="center" />
                <span class="grow" />
                <span
                    v-if="!online"
                    class="text-muted-foreground flex items-center gap-1.5 text-xs"
                    title="Keine Verbindung. Schreiben, Bilder und Speichern funktionieren weiter."
                >
                    <WifiOff class="size-4" /><span class="max-md:sr-only">Offline, alles funktioniert weiter</span>
                </span>
                <Button v-if="installable" variant="ghost" class="max-md:hidden" @click="install"><MonitorSmartphone />Installieren</Button>
                <slot name="actions" />
                <AppMenu @help="helpOpen = true"><slot name="menu" /></AppMenu>
            </div>
        </header>

        <Breadcrumbs v-if="breadcrumbs?.length" :breadcrumbs="breadcrumbs" class="mx-auto w-full max-w-5xl px-4 pt-6 md:px-6" />
        <main class="flex grow flex-col"><slot /></main>

        <footer class="text-muted-foreground px-4 py-8 text-sm">
            <nav aria-label="Rechtliches" class="flex flex-wrap justify-center gap-x-6 gap-y-2">
                <a class="hover:text-foreground py-1" target="_blank" rel="noopener" href="https://github.com/Tschucki/pr0texter">GitHub</a>
                <Link class="hover:text-foreground py-1" :href="route('legal-notice')">Impressum</Link>
                <Link class="hover:text-foreground py-1" :href="route('privacy-policy')">Datenschutz</Link>
            </nav>
        </footer>

        <HelpSheet v-model:open="helpOpen" />
        <Toaster />
    </div>
</template>
