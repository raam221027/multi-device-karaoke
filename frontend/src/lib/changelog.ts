// What changed, in plain words for the people who use the app. To announce an update: add an entry at the TOP of this
// list. The card on the home page then shows once to everyone who hasn't seen it, and /whats-new lists every entry.
// Keep each line short and about what a person can now do, not about how it was built.

export type ChangelogEntry = {
  /** Never reused: the card shows again whenever the newest id is one this device hasn't seen. */
  id: string
  date: string
  title: string
  /** The one line on the home page card. */
  teaser: string
  items: { title: string; text: string }[]
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    id: '2026-12-29',
    date: 'December 29, 2026',
    title: 'Using only one phone? No problem.',
    teaser: 'New: only one phone? No problem.',
    items: [
      {
        title: 'One phone is enough',
        text: 'No TV or laptop? Choose “Just this phone” when you create a room. Your phone is the remote and the screen, and friends can still join and add songs. You can switch to a TV any time.',
      },
      {
        title: 'Easier setup',
        text: 'Creating a room is now step by step: your name first, then how many devices you’ll use. Connecting a screen is simpler too.',
      },
      {
        title: 'Plainer words',
        text: 'It’s now just “TV”, “screen” and “remote” everywhere. On a TV, go to videokehan.com/screen.',
      },
      {
        title: 'Works on more TVs',
        text: 'Now optimized for low-end Android TVs and other older TVs. They get a lighter, simpler screen with the video, who’s singing and a QR code to join.',
      },
      {
        title: 'Bagong Taon countdown',
        text: 'The idle screen counts down to New Year with fireworks. Weaker TVs get a lighter version so it stays smooth.',
      },
      {
        title: 'Easier to read and tap',
        text: 'Bigger buttons and back arrows, clearer links and better contrast, so it’s easier to use at a party.',
      },
      {
        title: 'Faster and more reliable',
        text: 'The home page loads much faster. You’ll see a note if your internet drops, and another when a new version is ready.',
      },
    ],
  },
]

export const LATEST = CHANGELOG[0]
