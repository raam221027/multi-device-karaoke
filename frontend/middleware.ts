import { ipAddress, rewrite } from '@vercel/functions'

// Vercel Routing Middleware: proxies the API to Railway, like the Vite dev proxy does locally.
// vercel.json rewrites can't read env vars, so each Vercel environment sets API_ORIGIN
// (develop → Railway staging); without it, requests go to production.
const PRODUCTION_API = 'https://videokehan-production.up.railway.app'

export const config = { matcher: ['/api/:path*', '/broadcasting/:path*'] }

export default function middleware(request: Request) {
  const { pathname, search } = new URL(request.url)
  const origin = (process.env.API_ORIGIN || PRODUCTION_API).replace(/\/+$/, '')
  const target = `${origin}${pathname}${search}`

  // With PROXY_SECRET set (also on Railway), tell the API this request came through here and who the visitor
  // really is. A visitor can't send these two headers themselves: they are replaced below.
  const secret = process.env.PROXY_SECRET
  if (!secret) return rewrite(target)

  const headers = new Headers(request.headers)
  headers.delete('host') // the API's host name, not ours, goes upstream
  headers.set('x-proxy-secret', secret)
  headers.delete('x-client-ip')
  const ip = ipAddress(request)
  if (ip) headers.set('x-client-ip', ip)
  return rewrite(target, { request: { headers } })
}
