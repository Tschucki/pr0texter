<?php

namespace App\Http\Controllers;

use App\Http\Requests\PreviewRequest;
use App\Models\Template;
use App\Support\CanvasAssets;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Spatie\Browsershot\Browsershot;
use Throwable;

class PreviewController extends Controller
{
    public function __invoke(Template $template, PreviewRequest $request): Response|JsonResponse
    {
        // Ein Meta-Refresh ist die einzige Weiterleitung, die weder CSP noch abgeschaltetes JavaScript verhindert.
        $content = str_ireplace('<meta', '&lt;meta', $request->validated('tipTapContent'));

        $images = collect($request->validated('images', []))
            ->map(fn (array $image) => [...$image, 'src' => CanvasAssets::image($image['src'])])
            ->whereNotNull('src');

        $html = view("templates.$template->view", [
            'content' => $content,
            'images' => $images,
            'styles' => CanvasAssets::styles($content),
        ])->render();

        try {
            $png = Browsershot::html($html)
                ->setNodeBinary(config('binaries.node'))
                ->setNpmBinary(config('binaries.npm'))
                ->noSandbox()
                ->addChromiumArguments(['disable-dev-shm-usage'])
                ->disableJavascript()
                ->disableCaptureURLs()
                ->windowSize(1052, 100)
                ->deviceScaleFactor($request->boolean('resize') ? 1 : 3)
                ->setOption('optimizeForSpeed', true)
                ->fullPage()
                ->screenshot();
        } catch (Throwable $exception) {
            report($exception);

            return response()->json(['message' => 'Das Bild konnte auf dem Server nicht erzeugt werden.'], 500);
        }

        return response($png, headers: [
            'Content-Type' => 'image/png',
            'Cache-Control' => 'no-store',
        ]);
    }
}
