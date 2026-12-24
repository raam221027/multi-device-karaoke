<?php

namespace App\Http\Controllers;

use App\Enums\ParticipantRole;
use App\Enums\ParticipantStatus;
use App\Enums\RoomStatus;
use App\Http\Resources\ParticipantResource;
use App\Http\Resources\RoomResource;
use App\Models\Room;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;

/**
 * "Scan to connect this screen": a computer or TV asks for a one-time pairing token and shows it as a QR code.
 * The host's phone scans it and claims it for their room; the screen, which has been asking, then picks up its
 * own session. The screen's token is made at pickup, so the phone never sees it.
 *
 * Tokens live in the cache (shared, expiring), not in the database: nothing to clean up.
 */
class ScreenPairingController extends Controller
{
    /** How long a QR code stays valid, and how long a claimed one waits to be picked up. */
    private const WAIT = 600;

    private const PICKUP = 120;

    /** Short enough to keep the QR code easy to scan, long enough (62^24) that it can't be guessed. */
    public const LENGTH = 24;

    private function key(string $token): string
    {
        return "screen-pair:{$token}";
    }

    public function create(): JsonResponse
    {
        $token = Str::random(self::LENGTH);
        Cache::put($this->key($token), ['room_id' => null], self::WAIT);

        return response()->json(['token' => $token, 'expires_in' => self::WAIT], 201);
    }

    /** The screen asks (a POST, because the answer can hand over a session): still waiting, or here is your session. Only once. */
    public function show(Request $request, string $token): JsonResponse
    {
        $entry = Cache::get($this->key($token));
        abort_if($entry === null, 404, 'This code expired. Show a new one.');

        if ($entry['room_id'] === null) {
            return response()->json(['waiting' => true]);
        }

        // Taking it out of the cache is what makes it one-time; whoever gets the entry out first wins.
        abort_unless(Cache::pull($this->key($token)) !== null, 404, 'This code expired. Show a new one.');

        $room = Room::whereKey($entry['room_id'])->first();
        abort_if($room === null || $room->status !== RoomStatus::Open, 410, 'That room has ended.');

        $display = DB::transaction(function () use ($room, $request) {
            $room->retireDisplays();
            $device = Str::limit((string) $request->input('device', 'PC'), 40, '') ?: 'PC';
            $display = $room->participants()->create([
                'role' => ParticipantRole::Display,
                'display_name' => $device,
                'device' => $device,
                'status' => ParticipantStatus::Approved,
                'can_add_songs' => false,
            ]);
            $room->bumpVersion();

            return $display;
        });

        return response()->json([
            'room' => new RoomResource($room->refresh()),
            'participant' => new ParticipantResource($display),
            'token' => $display->issueToken(),
        ], 201);
    }

    /** The host's phone connects its room to the screen showing this code. */
    public function claim(Request $request, Room $room): JsonResponse
    {
        Gate::authorize('manage', $room);

        $data = $request->validate(['token' => ['required', 'string', 'regex:/^[A-Za-z0-9]{'.self::LENGTH.'}$/']]);
        $key = $this->key($data['token']);

        $entry = Cache::get($key);
        abort_if($entry === null, 404, 'That code expired. Scan the code on the screen again.');
        abort_if($entry['room_id'] !== null && $entry['room_id'] !== $room->id, 409, 'Another phone already connected this screen.');

        Cache::put($key, ['room_id' => $room->id], self::PICKUP);

        return response()->json(['connecting' => true]);
    }
}
