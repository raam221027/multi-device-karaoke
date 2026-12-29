<?php

namespace App\Models;

use App\Enums\ParticipantRole;
use App\Enums\ParticipantStatus;
use App\Enums\PlaybackStatus;
use App\Enums\QueueItemStatus;
use App\Enums\RoomStatus;
use App\Events\RoomChanged;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\PersonalAccessToken;

class Room extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'name',
        'status',
        'is_locked',
        'requires_approval',
        'allow_song_additions',
        'guests_can_skip',
        'show_side_strip',
        'scoring_enabled',
        'scoring_volume',
        'theme',
        'local_display',
        'current_queue_item_id',
        'playback_status',
        'paused_at',
        'paused_seconds',
        'closed_at',
    ];

    protected $attributes = [
        'status' => 'open',
        'is_locked' => false,
        'requires_approval' => false,
        'allow_song_additions' => true,
        'guests_can_skip' => false,
        'show_side_strip' => true,
        'scoring_enabled' => true,
        'scoring_volume' => 70,
        'theme' => 'midnight',
        'local_display' => false,
        'playback_status' => 'playing',
        'paused_seconds' => 0,
        'version' => 0,
    ];

    protected function casts(): array
    {
        return [
            'status' => RoomStatus::class,
            'is_locked' => 'boolean',
            'requires_approval' => 'boolean',
            'allow_song_additions' => 'boolean',
            'guests_can_skip' => 'boolean',
            'show_side_strip' => 'boolean',
            'scoring_enabled' => 'boolean',
            'scoring_volume' => 'integer',
            'local_display' => 'boolean',
            'playback_status' => PlaybackStatus::class,
            'paused_at' => 'datetime',
            'paused_seconds' => 'integer',
            'version' => 'integer',
            'closed_at' => 'datetime',
        ];
    }

    public function participants(): HasMany
    {
        return $this->hasMany(Participant::class);
    }

    public function host(): HasOne
    {
        return $this->hasOne(Participant::class)->where('role', ParticipantRole::Host);
    }

    public function display(): HasOne
    {
        return $this->hasOne(Participant::class)
            ->where('role', ParticipantRole::Display)
            ->where('status', 'approved')
            ->latestOfMany();
    }

    public function queueItems(): HasMany
    {
        return $this->hasMany(QueueItem::class);
    }

    public function currentItem(): BelongsTo
    {
        return $this->belongsTo(QueueItem::class, 'current_queue_item_id');
    }

    /** Songs waiting to play, in queue order. */
    public function upcoming(): HasMany
    {
        return $this->queueItems()
            ->where('status', QueueItemStatus::Queued)
            ->orderBy('position')
            ->orderBy('id');
    }

    public function isOpen(): bool
    {
        return $this->status === RoomStatus::Open;
    }

    public function isJoinable(): bool
    {
        return $this->isOpen() && ! $this->is_locked;
    }

    /**
     * Every state change bumps the version; call inside the change's
     * transaction. Devices in the room are told once it commits.
     */
    public function bumpVersion(): void
    {
        $this->increment('version');

        RoomChanged::afterCommit($this->id);
    }

    /**
     * Make way for a new display. A screen that joined by code has nobody
     * behind it, so it's disconnected. A phone that was the screen goes back
     * to being a guest phone, keeping its token and name. Call inside the
     * change's transaction.
     */
    public function retireDisplays(?Participant $except = null): void
    {
        // A real screen is taking over, so the host's own phone stops being one.
        $this->endLocalDisplay();

        $displays = $this->participants()
            ->where('role', ParticipantRole::Display)
            ->where('status', ParticipantStatus::Approved)
            ->when($except, fn ($query) => $query->whereKeyNot($except->id))
            ->get();

        foreach ($displays as $display) {
            if ($display->isScreenOnly()) {
                $display->update(['status' => ParticipantStatus::Kicked]);
                $display->tokens()->delete();
            } else {
                $display->assignRole(ParticipantRole::Guest);
            }
        }
    }

    /**
     * One-device mode: the host's phone is the screen too. Its token carries
     * both abilities, so it is still one participant. Call inside the
     * change's transaction.
     */
    public function startLocalDisplay(): void
    {
        $this->retireDisplays();
        $this->forceFill(['local_display' => true])->save();
        $this->syncHostAbilities();
    }

    /** Back to a host phone that only controls. No-op when the mode is off. */
    public function endLocalDisplay(): void
    {
        if (! $this->local_display) {
            return;
        }

        $this->forceFill(['local_display' => false])->save();
        $this->syncHostAbilities();
    }

    private function syncHostAbilities(): void
    {
        $this->participants()
            ->where('role', ParticipantRole::Host)
            ->get()
            ->each(fn (Participant $host) => $host->syncTokenAbilities());
    }

    /** Revoke every device session in this room. */
    public function revokeTokens(): void
    {
        PersonalAccessToken::query()
            ->where('tokenable_type', (new Participant)->getMorphClass())
            ->whereIn('tokenable_id', $this->participants()->select('id'))
            ->delete();
    }

    /** Close the room and sign every device out of it. Returns false if it was already closed. */
    public function close(): bool
    {
        return DB::transaction(function () {
            $locked = static::whereKey($this->id)->lockForUpdate()->firstOrFail();

            if (! $locked->isOpen()) {
                return false;
            }

            $locked->update(['status' => RoomStatus::Closed, 'closed_at' => now()]);
            $locked->bumpVersion();
            $locked->revokeTokens();

            return true;
        });
    }

    /** How long a room can sit untouched, with no device checking in, before it's closed. */
    public const IDLE_HOURS = 6;

    /**
     * Close open rooms everyone walked away from without the host closing
     * them. A screen still showing the room checks in every minute or so,
     * which keeps it open.
     */
    public static function closeIdle(): int
    {
        $cutoff = now()->subHours(self::IDLE_HOURS);
        $closed = 0;

        static::query()
            ->where('status', RoomStatus::Open)
            ->where('updated_at', '<', $cutoff)
            ->whereDoesntHave('participants', fn ($q) => $q->where('last_seen_at', '>=', $cutoff))
            ->chunkById(100, function ($rooms) use (&$closed) {
                foreach ($rooms as $room) {
                    $closed += (int) $room->close();
                }
            });

        return $closed;
    }

    /** How long a finished or abandoned room, and the YouTube details of its songs, are kept. */
    public const KEEP_DAYS = 30;

    /**
     * Delete rooms closed, or left untouched, more than KEEP_DAYS ago, with
     * their guests, songs and sign-in tokens. YouTube's policies allow API data
     * (titles, channels, thumbnails) to be kept at most 30 days.
     */
    public static function pruneOld(): int
    {
        $cutoff = now()->subDays(self::KEEP_DAYS);
        $pruned = 0;

        static::query()
            ->where(fn ($q) => $q->where('closed_at', '<', $cutoff)
                ->orWhere(fn ($q) => $q->whereNull('closed_at')->where('updated_at', '<', $cutoff)))
            ->chunkById(100, function ($rooms) use (&$pruned) {
                foreach ($rooms as $room) {
                    $room->revokeTokens();
                    // Its songs point back at the room, so let go of the current one first.
                    $room->forceFill(['current_queue_item_id' => null])->saveQuietly();
                    $room->delete();
                    $pruned++;
                }
            });

        return $pruned;
    }
}
