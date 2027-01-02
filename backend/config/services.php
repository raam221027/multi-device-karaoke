<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'resend' => [
        'key' => env('RESEND_KEY'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'youtube' => [
        'key' => env('YOUTUBE_API_KEY'),
        // Google's general "Queries per day" for this project (video details and the rest); search pauses just short of it.
        'daily_quota' => (int) env('YOUTUBE_DAILY_QUOTA', 10000),
        // Google's separate "Search Queries per day": one per search. Approved at 1,100 on 2026-12-24.
        'daily_search_quota' => (int) env('YOUTUBE_DAILY_SEARCH_QUOTA', 1100),
        // Searches that miss the cache (and so cost quota) one guest, one room, or one room's alternate-video
        // lookups may spend. Generous on purpose: a real party should never notice them.
        'limits' => [
            'participant_daily' => (int) env('YOUTUBE_LIMIT_PARTICIPANT_DAILY', 60),
            'room_daily' => (int) env('YOUTUBE_LIMIT_ROOM_DAILY', 150),
            'alternate_hourly' => (int) env('YOUTUBE_LIMIT_ALTERNATE_HOURLY', 5),
        ],
        // Optional Discord/Slack-style webhook told when a day's searches pass 50%, 80% and the 95% stop.
        'alert_webhook' => env('YOUTUBE_ALERT_WEBHOOK'),
        // Optional address emailed at the same points. Needs working MAIL_* settings.
        'alert_email' => env('YOUTUBE_ALERT_EMAIL'),
        // Searches behind the "Popular karaoke" suggestions, refreshed weekly.
        'popular_searches' => [
            'OPM karaoke hits',
            'greatest karaoke songs of all time',
            'love songs karaoke',
            '90s karaoke hits',
            'pop karaoke hits',
            'rock karaoke songs',
        ],
    ],

    'frontend' => [
        'url' => env('FRONTEND_URL', 'http://localhost:5173'),
    ],

];
