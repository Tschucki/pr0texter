<?php

namespace App\Http\Requests;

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
            'tipTapContent' => 'required|string',
            'resize' => 'boolean|nullable',
            'images' => 'array|max:100',
            'images.*.src' => 'required|string',
            'images.*.x' => 'required|numeric|between:0,1052',
            'images.*.y' => 'required|numeric|between:0,100000',
            'images.*.width' => 'required|numeric|between:1,1052',
            'images.*.height' => 'required|numeric|between:1,100000',
        ];
    }
}
