// Diagnostic only. A fixed input policy is useful for detecting changes across
// revisions. A win rate here is not an estimate for human players.
import { createServer } from 'vite'
const count = Number(process.argv[2] ?? 20)
if (!Number.isSafeInteger(count) || count < 1) throw Error('Positive Anzahl an Seeds angeben.')
const server = await createServer({
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false },
  logLevel: 'error',
})
try {
  const { begin } = await server.ssrLoadModule('/src/game.ts')
  const { advance, createRun, offers } = await server.ssrLoadModule('/src/progression.ts')
  const { trials } = await server.ssrLoadModule('/src/expedition.ts')
  const { pilotRoute, pilotArena } = await server.ssrLoadModule('/tests/tidePilot.ts')
  const rows = []
  for (const hard of [false, true])
    for (const rank of [0, 3])
      for (const trial of ['race', 'depth']) {
        const wins = [],
          losses = [0, 0, 0]
        for (let seed = 1; seed <= count; seed++) {
          const r = createRun(seed, [rank, rank, rank], hard)
          Object.assign(r, { stage: 9, weapon: 3, trial })
          for (let leg = 0; leg < 3; leg++) {
            const g = begin(r)
            if (g.boss) pilotArena(g)
            else pilotRoute(g)
            if (!g.end) throw Error(`Pilot steckt fest, Seed ${seed}, Stufe ${r.stage}, x=${g.player.x}`)
            if (g.end === 'dead') {
              losses[leg]++
              break
            }
            if (g.boss) {
              wins.push(r.elapsed)
              break
            }
            const opts = offers(r)
            advance(r, [2, 8, 13, 9, 0, 4, 10].find((id) => opts.includes(id)) ?? opts[0])
          }
        }
        rows.push({
          Modus: hard ? 'Sturm' : 'Flut',
          Werkstatt: rank,
          Prüfung: trials[trial].name,
          Siege: wins.length + '/' + count,
          Bestzeit: wins.length ? Math.min(...wins).toFixed(1) + ' s' : '–',
          'Aus am Deich': losses[0],
          'Aus am Riff': losses[1],
          'Aus beim Boss': losses[2],
        })
      }
  console.table(rows)
} finally {
  await server.close()
}
