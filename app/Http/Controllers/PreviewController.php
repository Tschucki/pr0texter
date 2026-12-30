<?php

namespace App\Http\Controllers;

use App\Http\Requests\PreviewRequest;
use App\Models\Template;
use App\Support\CanvasAssets;
use App\Support\PostSanitizer;
use Illuminate\Cache\Limiters\LimiterTimeoutException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;
use Spatie\Browsershot\Browsershot;
use Throwable;

class PreviewController extends Controller
{
    /** Höchste Ausgabe in Pixeln. Mehr kann Chrome nicht zuverlässig zeichnen. */
    public const MAX_HEIGHT = 32767;

    private const TIMEOUT = 30;

    public function __invoke(Template $template, PreviewRequest $request): Response|JsonResponse
    {
        $content = PostSanitizer::clean($request->validated('tipTapContent'));
        $images = collect($request->validated('images', []))
            ->map(fn (array $image) => [...$image, 'src' => CanvasAssets::image($image['src'])])
            ->whereNotNull('src');
        $scale = $request->boolean('resize') ? 1 : 3;

        $html = view("templates.$template->view", [
            'content' => $content,
            'images' => $images,
            'maxHeight' => intdiv(self::MAX_HEIGHT, $scale),
            'styles' => CanvasAssets::styles($content),
        ])->render();

        try {
            $png = Cache::funnel('canvas-browsers')
                ->limit(config('canvas.max_browsers'))
                ->releaseAfter(self::TIMEOUT + 5)
                ->block(8)
                ->then(fn () => $this->browser($html, $scale)->screenshot());
        } catch (LimiterTimeoutException) {
            return $this->error('Der Server ist gerade ausgelastet. Versuche es gleich noch einmal.', 503);
        } catch (Throwable $exception) {
            report($exception);

            return $this->error('Das Bild konnte auf dem Server nicht erzeugt werden.', 500);
        }

        if (getimagesizefromstring($png)[1] >= intdiv(self::MAX_HEIGHT, $scale) * $scale) {
            return $this->error('Der Post ist zu lang für den Server.'.($scale === 3 ? ' Wähle die normale Breite.' : ''), 422);
        }

        return response($png, headers: [
            'Content-Type' => 'image/png',
            'Cache-Control' => 'no-store',
        ]);
    }

    private function browser(string $html, int $scale): Browsershot
    {
        $browser = Browsershot::html($html)
            ->setNodeBinary(config('binaries.node'))
            ->setNpmBinary(config('binaries.npm'))
            // Alles Nötige steckt im HTML. Der tote Proxy sperrt jeden Weg ins Netz, auch ins interne.
            ->addChromiumArguments(['disable-dev-shm-usage', 'proxy-server' => '127.0.0.1:9', 'proxy-bypass-list' => '<-loopback>'])
            ->disableJavascript()
            ->disableCaptureURLs()
            ->timeout(self::TIMEOUT)
            ->windowSize(1052, 100)
            ->deviceScaleFactor($scale)
            ->setOption('optimizeForSpeed', true)
            ->fullPage();

        return config('canvas.chrome_sandbox') ? $browser : $browser->noSandbox();
    }

    private function error(string $message, int $status): JsonResponse
    {
        return response()->json(['message' => $message], $status);
    }
}
