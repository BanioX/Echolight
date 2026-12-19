const { createHash } = require('node:crypto')
const { cpSync, readFileSync, readdirSync, rmSync, writeFileSync } = require('node:fs')
const { join, relative } = require('node:path')
const { version } = require('./package.json')

const output = 'pwa-dist'
const html = readFileSync('dist/index.html', 'utf8')
if (!html.includes('</head>') || !html.includes('</body>')) throw Error('Echolight HTML is incomplete')

const installable = html
  .replace(
    '</head>',
    `<meta name="echolight-offline" content="${version}">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-title" content="Echolight">
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
    <link rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png">
    <link rel="manifest" href="./manifest.webmanifest" crossorigin="use-credentials">
    <style>
      #offline{color:var(--mint);font-size:12px;position:fixed;bottom:max(2.5dvh,env(safe-area-inset-bottom));right:max(3vw,env(safe-area-inset-right));text-shadow:1px 2px #0b0a12;pointer-events:none}
      .playing #offline{display:none}
      @media(max-height:375px){#offline{font-size:10px;bottom:max(4px,env(safe-area-inset-bottom))}}
    </style></head>`,
  )
  .replace('</body>', '<span role="status" id="offline"></span><script src="./offline.js"></script></body>')

rmSync(output, { recursive: true, force: true })
cpSync('pwa', output, { recursive: true })
writeFileSync(join(output, 'index.html'), installable)

const hash = createHash('sha256')
const files = readdirSync(output, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => relative(output, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
  .sort()
for (const file of files) {
  const bytes = readFileSync(join(output, file))
  hash.update(`${file}\0${bytes.length}\0`).update(bytes)
}

const sw = join(output, 'sw.js')
writeFileSync(sw, readFileSync(sw, 'utf8').replace('__VERSION__', hash.digest('hex').slice(0, 16)))
