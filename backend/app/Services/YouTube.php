<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Arr;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\HttpException;

/**
 * Server-side proxy for the YouTube Data API. search.list costs 100 quota
 * units, so results are cached by normalized query, and the day's spending
 * is counted so search pauses before the quota runs out instead of failing
 * for everyone.
 */
class YouTube
{
    private const BASE = 'https://www.googleapis.com/youtube/v3';

    /** API data may be kept up to 30 days; two weeks saves repeat searches and stays well under that. */
    private const CACHE_DAYS = 14;

    /**
     * Units per call against the general daily quota. Google now meters searches in their own bucket
     * ("Search Queries per day", 1 each), apart from the general "Queries per day" quota that video
     * details use. We still count a search as 1 general unit too, which is the cautious side.
     */
    private const COST = ['/search' => 1, '/videos' => 1];

    /** New searches stop at this share of each daily limit, leaving room for adding songs. */
    private const SEARCH_BUDGET = 0.95;

    /** Who a search is for: a guest typing, a room's TV looking for another upload, or the server itself. */
    public const GUEST = 'guest';

    public const ALTERNATE = 'alternate';

    public const SYSTEM = 'system';

    public const LIMIT_MESSAGE = 'You\'ve used a lot of new searches today. Clear the search box to pick from Popular karaoke, or try again tomorrow.';

    /** Shares of the day's search budget that send an alert, once each. */
    private const ALERT_AT = [50, 80, 100];

    public const BUSY_MESSAGE = 'Lots of people are searching right now. Try again in a few seconds.';

    public const RESTING_MESSAGE = 'Song search is resting until tomorrow. Clear the search box to pick from Popular karaoke.';

    /** Karaoke channels without "karaoke" in their name (lowercase). */
    private const KARAOKE_CHANNELS = ['sing king', 'karafun', 'singsongs', 'zoom karaoke official', 'sing2piano'];

    /**
     * @return list<array{id: string, title: string, channel_title: string|null, thumbnail_url: string|null, duration_seconds: int|null}>
     */
    public function search(string $query, bool $karaoke = true, string $scope = self::GUEST): array
    {
        return $this->searchPage($query, $karaoke, null, $scope)['videos'];
    }

    /**
     * One page of search results, plus the token for the next page (null on
     * the last). Each page is its own search.list call, cached separately.
     *
     * @return array{videos: list<array{id: string, title: string, channel_title: string|null, thumbnail_url: string|null, duration_seconds: int|null}>, next: string|null}
     */
    public function searchPage(string $query, bool $karaoke = true, ?string $pageToken = null, string $scope = self::GUEST): array
    {
        $q = self::normalizeQuery($query, $karaoke);
        $key = 'youtube:search:v5:'.sha1($q.'|'.($pageToken ?? ''));

        $page = Cache::get($key);
        if ($page !== null) {
            $this->count('hits');
        } else {
            abort_unless($this->canSearch(), 503, self::RESTING_MESSAGE);
            $this->spend($scope);
            $this->count('searches');
            $this->alertOnUsage();
            $this->logSearch($q, $pageToken, $scope);

            $json = $this->request('/search', array_filter([
                'part' => 'snippet',
                'type' => 'video',
                'videoEmbeddable' => 'true',
                // A song search wants the first few hits, and each one is looked up
                // before the page returns, so 10 keeps it quick. "More" fetches the next 10.
                'maxResults' => 10,
                'q' => $q,
                'pageToken' => $pageToken,
            ]));
            $ids = collect($json['items'] ?? [])->pluck('id.videoId')->filter()->values()->all();

            $page = ['videos' => $this->videos($ids), 'next' => $json['nextPageToken'] ?? null];
            Cache::put($key, $page, now()->addDays(self::CACHE_DAYS));
        }

        return ['videos' => $this->playable($page['videos']), 'next' => $page['next']];
    }

    /**
     * One cache entry per song however it's typed: "Alapaap!", " alapaap"
     * and "Karaoke Alapaap" all search for "alapaap karaoke".
     */
    public static function normalizeQuery(string $query, bool $karaoke = true): string
    {
        $words = Str::of($query)->lower()->replaceMatches('/[^\p{L}\p{N}\']+/u', ' ')->squish();

        if (! $karaoke) {
            return $words->value();
        }

        return $words->replaceMatches('/\bkaraoke\b/u', '')->squish()->append(' karaoke')->trim()->value();
    }

    /** Whether a new (uncached) search fits in today's quota. */
    public function canSearch(): bool
    {
        if (Cache::has($this->dayKey('resting'))) {
            return false;
        }

        $usage = $this->usage();
        $unitBudget = (int) config('services.youtube.daily_quota', 10000) * self::SEARCH_BUDGET;
        $searchBudget = (int) config('services.youtube.daily_search_quota', 1100) * self::SEARCH_BUDGET;

        return $usage['units'] + self::COST['/search'] + self::COST['/videos'] <= $unitBudget
            && $usage['searches'] + 1 <= $searchBudget;
    }

    /**
     * Today's spending, in YouTube's quota day (midnight Pacific).
     *
     * @return array{day: string, units: int, searches: int, hits: int, resting: bool}
     */
    public function usage(): array
    {
        return [
            'day' => $this->quotaDay(),
            'units' => (int) Cache::get($this->dayKey('units'), 0),
            'searches' => (int) Cache::get($this->dayKey('searches'), 0),
            'hits' => (int) Cache::get($this->dayKey('hits'), 0),
            'resting' => Cache::has($this->dayKey('resting')),
        ];
    }

    private function count(string $what, int $by = 1): void
    {
        $key = $this->dayKey($what);
        Cache::add($key, 0, now()->addDays(2));
        Cache::increment($key, $by);
    }

    /**
     * One line per search that costs quota, so a spike can be traced to a room,
     * participant or IP. The IP is hashed; nothing here needs the real address.
     */
    private function logSearch(string $query, ?string $pageToken, string $scope): void
    {
        [$room, $participant] = $this->whoIsAsking();

        Log::channel('youtube')->info('youtube.search', [
            'q' => $query,
            'more' => $pageToken !== null,
            'scope' => $scope,
            'room' => $room,
            'participant' => $participant,
            'ip' => request()->ip() ? substr(sha1(request()->ip()), 0, 10) : null,
            'path' => request()->path(),
        ]);
    }

    /** @return array{0: int|string|null, 1: int|string|null} The room and participant behind this request, when there are any. */
    private function whoIsAsking(): array
    {
        $request = request();
        $room = $request->route('room');

        return [is_object($room) ? $room->getKey() : $room, $request->user()?->getKey()];
    }

    /**
     * Charge one cache-missing search to whoever asked, or refuse it when they have spent their share.
     * Cached searches never get here, so a real party is never counted for repeat songs. The server's own
     * searches (popular songs) and requests with no room or guest behind them are not limited.
     */
    private function spend(string $scope): void
    {
        if ($scope === self::SYSTEM) {
            return;
        }

        [$room, $participant] = $this->whoIsAsking();
        $limits = config('services.youtube.limits');
        $day = $this->quotaDay();

        // Counter key => [limit, how long to remember it].
        $counters = [];
        if ($scope === self::ALTERNATE) {
            if ($room) {
                $counters["youtube:spent:alt:{$room}:".now()->format('YmdH')] = [$limits['alternate_hourly'], now()->addHours(2)];
            }
        } else {
            if ($participant) {
                $counters["youtube:spent:guest:{$participant}:{$day}"] = [$limits['participant_daily'], now()->addDays(2)];
            }
            if ($room) {
                $counters["youtube:spent:room:{$room}:{$day}"] = [$limits['room_daily'], now()->addDays(2)];
            }
        }

        foreach ($counters as $key => [$limit]) {
            if ((int) Cache::get($key, 0) >= $limit) {
                // An alternate lookup that is over its share just fails, and the TV skips the song.
                abort(503, $scope === self::ALTERNATE ? self::RESTING_MESSAGE : self::LIMIT_MESSAGE);
            }
        }

        foreach ($counters as $key => [, $expires]) {
            Cache::add($key, 0, $expires);
            Cache::increment($key);
        }
    }

    /** Tell someone (the log, and a webhook if set) the first time a day's searches pass each share of the budget. */
    private function alertOnUsage(): void
    {
        $budget = (int) config('services.youtube.daily_search_quota', 1100) * self::SEARCH_BUDGET;
        $used = (int) Cache::get($this->dayKey('searches'), 0);

        foreach (self::ALERT_AT as $percent) {
            if ($used < $budget * $percent / 100 || ! Cache::add($this->dayKey("alert{$percent}"), true, now()->addDays(2))) {
                continue;
            }

            $message = "YouTube searches today: {$used} of ".(int) $budget." ({$percent}% of the budget).";
            Log::channel('youtube')->warning('youtube.quota', ['used' => $used, 'percent' => $percent]);

            if ($email = config('services.youtube.alert_email')) {
                try {
                    Mail::raw($message."\n\nRun `php artisan youtube:usage` on the server for the details, or search Railway's logs for \"youtube.search\" to see who spent them.", fn ($mail) => $mail
                        ->to($email)
                        ->subject("Videokehan: YouTube searches at {$percent}% of today's budget"));
                } catch (\Throwable $e) {
                    // Bad mail settings must never fail a search; the log line above still records it.
                    Log::channel('youtube')->warning('youtube.alert-email-failed', ['error' => $e->getMessage()]);
                }
            }

            if ($webhook = config('services.youtube.alert_webhook')) {
                try {
                    Http::timeout(3)->post($webhook, ['content' => $message, 'text' => $message]);
                } catch (\Throwable) {
                    // An alert that can't be sent must never fail a search.
                }
            }
        }
    }

    private function quotaDay(): string
    {
        return now('America/Los_Angeles')->toDateString();
    }

    private function dayKey(string $what): string
    {
        return "youtube:{$what}:".$this->quotaDay();
    }

    /**
     * Well-known karaoke songs for the search screen's suggestions: the
     * configured searches interleaved, minus long videos. The whole pool is
     * returned for the screen to page through. Shared by every room and
     * cached for a week, so it costs a few searches a week.
     * Medleys, "Top 10" lists and Shorts are dropped: suggestions are single songs.
     * Empty when YouTube is unavailable; suggestions are optional.
     */
    public function popular(): array
    {
        $cached = Cache::get('youtube:popular:v3');
        if ($cached !== null) {
            return $this->playable($cached);
        }

        try {
            $lists = array_map(fn ($q) => $this->search($q, true, self::SYSTEM), config('services.youtube.popular_searches', []));
        } catch (HttpException) {
            return []; // Not cached, so the next visit tries again.
        }

        // Interleave (1st of each search, then 2nd of each…) so no one search dominates.
        $songs = collect($lists)
            ->flatMap(fn ($list) => array_map(fn ($video, $rank) => [$rank, $video], $list, array_keys($list)))
            ->sortBy(0)
            ->pluck(1)
            ->filter(fn ($video) => ($video['duration_seconds'] ?? 0) >= 90 && $video['duration_seconds'] <= 600)
            ->reject(fn ($video) => preg_match('/medley|nonstop|non-stop|compilation|#shorts|\btop\s*\d+|\bbest songs\b/iu', $video['title']))
            ->unique('id')
            ->take(60)
            ->values()
            ->all();

        Cache::put('youtube:popular:v3', $songs, now()->addDays(7));

        return $this->playable($songs);
    }

    /** Metadata for one embeddable video, or null if it doesn't exist or won't play here. */
    public function video(string $id): ?array
    {
        if ($this->isBlocked($id)) {
            return null;
        }

        return Cache::remember('youtube:video:'.$id, now()->addDays(self::CACHE_DAYS), fn () => $this->videos([$id])[0] ?? null);
    }

    /**
     * Remember a video whose owner blocks playback on other sites. The API
     * still calls these embeddable; only the player finds out, so the display
     * reports them and they're hidden from then on.
     */
    public function block(string $id): void
    {
        Cache::put('youtube:blocked:'.$id, true, now()->addDays(30));
    }

    public function isBlocked(string $id): bool
    {
        return Cache::has('youtube:blocked:'.$id);
    }

    /** Remember a video that really started on a TV, so it ranks first from then on. */
    public function markPlayable(string $id): void
    {
        Cache::put('youtube:playable:'.$id, true, now()->addDays(30));
    }

    public function isPlayable(string $id): bool
    {
        return Cache::has('youtube:playable:'.$id);
    }

    /**
     * Drop blocked videos and put the ones likely to play on the TV first.
     * Runs on every read, so lists cached earlier pick up what the TVs have
     * learned since. Ties keep YouTube's relevance order.
     */
    private function playable(array $videos): array
    {
        $videos = array_values(array_filter($videos, fn ($video) => ! $this->isBlocked($video['id'])));
        $scores = array_map(fn ($video) => $this->score($video), $videos);
        array_multisort($scores, SORT_DESC, array_keys($videos), SORT_ASC, $videos);

        return array_map(fn ($video) => Arr::except($video, ['licensed', 'restricted']), $videos);
    }

    /**
     * How likely a video is to play embedded. The API calls them all
     * embeddable, but label uploads (VEVO, "- Topic", official channels)
     * often refuse other sites, while karaoke channels rarely do.
     */
    private function score(array $video): int
    {
        $channel = mb_strtolower((string) ($video['channel_title'] ?? ''));
        $score = 0;

        if ($this->isPlayable($video['id'])) {
            $score += 100;
        }
        if (str_contains($channel, 'karaoke') || in_array($channel, self::KARAOKE_CHANNELS, true)) {
            $score += 20;
        }
        if (preg_match('/\b(karaoke|instrumental)\b/iu', $video['title'])) {
            $score += 10;
        }
        if (($video['licensed'] ?? false) && preg_match('/vevo$| - topic$|official/u', $channel)) {
            $score -= 50;
        }
        if ($video['restricted'] ?? false) {
            $score -= 30;
        }

        return $score;
    }

    /** @param  list<string>  $ids */
    private function videos(array $ids): array
    {
        if ($ids === []) {
            return [];
        }

        return $this->get('/videos', [
            'part' => 'snippet,contentDetails,status',
            'id' => implode(',', $ids),
        ])
            ->filter(fn ($v) => $v['status']['embeddable'] ?? true)
            // Age-restricted videos never play embedded.
            ->reject(fn ($v) => ($v['contentDetails']['contentRating']['ytRating'] ?? null) === 'ytAgeRestricted')
            ->map(fn ($v) => [
                'id' => $v['id'],
                'title' => html_entity_decode($v['snippet']['title'] ?? '', ENT_QUOTES),
                'channel_title' => $v['snippet']['channelTitle'] ?? null,
                'thumbnail_url' => $v['snippet']['thumbnails']['medium']['url']
                    ?? $v['snippet']['thumbnails']['default']['url'] ?? null,
                'duration_seconds' => self::parseDuration($v['contentDetails']['duration'] ?? null),
                // Ranking hints, stripped before results leave the server.
                'licensed' => (bool) ($v['contentDetails']['licensedContent'] ?? false),
                'restricted' => isset($v['contentDetails']['regionRestriction']),
            ])->values()->all();
    }

    private function get(string $path, array $query): Collection
    {
        return collect($this->request($path, $query)['items'] ?? []);
    }

    private function request(string $path, array $query): array
    {
        $client = $this->client();
        // YouTube charges the call whether or not it succeeds.
        $this->count('units', self::COST[$path] ?? 1);

        try {
            return $client->get($path, $query)->throw()->json() ?? [];
        } catch (RequestException $e) {
            $reason = $e->response->json('error.errors.0.reason');
            if (in_array($reason, ['quotaExceeded', 'dailyLimitExceeded'], true)) {
                // Rest until YouTube's quota day turns over instead of failing every search.
                Cache::put($this->dayKey('resting'), true, now('America/Los_Angeles')->endOfDay());
                abort(503, self::RESTING_MESSAGE);
            }
            if (in_array($reason, ['rateLimitExceeded', 'userRateLimitExceeded'], true)) {
                // Too many searches in one minute (YouTube allows 100). It clears by itself, so say "busy",
                // not "resting until tomorrow", and tell the app it may try again shortly.
                throw new HttpResponseException(response()->json(['message' => self::BUSY_MESSAGE, 'busy' => true], 503, ['Retry-After' => 5]));
            }
            report($e);
            abort(502, 'YouTube search is unavailable right now. Try again in a moment.');
        } catch (ConnectionException $e) {
            report($e);
            abort(502, 'YouTube search is unavailable right now. Try again in a moment.');
        }
    }

    private function client(): PendingRequest
    {
        $key = config('services.youtube.key');

        abort_if(blank($key), 503, 'Song search isn\'t set up yet. Add YOUTUBE_API_KEY to the server\'s .env.');

        return Http::baseUrl(self::BASE)->withQueryParameters(['key' => $key])->timeout(8);
    }

    /** ISO 8601 duration (PT3M52S) to seconds. */
    public static function parseDuration(?string $iso): ?int
    {
        if (! $iso || ! preg_match('/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/', $iso, $m)) {
            return null;
        }

        return ((int) ($m[1] ?? 0)) * 86400 + ((int) ($m[2] ?? 0)) * 3600 + ((int) ($m[3] ?? 0)) * 60 + (int) ($m[4] ?? 0);
    }
}
