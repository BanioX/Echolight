import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import vm from 'node:vm'

const scope = 'https://example.org/'
const legacy = 'echolight-pwa-0123456789abcdef'
const otherScope = 'echolight-pwa:/other/:0123456789abcdef'
const stores = new Map([['other-app', new Map()], [legacy, new Map()], [otherScope, new Map()]])
const workerCode = readFileSync('pwa-dist/sw.js', 'utf8')
const readAsset = (filename) => readFileSync('pwa-dist/' + filename)
const shell = readAsset('index.html')
const html = shell.toString()
const manifest = JSON.parse(readAsset('manifest.webmanifest'))
const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
let online = true
let brokenResource
let homeOverride

function startWorker(code, home = scope) {
  const listeners = {}
  const activity = { claimed: false, skipped: false }
  vm.runInNewContext(code, {
    self: {
      registration: { scope: home },
      addEventListener: (name, callback) => (listeners[name] = callback),
      skipWaiting: async () => (activity.skipped = true),
      clients: { claim: async () => (activity.claimed = true) },
    },
    caches: {
      keys: async () => [...stores.keys()],
      delete: async (key) => stores.delete(key),
      open: async (key) => {
        if (!stores.has(key)) stores.set(key, new Map())
        const files = stores.get(key)
        return {
          put: async (url, response) => files.set(url, response),
          match: async (url) => files.get(url)?.clone(),
        }
      },
    },
    URL,
    fetch: async (url, options) => {
      assert.ok(online)
      assert.equal(options.cache, 'reload')
      assert.equal(options.credentials, 'same-origin')
      const relative = String(url).slice(home.length) || 'index.html'
      if (relative === brokenResource) {
        return new Response('Please sign in', { headers: { 'content-type': 'text/html' } })
      }
      return new Response(relative === 'index.html' && homeOverride ? homeOverride : readAsset(relative))
    },
  })
  return {
    activity,
    async fire(name, extra = {}) {
      let task
      listeners[name]({ waitUntil: (p) => (task = p), respondWith: (p) => (task = p), ...extra })
      return await task
    },
  }
}

async function check(worker) {
  let status
  await worker.fire('message', { data: 'check', ports: [{ postMessage: (data) => (status = data) }] })
  return status
}

const worker = startWorker(workerCode)
const stamp = workerCode.match(/const version = prefix \+ '([\da-f]{16})'/)?.[1]
assert.ok(stamp)
const key = 'echolight-pwa:/:' + stamp
await worker.fire('install')
await worker.fire('activate')
assert.deepEqual(worker.activity, { claimed: true, skipped: true })
assert.deepEqual([...stores.keys()], ['other-app', otherScope, key])
const cache = stores.get(key)
assert.equal(cache.size, 7)

online = false
assert.equal(await check(worker), 'ready')
for (const url of cache.keys()) {
  const response = await worker.fire('fetch', { request: new Request(url) })
  assert.ok(response.ok)
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), readAsset(url.slice(scope.length) || 'index.html'))
}
for (const path of ['?launch=home', 'index.html?launch=shortcut']) {
  const response = await worker.fire('fetch', { request: { method: 'GET', mode: 'navigate', url: scope + path } })
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), shell)
}
for (const url of [scope + 'login', 'https://different.example/']) {
  assert.equal(await worker.fire('fetch', { request: new Request(url) }), undefined)
}
assert.equal(await worker.fire('fetch', { request: new Request(scope, { method: 'POST' }) }), undefined)

online = true
const nextStamp = stamp === '0'.repeat(16) ? '1'.repeat(16) : '0'.repeat(16)
const replacement = startWorker(workerCode.replace(stamp, nextStamp))
const replacementKey = 'echolight-pwa:/:' + nextStamp
brokenResource = 'offline.js'
await assert.rejects(replacement.fire('install'), /Anmeldung erforderlich/)
assert.deepEqual([...stores.keys()], ['other-app', otherScope, key])
assert.equal(await check(worker), 'ready')
assert.equal(replacement.activity.skipped, false)
brokenResource = undefined
homeOverride = 'Please sign in'
await assert.rejects(replacement.fire('install'), /Startseite fehlt/)
homeOverride = html.replace('</title>', '</title><meta name="update-test">')
await replacement.fire('install')
await replacement.fire('activate')
assert.deepEqual(replacement.activity, { claimed: true, skipped: true })
assert.deepEqual([...stores.keys()], ['other-app', otherScope, replacementKey])
assert.equal(await check(replacement), 'ready')
assert.equal(await stores.get(replacementKey).get(scope).clone().text(), homeOverride)
stores.get(replacementKey).delete(scope)
assert.equal(await check(replacement), 'missing')

const standalone = readFileSync('dist/index.html', 'utf8')
assert.doesNotMatch(standalone, /<script\b[^>]*\bsrc=|echolight-offline|manifest\.webmanifest/)
for (const { src, sizes } of manifest.icons) {
  const icon = readAsset(src)
  assert.equal(sizes, icon.readUInt32BE(16) + 'x' + icon.readUInt32BE(20))
}
assert.equal(manifest.display, 'standalone')
assert.equal(new URL(manifest.start_url, scope).href, scope)
assert.equal(new URL(manifest.scope, scope).href, scope)
assert.equal(html.match(/data:image\/webp;base64/g).length, 2)
assert.ok(html.includes(`name="echolight-offline" content="${version}"`))
assert.ok(html.includes('apple-touch-icon.png'))
assert.ok(html.includes('manifest.webmanifest'))
assert.ok(html.includes('offline.js'))
assert.ok(html.includes('echolight.arcade.v2'))
assert.match(readAsset('_headers').toString(), /\/sw\.js\n +Cache-Control: no-cache/)
console.log('Offline cache, scoped updates, rejected installations, manifest and standalone HTML passed.')
