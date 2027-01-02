# YouTube API quota extension: notes for the form

Draft answers for the [YouTube API Services quota extension form](https://support.google.com/youtube/contact/yt_api_form). Replace the `[…]` parts with real values before sending.

## The app

- **Name:** Videokehan
- **URL:** https://videokehan.com
- **Privacy policy:** https://videokehan.com/privacy
- **Terms of use:** https://videokehan.com/terms
- **Contact:** support@videokehan.com
- **What it does:** a free, browser-based karaoke app for house parties. One device (TV, laptop, tablet or spare phone) plays karaoke videos in the YouTube IFrame player; guests join from their phones by scanning a QR code, search for songs and add them to a shared queue. No accounts, no ads, no downloads.
- **Who uses it:** friends and families at home karaoke parties, mostly in the Philippines.

## Which API calls, and why

| Call | Cost | When |
|---|---|---|
| `search.list` (`type=video`, `videoEmbeddable=true`, `maxResults=10`) | 100 | A guest submits a search, taps "More", or a song's video fails to play on the TV and the app looks for another upload of the same song. |
| `videos.list` (`part=snippet,contentDetails,status`, up to 10 ids) | 1 | Once per search page, for duration, embeddability and age restriction; and when a song is added, to check the chosen video. |

Only API keys are used, with no OAuth and no user data from YouTube. Videos play in the official IFrame player and are never downloaded or changed.

## How the app saves quota

- **Search only on submit.** Suggestions while typing come from the free iTunes Search API, not YouTube.
- **Shared cache.** Every room shares a server-side cache. A search page and its video details are kept for 14 days, keyed by the normalized query, so "Alapaap!", "alapaap" and "Karaoke Alapaap" are one search.
- **Popular songs** on the search screen come from 6 searches refreshed once a week for all rooms.
- **10 results per search page.** A song search usually wants one of the first few hits, and a smaller page returns faster. "More" fetches the next 10, and each page is cached like any search.
- **Rate limits:** 10 searches a minute per guest.
- **Daily budget guard:** the server counts units per Pacific day and stops new searches at 95% of the quota. When search is paused, cached searches, popular songs and adding songs keep working, and guests see "Song search is resting until tomorrow." A `quotaExceeded` answer also pauses search until midnight Pacific instead of retrying.
- **Alternate videos** are searched only after a real playback failure reported by the TV, at most 5 an hour per room (`YOUTUBE_LIMIT_ALTERNATE_HOURLY`); past that the song is skipped.
- **Fair shares per day:** only searches that miss the cache count, at most 60 per guest and 150 per room (`YOUTUBE_LIMIT_PARTICIPANT_DAILY`, `YOUTUBE_LIMIT_ROOM_DAILY`). Repeat songs are free and unlimited. The server's own popular-songs refresh is never limited.
- **Alerts and logs:** every search that costs quota is logged as `youtube.search` (query, room, guest, hashed IP, and who asked) on a log channel that ignores `LOG_LEVEL`. The day's searches passing 50%, 80% and 100% of the budget write a `youtube.quota` warning and, once each, are emailed to `YOUTUBE_ALERT_EMAIL` (needs working `MAIL_*` settings) and posted to `YOUTUBE_ALERT_WEBHOOK` (a Discord or Slack webhook URL) when those are set.

## Compliance

- **Player not covered:** while a song plays, the video has its own area and the QR code, singer and next song sit in a strip beside it. Nothing is drawn over the player.
- **Attribution:** results are labelled "YouTube" and the footer says "Karaoke videos powered by YouTube".
- **Data retention:** search results and video details are cached at most 14 days. Rooms closed or idle for 30 days are deleted with their guests and songs (`php artisan rooms:prune`, which also runs automatically), so API data is never kept over 30 days.
- **Privacy policy** explains the use of YouTube API Services and links to the Google Privacy Policy; the **terms** bind users to the YouTube Terms of Service.

## Approved limits (2026-12-24)

Google approved the extension. The project's quota table now reads:

| Limit | Per day | Per minute |
|---|---|---|
| Search Queries | **1,100** (was 100) | 100 |
| Queries (everything else, such as `videos.list`) | 10,000 | 1,800,000 |

Searches are metered in their own bucket, 1 each, no longer 100 units from the general quota. The app mirrors that: `YOUTUBE_DAILY_SEARCH_QUOTA` (default 1100) caps searches and `YOUTUBE_DAILY_QUOTA` (default 10000) caps the rest, each with a 95% safety line. Searches are also counted as 1 general unit, to stay on the cautious side.

## Quota needed (written before the approval, kept for reference)

Run `php artisan youtube:usage` on the server (Railway shell) at the end of a busy day for the real numbers: units used, YouTube searches, searches served from cache, and the cache hit rate.

Estimate per party (replace with measured numbers):

- About [15] guests adding about [3] songs each is about [45] songs.
- About [1.5] searches per song is about [65] searches, including "More" taps. (Measure this with `php artisan youtube:usage` rather than guessing.)
- With a [40]% cache hit rate, that's about [40] YouTube searches × 101 units, about **[4,000] units per party**.

The default 10,000 units covers about [2] parties a day. To support [25] parties a day, request **[100,000] units per day**.
