import { begin, clamp, gateOpen, type World } from './game'
import { createRun, type Run } from './progression'
import { doors } from './lowWorld'
import { relaysOpen } from './lowMechanics'

type Door = ReturnType<typeof doors>[number]

export const isLow = (run: Run) => !!run.low && run.stage >= 12 && run.stage <= 39

export function lowAbilities(run: Run) {
  const visited = run.visited ?? []
  return {
    pulse: visited.includes(13),
    air: !!run.low?.air,
    dash: visited.includes(15),
    whorl: visited.includes(16),
    seeker: visited.includes(17),
    lasso: visited.includes(13),
    whip: visited.includes(14),
    arc: visited.includes(21),
    volt: visited.includes(26),
    nova: visited.includes(32),
  }
}

export function allowedLowWeapons(run: Run) {
  const { whorl, seeker, lasso, whip, arc, volt, nova } = lowAbilities(run)
  return [
    0,
    ...(whorl ? [5] : []),
    ...(seeker ? [6] : []),
    ...(lasso ? [7] : []),
    ...(whip ? [8] : []),
    ...(arc ? [9] : []),
    ...(volt ? [10] : []),
    ...(nova ? [11] : []),
  ]
}

export function lowRoom(run: Run) {
  return (run.low!.rooms[run.stage] ??= { defeated: [], collected: [] })
}

export function lowDoorOpen(g: World, door: Door) {
  return (
    (door.needs === undefined || g.run.visited.includes(door.needs)) &&
    (!door.ability || lowAbilities(g.run)[door.ability]) &&
    (!door.dashSeal || !!g.run.low?.seal) &&
    (!door.relays || relaysOpen(g, door.relays)) &&
    (door.to !== 19 || !g.run.low?.complete) &&
    (door.to !== 23 || !g.run.low?.echoClear) &&
    (door.to !== 27 || !g.run.low?.dredgerClear) &&
    (door.to !== 35 || !g.run.low?.leviathanClear) &&
    (door.to !== 39 || !g.run.low?.abyssClear) &&
    (!door.guardian || gateOpen(g))
  )
}

export function doorAt(g: World) {
  const p = g.player
  if (p.ground < 0) return
  return doors(g.run.stage)
    .filter((door) => Math.abs(p.y - door.y) <= 6 && Math.abs(p.x - door.x) <= 24)
    .sort((a, b) => Math.abs(p.x - a.x) - Math.abs(p.x - b.x))[0]
}

function enterLow(run: Run) {
  const g = begin(run)
  const source = run.low!.entry
  const arrival = source === null ? undefined : doors(source).find((door) => door.to === run.stage)?.arrival
  const entry = arrival ?? doors(run.stage).find((door) => door.to === source)
  if (entry) {
    const x = clamp(entry.x, 9, g.map.width - 9)
    g.player.x = g.player.respawn = x
    g.player.y = g.player.respawnY = entry.y
    g.player.ground = g.map.platforms.findIndex((f) => f.y === entry.y && x >= f.x - 5 && x <= f.x + f.w + 5)
    g.player.face = x > g.map.width / 2 ? -1 : 1
    g.cam = clamp(x - 171, 0, g.map.width - 480)
  }
  g.player.inv = 0.85
  return g
}

export function startLow(seed: number): World {
  const run = createRun(seed)
  run.stage = 12
  run.visited.push(12)
  run.low = { rooms: {}, entry: null, air: false, shield: false, seal: false, complete: false }
  return enterLow(run)
}

export function travelLow(g: World): World {
  if (!isLow(g.run) || g.end || g.passage !== 'low') return g
  g.passage = ''
  const door = doorAt(g)
  if (!door || !lowDoorOpen(g, door)) return g

  const run = g.run
  run.low!.entry = run.stage
  run.stage = door.to
  const first = !run.visited.includes(door.to)
  if (first) {
    run.visited.push(door.to)
    run.hp = run.max
    if (door.to === 16) run.weapon = 5
    if (door.to === 17) run.weapon = 6
    if (door.to === 21) run.weapon = 9
    if (door.to === 26) run.weapon = 10
    if (door.to === 32) run.weapon = 11
  }

  const entered = enterLow(run)
  if (first && [13, 14, 15, 16, 17, 21, 26, 32].includes(door.to)) {
    const dx = door.to === 13 ? 7 : door.to === 14 ? 8 : door.to === 21 ? 9 : door.to === 26 ? 10 : door.to === 32 ? 11 : 0
    entered.events.push({ sound: 'upgrade', x: entered.player.x, y: entered.player.y - 14, dx, dy: 0 })
  }
  return entered
}

export function retryLow(g: World): World {
  if (!isLow(g.run) || g.end !== 'dead') return g
  g.run.hp = g.run.max
  const room = lowRoom(g.run)
  room.shieldSpent = false
  if ([23, 27, 35, 39].includes(g.run.stage)) {
    room.relays = []
    room.coils = []
  }
  return enterLow(g.run)
}

export function exploreLow(g: World): World {
  const run = g.run
  if (g.end !== 'clear') return g
  if (run.stage === 19 && run.low?.complete) {
    run.stage = 16
    run.low.entry = 15
    run.hp = run.max
    return enterLow(run)
  }
  if (run.stage === 23 && run.low?.echoClear) {
    run.stage = 22
    run.low.entry = 21
    run.hp = run.max
    return enterLow(run)
  }
  if (run.stage === 27 && run.low?.dredgerClear) {
    run.stage = 26
    run.low.entry = 25
    run.hp = run.max
    return enterLow(run)
  }
  if (run.stage === 35 && run.low?.leviathanClear) {
    run.stage = 34
    run.low.entry = 33
    run.hp = run.max
    return enterLow(run)
  }
  if (run.stage === 39 && run.low?.abyssClear) {
    run.stage = 38
    run.low.entry = 37
    run.hp = run.max
    return enterLow(run)
  }
  return g
}
