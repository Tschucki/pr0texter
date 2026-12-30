import { shallowReactive } from 'vue';

export type Toast = {
    id: number;
    message: string;
    tone: 'info' | 'error';
    action?: { label: string; run: () => void };
};

let nextId = 0;

export const toasts = shallowReactive<Toast[]>([]);

export function dismiss(id: number) {
    const index = toasts.findIndex((toast) => toast.id === id);
    if (index >= 0) toasts.splice(index, 1);
}

/** Zeigt eine kurze Meldung. `duration: null` lässt sie stehen, bis sie geschlossen wird. */
export function toast(message: string, options: { tone?: Toast['tone']; action?: Toast['action']; duration?: number | null } = {}) {
    const id = nextId++;
    const { tone = 'info', action, duration = action || tone === 'error' ? 8000 : 4000 } = options;
    toasts.splice(0, Math.max(0, toasts.length - 2));
    toasts.push({ id, message, tone, action });
    if (duration !== null) setTimeout(() => dismiss(id), duration);
}
