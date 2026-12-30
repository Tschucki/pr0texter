<script setup lang="ts">
import { dismiss, toasts } from '@/composables/useToast';
import { X } from '@lucide/vue';
</script>

<template>
    <div
        data-toaster
        role="status"
        aria-live="polite"
        class="pointer-events-none fixed inset-x-0 bottom-[calc(var(--keyboard-inset,0px)+env(safe-area-inset-bottom)+4.5rem)] z-[60] flex flex-col items-center gap-2 px-3 md:bottom-6"
    >
        <TransitionGroup
            enter-active-class="transition duration-200"
            enter-from-class="translate-y-2 opacity-0"
            leave-active-class="transition duration-150"
            leave-to-class="opacity-0"
        >
            <div
                v-for="{ id, message, tone, action } in toasts"
                :key="id"
                :class="[
                    'bg-popover pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-lg border py-1.5 pr-1.5 pl-4 text-sm shadow-xl shadow-black/40',
                    { 'border-destructive/60': tone === 'error' },
                ]"
            >
                <span class="grow py-1.5">{{ message }}</span>
                <button
                    v-if="action"
                    type="button"
                    class="text-brand hover:bg-accent h-9 shrink-0 rounded-md px-3 font-semibold"
                    @click="
                        action.run();
                        dismiss(id);
                    "
                >
                    {{ action.label }}
                </button>
                <button
                    type="button"
                    class="text-muted-foreground hover:bg-accent shrink-0 rounded-md p-2.5"
                    aria-label="Schließen"
                    @click="dismiss(id)"
                >
                    <X class="size-4" />
                </button>
            </div>
        </TransitionGroup>
    </div>
</template>
