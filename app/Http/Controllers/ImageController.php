<?php

namespace App\Http\Controllers;

use App\Http\Requests\ImageUploadRequest;
use App\Support\CanvasAssets;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;

class ImageController extends Controller
{
    public function upload(ImageUploadRequest $request): JsonResponse
    {
        if (disk_free_space(Storage::path('')) < config('canvas.min_free_disk_mb') * 1024 * 1024) {
            report('Zu wenig Speicherplatz für hochgeladene Bilder.');

            return response()->json(['message' => 'Der Server nimmt gerade keine Bilder an.'], 503);
        }

        $path = $request->file('image')->store(CanvasAssets::IMAGE_DIRECTORY);
        $url = Storage::temporaryUrl($path, now()->addHours(config('canvas.image_ttl_hours')));

        return response()->json(['url' => $url]);
    }
}
