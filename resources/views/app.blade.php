<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}"  @class(['dark' => true])>
    <head>
        <meta charset="utf-8">
        {{-- resizes-content: Android verkleinert die Seite beim Öffnen der Tastatur, die Werkzeugleiste bleibt sichtbar. --}}
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
        <meta name="theme-color" content="#0d0d0f">
        <meta name="apple-mobile-web-app-title" content="pr0texter">
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
        <meta name="mobile-web-app-capable" content="yes">
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
        <link rel="manifest" href="/site.webmanifest">

        {{-- Inline script to detect system dark mode preference and apply it immediately --}}
        <script>
            (function() {
                document.documentElement.classList.add('dark');
            })();
        </script>

        {{-- Gleiche Farbe wie --background in app.css, damit beim Laden nichts aufblitzt --}}
        <style>
            html {
                background-color: #0d0d0f;
            }
        </style>

        <title inertia>{{ config('app.name', 'Laravel') }}</title>

        <link rel="preconnect" href="https://plausible.marcelwagner.dev">
        <script defer data-domain="pr0texter.pimmelmannjones.com" src="https://plausible.marcelwagner.dev/js/script.js"></script>
        @routes
        @vite(['resources/js/app.ts'])
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>
