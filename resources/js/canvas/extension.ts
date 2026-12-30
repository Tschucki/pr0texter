import { type Editor, Extension } from '@tiptap/core';
import Document from '@tiptap/extension-document';
import { Plugin } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { type CanvasImage, renderBands } from './layout';

declare module '@tiptap/core' {
    interface Commands<ReturnType> {
        canvasImages: {
            /** Ersetzt die Bilder der Leinwand. Ein Aufruf entspricht einem Undo-Schritt. */
            setCanvasImages: (images: CanvasImage[]) => ReturnType;
        };
    }
    interface Storage {
        canvasImages: { floats: HTMLElement | null };
    }
}

/**
 * Bilder liegen als Attribut am Dokument und nicht als Knoten im Text. Dadurch stören sie weder Cursor noch
 * Textauswahl, wandern aber mit Undo/Redo und beim Speichern mit.
 */
export const CanvasDocument = Document.extend({
    addAttributes() {
        return { images: { default: [], rendered: false } };
    },
});

export const CanvasImages = Extension.create({
    name: 'canvasImages',

    addStorage() {
        return { floats: null as HTMLElement | null };
    },

    addCommands() {
        return {
            setCanvasImages:
                (images) =>
                ({ tr, dispatch }) => {
                    if (dispatch) tr.setDocAttribute('images', images);

                    return true;
                },
        };
    },

    addProseMirrorPlugins() {
        const floats = document.createElement('div');
        floats.className = 'canvas-floats';
        this.storage.floats = floats;

        return [
            new Plugin({
                props: {
                    decorations: ({ doc }) =>
                        doc.attrs.images.length
                            ? DecorationSet.create(doc, [Decoration.widget(0, floats, { side: -1, key: 'canvas-floats', ignoreSelection: true })])
                            : null,
                },
                view: (view) => {
                    renderBands(floats, view.state.doc.attrs.images);

                    return {
                        update: ({ state }, previous) => {
                            if (state.doc.attrs.images !== previous.doc.attrs.images) renderBands(floats, state.doc.attrs.images);
                        },
                    };
                },
            }),
        ];
    },
});

export const canvasImages = (editor: Editor): CanvasImage[] => editor.state.doc.attrs.images;

/** Lässt den Text während des Ziehens live ausweichen, ohne das Dokument oder die Undo-Historie anzufassen. */
export function previewWrap(editor: Editor, images: CanvasImage[]) {
    if (editor.storage.canvasImages.floats) renderBands(editor.storage.canvasImages.floats, images);
}
