/**
 * Everything the Support page shows. To add a supporter, add a line to
 * SUPPORTERS (the order is the ranking: the first ten are the "Top supporters")
 * and push.
 */

/** Leave a link empty and that way of paying is hidden. */
export const SUPPORT = {
  developer: 'Joemar',
  /** e.g. https://buymeacoffee.com/yourname */
  coffeeUrl: 'https://buymeacoffee.com/videokehan',
  /** e.g. https://wise.com/pay/me/yourname */
  wiseUrl: 'https://wise.com/pay/me/joemarq1',
  /** Put your GCash/Maya QR image in frontend/public/support/ and set e.g. '/support/gcash-qr.png' */
  gcashQr: '/support/gcash-qr.jpg',
}

export type Badge = 'legend' | 'champion' | 'coffee'

export const BADGES: Record<Badge, { label: string; className: string }> = {
  legend: { label: 'Videokehan Legend', className: 'bg-accent text-accent-ink' },
  champion: { label: 'Birit Champion', className: 'bg-lilac text-bg' },
  coffee: { label: 'Coffee Supporter', className: 'bg-peach text-bg' },
}

export type Supporter = { name: string; badge: Badge }

export const SUPPORTERS: Supporter[] = [
  // { name: 'Juan D.', badge: 'legend' },
]

export const TOP_COUNT = 10
