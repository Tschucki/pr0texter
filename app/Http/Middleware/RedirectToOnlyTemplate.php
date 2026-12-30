<?php

namespace App\Http\Middleware;

use App\Models\Template;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RedirectToOnlyTemplate
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->routeIs('dashboard')) {
            $slugs = Template::query()->limit(2)->pluck('slug');

            if ($slugs->count() === 1) {
                return redirect()->route('post.create', ['template' => $slugs->first()]);
            }
        }

        return $next($request);
    }
}
