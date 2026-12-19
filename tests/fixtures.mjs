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
  const { startLow } = await server.ssrLoadModule('/src/low.ts')
  const { doors } = await server.ssrLoadModule('/src/lowWorld.ts')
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
  function lowStage(stage, visited) {
    const { run } = startLow(1)
    run.stage = stage
    run.visited = visited
    return begin(run)
  }

  function place(world, x, y) {
    world.player.x = x
    world.player.y = y
    world.player.ground = world.map.platforms.findIndex((floor) => x >= floor.x && x <= floor.x + floor.w && y === floor.y)
    world.cam = Math.max(0, Math.min(world.map.width - 480, x - 171))
    return world
  }

  const prologue = startLow(1)
  const tower = doors(12).find(({ to }) => to === 13)
  place(prologue, tower.x, tower.y)

  const death = lowStage(14, [12, 13, 14])
  death.run.hp = 1
  place(death, death.player.x, 281)

  const trial = lowStage(18, [12, 13, 14, 15, 16, 18])
  const guardian = trial.enemies.find(({ elite }) => elite)
  const trialX = guardian.x + 42
  const trialY = Math.min(...trial.map.platforms
    .filter(({ x, w, y }) => x <= trialX && x + w >= trialX && y > guardian.y)
    .map(({ y }) => y))
  place(trial, trialX, trialY)
  guardian.hp = 0.1
  const trialExit = doors(18).find(({ to }) => to === 16)

  const boss = lowStage(19, [12, 13, 14, 15, 16, 19])
  const bossWin = structuredClone(boss)
  bossWin.enemies.find(({ boss }) => boss).hp = 0.1

  const gallery = lowStage(16, [12, 13, 14, 15, 16])
  gallery.run.weapon = 5
  const platform = gallery.map.platforms.find(({ x, y }) => x > 200 && y < 150)
  place(gallery, platform.x + 15, platform.y)

  const conduit = lowStage(20, [12, 13, 14, 15, 16, 20])
  conduit.run.low.air = true
  conduit.run.weapon = 7

  const turbine = lowStage(21, [12, 13, 14, 15, 16, 20, 21])
  turbine.run.low.air = true
  turbine.run.weapon = 9
  place(turbine, 224, 222)

  const lift = lowStage(22, [12, 13, 14, 15, 16, 20, 21, 22])
  lift.run.low.air = true
  lift.run.weapon = 9
  place(lift, 320, 222)

  const herald = lowStage(23, [12, 13, 14, 15, 16, 20, 21, 22, 23])
  herald.run.low.air = true
  herald.run.weapon = 9

  const heraldWin = structuredClone(herald)
  heraldWin.enemies.find(({ boss }) => boss).hp = 0.1

  const shipyard = lowStage(24, [12, 13, 14, 15, 20, 24])
  shipyard.run.low.air = true
  shipyard.run.weapon = 7
  place(shipyard, 210, 222)

  const reef = lowStage(28, [12, 13, 14, 15, 16, 20, 21, 26, 28])
  reef.run.low.air = true
  reef.run.weapon = 10
  place(reef, 430, 222)

  const leviathan = lowStage(35, [12, 13, 14, 15, 16, 20, 21, 24, 26, 28, 31, 32, 33, 34, 35])
  leviathan.run.low.air = true
  leviathan.run.weapon = 10

  const monolith = lowStage(39, [12, 13, 14, 15, 16, 20, 21, 22, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39])
  monolith.run.low.air = true
  monolith.run.low.complete = true
  monolith.run.low.echoClear = true
  monolith.run.low.dredgerClear = true
  monolith.run.low.leviathanClear = true
  monolith.run.low.tapes = [0, 1, 2, 3, 4, 5, 6, 7]
  monolith.run.weapon = 11

  const monolithWin = structuredClone(monolith)
  monolithWin.enemies.find(({ boss }) => boss).hp = 0.1
  monolithWin.run.weapon = 10

  process.stdout.write(JSON.stringify({
    stages: fixtures,
    low: {
      prologue,
      death,
      trial,
      trialExit,
      boss,
      bossWin,
      gallery,
      conduit,
      turbine,
      lift,
      herald,
      heraldWin,
      shipyard,
      reef,
      leviathan,
      monolith,
      monolithWin,
    },
  }))
} finally {
  await server.close()
}
