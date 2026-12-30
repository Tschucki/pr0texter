<?php

use App\Models\Template;
use Illuminate\Support\Facades\Vite;

beforeEach(function () {
    $this->template = Template::create(['title' => 'Standard', 'view' => 'standard']);
    $this->public = sys_get_temp_dir().'/pr0texter-'.uniqid();
    mkdir("$this->public/build", recursive: true);
    $this->app->usePublicPath($this->public);
});

afterEach(function () {
    @unlink("$this->public/build/manifest.json");
    rmdir("$this->public/build");
    rmdir($this->public);
});

function writeManifest(string $directory, string $editorFile = 'assets/Create-1.js'): void
{
    file_put_contents("$directory/build/manifest.json", json_encode([
        'resources/js/app.ts' => ['file' => 'assets/app-1.js', 'css' => ['assets/app-1.css'], 'dynamicImports' => ['resources/js/pages/Create.vue', 'resources/js/pages/auth/Login.vue']],
        'resources/js/pages/Create.vue' => ['file' => $editorFile, 'imports' => ['_button.js'], 'dynamicImports' => ['resources/js/components/editor/Editor.vue']],
        'resources/js/components/editor/Editor.vue' => ['file' => 'assets/Editor-1.js', 'imports' => ['_button.js']],
        'resources/js/pages/auth/Login.vue' => ['file' => 'assets/Login-1.js'],
        '_button.js' => ['file' => 'assets/button-1.js'],
        'node_modules/inter/inter-latin-wght-normal.woff2' => ['file' => 'assets/inter-1.woff2'],
        'node_modules/inter/inter-greek-wght-normal.woff2' => ['file' => 'assets/greek-1.woff2'],
    ]));
}

function precache(string $script): array
{
    preg_match('/^const PRECACHE = (.*);$/m', $script, $match);

    return json_decode($match[1], true);
}

it('legt alles in den Offline-Speicher, was die öffentlichen Seiten brauchen', function () {
    writeManifest($this->public);
    $response = $this->get('/service-worker')->assertOk()->assertHeader('Content-Type', 'text/javascript; charset=utf-8');
    $precache = precache($response->content());

    expect($precache['assets'])->toEqualCanonicalizing([
        '/build/assets/app-1.js', '/build/assets/app-1.css', '/build/assets/Create-1.js', '/build/assets/Editor-1.js',
        '/build/assets/button-1.js', '/build/assets/inter-1.woff2',
    ])
        ->and($precache['editors'])->toBe(["/post-erstellen/{$this->template->slug}"])
        ->and($precache['home'])->toBe("/post-erstellen/{$this->template->slug}")
        ->and($precache['pages'])->toBe(['/impressum', '/datenschutz'])
        ->and($response->headers->getCookies())->toBe([]);
});

it('bietet bei mehreren Templates die Auswahl offline an', function () {
    writeManifest($this->public);
    Template::create(['title' => 'Zweites', 'view' => 'standard']);
    $precache = precache($this->get('/service-worker')->content());

    expect($precache['home'])->toBe('/')
        ->and($precache['pages'])->toContain('/')
        ->and($precache['editors'])->toHaveCount(2);
});

it('meldet nur nach einem neuen Build eine neue Version', function () {
    writeManifest($this->public);
    $version = fn () => precache($this->get('/service-worker')->content())['version'];
    $first = $version();

    expect($version())->toBe($first);
    writeManifest($this->public, 'assets/Create-2.js');
    expect($version())->not->toBe($first);
});

it('entfernt den Service Worker während der Entwicklung', function () {
    $uninstall = file_get_contents(resource_path('pwa/uninstall.js'));
    expect($this->get('/service-worker')->assertOk()->content())->toBe($uninstall);

    writeManifest($this->public);
    Vite::partialMock()->shouldReceive('isRunningHot')->andReturnTrue();
    expect($this->get('/service-worker')->content())->toBe($uninstall);
});

it('liefert Seiten in dem Format, mit dem App und Service Worker starten', function (string $url) {
    $this->withoutVite();
    preg_match('#^const PAGE_DATA = (/.+/);$#m', file_get_contents(resource_path('pwa/service-worker.js')), $pattern);

    expect($this->get($url)->assertOk()->content())->toMatch($pattern[1])->toContain('<div id="app"></div>');
})->with(['/post-erstellen/standard', '/impressum', '/datenschutz']);

it('führt geteilte Inhalte ohne Service Worker zur Startseite statt in einen Fehler', function () {
    $this->post('/teilen', ['text' => 'Hallo'])->assertStatus(303)->assertRedirect(route('dashboard'));
});

it('verweist im Manifest nur auf vorhandene Dateien', function () {
    $manifest = json_decode(file_get_contents(base_path('public/site.webmanifest')), true, flags: JSON_THROW_ON_ERROR);
    $files = [...$manifest['icons'], ...$manifest['screenshots'], ...array_merge(...array_column($manifest['shortcuts'], 'icons'))];

    foreach ($files as $file) {
        [$width, $height] = getimagesize(base_path('public'.$file['src']));
        expect("{$width}x$height")->toBe($file['sizes'], $file['src']);
    }
});
