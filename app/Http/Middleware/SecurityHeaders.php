<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Vite;
use Symfony\Component\HttpFoundation\Response;

class SecurityHeaders
{
    private const ANALYTICS = 'https://plausible.marcelwagner.dev';

    public function handle(Request $request, Closure $next): Response
    {
        $nonce = Vite::useCspNonce();
        $response = $next($request);
        $headers = $response->headers;

        $headers->set('X-Content-Type-Options', 'nosniff');
        $headers->set('X-Frame-Options', 'DENY');
        $headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $headers->set('Cross-Origin-Opener-Policy', 'same-origin');
        $headers->set('Permissions-Policy', 'camera=(), geolocation=(), microphone=(), payment=(), usb=()');

        if ($request->isSecure() && app()->isProduction()) {
            $headers->set('Strict-Transport-Security', 'max-age=31536000');
        }

        // Ausgelieferte Uploads bringen eine strengere Regel mit. Der Vite-Server und Laravels Fehlerseite im
        // Debug-Modus arbeiten mit eigenen Inline-Skripten.
        if (! $headers->has('Content-Security-Policy') && ! Vite::isRunningHot() && ! $response->isServerError()) {
            $headers->set('Content-Security-Policy', $this->policy($nonce));
        }

        return $response;
    }

    private function policy(string $nonce): string
    {
        return implode('; ', [
            "default-src 'none'",
            "script-src 'self' 'nonce-$nonce' ".self::ANALYTICS,
            // Vue und TipTap setzen Styles direkt an Elementen und als <style>.
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' blob: data:",
            "font-src 'self' data:",
            // data: Bilder aus alten Entwürfen und von Vite eingebettete Schriften werden per fetch gelesen.
            "connect-src 'self' data: ".self::ANALYTICS,
            "worker-src 'self'",
            "manifest-src 'self'",
            "form-action 'self'",
            "base-uri 'none'",
            "frame-ancestors 'none'",
        ]);
    }
}
