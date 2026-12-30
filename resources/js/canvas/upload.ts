import { post } from '@/lib/http';
import { isLocal, readImage, storeImage } from './files';

/** Doppelte Leinwandbreite; mehr Auflösung sieht man im fertigen Post nicht. */
const MAX_WIDTH = 2104;
/** Der Server löscht Uploads nach zwei Tagen, danach muss ein Bild für das Server-Rendering neu hoch. */
const REUSE_UPLOAD_FOR = 12 * 60 * 60 * 1000;

export type ImportedImage = { src: string; width: number; height: number; persisted: boolean };

/** Verkleinert große Fotos, damit Darstellung und Bildgenerierung schnell bleiben. */
async function shrink(file: Blob): Promise<Blob> {
    const bitmap = await createImageBitmap(file).catch(() => null);
    if (!bitmap || bitmap.width <= MAX_WIDTH) return file;

    const canvas = document.createElement('canvas');
    canvas.width = MAX_WIDTH;
    canvas.height = Math.round((bitmap.height / bitmap.width) * MAX_WIDTH);
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.92));

    return blob && blob.size < file.size ? blob : file;
}

async function measure(blob: Blob) {
    const url = URL.createObjectURL(blob);
    try {
        const image = new Image();
        image.src = url;
        await image.decode();

        return { width: image.naturalWidth, height: image.naturalHeight };
    } catch {
        throw new Error('Dieses Bildformat kann der Browser nicht lesen');
    } finally {
        URL.revokeObjectURL(url);
    }
}

/** Übernimmt ein Bild auf das Gerät. Nichts davon geht an den Server. */
export async function importImage(file: Blob): Promise<ImportedImage> {
    const blob = await shrink(file);
    const size = await measure(blob);

    return { ...size, ...(await storeImage(blob)) };
}

const uploads = new Map<string, { url: Promise<string>; at: number }>();

/** Lädt ein lokales Bild hoch, damit der Server es beim Rendern einbetten kann. */
export function serverUrl(src: string): Promise<string> | string {
    if (!isLocal(src)) return src;

    const known = uploads.get(src);
    if (known && Date.now() - known.at < REUSE_UPLOAD_FOR) return known.url;

    const url = (async () => {
        const blob = await readImage(src);
        if (!blob) throw new Error('Ein Bild fehlt auf diesem Gerät');
        const form = new FormData();
        form.append('image', blob, `bild.${blob.type.split('/')[1]?.split('+')[0] ?? 'png'}`);

        return (await (await post(route('image.upload'), form)).json()).url as string;
    })();
    url.catch(() => uploads.delete(src));
    uploads.set(src, { url, at: Date.now() });

    return url;
}
