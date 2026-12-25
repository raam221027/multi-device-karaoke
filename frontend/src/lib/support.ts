/**
 * Everything the Support page shows. To add a supporter, add a line to
 * SUPPORTERS (the order is the ranking: the first ten are the "Top supporters")
 * and push.
 */

/**
 * The payment links come from environment variables (set them in Vercel, or in frontend/.env.local), not from the
 * repository. Leave one empty and that way of paying is hidden.
 */
export const SUPPORT = {
  developer: 'Joemar',
  /** e.g. https://buymeacoffee.com/yourname */
  coffeeUrl: import.meta.env.VITE_SUPPORT_COFFEE_URL ?? '',
  /** e.g. https://wise.com/pay/me/yourname */
  wiseUrl: import.meta.env.VITE_SUPPORT_WISE_URL ?? '',
  /** Web address of your GCash/Maya QR image, hosted outside the repository. */
  gcashQr: import.meta.env.VITE_SUPPORT_GCASH_QR ?? '',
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
