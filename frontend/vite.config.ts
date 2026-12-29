import tailwindcss from '@tailwindcss/vite'
import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import { networkInterfaces } from 'node:os'
import { mkdirSync, writeFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'

// The browser only talks to the Vite origin; API and broadcasting-auth calls
// are proxied to Laravel so local dev mirrors the single-domain production setup.
const backend = 'http://127.0.0.1:8000'

/** Adapters that only exist inside this PC (WSL, Hyper-V, Docker, VPNs): phones can't reach them. */
const VIRTUAL_ADAPTER = /vethernet|wsl|hyper-v|virtualbox|vmware|vbox|docker|loopback|tailscale|zerotier|vpn|tap/i

/**
 * This machine's LAN address, so QR codes shown on a localhost page still work on phones.
 * Real adapters beat virtual ones, and home-network ranges (192.168.x, 10.x) beat the rest.
 */
function lanHost(): string {
  const found: { address: string; real: boolean; home: boolean }[] = []
  for (const [name, addresses] of Object.entries(networkInterfaces())) {
    for (const address of addresses ?? []) {
      if (address.family !== 'IPv4' || address.internal) continue
      found.push({
        address: address.address,
        real: !VIRTUAL_ADAPTER.test(name),
        home: /^(192\.168\.|10\.)/.test(address.address),
      })
    }
  }
  const rank = (a: (typeof found)[number]) => (a.real ? 2 : 0) + (a.home ? 1 : 0)
  return found.sort((x, y) => rank(y) - rank(x))[0]?.address ?? ''
}

/** Names this build, so open apps can notice that a newer one has been published. */
const BUILD_ID = process.env.VERCEL_GIT_COMMIT_SHA ?? String(Date.now())

/** Writes dist/version.json: the app fetches it now and then and compares it with the build it is running. */
function versionFile(): Plugin {
  return {
    name: 'version-file',
    apply: 'build',
    writeBundle(options) {
      const dir = options.dir ?? 'dist'
      mkdirSync(dir, { recursive: true })
      writeFileSync(`${dir}/version.json`, JSON.stringify({ id: BUILD_ID }))
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // HTTPS (self-signed) so phones on the LAN may open the camera for the QR scanner.
  plugins: [react(), tailwindcss(), basicSsl(), versionFile()],
  define: {
    __LAN_HOST__: JSON.stringify(lanHost()),
    __BUILD_ID__: JSON.stringify(BUILD_ID),
    // Vercel sets VERCEL_ENV; staging (preview) and local builds keep the realtime console logs.
    __REALTIME_DEBUG__: JSON.stringify(process.env.VERCEL_ENV !== 'production'),
  },
  build: {
    // Older TV browsers (Android TV WebViews often lag several years behind Chrome) can't parse newer syntax such as
    // `?.` and `??` (Chrome 80). Write the bundle in ES2019 so they can at least run it. This lowers syntax only:
    // it doesn't add missing browser features or CSS support.
    target: 'es2019',
  },
  server: {
    host: true, // expose on the LAN so phones can connect
    proxy: {
      '/api': backend,
      '/broadcasting': backend,
      // Reverb's WebSocket, so LAN devices on this HTTPS page connect over wss like production.
      '^/app/': { target: 'http://127.0.0.1:8080', ws: true },
    },
  },
})
