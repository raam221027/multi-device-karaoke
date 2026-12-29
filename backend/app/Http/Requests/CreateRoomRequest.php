<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class CreateRoomRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'display_name' => ['required', 'string', 'min:1', 'max:30'],
            'theme' => ['sometimes', 'string', 'in:midnight,magenta,ocean,sunset,daylight,pasko'],
            // One-device mode: the host's own phone is the screen too.
            'local_display' => ['sometimes', 'boolean'],
        ];
    }
}
