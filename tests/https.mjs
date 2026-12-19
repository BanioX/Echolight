import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'

const [address, version] = process.argv.slice(2)
const expected = version || JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version
if (!address || address === '--help') {
  console.log('Usage: npm run check:https -- https://example.org/ [expected-version]')
  console.log('Optional environment: CF_ACCESS_CLIENT_ID and CF_ACCESS_CLIENT_SECRET, or ECHOLIGHT_SMOKE_COOKIE')
  process.exitCode = address ? 0 : 1
} else {
  try {
    const base = new URL(address)
    assert.ok(
      base.protocol === 'https:' && !base.username && !base.password && !base.search && !base.hash,
      'Pass an HTTPS URL without credentials, query, or fragment',
    )
    if (!base.pathname.endsWith('/')) base.pathname += '/'
    const headers = new Headers()
    const { CF_ACCESS_CLIENT_ID, CF_ACCESS_CLIENT_SECRET, ECHOLIGHT_SMOKE_COOKIE } = process.env
    assert.equal(!!CF_ACCESS_CLIENT_ID, !!CF_ACCESS_CLIENT_SECRET, 'Provide both Cloudflare Access variables')
    if (CF_ACCESS_CLIENT_ID) {
      headers.set('CF-Access-Client-Id', CF_ACCESS_CLIENT_ID)
      headers.set('CF-Access-Client-Secret', CF_ACCESS_CLIENT_SECRET)
    }
    if (ECHOLIGHT_SMOKE_COOKIE) headers.set('Cookie', ECHOLIGHT_SMOKE_COOKIE)

    async function asset(path, mime, revalidate = false) {
      const result = await fetch(new URL(path, base), {
        headers,
        redirect: 'manual',
        signal: AbortSignal.timeout(15000),
      })
      assert.equal(result.status, 200, `${path}: HTTP ${result.status}`)
      assert.match(result.headers.get('content-type') || '', mime, `${path}: MIME type`)
      if (revalidate)
        assert.match(result.headers.get('cache-control') || '', /\b(no-cache|no-store|max-age=0)\b/i, `${path}: cache policy`)
      return result
    }

    const script = /^(text|application)\/(javascript|ecmascript)(;|$)/i
    const [index, worker, manifest, offline] = await Promise.all([
      asset('./', /^text\/html(;|$)/i, true),
      asset('sw.js', script, true),
      asset('manifest.webmanifest', /^application\/(manifest\+json|json)(;|$)/i, true),
      asset('offline.js', script, true),
    ])
    const html = await index.text()
    assert.ok(html.includes(`name="echolight-offline" content="${expected}"`), `Expected Echolight ${expected}`)
    assert.ok(html.includes('manifest.webmanifest') && html.includes('offline.js'), 'PWA references missing')
    assert.match(await worker.text(), /const version = prefix \+ '[0-9a-f]{16}'/, 'Content-stamped worker missing')
    assert.match(await offline.text(), /\.register\(['"]\.\/sw\.js['"]/, 'Worker registration missing')
    const data = await manifest.json()
    assert.equal(data.display, 'standalone')
    assert.equal(new URL(data.start_url, base).href, base.href)
    assert.equal(new URL(data.scope, base).href, base.href)
    assert.ok(data.icons?.length)
    await Promise.all(
      [...data.icons.map(({ src }) => src), 'apple-touch-icon.png'].map(async (path) => {
        const target = new URL(path, base)
        assert.ok(target.origin === base.origin && target.pathname.startsWith(base.pathname), 'Icon outside scope')
        const result = await asset(path, /^image\/png(;|$)/i)
        const bytes = Buffer.from(await result.arrayBuffer())
        assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${path}: PNG signature`)
      }),
    )
    console.log(`Echolight ${expected} HTTPS assets, cache headers, worker, and manifest passed.`)
  } catch (error) {
    console.error(`HTTPS smoke test failed: ${error instanceof TypeError ? 'invalid URL, headers, or connection' : error.message}`)
    process.exitCode = 1
  }
}
