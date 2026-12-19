const home = self.registration.scope
const prefix = `echolight-pwa:${new URL(home).pathname}:`
const version = prefix + '__VERSION__'
const files = [
  './',
  'manifest.webmanifest',
  'offline.js',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'maskable.png',
]
const urls = files.map((file) => new URL(file, home).href)
const index = new URL('index.html', home)

self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const entries = await Promise.all(
        urls.map(async (url) => {
          const response = await fetch(url, { cache: 'reload', credentials: 'same-origin' })
          if (!response.ok || response.redirected) throw Error('Datei nicht verfügbar')
          if (url === home && !(await response.clone().text()).includes('name="echolight-offline"'))
            throw Error('Startseite fehlt')
          if (url !== home && response.headers.get('content-type')?.includes('text/html'))
            throw Error('Anmeldung erforderlich')
          return [url, response]
        }),
      )
      const cache = await caches.open(version)
      try {
        for (const [url, response] of entries) await cache.put(url, response)
      } catch (error) {
        await caches.delete(version)
        throw error
      }
      await self.skipWaiting()
    })(),
  ),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      const isOldVersion = (key) =>
        (key.startsWith(prefix) && key !== version) ||
        (index.pathname === '/index.html' && /^echolight-pwa-[\da-f]{16}$/.test(key))
      await Promise.all(keys.filter(isOldVersion).map((key) => caches.delete(key)))
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('message', (event) => {
  if (event.data !== 'check' || !event.ports[0]) return
  event.waitUntil(
    (async () => {
      const cache = await caches.open(version)
      const valid = await Promise.all(urls.map((url) => cache.match(url)))
      event.ports[0].postMessage(valid.every(Boolean) ? 'ready' : 'missing')
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  url.search = ''
  const key = req.mode === 'navigate' && url.href === index.href ? home : url.href
  if (!urls.includes(key)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(version)
      return (await cache.match(key)) || fetch(req)
    })(),
  )
})
