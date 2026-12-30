<?php

use App\Models\Template;
use App\Support\CanvasAssets;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    $this->template = Template::create(['title' => 'Standard', 'view' => 'standard']);
});

function canvasImage(array $overrides = []): array
{
    return [...['src' => 'data:image/png;base64,AAAA', 'x' => 10, 'y' => 20, 'width' => 300, 'height' => 200], ...$overrides];
}

it('leitet zum einzigen Template weiter', function () {
    $this->get('/')->assertRedirect(route('post.create', $this->template));

    Template::create(['title' => 'Zweites', 'view' => 'standard']);
    $this->get('/')->assertOk();
});

it('liefert für Uploads eine URL, die so lange gilt wie die Datei', function () {
    $url = $this->post(route('image.upload'), ['image' => UploadedFile::fake()->image('bild.png')])->assertOk()->json('url');

    $this->travel(config('canvas.image_ttl_hours') * 60 - 1)->minutes();
    $this->get($url)->assertOk();
    $this->travel(2)->minutes();
    $this->get($url)->assertForbidden();

    Storage::delete(CanvasAssets::IMAGE_DIRECTORY.'/'.basename(parse_url($url, PHP_URL_PATH)));
});

it('lehnt Uploads ab, die kein Bild sind', function () {
    $this->postJson(route('image.upload'), ['image' => UploadedFile::fake()->create('skript.php', 1)])->assertUnprocessable();
});

it('löscht nur abgelaufene Bilder', function () {
    Storage::fake('local');
    $directory = CanvasAssets::IMAGE_DIRECTORY;
    Storage::put("$directory/alt.png", 'x');
    Storage::put("$directory/neu.png", 'x');
    $ttl = config('canvas.image_ttl_hours');
    touch(Storage::path("$directory/alt.png"), now()->subHours($ttl + 1)->timestamp);
    touch(Storage::path("$directory/neu.png"), now()->subHours($ttl - 1)->timestamp);

    $this->artisan('images:delete-old')->assertSuccessful();

    expect(Storage::files($directory))->toBe(["$directory/neu.png"]);
});

it('bettet nur eigene Uploads und Bilddaten ein', function () {
    Storage::fake('local');
    Storage::put(CanvasAssets::IMAGE_DIRECTORY.'/eigenes.png', 'inhalt');
    Storage::put('geheim.txt', 'geheim');
    $large = 'data:image/png;base64,'.str_repeat('A', 5_000_000);

    expect(CanvasAssets::image('https://egal.test/storage/public/images/eigenes.png?expires=1'))->toEndWith(base64_encode('inhalt'))
        ->and(CanvasAssets::image($large))->toBe($large)
        ->and(CanvasAssets::image('/storage/public/images/../../geheim.txt'))->toBeNull()
        ->and(CanvasAssets::image('/storage/public/images/..%2F..%2Fgeheim.txt'))->toBeNull()
        ->and(CanvasAssets::image('/storage/public/images/'))->toBeNull()
        ->and(CanvasAssets::image('/storage/public/images/fehlt.png'))->toBeNull()
        ->and(CanvasAssets::image('http://169.254.169.254/latest/meta-data'))->toBeNull()
        ->and(CanvasAssets::image('file:///etc/passwd'))->toBeNull()
        ->and(CanvasAssets::image('data:image/svg+xml;base64,AAAA'))->toBeNull()
        ->and(CanvasAssets::image('data:image/png;base64,AAAA" onerror="x'))->toBeNull();
});

it('bettet nur benutzte Schriften ein', function () {
    $inter = CanvasAssets::styles('<p>Text</p>');
    $roboto = CanvasAssets::styles('<p style="font-family: Roboto">Text</p>');

    expect($inter)->toContain("'Inter'")->not->toContain("'Roboto'")->not->toContain('node_modules')
        ->and($roboto)->toContain("'Inter'")->toContain("'Roboto'")->not->toContain("'Montserrat'");
});

it('platziert die Bilder im Template', function () {
    $html = view('templates.standard', ['content' => '<p>Text</p>', 'images' => [canvasImage()]])->render();

    expect($html)->toContain('left: 10px; top: 20px; width: 300px; height: 200px')
        ->toContain('<div class="post-canvas"><p>Text</p></div>')
        ->toContain("default-src 'none'");
});

it('prüft die Bilddaten der Vorschau', function (array $image) {
    $this->postJson(route('preview', $this->template), ['tipTapContent' => '<p>Text</p>', 'images' => [$image]])->assertUnprocessable();
})->with([
    'außerhalb der Leinwand' => [fn () => canvasImage(['x' => 2000])],
    'negative Höhe' => [fn () => canvasImage(['height' => -1])],
    'CSS statt Zahl' => [fn () => canvasImage(['width' => '1px;background:url(x)'])],
    'ohne Quelle' => [fn () => canvasImage(['src' => null])],
]);

it('verrät bei Renderfehlern keine Interna', function () {
    config(['binaries.node' => '/gibt/es/nicht']);

    $this->postJson(route('preview', $this->template), ['tipTapContent' => '<p>Text</p>'])
        ->assertStatus(500)
        ->assertExactJson(['message' => 'Das Bild konnte auf dem Server nicht erzeugt werden.']);
});
