<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Lets only the website's proxy (Vercel) talk to the API, and takes the visitor's address from it.
 *
 * Off until PROXY_SECRET is set, so the app keeps working while the two sides are being set up.
 * Once it is on:
 *  - a request without the secret is refused, which closes the back door straight to the Railway address;
 *  - the visitor's address is the one the proxy reports. A visitor can no longer pick their own address
 *    with an X-Forwarded-For header to dodge the per-address limits (room creation, code guessing).
 *
 * Railway's own health check (/up) is left alone.
 */
class RequireProxySecret
{
    public function handle(Request $request, Closure $next): Response
    {
        $secret = config('app.proxy_secret');

        if (blank($secret) || $request->is('up')) {
            return $next($request);
        }

        if (! hash_equals((string) $secret, (string) $request->header('X-Proxy-Secret'))) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $ip = $request->header('X-Client-Ip');
        if (is_string($ip) && filter_var($ip, FILTER_VALIDATE_IP)) {
            // From here on $request->ip() is that address, and nothing the visitor wrote can change it.
            $request->server->set('REMOTE_ADDR', $ip);
            $request->headers->remove('X-Forwarded-For');
            $request->headers->remove('Forwarded');
        }

        return $next($request);
    }
}
