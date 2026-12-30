<?php

namespace App\Http\Controllers;

use App\Models\Template;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Vite;

/**
 * Liefert den Service Worker mit der Liste der Dateien, die offline verfügbar sein müssen. Sie kommt direkt aus dem
 * Vite-Manifest: Jeder neue Build ändert das Skript, und der Browser bietet das Update an.
 */
class ServiceWorkerController extends Controller
{
    private const PAGES = ['Create', 'Templates', 'LegalNotice', 'PrivacyPolicy'];

    public function __invoke(): Response
    {
        $manifest = public_path('build/manifest.json');
        $script = Vite::isRunningHot() || ! is_file($manifest)
            ? file_get_contents(resource_path('pwa/uninstall.js'))
            : $this->script(json_decode(file_get_contents($manifest), true));

        return response($script, headers: ['Content-Type' => 'text/javascript', 'Cache-Control' => 'no-cache']);
    }

    private function script(array $manifest): string
    {
        $worker = file_get_contents(resource_path('pwa/service-worker.js'));
        $editors = Template::query()->orderBy('id')->pluck('slug')->map(fn (string $slug) => route('post.create', $slug, false));
        $precache = [
            'assets' => $this->assets($manifest),
            'editors' => $editors,
            'pages' => [
                ...$editors->count() === 1 ? [] : [route('dashboard', absolute: false)],
                route('legal-notice', absolute: false),
                route('privacy-policy', absolute: false),
            ],
            'home' => $editors->count() === 1 ? $editors->first() : route('dashboard', absolute: false),
        ];
        $precache['version'] = substr(sha1(json_encode($precache).$worker.file_get_contents(resource_path('views/app.blade.php'))), 0, 12);

        return 'const PRECACHE = '.json_encode($precache, JSON_UNESCAPED_SLASHES).";\n$worker";
    }

    /** Alles, was die öffentlichen Seiten laden, dazu die Schriften für lateinischen Text. Weitere Schriften folgen bei Benutzung. */
    private function assets(array $manifest): array
    {
        $queue = ['resources/js/app.ts', ...array_map(fn (string $page) => "resources/js/pages/$page.vue", self::PAGES)];
        $seen = [];

        while ($key = array_shift($queue)) {
            if (isset($seen[$key]) || ! isset($manifest[$key])) {
                continue;
            }
            $chunk = $seen[$key] = $manifest[$key];
            // app.ts verweist auf jede Seite, auch auf die nicht öffentlichen.
            $lazy = $key === 'resources/js/app.ts' ? [] : $chunk['dynamicImports'] ?? [];
            array_push($queue, ...$chunk['imports'] ?? [], ...$lazy);
        }

        $fonts = array_filter($manifest, fn (string $key) => preg_match('/-latin-wght-\w+\.woff2$/', $key), ARRAY_FILTER_USE_KEY);

        return collect($seen)
            ->flatMap(fn (array $chunk) => [$chunk['file'], ...$chunk['css'] ?? []])
            ->merge(array_column($fonts, 'file'))
            ->unique()
            ->map(fn (string $file) => "/build/$file")
            ->values()
            ->all();
    }
}
