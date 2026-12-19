const fs = require('node:fs')
let html = fs.readFileSync('dist/index.html', 'utf8')
html = html.replace(
  '<title>Echolight</title>',
  `<title>Echolight</title>
    <meta name="echolight-offline" content="2.2">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-title" content="Echolight">
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
    <link rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png">
    <link rel="manifest" href="./manifest.webmanifest" crossorigin="use-credentials">`,
)
html = html
  .replace(
    '</head>',
    `<style>
body{-webkit-user-select:none}
#offline{color:var(--mint);font-size:12px;position:absolute;bottom:max(2.5dvh,env(safe-area-inset-bottom));right:max(3vw,env(safe-area-inset-right));text-shadow:1px 2px #0b0a12;pointer-events:none}
.playing #offline{display:none}
.utility{right:max(2vw,env(safe-area-inset-right))}
footer{left:max(2vw,env(safe-area-inset-left))}
@media(orientation:portrait){
 footer{left:0;bottom:max(3dvh,env(safe-area-inset-bottom));width:auto;left:5vw}
 #offline{right:5vw;bottom:max(3dvh,env(safe-area-inset-bottom))}
 .utility{top:max(2dvh,env(safe-area-inset-top));right:auto}
 .menu{margin-bottom:max(9dvh,calc(env(safe-area-inset-bottom) + 32px))}
}
@media(orientation:landscape){
 .home{padding-left:max(0px,calc(env(safe-area-inset-left) - 4vw))}
 .playing .viewport{width:min(calc(100vw - env(safe-area-inset-left) - env(safe-area-inset-right)),177.77777dvh)}
 .touch-pad{bottom:max(2.3dvh,env(safe-area-inset-bottom))}
}
@media(max-height:375px){#offline,footer{font-size:10px;bottom:4px}}
</style></head>`,
  )
  .replace(
    '</body>',
    '<span role="status" id="offline">Offline laden …</span><script src="./offline.js"></script></body>',
  )
fs.cpSync('pwa', 'pwa-dist', { recursive: true })
fs.writeFileSync('pwa-dist/index.html', html)
const crypto = require('node:crypto')
const hash = crypto.createHash('sha256')
for (const file of fs.readdirSync('pwa-dist').sort()) hash.update(fs.readFileSync('pwa-dist/' + file))
fs.writeFileSync(
  'pwa-dist/sw.js',
  fs.readFileSync('pwa/sw.js', 'utf8').replace('__VERSION__', hash.digest('hex').slice(0, 16)),
)
