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
