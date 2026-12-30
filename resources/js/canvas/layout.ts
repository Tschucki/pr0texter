/** Geometrie der Leinwand. Reine Funktionen, alle Werte in Leinwand-Pixeln ab der linken oberen Ecke. */

export const CANVAS_WIDTH = 1052;
export const PADDING_X = 8;
export const PADDING_Y = 16;
export const CONTENT_WIDTH = CANVAS_WIDTH - 2 * PADDING_X;

const GAP_X = 24;
const GAP_Y = 8;
/** Schmalere Lücken neben einem Bild bleiben leer, sonst entstehen Zeilen mit einzelnen Wörtern. */
const MIN_TEXT_WIDTH = 180;
const MIN_IMAGE_WIDTH = 40;

/** Wo Text neben dem Bild stehen darf: breitere Seite, nur links, nur rechts oder gar nicht. */
export type Wrap = 'auto' | 'left' | 'right' | 'none';

export type CanvasImage = {
    id: string;
    src: string;
    alt: string;
    x: number;
    y: number;
    width: number;
    height: number;
    wrap: Wrap;
};

export type Corner = 'nw' | 'ne' | 'sw' | 'se';
export type Guides = { x: number | null; y: number | null };
type Band = { height: number; left: number; right: number };

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

/**
 * Zerlegt die Leinwand in waagerechte Streifen und reserviert pro Streifen links und rechts so viel Platz,
 * dass der Text in der breitesten freien Lücke läuft. CSS kann eine Zeile nicht um ein Hindernis herum teilen,
 * daher gibt es pro Streifen genau eine Textspalte.
 */
export function wrapBands(images: CanvasImage[]): Band[] {
    const blocks = images.map(({ x, y, width, height, wrap }) => ({
        top: Math.max(0, Math.round(y - GAP_Y - PADDING_Y)),
        bottom: Math.max(0, Math.round(y + height + GAP_Y - PADDING_Y)),
        from: wrap === 'right' || wrap === 'none' ? 0 : x - GAP_X - PADDING_X,
        to: wrap === 'left' || wrap === 'none' ? CONTENT_WIDTH : x + width + GAP_X - PADDING_X,
    }));
    const edges = [...new Set([0, ...blocks.flatMap(({ top, bottom }) => [top, bottom])])].sort((a, b) => a - b);
    const bands: Band[] = [];

    for (let i = 1; i < edges.length; i++) {
        const active = blocks.filter(({ top, bottom }) => top < edges[i] && bottom > edges[i - 1]).sort((a, b) => a.from - b.from);
        let best = { from: 0, to: 0 };
        let cursor = 0;

        for (const { from, to } of [...active, { from: CONTENT_WIDTH, to: CONTENT_WIDTH }]) {
            if (from - cursor > best.to - best.from) best = { from: cursor, to: from };
            cursor = Math.max(cursor, to);
        }

        const fits = best.to - best.from >= MIN_TEXT_WIDTH;
        const left = fits ? Math.ceil(best.from) : CONTENT_WIDTH;
        const right = fits ? Math.ceil(CONTENT_WIDTH - best.to) : 0;
        const previous = bands.at(-1);

        if (previous?.left === left && previous.right === right) previous.height += edges[i] - edges[i - 1];
        else bands.push({ height: edges[i] - edges[i - 1], left, right });
    }

    return bands;
}

/** Schreibt die Streifen als Float-Paare in das Element am Anfang der Leinwand. */
export function renderBands(element: HTMLElement, images: CanvasImage[]) {
    element.replaceChildren(
        ...wrapBands(images).flatMap(({ height, left, right }) =>
            [
                { side: 'left', width: left },
                { side: 'right', width: right },
            ].map(({ side, width }) => {
                const float = document.createElement('span');
                float.className = `canvas-float-${side}`;
                float.style.width = `${width}px`;
                float.style.height = `${height}px`;

                return float;
            }),
        ),
    );
}

/** Größe und Position eines neuen Bildes: höchstens halbe Breite, rechtsbündig, unterhalb bereits belegter Flächen. */
export function placeImage(images: CanvasImage[], naturalWidth: number, naturalHeight: number, at: { x?: number; y: number }) {
    const width = Math.round(Math.min(naturalWidth, CONTENT_WIDTH / 2));
    const height = Math.round((width / naturalWidth) * naturalHeight);
    const x = Math.round(clamp(at.x === undefined ? CANVAS_WIDTH - PADDING_X - width : at.x - width / 2, 0, CANVAS_WIDTH - width));
    let y = Math.round(Math.max(0, at.x === undefined ? at.y : at.y - height / 2));

    for (const other of [...images].sort((a, b) => a.y - b.y)) {
        const overlaps = x < other.x + other.width && x + width > other.x && y < other.y + other.height && y + height > other.y;
        if (overlaps) y = Math.round(other.y + other.height + PADDING_Y);
    }

    return { x, y, width, height };
}

const linesX = (others: CanvasImage[]) => [
    PADDING_X,
    CANVAS_WIDTH / 2,
    CANVAS_WIDTH - PADDING_X,
    0,
    CANVAS_WIDTH,
    ...others.flatMap(({ x, width }) => [x, x + width / 2, x + width]),
];
const linesY = (others: CanvasImage[]) => [PADDING_Y, 0, ...others.flatMap(({ y, height }) => [y, y + height / 2, y + height])];

/** Nächste Hilfslinie zu einer der Kanten, sofern sie im Fangbereich liegt. */
function snap(edges: number[], lines: number[], threshold: number) {
    let best: { offset: number; line: number } | null = null;

    for (const line of lines) {
        for (const edge of edges) {
            const offset = line - edge;
            if (Math.abs(offset) <= threshold && (!best || Math.abs(offset) < Math.abs(best.offset))) best = { offset, line };
        }
    }

    return best;
}

/** Verschiebt ein Bild innerhalb der Leinwand. `threshold` 0 schaltet das Einrasten ab. */
export function moveImage(image: CanvasImage, x: number, y: number, others: CanvasImage[], threshold = 0) {
    const { width, height } = image;
    const snapX = threshold ? snap([x, x + width / 2, x + width], linesX(others), threshold) : null;
    const snapY = threshold ? snap([y, y + height / 2, y + height], linesY(others), threshold) : null;

    return {
        image: {
            ...image,
            x: Math.round(clamp(x + (snapX?.offset ?? 0), 0, CANVAS_WIDTH - width)),
            y: Math.round(Math.max(0, y + (snapY?.offset ?? 0))),
        },
        guides: { x: snapX?.line ?? null, y: snapY?.line ?? null } as Guides,
    };
}

/** Zieht eine Ecke zum Zeiger; die gegenüberliegende Ecke bleibt stehen, das Seitenverhältnis erhalten. */
export function resizeImage(image: CanvasImage, corner: Corner, pointer: { x: number; y: number }, others: CanvasImage[], threshold = 0) {
    const ratio = image.width / image.height;
    const west = corner.endsWith('w');
    const north = corner.startsWith('n');
    const anchorX = west ? image.x + image.width : image.x;
    const anchorY = north ? image.y + image.height : image.y;
    const direction = west ? -1 : 1;
    const maxWidth = Math.min(west ? anchorX : CANVAS_WIDTH - anchorX, north ? anchorY * ratio : Infinity);

    let width = Math.max((pointer.x - anchorX) * direction, (pointer.y - anchorY) * (north ? -1 : 1) * ratio);
    const snapX = threshold ? snap([anchorX + width * direction], linesX(others), threshold) : null;
    if (snapX) width = (snapX.line - anchorX) * direction;
    width = Math.round(clamp(width, MIN_IMAGE_WIDTH, maxWidth));
    const height = Math.round(width / ratio);

    return {
        image: { ...image, width, height, x: west ? anchorX - width : anchorX, y: north ? anchorY - height : anchorY },
        guides: { x: snapX?.line ?? null, y: null } as Guides,
    };
}

export type Alignment = 'left' | 'center' | 'right';

export function alignImage(image: CanvasImage, position: Alignment): CanvasImage {
    const x = { left: PADDING_X, center: (CANVAS_WIDTH - image.width) / 2, right: CANVAS_WIDTH - PADDING_X - image.width }[position];

    return { ...image, x: Math.round(clamp(x, 0, CANVAS_WIDTH - image.width)) };
}

export function fillWidth(image: CanvasImage): CanvasImage {
    return { ...image, x: PADDING_X, width: CONTENT_WIDTH, height: Math.round((image.height / image.width) * CONTENT_WIDTH) };
}
