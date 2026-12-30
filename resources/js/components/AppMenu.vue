<script setup lang="ts">
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { install, installable } from '@/pwa/install';
import { Link } from '@inertiajs/vue3';
import { CircleQuestionMark, CodeXml, EllipsisVertical, MessageSquare, MonitorSmartphone, Scale, ShieldCheck } from '@lucide/vue';

const emit = defineEmits<{ help: [] }>();
</script>

<template>
    <DropdownMenu>
        <DropdownMenuTrigger
            class="text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-ring inline-flex size-10 shrink-0 items-center justify-center rounded-md focus-visible:ring-2 focus-visible:outline-hidden"
            aria-label="Menü"
        >
            <EllipsisVertical class="size-5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" class="w-60 max-md:[&_[role=menuitem]]:py-3">
            <!-- Eigene Einträge der Seite, z. B. "Neuer Post" -->
            <slot />
            <DropdownMenuItem v-if="installable" class="text-brand cursor-pointer font-medium" @select="install">
                <MonitorSmartphone />Als App installieren
            </DropdownMenuItem>
            <DropdownMenuItem class="cursor-pointer" @select="emit('help')"><CircleQuestionMark />Hilfe und Infos</DropdownMenuItem>
            <DropdownMenuItem as-child class="cursor-pointer">
                <a href="https://pr0gramm.com/inbox/messages/PimmelmannJones" target="_blank" rel="noopener"><MessageSquare />Feedback senden</a>
            </DropdownMenuItem>
            <DropdownMenuItem as-child class="cursor-pointer">
                <a href="https://github.com/Tschucki/pr0texter" target="_blank" rel="noopener"><CodeXml />Quellcode auf GitHub</a>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem as-child class="cursor-pointer">
                <Link :href="route('legal-notice')"><Scale />Impressum</Link>
            </DropdownMenuItem>
            <DropdownMenuItem as-child class="cursor-pointer">
                <Link :href="route('privacy-policy')"><ShieldCheck />Datenschutz</Link>
            </DropdownMenuItem>
        </DropdownMenuContent>
    </DropdownMenu>
</template>
