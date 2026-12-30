import canvasCss from '../../css/canvas.css?inline';
import fontsCss from '../../css/fonts.css?inline';
import { CANVAS_WIDTH, type CanvasImage } from './layout';

export type Snapshot = {
    /** Statische Kopie des Editorinhalts inklusive Umfluss-Floats, ohne Bilder. */
    element: HTMLElement;
    images: { data: CanvasImage; element: HTMLImageElement }[];
};

const IMAGE_RADIUS = 16;
const MAX_SIDE = 32767;
const MAX_AREA = 268_000_000;

/** Kopiert das Editor-DOM. So bricht der Text in der Ausgabe an denselben Stellen um wie im Editor. */
export function cloneCanvas(source: HTMLElement): HTMLElement {
    const clone = source.cloneNode(true) as HTMLElement;

    for (const { name } of [...clone.attributes]) clone.removeAttribute(name);
    clone.className = 'post-canvas';
    clone.querySelectorAll('.ProseMirror-gapcursor, .ProseMirror-separator, .column-resize-handle').forEach((node) => node.remove());
    clone.querySelectorAll('[contenteditable]').forEach((node) => node.removeAttribute('contenteditable'));
    clone.querySelectorAll('.selectedCell, .ProseMirror-selectednode').forEach((node) => {
        node.classList.remove('selectedCell', 'ProseMirror-selectednode');
    });

    return clone;
}

type FontFace = { family: string; ranges: [number, number][]; css: string; url: string };

const fontFaces: FontFace[] = (fontsCss.match(/@font-face\s*{[^}]+}/g) ?? []).map((css) => ({
    css,
    family: css.match(/font-family:\s*['"]?([^'";}]+)/)?.[1].trim() ?? '',
    url: css.match(/url\(['"]?([^'")]+)/)?.[1] ?? '',
    ranges: (css.match(/unicode-range:\s*([^;}]+)/)?.[1] ?? 'U+0-10FFFF').split(',').map((range) => {
        const [from, to] = range.trim().replace(/^U\+/i, '').split('-');

        return [parseInt(from.replaceAll('?', '0'), 16), parseInt((to ?? from).replaceAll('?', 'F'), 16)];
    }),
}));
const embeddedFonts = new Map<string, Promise<string>>();

const toDataUrl = async (url: string) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Schrift ${url} konnte nicht geladen werden`);
    const blob = await response.blob();

    return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
    });
};

/** Ein SVG-Bild darf nichts nachladen. Eingebettet werden daher genau die Schriftschnitte, die der Text braucht. */
async function fontCss(element: HTMLElement): Promise<string> {
    const codePoints = [...new Set(element.textContent)].map((char) => char.codePointAt(0) ?? 0);
    const html = element.innerHTML;
    const italic = /<(em|blockquote)\b/.test(html);
    const needed = fontFaces.filter(
        ({ family, ranges, css }) =>
            (family === 'Inter' || html.includes(family)) &&
            (italic || !/font-style:\s*italic/.test(css)) &&
            codePoints.some((point) => ranges.some(([from, to]) => point >= from && point <= to)),
    );

    return (
        await Promise.all(
            needed.map(({ css, url }) => {
                let embedded = embeddedFonts.get(url);
                if (!embedded) {
                    embedded = toDataUrl(url).then((data) => css.replace(url, data));
                    embedded.catch(() => embeddedFonts.delete(url));
                    embeddedFonts.set(url, embedded);
                }

                return embedded;
            }),
        )
    ).join('');
}

/** Höhe des Posts bei voller Breite, unabhängig von der Skalierung des Editors auf kleinen Bildschirmen. */
function measureHeight(element: HTMLElement): number {
    const stage = document.createElement('div');
    stage.style.cssText = 'position:absolute;top:0;left:-99999px;visibility:hidden;contain:layout style';
    stage.append(element);
    document.body.append(stage);
    const height = Math.ceil(element.getBoundingClientRect().height);
    stage.remove();

    return height;
}

/** Zeichnet den Post im Browser: Text als SVG, Bilder direkt auf die Zeichenfläche. */
export async function renderLocally({ element, images }: Snapshot, requestedScale: number): Promise<Blob> {
    const height = measureHeight(element);
    const scale = Math.min(requestedScale, MAX_SIDE / height, Math.sqrt(MAX_AREA / (CANVAS_WIDTH * height)));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(CANVAS_WIDTH * scale);
    canvas.height = Math.round(height * scale);

    const style = document.createElement('style');
    style.textContent = (await fontCss(element)) + canvasCss;
    const content = document.createElement('div');
    content.append(style, element);

    const svg =
        `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="0 0 ${CANVAS_WIDTH} ${height}">` +
        `<foreignObject width="${CANVAS_WIDTH}" height="${height}">${new XMLSerializer().serializeToString(content)}</foreignObject></svg>`;
    const text = new Image();
    text.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    await text.decode();

    const context = canvas.getContext('2d');
    if (!context) throw new Error('Zeichenfläche nicht verfügbar');
    context.fillStyle = '#161618';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(text, 0, 0);
    context.scale(scale, scale);
    context.imageSmoothingQuality = 'high';

    for (const { data, element: image } of images) {
        await image.decode().catch(() => undefined);
        if (!image.naturalWidth) continue;
        context.save();
        context.beginPath();
        context.roundRect(data.x, data.y, data.width, data.height, IMAGE_RADIUS);
        context.clip();
        context.drawImage(image, data.x, data.y, data.width, data.height);
        context.restore();
    }

    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Der Browser hat kein Bild geliefert'))), 'image/png');
    });
}
