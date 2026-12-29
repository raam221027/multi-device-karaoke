/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_REVERB_APP_KEY: string
  readonly VITE_REVERB_HOST?: string
  readonly VITE_REVERB_PORT?: string
  readonly VITE_REVERB_SCHEME?: 'http' | 'https'
  /** Origin phones should use in QR codes and invite links, e.g. a tunnel URL. */
  readonly VITE_PUBLIC_URL?: string
  /** Support page payment links; an empty one hides that way of paying. */
  readonly VITE_SUPPORT_COFFEE_URL?: string
  readonly VITE_SUPPORT_WISE_URL?: string
  readonly VITE_SUPPORT_GCASH_QR?: string
}

/** The dev machine's LAN IPv4 address (injected by vite.config.ts), or ''. */
declare const __LAN_HOST__: string
declare const __BUILD_ID__: string

/** Whether to log realtime connection state (false on Vercel production builds). */
declare const __REALTIME_DEBUG__: boolean

interface ImportMeta {
  readonly env: ImportMetaEnv
}
