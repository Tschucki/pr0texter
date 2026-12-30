<?php

namespace App\Http\Requests;

use App\Http\Controllers\PreviewController;
use Illuminate\Foundation\Http\FormRequest;

class PreviewRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'tipTapContent' => 'required|string|max:1000000',
            'resize' => 'boolean|nullable',
            'images' => 'array|max:100',
            'images.*.src' => 'required|string|max:2048',
            'images.*.x' => 'required|numeric|between:0,1052',
            'images.*.y' => 'required|numeric|between:0,'.PreviewController::MAX_HEIGHT,
            'images.*.width' => 'required|numeric|between:1,1052',
            'images.*.height' => 'required|numeric|between:1,'.PreviewController::MAX_HEIGHT,
        ];
    }

    public function messages(): array
    {
        $tooLong = 'Der Post ist zu lang für den Server.';

        return [
            'tipTapContent.max' => $tooLong,
            'images.max' => 'Der Post hat zu viele Bilder für den Server.',
            'images.*.y.between' => $tooLong,
            'images.*.height.between' => $tooLong,
        ];
    }
}
