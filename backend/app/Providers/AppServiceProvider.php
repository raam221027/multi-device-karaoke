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
        RateLimiter::for('room-create', fn (Request $request) => Limit::perMinute(10)->by($request->ip()));

        // Shared by code lookup and join: caps how fast one client can guess codes.
        RateLimiter::for('room-code', fn (Request $request) => Limit::perMinute(20)->by($request->ip()));

        // A signed-out device asking whether its room was closed. Reveals nothing but that.
        RateLimiter::for('room-closed', fn (Request $request) => Limit::perMinute(60)->by($request->ip()));

        // Screens asking for a pairing QR, and a waiting screen asking every couple of seconds whether it was claimed.
        RateLimiter::for('pair-create', fn (Request $request) => Limit::perMinute(10)->by($request->ip()));
        RateLimiter::for('pair-poll', fn (Request $request) => Limit::perMinute(120)->by($request->ip()));
        RateLimiter::for('pair-claim', fn (Request $request) => Limit::perMinute(20)->by('participant:'.$request->user()?->id));

        // YouTube search.list costs 100 of the default 10,000 daily quota units.
        RateLimiter::for('search', fn (Request $request) => Limit::perMinute(10)->by('participant:'.$request->user()?->id));

        // Suggestions while typing come from iTunes (free) and are cached, so allow one per keystroke pause.
        RateLimiter::for('autocomplete', fn (Request $request) => Limit::perMinute(60)->by('participant:'.$request->user()?->id));
    }
}
