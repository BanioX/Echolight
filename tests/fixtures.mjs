// Load real stage starts for isolated browser checks. There is no debug
// protocol or stage selector in the shipped game.
import { createServer } from 'vite'
const server = await createServer({
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false },
  logLevel: 'error',
})
try {
  const { begin } = await server.ssrLoadModule('/src/game.ts')
  const { createRun, advance, offers } = await server.ssrLoadModule('/src/progression.ts')
  const r = createRun(1)
  const fixtures = []
  for (let i = 0; i < 9; i++) {
    fixtures.push(structuredClone(begin(r)))
    advance(r, offers(r)[0])
  }
  const tide = createRun(1)
  tide.stage = 9
  tide.weapon = 3
  for (let i = 9; i <= 11; i++) {
    fixtures.push(structuredClone(begin(tide)))
    advance(tide, offers(tide)[0])
  }
  process.stdout.write(JSON.stringify(fixtures))
} finally {
  await server.close()
}
