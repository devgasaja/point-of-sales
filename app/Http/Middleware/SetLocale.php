<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Pins the application locale to Bahasa Indonesia.
 *
 * The app previously resolved a locale from the user record, session, cookie
 * and Accept-Language header. That produced mixed-language screens, so the UI
 * now ships a single language. The middleware is kept (rather than deleted) so
 * the locale is decided in exactly one place if a second language is ever
 * reintroduced.
 */
class SetLocale
{
    public const LOCALE = 'id';

    public function handle(Request $request, Closure $next): Response
    {
        app()->setLocale(self::LOCALE);

        return $next($request);
    }
}
