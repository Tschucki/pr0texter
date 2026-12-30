import type { Editor } from '@tiptap/vue-3';
import { onBeforeUnmount, shallowReactive } from 'vue';

/**
 * Leitet Anzeige-Zustand aus dem Editor ab und aktualisiert ihn höchstens einmal pro Frame. Die Toolbar rendert
 * dadurch nur neu, wenn sich ein Wert wirklich ändert, und nicht bei jedem Tastendruck.
 */
export function useEditorState<T extends Record<string, unknown>>(editor: Editor, read: () => T): T {
    const state = shallowReactive(read());
    let frame = 0;
    const schedule = () => {
        frame ||= requestAnimationFrame(() => {
            frame = 0;
            Object.assign(state, read());
        });
    };

    editor.on('transaction', schedule);
    onBeforeUnmount(() => {
        cancelAnimationFrame(frame);
        editor.off('transaction', schedule);
    });

    return state;
}
