import { describe, expect, it } from 'vitest'
import { begin, changeWeapon, tick, type Input, type World } from '../src/game'
import { doorAt, exploreLow, lowAbilities, lowDoorOpen, retryLow, startLow, travelLow } from '../src/low'
import { doors } from '../src/lowWorld'
import { isTide } from '../src/expedition'
import { offers } from '../src/progression'

const seed = 1
const idle: Input = { axis: 0, jump: false, held: false, dash: false, fire: false, drop: false }
function step(g: World, input: Partial<Input> = {}) {
  tick(g, { ...idle, ...input })
  g.events.length = 0
}

// Purpose-built states for checking individual rules. The journey below only uses step and doors.
function room(stage: number, visited: number[]) {
  const { run } = startLow(seed)
  run.stage = stage
  run.visited = visited
  return begin(run)
}

function place(g: World, x: number, y: number) {
  const floor = g.map.platforms.findIndex((p) => p.y === y && p.x <= x && p.x + p.w >= x)
  expect(floor, `${g.run.stage} @ ${x},${y}`).not.toBe(-1)
  Object.assign(g.player, { x, y, ground: floor, vx: 0, vy: 0 })
}

function walk(g: World, x: number, y: number, { fire = true, jump = false, dash = false } = {}) {
  const p = g.player
  let jumped = 0
  let dashed = false
  for (let frame = 0; frame < 2000 && !g.end; frame++) {
    const dx = x - p.x
    if (Math.abs(dx) < 5 && p.y === y && p.ground >= 0 && Math.abs(p.vx) < 22) return
    const floor = g.map.platforms[p.ground]
    const edge = floor ? (dx > 0 ? floor.x + floor.w - p.x : p.x - floor.x) : Infinity
    if (floor) {
      jumped = 0
      dashed = false
    }
    const onReach = floor && x >= floor.x && x <= floor.x + floor.w && Math.abs(dx) < 12
    const spikeAhead = floor && g.map.spikes.some((s) => {
      const distance = dx > 0 ? s.x - p.x : p.x - (s.x + s.w)
      return s.y === p.y && distance >= 0 && distance < 24 && Math.abs(dx) > distance
    })
    const overSpikes = g.map.spikes.some((s) => p.x > s.x - 9 && p.x < s.x + s.w + 9 && p.y < s.y)
    const leap = jump && floor && ((p.y > y && onReach) || spikeAhead || (edge < 15 && Math.abs(dx) > edge + 5))
    const extra = jump && !floor && jumped === 1 && p.air > 0 && p.vy >= -5 &&
      (p.y > y || overSpikes || (dash && Math.abs(dx) > 90))
    const rush = dash && !floor && !dashed && jumped > 0 && p.y <= y + 1 && p.vy > -65 && Math.abs(dx) > 50
    const axis = Math.abs(dx) < 4 || (Math.sign(dx) === Math.sign(p.vx) && Math.abs(dx) < p.vx * p.vx / 2700)
      ? 0 : Math.sign(dx)
    step(g, { axis, fire, held: true, jump: !!leap || extra, dash: rush })
    if (leap || extra) jumped++
    if (rush) dashed = true
  }
  throw new Error(`Raum ${g.run.stage}: Ziel (${x}, ${y}) verfehlt bei (${p.x.toFixed(1)}, ${p.y.toFixed(1)}), HP ${g.run.hp}, Status ${g.end}`)
}

function exit(g: World, stage: number) {
  const door = doorAt(g)!
  expect(door?.to).toBe(stage)
  expect(lowDoorOpen(g, door)).toBe(true)
  step(g, { drop: true })
  expect(g.passage).toBe('low')
  const entered = travelLow(g)
  expect(entered.run.stage).toBe(stage)
  return entered
}

function fight(g: World, done: () => boolean) {
  const p = g.player
  for (let i = 0; i < 120 * 55 && !g.end && !done(); i++) {
    const threat = g.shots.some((s) => s.hostile && Math.hypot(s.x - p.x, s.y - p.y + 12) < 38)
    const dash = threat && g.boss && lowAbilities(g.run).dash && p.ready <= 0
    const jump = threat && !dash && p.inv <= 0 && p.ground >= 0
    const axis = dash ? (p.x < g.map.width / 2 ? 1 : -1) : 0
    step(g, { fire: true, held: true, dash, jump, axis })
  }
  expect(done(), `Kampf in Raum ${g.run.stage} bei ${Math.round(p.x)},${Math.round(p.y)}, Status ${g.end}, HP ${g.run.hp}, Gegner ${g.enemies.map((e) => e.kind + ':' + Math.round(e.hp)).join(', ')}`).toBe(true)
}

describe('Low Signal', () => {
  it('startet sicher mit einem Sprung und hält alte Spielmodi getrennt', () => {
    const g = startLow(seed)
    expect(g.run.stage).toBe(12)
    expect(g.run.visited).toEqual([12])
    expect(g.run.mods).toEqual([])
    expect(g.enemies).toEqual([])
    expect(offers(g.run)).toEqual([])
    expect(isTide(g.run)).toBe(false)
    expect(lowAbilities(g.run)).toEqual({
      pulse: false,
      air: false,
      dash: false,
      whorl: false,
      seeker: false,
      lasso: false,
      whip: false,
      arc: false,
      volt: false,
      nova: false,
    })

    step(g, { jump: true, held: true, fire: true, dash: true, swap: true })
    for (let i = 0; i < 36; i++) step(g, { held: true, fire: true })
    const vy = g.player.vy
    expect(vy).toBeGreaterThan(-15)
    step(g, { jump: true, held: true, fire: true, dash: true, swap: true })
    expect(g.player.vy).toBeGreaterThan(vy)
    expect(g.player.air).toBe(0)
    expect(g.player.dash).toBeLessThanOrEqual(0)
    expect(g.shots).toEqual([])
    expect(g.run.weapon).toBe(0)
  })

  it('überprüft Luftkern, Wächter und Dash-Siegel am Eingang', () => {
    const tower = room(13, [12, 13, 14])
    const upper = doors(13).find((d) => d.to === 15)!
    place(tower, upper.x, upper.y)
    step(tower, { drop: true })
    expect(tower.passage).toBe('')
    tower.run.low!.air = true
    expect(lowDoorOpen(tower, upper)).toBe(false)
    tower.enemies = []
    expect(lowDoorOpen(tower, upper)).toBe(true)

    const quay = room(12, [12, 13, 14, 15])
    const hidden = doors(12).find((d) => d.to === 17)!
    place(quay, hidden.x, hidden.y)
    step(quay, { drop: true })
    expect(quay.passage).toBe('')
    step(quay, { dash: true, axis: 1 })
    expect(quay.run.low!.seal).toBe(true)
    expect(lowDoorOpen(quay, hidden)).toBe(true)
    const copy = JSON.parse(JSON.stringify(quay)) as World
    expect(lowDoorOpen(copy, hidden)).toBe(true)
  })

  it('merkt sich den Luftkern, die Beute und den geschützten Rückkehrpunkt nach einem Neustart', () => {
    let g = room(14, [12, 13, 14])
    expect(lowAbilities(g.run).air).toBe(false)
    const core = g.map.pickups.find((p) => p.kind === 'air')!
    const surface = g.map.platforms.find((p) => p.x <= core.x && p.x + p.w >= core.x && Math.abs(p.y - core.y) < 26)!
    place(g, core.x, surface.y)
    step(g)
    expect(lowAbilities(g.run).air).toBe(true)
    expect(g.map.pickups).not.toContain(core)

    g.run.low!.entry = 13
    g.run.hp = 1
    g.player.y = 282
    step(g)
    expect(g.end).toBe('dead')
    g = retryLow(JSON.parse(JSON.stringify(g)))
    expect(g).toMatchObject({ end: '', run: { stage: 14, hp: g.run.max, visited: [12, 13, 14] } })
    expect(g.player.ground).toBeGreaterThanOrEqual(0)
    expect(g.player.inv).toBeGreaterThan(0)
    expect(lowAbilities(g.run).air).toBe(true)
    expect(g.map.pickups.some((o) => o.kind === 'air')).toBe(false)
  })

  it('nutzt Wirbel und Sucher erst nach ihren Funden und unterscheidet ihre Flugbahnen', () => {
    const g = room(16, [12, 13, 14, 15, 16])
    g.enemies = []
    changeWeapon(g)
    expect(g.run.weapon).toBe(5)
    const { x, y } = g.player
    g.shots.push({ x: x + 23, y: y - 12, vx: -270, vy: 0, life: 1, power: 1, hostile: true, echo: false })
    for (let i = 0; i < 7; i++) step(g, { fire: true })
    expect(g.shots).toHaveLength(1)
    expect(g.shots[0]).toMatchObject({ gun: 5, hostile: false, echo: true })
    expect(g.run.hp).toBe(g.run.max)
    changeWeapon(g)
    expect(g.run.weapon).toBe(7)
    changeWeapon(g)
    expect(g.run.weapon).toBe(8)
    changeWeapon(g)
    expect(g.run.weapon).toBe(0)

    g.run.visited.push(17)
    changeWeapon(g)
    changeWeapon(g)
    expect(g.run.weapon).toBe(6)
    g.player.cool = 0
    step(g, { fire: true })
    const seeker = g.shots.find((s) => s.gun === 6)!
    expect(seeker.vy).toBe(0)
    const foe = begin(g.run).enemies[0]
    g.enemies = [{ ...foe, x: x + 110, y: y - 95, ox: x + 110, oy: y - 95 }]
    for (let i = 0; i < 12; i++) step(g)
    expect(seeker.vy).toBeLessThan(-25)
  })

  it('spielt vom Mondkai bis zur dritten Glocke und erkundet anschließend weiter', () => {
    let g = startLow(seed)
    walk(g, 940, 198, { jump: true })
    g = exit(g, 13)
    expect(lowAbilities(g.run)).toMatchObject({ lasso: true, whip: false })
    expect(g.run.weapon).toBe(0)

    walk(g, 1175, 222)
    fight(g, () => !g.enemies.some((e) => e.elite))
    const towerKills = g.run.kills
    walk(g, 1360, 222)
    g = exit(g, 14)
    expect(lowAbilities(g.run).whip).toBe(true)
    expect(lowAbilities(g.run).air).toBe(false)

    walk(g, 1060, 222)
    walk(g, 1100, 188, { jump: true })
    walk(g, 1198, 154, { jump: true })
    walk(g, 1308, 124, { jump: true })
    expect(lowAbilities(g.run).air).toBe(true)
    walk(g, 1460, 222)
    g = exit(g, 13)
    expect(g.run.kills).toBeGreaterThanOrEqual(towerKills)
    expect(g.enemies.some((e) => e.elite)).toBe(false)

    walk(g, 745, 222)
    walk(g, 745, 154, { jump: true })
    walk(g, 915, 124, { jump: true })
    walk(g, 1086, 92, { jump: true })
    g = exit(g, 15)

    walk(g, 658, 222)
    walk(g, 865, 222, { jump: true, dash: true })
    walk(g, 1045, 156, { jump: true })
    walk(g, 1270, 126, { jump: true, dash: true })
    fight(g, () => !g.enemies.some((e) => e.elite))
    walk(g, 1360, 126, { jump: true })
    g = exit(g, 16)
    expect(g.run.weapon).toBe(5)

    walk(g, 1415, 222)
    fight(g, () => !g.enemies.some((e) => e.elite))
    walk(g, 1560, 222)
    g = exit(g, 19)
    expect(g.enemies).toHaveLength(1)
    expect(g.enemies[0]).toMatchObject({ kind: 'clapper', boss: true })
    for (const weapon of [7, 8, 0]) {
      step(g, { swap: true })
      expect(g.run.weapon).toBe(weapon)
    }
    walk(g, 110, 222)
    fight(g, () => g.end === 'clear')
    expect(g.run.low?.complete).toBe(true)
    expect(g.run.visited).toEqual([12, 13, 14, 15, 16, 19])

    expect(g.run.coins).toBe(0)
    g = exploreLow(JSON.parse(JSON.stringify(g)))
    expect(g).toMatchObject({ end: '', run: { stage: 16, coins: 0, low: { complete: true } } })
    expect(lowAbilities(g.run).air).toBe(true)
    expect(lowAbilities(g.run).whorl).toBe(true)
    const galleryDoors = doors(16)
    expect(lowDoorOpen(g, galleryDoors.find((d) => d.to === 19)!)).toBe(false)
    expect(lowDoorOpen(g, galleryDoors.find((d) => d.to === 18)!)).toBe(true)

    walk(g, 1105, 162, { jump: true })
    g = exit(g, 18)
    expect(g.run.low?.shield).toBe(false)
    walk(g, 130, 184, { jump: true })
    walk(g, 270, 144, { jump: true })
    walk(g, 470, 102, { jump: true })
    walk(g, 660, 144, { jump: true })
    walk(g, 855, 184, { jump: true })
    fight(g, () => g.run.low!.shield)
    expect(g.shield).toBe(true)
    walk(g, 1074, 222, { jump: true })
    g = exit(g, 16)
    expect(g.shield).toBe(true)
    const rewardScore = g.run.score
    g = exit(g, 18)
    expect(g.enemies.some((e) => e.elite)).toBe(false)
    expect(g.run.score).toBe(rewardScore)
    g = exit(g, 16)

    walk(g, 9, 222)
    g = exit(g, 15)
    walk(g, 930, 222)
    walk(g, 610, 222, { jump: true, dash: true })
    walk(g, 9, 222)
    g = exit(g, 13)
    walk(g, 9, 222)
    g = exit(g, 12)

    walk(g, 820, 184, { jump: true })
    const hideaway = doors(12).find((d) => d.to === 17)!
    expect(lowDoorOpen(g, hideaway)).toBe(false)
    step(g, { axis: -1, dash: true })
    walk(g, 820, 184, { jump: true })
    g = exit(g, 17)
    expect(g.run.weapon).toBe(6)
    expect(g.shield).toBe(true)
    const score = g.run.score
    walk(g, 356, 156, { jump: true })
    expect(g.run.coins).toBe(0)
    expect(g.run.score).toBe(score + 100)
    expect(g.fury).toBeGreaterThan(0)
    walk(g, 9, 222)
    g = exit(g, 12)
    g = exit(g, 17)
    walk(g, 356, 156, { jump: true })
    expect(g.run.coins).toBe(0)
    expect(g.run.score).toBe(score + 100)
    expect(g.fury).toBeLessThanOrEqual(0)
  })
})
