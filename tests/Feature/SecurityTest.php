<?php

use App\Models\Template;
use App\Support\CanvasAssets;
use App\Support\PostSanitizer;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Vite;

beforeEach(function () {
    $this->template = Template::create(['title' => 'Standard', 'view' => 'standard']);
});

/** Kleine PNG-Datei mit riesigen Maßen im Kopf. */
function pixelBomb(int $width, int $height): UploadedFile
{
    $chunk = fn (string $type, string $data) => pack('N', strlen($data)).$type.$data.pack('N', crc32($type.$data));
    $row = "\0".str_repeat("\0", intdiv($width, 8) + 1);
    $png = "\x89PNG\r\n\x1a\n".$chunk('IHDR', pack('NNC5', $width, $height, 1, 0, 0, 0, 0)).$chunk('IDAT', gzcompress($row)).$chunk('IEND', '');

    return UploadedFile::fake()->createWithContent('bombe.png', $png);
}

it('lässt den Inhalt des Editors unverändert', function (string $html) {
    expect(str_replace(' />', '>', html_entity_decode(PostSanitizer::clean($html))))->toBe($html);
})->with([
    '<h1 style="text-align: center">Titel</h1><p>Text mit  zwei Leerzeichen<br><strong>fett</strong> <em>kursiv</em> <u>u</u> <s>s</s></p>',
    '<p><span style="font-family: \'Courier New\', Courier, monospace; font-size: 1.8rem; color: rgb(238, 77, 46)">Ü €😀</span></p>',
    '<div class="canvas-floats"><div class="canvas-float-right" style="width: 518.5px; height: 361px"></div></div>',
    '<ol start="3" type="a"><li><p>eins</p></li></ol><blockquote><p>„Zitat“</p></blockquote><hr>',
    "<pre style=\"text-align: right\"><code>const a = 1;\n\tb();</code></pre>",
    '<div class="tableWrapper"><table class="no-borders" style="min-width: 325px"><colgroup><col style="width: 300px"></colgroup><tbody><tr><td colspan="2" rowspan="1"><p>x</p></td></tr></tbody></table></div>',
]);

it('entfernt alles, was der Editor nicht erzeugt', function (string $html) {
    expect(PostSanitizer::clean("<p>davor</p>$html<p>danach</p>"))->toBe('<p>davor</p><p>danach</p>');
})->with([
    '<script>alert(1)</script>',
    '<style>body { background: red }</style>',
    '<meta http-equiv="refresh" content="0;url=http://169.254.169.254/">',
    '<iframe srcdoc="<p>x</p>"></iframe>',
    '<img src="data:image/png;base64,AAAA">',
    '<svg><foreignObject><p>x</p></foreignObject></svg>',
    '<link rel="preconnect" href="http://10.0.0.1">',
    '<object data="file:///etc/passwd"></object>',
]);

it('entfernt gefährliche Angaben in Attributen', function () {
    expect(PostSanitizer::clean('<p onclick="x()" id="a" style="color: red; position: fixed; background: url(http://10.0.0.1)">x</p>'))->toBe('<p style="color: red">x</p>')
        ->and(PostSanitizer::clean('<p style="color: url(http://10.0.0.1)">x</p>'))->toBe('<p>x</p>')
        ->and(PostSanitizer::clean('<p style="font-family: \75rl(x)">x</p>'))->toBe('<p>x</p>');
});

it('lehnt Bilder ab, die ausgepackt den Speicher sprengen', function () {
    Storage::fake('local');

    $this->postJson(route('image.upload'), ['image' => pixelBomb(30000, 30000)])->assertUnprocessable()->assertJsonValidationErrors('image');
    $this->postJson(route('image.upload'), ['image' => UploadedFile::fake()->image('foto.jpg', 2104, 1400)])->assertOk();
    expect(Storage::files(CanvasAssets::IMAGE_DIRECTORY))->toHaveCount(1);
});

it('erklärt, warum ein Post zu groß für den Server ist', function (array $input) {
    $this->postJson(route('preview', $this->template), ['tipTapContent' => '<p>x</p>', ...$input])
        ->assertUnprocessable()
        ->assertJsonPath('message', 'Der Post ist zu lang für den Server.');
})->with([
    'Text' => [['tipTapContent' => str_repeat('a', 1_000_001)]],
    'Bildposition' => [['images' => [['src' => 'x', 'x' => 0, 'y' => 40000, 'width' => 10, 'height' => 10]]]],
]);

it('hat keine Testseite mehr', function () {
    $this->get('/test')->assertNotFound();
});

it('zählt Limits außerhalb der Datenbank', function () {
    $config = require base_path('config/cache.php');

    expect($config)->toHaveKey('limiter')->and($config['limiter'])->not->toBe('database');
});

it('nimmt bei voller Platte keine Bilder mehr an', function () {
    Storage::fake('local');
    config(['canvas.min_free_disk_mb' => PHP_INT_MAX / 1024 ** 3]);

    $this->postJson(route('image.upload'), ['image' => UploadedFile::fake()->image('foto.jpg')])->assertServiceUnavailable();
    expect(Storage::files(CanvasAssets::IMAGE_DIRECTORY))->toBe([]);
});

it('begrenzt Anfragen pro Besucher', function (string $route, int $limit) {
    $send = fn (string $ip) => $this->withServerVariables(['REMOTE_ADDR' => $ip])->postJson(route($route, $this->template), []);

    for ($i = 0; $i < $limit; $i++) {
        $send('203.0.113.7')->assertUnprocessable();
    }
    $send('203.0.113.7')->assertTooManyRequests()->assertJsonPath('message', fn (string $message) => str_starts_with($message, 'Zu viele Anfragen'));
    $send('203.0.113.8')->assertUnprocessable();
})->with([['preview', 20], ['image.upload', 120]]);

it('zählt Besucher hinter einem Proxy einzeln und lässt sich keine Adresse vorgaukeln', function () {
    $send = fn (string $peer, string $forwarded) => $this->withServerVariables(['REMOTE_ADDR' => $peer])
        ->postJson(route('preview', $this->template), [], ['X-Forwarded-For' => $forwarded]);

    for ($i = 0; $i < 20; $i++) {
        $send('172.18.0.2', '203.0.113.7')->assertUnprocessable();
        $send('198.51.100.9', "203.0.113.$i")->assertUnprocessable();
    }
    $send('172.18.0.2', '203.0.113.7')->assertTooManyRequests();
    $send('172.18.0.2', '203.0.113.200')->assertUnprocessable();
    $send('198.51.100.9', '203.0.113.201')->assertTooManyRequests();
});

it('startet nicht beliebig viele Browser gleichzeitig', function () {
    config(['canvas.max_browsers' => 1]);
    $lock = Cache::lock('canvas-browsers1', 60);
    expect($lock->get())->toBeTrue();

    $this->postJson(route('preview', $this->template), ['tipTapContent' => '<p>x</p>'])->assertServiceUnavailable();
});

it('sendet Schutz-Header und erlaubt nur eigene Skripte', function () {
    $response = $this->get(route('post.create', $this->template))->assertOk()
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertHeader('X-Frame-Options', 'DENY');
    $policy = $response->headers->get('Content-Security-Policy');
    preg_match_all('/<script(?![^>]*type="application\/json")[^>]*>/', $response->content(), $scripts);

    expect($policy)->toContain("default-src 'none'")->toContain("frame-ancestors 'none'")->not->toContain('unsafe-eval')
        ->and(Str::match('/script-src [^;]+/', $policy))->not->toContain('unsafe-inline')->toContain("'nonce-".Vite::cspNonce()."'")
        ->and(count($scripts[0]))->toBeGreaterThan(1);

    foreach ($scripts[0] as $script) {
        expect($script)->toMatch('/nonce="'.Vite::cspNonce().'"|src="https:\/\/plausible\.marcelwagner\.dev/');
    }
});

it('lässt Uploads nur mit eigener Signatur schreiben und liefert sie abgeschottet aus', function () {
    $url = $this->post(route('image.upload'), ['image' => UploadedFile::fake()->image('bild.png')])->json('url');

    $this->get($url)->assertOk()->assertHeader('X-Content-Type-Options', 'nosniff')->assertHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
    $this->put($url, ['x'])->assertForbidden();
    $this->put("$url&upload=1", ['x'])->assertForbidden();

    Storage::delete(CanvasAssets::IMAGE_DIRECTORY.'/'.basename(parse_url($url, PHP_URL_PATH)));
});
