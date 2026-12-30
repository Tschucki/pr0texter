<?php

namespace App\Http\Requests;

use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\UploadedFile;

class ImageUploadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'image' => ['bail', 'required', 'image', 'max:20480', function (string $attribute, UploadedFile $file, Closure $fail) {
                [$width, $height] = getimagesize($file->path()) ?: [0, 0];
                $pixels = $width * $height;

                if ($pixels < 1 || $pixels > config('canvas.max_image_pixels')) {
                    $fail('Das Bild hat zu viele Pixel für den Server.');
                }
            }],
        ];
    }

    public function messages(): array
    {
        return [
            'image.image' => 'Dieses Bildformat kann der Server nicht lesen.',
            'image.max' => 'Das Bild ist größer als 20 MB.',
            'image.uploaded' => 'Das Bild ist zu groß für den Server.',
        ];
    }
}
