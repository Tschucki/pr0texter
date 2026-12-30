import type { JSONContent } from '@tiptap/core';
import type { CanvasImage } from './layout';

export type LegacyImage = { src: string; alt: string; width: number | null };
export type Draft = { content: JSONContent | string; legacyImages: LegacyImage[] };

const isImage = (image: Partial<CanvasImage> | null): image is CanvasImage =>
    !!image &&
    typeof image.id === 'string' &&
    typeof image.src === 'string' &&
    [image.x, image.y, image.width, image.height].every(Number.isFinite) &&
    Number(image.width) > 0 &&
    Number(image.height) > 0;

/** Lädt den gespeicherten Entwurf. Entwürfe von vor der freien Platzierung liegen als HTML mit Bildern im Text vor. */
export function loadDraft(key: string): Draft | null {
    try {
        const saved = JSON.parse(localStorage.getItem(`canvas_${key}`) ?? 'null') as JSONContent | null;
        if (saved?.type === 'doc') {
            const images = Array.isArray(saved.attrs?.images) ? saved.attrs.images.filter(isImage) : [];

            return { content: { ...saved, attrs: { ...saved.attrs, images } }, legacyImages: [] };
        }
    } catch {
        // Beschädigter Entwurf: weiter mit dem alten Format.
    }

    const html = localStorage.getItem(`editor_content_${key}`);
    if (!html) return null;

    const { body } = new DOMParser().parseFromString(html, 'text/html');
    const legacyImages = [...body.querySelectorAll('img')].map((image) => {
        image.remove();

        return {
            src: image.getAttribute('src') ?? '',
            alt: image.alt,
            width: parseFloat(image.style.width || image.getAttribute('width') || '') || null,
        };
    });

    return { content: body.innerHTML, legacyImages: legacyImages.filter(({ src }) => src) };
}

/** Liefert false, wenn der Browser keinen Platz mehr hat. */
export function saveDraft(key: string, content: JSONContent): boolean {
    try {
        localStorage.setItem(`canvas_${key}`, JSON.stringify(content));

        return true;
    } catch (error) {
        console.warn('Entwurf konnte nicht gespeichert werden', error);

        return false;
    }
}
