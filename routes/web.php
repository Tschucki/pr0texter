<?php

use App\Http\Controllers\ImageController;
use App\Http\Controllers\LegalNoticeController;
use App\Http\Controllers\PreviewController;
use App\Http\Controllers\PrivacyPolicyController;
use App\Http\Controllers\ServiceWorkerController;
use App\Http\Controllers\TemplateController;
use Illuminate\Support\Facades\Route;

Route::get('/', TemplateController::class)->name('dashboard');
Route::get('post-erstellen/{template}', [TemplateController::class, 'create'])->name('post.create');
Route::post('preview/{template}', PreviewController::class)->middleware('throttle:preview')->name('preview');

Route::post('bild/hochladen', [ImageController::class, 'upload'])->middleware('throttle:uploads')->name('image.upload');

// Ohne .js-Endung, damit kein Webserver nach einer statischen Datei sucht.
Route::get('service-worker', ServiceWorkerController::class)->withoutMiddleware('web')->name('service-worker');
// Das Teilen-Menü des Geräts schickt hierher. Normalerweise antwortet der Service Worker, das hier ist der Rückfall.
Route::post('teilen', fn () => redirect()->route('dashboard', status: 303))->withoutMiddleware('web');

Route::get('/impressum', LegalNoticeController::class)->name('legal-notice');
Route::get('/datenschutz', PrivacyPolicyController::class)->name('privacy-policy');

// require __DIR__.'/settings.php';
// require __DIR__.'/auth.php';
