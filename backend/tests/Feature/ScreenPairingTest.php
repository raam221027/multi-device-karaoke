<?php

use App\Enums\ParticipantRole;
use App\Enums\RoomStatus;
use App\Models\Room;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

function pairingHost(object $test): array
{
    $session = $test->postJson('/api/rooms', ['display_name' => 'Joemar'])->assertCreated()->json();

    return [$session['room']['id'], $session['token']];
}

function pairingToken(object $test): string
{
    return $test->postJson('/api/screens/pair')->assertCreated()->json('token');
}

it('hands the screen its session once the host claims the code', function () {
    [$roomId, $hostToken] = pairingHost($this);
    $token = pairingToken($this);

    $this->postJson("/api/screens/pair/{$token}")->assertOk()->assertJson(['waiting' => true]);

    $this->withToken($hostToken)->postJson("/api/rooms/{$roomId}/pair-screen", ['token' => $token])
        ->assertOk()->assertJson(['connecting' => true]);

    $pickup = $this->postJson("/api/screens/pair/{$token}", ['device' => 'PC'])->assertCreated();
    $pickup->assertJsonPath('room.id', $roomId)->assertJsonPath('participant.role', 'display');
    expect($pickup->json('token'))->toBeString();

    // The phone never saw the screen's token, and the code works only once.
    $this->postJson("/api/screens/pair/{$token}")->assertNotFound();
    expect(Room::find($roomId)->participants()->where('role', ParticipantRole::Display)->count())->toBe(1);
});

it('replaces a screen that was already connected', function () {
    [$roomId, $hostToken] = pairingHost($this);
    foreach ([1, 2] as $_) {
        $token = pairingToken($this);
        $this->withToken($hostToken)->postJson("/api/rooms/{$roomId}/pair-screen", ['token' => $token])->assertOk();
        $this->postJson("/api/screens/pair/{$token}")->assertCreated();
    }

    expect(Room::find($roomId)->participants()->where('role', ParticipantRole::Display)->where('status', 'approved')->count())->toBe(1);
});

it('refuses an expired or made-up code', function () {
    [$roomId, $hostToken] = pairingHost($this);

    $this->withToken($hostToken)->postJson("/api/rooms/{$roomId}/pair-screen", ['token' => str_repeat('a', 24)])->assertNotFound();
    $this->withToken($hostToken)->postJson("/api/rooms/{$roomId}/pair-screen", ['token' => 'short'])->assertUnprocessable();
    $this->postJson('/api/screens/pair/'.str_repeat('b', 24))->assertNotFound();
});

it('lets only the host claim', function () {
    [$roomId] = pairingHost($this);
    $code = Room::find($roomId)->code;
    $guest = $this->postJson('/api/rooms/join', ['code' => $code, 'display_name' => 'Ana'])->assertCreated()->json('token');
    $token = pairingToken($this);

    $this->withToken($guest)->postJson("/api/rooms/{$roomId}/pair-screen", ['token' => $token])->assertForbidden();
    // The guard remembers the last user within one test; forget it to call as a stranger.
    $this->flushHeaders();
    app('auth')->forgetGuards();
    $this->postJson("/api/rooms/{$roomId}/pair-screen", ['token' => $token])->assertUnauthorized();
    $this->postJson("/api/screens/pair/{$token}")->assertOk()->assertJson(['waiting' => true]);
});

it('does not let a host claim for someone else\'s room', function () {
    [$roomId] = pairingHost($this);
    [, $otherHost] = pairingHost($this);
    $token = pairingToken($this);

    $this->withToken($otherHost)->postJson("/api/rooms/{$roomId}/pair-screen", ['token' => $token])->assertForbidden();
});

it('will not connect a screen to a room that has ended', function () {
    [$roomId, $hostToken] = pairingHost($this);
    $token = pairingToken($this);
    $this->withToken($hostToken)->postJson("/api/rooms/{$roomId}/pair-screen", ['token' => $token])->assertOk();

    Room::whereKey($roomId)->update(['status' => RoomStatus::Closed]);

    $this->postJson("/api/screens/pair/{$token}")->assertStatus(410);
});

it('lets a screen keep asking every two seconds without being throttled', function () {
    $token = pairingToken($this);

    foreach (range(1, 100) as $_) {
        $this->postJson("/api/screens/pair/{$token}")->assertOk();
    }
});
