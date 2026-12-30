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
        $path = $request->file('image')->store(CanvasAssets::IMAGE_DIRECTORY);
        $url = Storage::temporaryUrl($path, now()->addHours(config('canvas.image_ttl_hours')));

        return response()->json(['url' => $url]);
    }
}
