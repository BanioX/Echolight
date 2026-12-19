import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import vm from 'node:vm'
const scope = 'https://example.org/'
const cache = new Map(),
  listeners = {},
  versions = new Set(['old', 'echolight-pwa-v0'])
let online = true,
  claimed = false
const storage = {
  async put(url, response) {
    cache.set(url, response)
  },
  async match(url) {
    return cache.get(url)?.clone()
  },
}
const sandbox = {
  self: {
    registration: { scope },
    addEventListener: (name, cb) => (listeners[name] = cb),
    skipWaiting: async () => {},
    clients: { claim: async () => (claimed = true) },
  },
  caches: { keys: () => [...versions], delete: (k) => versions.delete(k), open: async () => storage },
  URL,
  fetch: async (url) => {
    assert.ok(online)
    const relative = new URL(url).pathname.slice(1) || 'index.html'
    return new Response(readFileSync('pwa-dist/' + relative))
  },
}
vm.runInNewContext(readFileSync('pwa-dist/sw.js', 'utf8'), sandbox)
async function fire(name, extra = {}) {
  let task
  listeners[name]({ waitUntil: (p) => (task = p), respondWith: (p) => (task = p), ...extra })
  return await task
}
await fire('install')
await fire('activate')
assert.equal(claimed, true)
assert.deepEqual([...versions], ['old'])
assert.equal(cache.size, 7)
online = false
let result = ''
await fire('message', { data: 'check', ports: [{ postMessage: (data) => (result = data) }] })
assert.equal(result, 'ready')
for (const url of cache.keys()) {
  const response = await fire('fetch', { request: new Request(url) })
  assert.ok(response.ok)
  assert.deepEqual(
    Buffer.from(await response.arrayBuffer()),
    readFileSync('pwa-dist/' + (url.slice(scope.length) || 'index.html')),
  )
}
assert.equal(await fire('fetch', { request: new Request(scope + 'login') }), undefined)
const html = readFileSync('pwa-dist/index.html', 'utf8')
const manifest = JSON.parse(readFileSync('pwa-dist/manifest.webmanifest'))
for (const { src, sizes } of manifest.icons) {
  const icon = readFileSync('pwa-dist/' + src)
  assert.equal(sizes, icon.readUInt32BE(16) + 'x' + icon.readUInt32BE(20))
}
assert.equal(manifest.display, 'standalone')
assert.equal(new URL(manifest.start_url, scope).href, scope)
assert.equal(html.match(/data:image\/webp;base64/g).length, 2)
assert.ok(html.includes('apple-touch-icon.png'))
assert.ok(html.includes('manifest.webmanifest'))
assert.ok(html.includes('offline.js'))
assert.ok(html.includes('echolight.arcade.v2'))
cache.delete(scope)
await fire('message', { data: 'check', ports: [{ postMessage: (data) => (result = data) }] })
assert.equal(result, 'missing')
console.log(
  'Offline simulation OK. All 7 cached files identical. Scope, updates, partial storage loss and manifest OK.',
)
