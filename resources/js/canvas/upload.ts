import { post } from '@/lib/http';

/** Doppelte Leinwandbreite; mehr Auflösung sieht man im fertigen Post nicht. */
const MAX_WIDTH = 2104;

export type LoadedImage = { src: string; width: number; height: number };

/** Verkleinert große Fotos schon im Browser, damit Upload und Darstellung schnell bleiben. */
async function shrink(file: File): Promise<Blob> {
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

export async function loadImage(src: string): Promise<LoadedImage> {
    const image = new Image();
    image.src = src;
    await image.decode();

    return { src, width: image.naturalWidth, height: image.naturalHeight };
}

export async function uploadImage(file: File): Promise<LoadedImage> {
    const image = await shrink(file);
    const form = new FormData();
    form.append('image', image, image === file ? file.name : 'bild.webp');
    const response = await post(route('image.upload'), form);

    return loadImage((await response.json()).url);
}
