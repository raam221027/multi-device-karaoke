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
