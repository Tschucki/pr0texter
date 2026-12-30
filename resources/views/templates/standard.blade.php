<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    {{-- Alles ist eingebettet. Der Inhalt stammt vom Nutzer und darf weder Skripte ausführen noch etwas nachladen. --}}
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'">
    <style>
        body { margin: 0; background: #161618; }
        {!! $styles ?? \App\Support\CanvasAssets::styles($content) !!}
    </style>
</head>
<body>
{{-- Die Grenze schützt den Speicher: Sonst entscheidet der Inhalt, wie groß das Bild wird. --}}
<div style="position: relative; overflow: hidden; max-height: {{ $maxHeight ?? 32767 }}px">
    <div class="post-canvas">{!! $content !!}</div>
    @foreach ($images ?? [] as $image)
        <img class="canvas-image" src="{{ $image['src'] }}" alt="" style="left: {{ $image['x'] }}px; top: {{ $image['y'] }}px; width: {{ $image['width'] }}px; height: {{ $image['height'] }}px">
    @endforeach
</div>
</body>
</html>
