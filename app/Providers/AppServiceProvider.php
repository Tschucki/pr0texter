<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $message = 'Zu viele Anfragen. Bitte warte kurz und versuche es dann noch einmal.';
        $response = fn () => response()->json(['message' => $message], 429);

        RateLimiter::for('preview', fn (Request $request) => Limit::perMinute(20)->by($this->visitor($request))->response($response));
        RateLimiter::for('uploads', fn (Request $request) => [
            Limit::perMinute(120)->by('minute:'.$this->visitor($request))->response($response),
            Limit::perDay(600)->by('day:'.$this->visitor($request))->response($response),
        ]);
    }

    /** Ein IPv6-Anschluss hat Milliarden Adressen, gezählt wird daher sein /64-Netz. */
    private function visitor(Request $request): string
    {
        $address = inet_pton((string) $request->ip());

        return $address && strlen($address) === 16 ? bin2hex(substr($address, 0, 8)) : (string) $request->ip();
    }
}
