const prefix = 'echolight-pwa-'
const version = prefix + '__VERSION__'
const home = self.registration.scope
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
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(version)
      await Promise.all(
        urls.map(async (url) => {
          const response = await fetch(url, { cache: 'reload', credentials: 'same-origin' })
          if (!response.ok || response.redirected) throw Error('Datei nicht verfügbar')
          if (url === home && !(await response.clone().text()).includes('name="echolight-offline"'))
            throw Error('Startseite fehlt')
          if (url !== home && response.headers.get('content-type')?.includes('text/html'))
            throw Error('Anmeldung erforderlich')
          await cache.put(url, response)
        }),
      )
      await self.skipWaiting()
    })(),
  ),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(keys.filter((k) => k.startsWith(prefix) && k !== version).map((k) => caches.delete(k)))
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
  if (url.search || !urls.includes(url.href)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(version)
      return (await cache.match(url.href)) || fetch(req)
    })(),
  )
})
