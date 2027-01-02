<?php

use App\Models\Room;
use App\Services\YouTube;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->room = Room::factory()->create();
    [, $this->token] = deviceIn($this->room, 'guest');
    $this->search = fn (string $q) => asDevice($this->token)->getJson("/api/rooms/{$this->room->id}/search?q=".urlencode($q));
});

it('searches once for a song however it is typed', function () {
    fakeYouTube();

    foreach (['Alapaap', 'alapaap!', '  ALAPAAP ', 'Karaoke alapaap', 'alapaap karaoke'] as $typed) {
        ($this->search)($typed)->assertOk();
    }

    Http::assertSentCount(2); // one search.list + one videos.list
    Http::assertSent(fn ($r) => str_contains(urldecode($r->url()), 'q=alapaap karaoke'));
});

it('counts the units it spends and the searches the cache saved', function () {
    fakeYouTube();

    ($this->search)('Alapaap')->assertOk();
    ($this->search)('alapaap')->assertOk();

    expect(app(YouTube::class)->usage())->toMatchArray(['units' => 2, 'searches' => 1, 'hits' => 1, 'resting' => false]);
});

it('rests search before the general daily quota runs out but keeps cached searches', function () {
    fakeYouTube();
    config(['services.youtube.daily_quota' => 5]);

    ($this->search)('song one')->assertOk(); // 2 units
    ($this->search)('song two')->assertOk(); // 4 units, past the 95% line next time

    ($this->search)('song three')->assertStatus(503)->assertJsonPath('message', YouTube::RESTING_MESSAGE);
    ($this->search)('song one')->assertOk();

    Http::assertSentCount(4);
});

it('rests search at the daily search limit even with plenty of general quota left', function () {
    fakeYouTube();
    config(['services.youtube.daily_search_quota' => 3]);

    ($this->search)('song one')->assertOk();
    ($this->search)('song two')->assertOk(); // two searches done, a third would pass 95% of 3

    ($this->search)('song three')->assertStatus(503)->assertJsonPath('message', YouTube::RESTING_MESSAGE);
    ($this->search)('song two')->assertOk(); // cached searches still work

    Http::assertSentCount(4);
});

it('allows about a thousand searches a day with the approved limits', function () {
    expect(config('services.youtube.daily_search_quota'))->toBe(1100)
        ->and(config('services.youtube.daily_quota'))->toBe(10000);
});

it('rests search for the day when YouTube says the quota is used up', function () {
    config(['services.youtube.key' => 'test-key']);
    Http::fake([
        'www.googleapis.com/youtube/v3/search*' => Http::response(['error' => ['errors' => [['reason' => 'quotaExceeded']]]], 403),
    ]);

    ($this->search)('song one')->assertStatus(503)->assertJsonPath('message', YouTube::RESTING_MESSAGE);
    ($this->search)('song two')->assertStatus(503);

    Http::assertSentCount(1);
    expect(app(YouTube::class)->usage()['resting'])->toBeTrue();
});

it('says "busy", not "resting", when YouTube rate-limits a minute, and works again right after', function () {
    config(['services.youtube.key' => 'test-key']);
    Http::fake([
        'www.googleapis.com/youtube/v3/search*' => Http::response(['error' => ['errors' => [['reason' => 'rateLimitExceeded']]]], 403),
    ]);

    ($this->search)('song one')
        ->assertStatus(503)
        ->assertJsonPath('message', YouTube::BUSY_MESSAGE)
        ->assertJsonPath('busy', true);

    // Unlike a used-up day, nothing is switched off.
    expect(app(YouTube::class)->usage()['resting'])->toBeFalse();
});

it('limits how many new searches one guest can spend in a day, but never cached ones', function () {
    fakeYouTube();
    config(['services.youtube.limits.participant_daily' => 2]);

    ($this->search)('song one')->assertOk();
    ($this->search)('song two')->assertOk();

    ($this->search)('song three')->assertStatus(503)->assertJsonPath('message', YouTube::LIMIT_MESSAGE);
    ($this->search)('song one')->assertOk(); // cached, so free

    // Another guest in the same room still has their own share.
    [, $other] = deviceIn($this->room, 'guest');
    asDevice($other)->getJson("/api/rooms/{$this->room->id}/search?q=song+three")->assertOk();
});

it('limits a whole room, however many guests it has', function () {
    fakeYouTube();
    config(['services.youtube.limits.room_daily' => 2]);
    [, $other] = deviceIn($this->room, 'guest');

    ($this->search)('song one')->assertOk();
    asDevice($other)->getJson("/api/rooms/{$this->room->id}/search?q=song+two")->assertOk();

    ($this->search)('song three')->assertStatus(503)->assertJsonPath('message', YouTube::LIMIT_MESSAGE);
});

it('limits a room\'s alternate-video lookups per hour and lets the song skip instead', function () {
    fakeYouTube();
    config(['services.youtube.limits.alternate_hourly' => 1]);

    // The TV's own request, as the playback controller sees it: the room is in the route.
    $room = $this->room;
    $request = Illuminate\Http\Request::create('/');
    $request->setRouteResolver(fn () => new class($room)
    {
        public function __construct(private $room) {}

        public function parameter($name, $default = null)
        {
            return $name === 'room' ? $this->room : $default;
        }
    });
    app()->instance('request', $request);

    $youtube = app(YouTube::class);
    $youtube->search('alapaap eraserheads', true, YouTube::ALTERNATE);
    expect(fn () => $youtube->search('another song', true, YouTube::ALTERNATE))
        ->toThrow(Symfony\Component\HttpKernel\Exception\HttpException::class);
});

it('never limits the server\'s own searches', function () {
    fakeYouTube();
    config(['services.youtube.limits.room_daily' => 0, 'services.youtube.limits.participant_daily' => 0]);

    expect(app(YouTube::class)->search('opm karaoke hits', true, YouTube::SYSTEM))->not->toBeEmpty();
});

it('tells the log once when searches pass half the day\'s budget', function () {
    fakeYouTube();
    config(['services.youtube.daily_search_quota' => 10]); // budget 9.5: 50% is reached on the 5th search
    Log::shouldReceive('channel')->with('youtube')->andReturnSelf();
    Log::shouldReceive('info')->atLeast()->once();
    Log::shouldReceive('warning')->once()->with('youtube.quota', Mockery::on(fn ($c) => $c['percent'] === 50));

    foreach (['a one', 'b two', 'c three', 'd four', 'e five', 'f six'] as $q) {
        ($this->search)($q)->assertOk();
    }
});

it('emails the alert address once at each share of the budget, and a broken mailer never fails a search', function () {
    fakeYouTube();
    config(['services.youtube.daily_search_quota' => 10, 'services.youtube.alert_email' => 'owner@example.com', 'mail.default' => 'array']);

    foreach (['a one', 'b two', 'c three', 'd four', 'e five', 'f six'] as $q) {
        ($this->search)($q)->assertOk();
    }

    $sent = app('mail.manager')->mailer('array')->getSymfonyTransport()->messages();
    expect($sent)->toHaveCount(1)
        ->and($sent[0]->getOriginalMessage()->getSubject())->toContain('50%');

    // A mailer that throws is swallowed.
    config(['mail.default' => 'smtp', 'mail.mailers.smtp.host' => '127.0.0.1', 'mail.mailers.smtp.port' => 1]);
    foreach (['g seven', 'h eight'] as $q) {
        ($this->search)($q)->assertOk();
    }
});
