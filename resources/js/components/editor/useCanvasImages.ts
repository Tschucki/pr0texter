import { canvasImages } from '@/canvas/extension';
import type { CanvasImage } from '@/canvas/layout';
import type { Editor } from '@tiptap/vue-3';
import { onBeforeUnmount, shallowRef } from 'vue';

/** Die Bilder der Leinwand als reaktiver Wert samt Änderungen, jede davon ein Undo-Schritt. */
export function useCanvasImages(editor: Editor) {
    const images = shallowRef(canvasImages(editor));
    const sync = () => {
        images.value = canvasImages(editor);
    };

    editor.on('transaction', sync);
    onBeforeUnmount(() => editor.off('transaction', sync));

    return {
        images,
        update: (image: CanvasImage) => editor.commands.setCanvasImages(images.value.map((current) => (current.id === image.id ? image : current))),
        remove: (id: string) => editor.commands.setCanvasImages(images.value.filter((image) => image.id !== id)),
    };
}
