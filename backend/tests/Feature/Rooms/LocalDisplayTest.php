<?php

use App\Models\Room;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    fakeYouTube();
    $this->room = Room::factory()->create();
    [$this->host, $this->hostToken] = deviceIn($this->room, 'host');
    [$this->guest, $this->guestToken] = deviceIn($this->room, 'guest');
    $this->url = "/api/rooms/{$this->room->id}/local-display";
});

function startedUrl(Room $room): string
{
    return "/api/rooms/{$room->id}/playback/started";
}

it('can start a room already in one-device mode', function () {
    $response = $this->postJson('/api/rooms', ['display_name' => 'Ana', 'local_display' => true])->assertCreated();

    $response->assertJsonPath('room.local_display', true)->assertJsonPath('participant.role', 'host');

    $room = Room::findOrFail($response->json('room.id'));
    asDevice($response->json('token'))
        ->getJson("/api/rooms/{$room->id}/state")
        ->assertJsonPath('display_connected', true);
});

it('lets the host phone report playback once it is the screen too', function () {
    $itemId = addSong($this->room, $this->hostToken);

    asDevice($this->hostToken)->postJson(startedUrl($this->room), ['queue_item_id' => $itemId])->assertForbidden();

    asDevice($this->hostToken)->putJson($this->url, ['enabled' => true])->assertNoContent();

    asDevice($this->hostToken)->postJson(startedUrl($this->room), ['queue_item_id' => $itemId])->assertNoContent();
    asDevice($this->hostToken)->getJson("/api/rooms/{$this->room->id}/state")
        ->assertJsonPath('display_connected', true)
        ->assertJsonPath('room.local_display', true)
        ->assertJsonPath('me.role', 'host');
    expect($this->room->participants()->count())->toBe(2);
});

it('is the host\'s call only', function () {
    asDevice($this->guestToken)->putJson($this->url, ['enabled' => true])->assertForbidden();

    expect($this->room->refresh()->local_display)->toBeFalse();
});

it('turns off cleanly', function () {
    $itemId = addSong($this->room, $this->hostToken);
    asDevice($this->hostToken)->putJson($this->url, ['enabled' => true])->assertNoContent();

    asDevice($this->hostToken)->putJson($this->url, ['enabled' => false])->assertNoContent();

    asDevice($this->hostToken)->postJson(startedUrl($this->room), ['queue_item_id' => $itemId])->assertForbidden();
    asDevice($this->hostToken)->getJson("/api/rooms/{$this->room->id}/state")->assertJsonPath('display_connected', false);
});

it('steps down when a real screen connects', function () {
    $itemId = addSong($this->room, $this->hostToken);
    asDevice($this->hostToken)->putJson($this->url, ['enabled' => true])->assertNoContent();

    $this->postJson('/api/rooms/display', ['code' => $this->room->code, 'device' => 'TV'])->assertCreated();

    expect($this->room->refresh()->local_display)->toBeFalse();
    asDevice($this->hostToken)->postJson(startedUrl($this->room), ['queue_item_id' => $itemId])->assertForbidden();
    asDevice($this->hostToken)->getJson("/api/rooms/{$this->room->id}/state")->assertJsonPath('display_connected', true);
});

it('retires an existing screen when the phone takes over as the screen', function () {
    [, $screenToken] = deviceIn($this->room, 'display');

    asDevice($this->hostToken)->putJson($this->url, ['enabled' => true])->assertNoContent();

    asDevice($screenToken)->getJson('/api/me')->assertUnauthorized();
});

it('ends when the host hands the room to a guest', function () {
    asDevice($this->hostToken)->putJson($this->url, ['enabled' => true])->assertNoContent();

    asDevice($this->hostToken)
        ->postJson("/api/rooms/{$this->room->id}/participants/{$this->guest->id}/make-host")
        ->assertNoContent();

    expect($this->room->refresh()->local_display)->toBeFalse();
    asDevice($this->guestToken)->getJson("/api/rooms/{$this->room->id}/state")->assertJsonPath('display_connected', false);
});
