<?php

namespace App\Support;

use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Bettet Schriften und Bilder direkt in das HTML ein. Chrome muss beim Rendern nichts nachladen:
 * kein Warten auf das Netzwerk und keine Anfragen an fremde oder interne Adressen.
 */
class CanvasAssets
{
    public const IMAGE_DIRECTORY = 'public/images';

    private const DEFAULT_FONT = 'Inter';

    public static function styles(string $content): string
    {
        $directory = resource_path('css');

        $fonts = Str::of(file_get_contents("$directory/fonts.css"))
            ->matchAll('/@font-face\s*{[^}]+}/')
            ->filter(function (string $face) use ($content) {
                $family = Str::match("/font-family:\s*'([^']+)'/", $face);

                return $family === self::DEFAULT_FONT || str_contains($content, $family);
            })
            ->map(fn (string $face) => preg_replace_callback(
                '/url\(([^)]+)\)/',
                fn (array $match) => 'url(data:font/woff2;base64,'.base64_encode(file_get_contents("$directory/$match[1]")).')',
                $face,
            ))
            ->implode('');

        return $fonts.file_get_contents("$directory/canvas.css");
    }

    /** Liefert nur eigene Uploads und bereits eingebettete Bilder, alles andere ist null. */
    public static function image(string $src): ?string
    {
        if (preg_match('#^data:image/(png|jpe?g|gif|webp|avif|bmp);base64,[A-Za-z0-9+/=]+$#', $src)) {
            return $src;
        }

        $path = rawurldecode((string) parse_url($src, PHP_URL_PATH));

        if (! str_contains($path, '/'.self::IMAGE_DIRECTORY.'/')) {
            return null;
        }

        $file = self::IMAGE_DIRECTORY.'/'.basename($path);

        if (! Storage::exists($file)) {
            return null;
        }

        return 'data:'.Storage::mimeType($file).';base64,'.base64_encode(Storage::get($file));
    }
}
