import { expect, it } from 'vitest'
import { begin, tick, changeWeapon, type World } from '../src/game'
import { hatchX, hatchY, sealX } from '../src/depths'
import { createRun } from '../src/progression'

const idle = { jump: false, axis: 0, drop: false, dash: false, fire: false, held: false }
function scene(stage: number, vault = false) {
  const run = createRun(1)
  run.stage = stage
  return begin(run, vault)
}

for (const level of [1, 4, 7]) {
  it('klettert den ersten Turm ohne Luftsprung hoch in ' + level, () => {
    const g = scene(level)
    let caught = false
    for (let i = 0; i < 350; i++) {
      tick(g, { ...idle, axis: 1, held: true, jump: i === 95 })
      if (g.player.wall) caught = true
      if (g.player.ground === 1) break
    }
    expect(caught).toBe(true)
    expect(g.player.ground).toBe(1)
  })
}
it('springt von einer Wand weg und kann danach in der Luft springen', () => {
  const g = scene(1)
  for (let i = 0; i < 250 && !g.player.wall; i++) tick(g, { ...idle, axis: 1, jump: i === 95, held: true })
  tick(g, { ...idle, jump: true, held: true })
  expect(g.player.vx).toBeLessThan(0)
  expect(g.player.air).toBe(1)
  expect(g.player.wall).toBe(0)
})
for (const i of [0, 3, 6]) {
  it('schaltet die Luke in Abschnitt ' + (i + 1) + ' erst nach dem Wächter frei', () => {
    const g = scene(i)
    g.player.x = hatchX(g)
    g.player.y = hatchY(g)
    tick(g, { ...idle, drop: true })
    expect(g.passage).toBe('')
    g.enemies = g.enemies.filter((e) => !e.elite)
    tick(g, { ...idle, drop: true })
    expect(g.passage).toBe('enter')
  })
  it('erreicht das Siegel im Nebenraum ' + (i + 1) + ' mit echten Eingaben', () => {
    const g = scene(i, true)
    const p = g.player
    let last = -5
    for (let n = 0; n < 2400 && !g.passage && !g.end; n++) {
      const x = sealX(g)
      const ground = g.map.platforms[p.ground]
      const gap = ground && ground.x + ground.w - p.x < 14 && p.x < x - 40
      const seal = ground && Math.abs(p.x - x) < 11
      const spikes = g.map.spikes.some((s) => s.x - p.x < 25 && s.x > p.x && Math.abs(s.y - p.y) < 4)
      if (ground && (gap || seal || spikes)) last = g.time
      const jump = ground ? gap || seal || spikes : p.air > 0 && p.vy >= 0 && g.time - last < 0.4 && p.x < x - 35
      tick(g, {
        ...idle,
        axis: Math.abs(p.x - x) < 7 ? 0 : Math.sign(x - p.x),
        fire: true,
        held: true,
        jump,
        drop: !ground && p.y < 182 && Math.abs(p.x - x) < 15,
      })
      g.events.length = 0
    }
    expect(g.passage, JSON.stringify([p.x, p.y, g.run.hp])).toBe('relic')
  })
}
it('wechselt zwischen Streuung, Durchschlag und Standardpuls', () => {
  const g = scene(0)
  changeWeapon(g)
  tick(g, { ...idle, fire: true })
  expect(g.shots.filter((s) => s.gun === 1)).toHaveLength(5)
  changeWeapon(g)
  expect(g.run.weapon).toBe(0)
  g.run.echoes = 1
  changeWeapon(g)
  changeWeapon(g)
  expect(g.run.weapon).toBe(2)
})
function range(): World {
  const g = scene(3)
  const unit = g.enemies.find((e) => e.kind === 'sentry')!
  g.enemies = [60, 120].map((x) => ({ ...unit, x, ox: x, y: g.player.y - 12, cool: 2 }))
  return g
}
it('prallt am Frontschild ab, die Lanze trifft beide Ziele je einmal', () => {
  const g = range()
  for (let i = 0; i < 24; i++) tick(g, { ...idle, fire: i === 0 })
  expect(g.enemies.every((e) => e.hp === e.max)).toBe(true)
  const h = range()
  h.run.weapon = 2
  for (let i = 0; i < 24; i++) tick(h, { ...idle, fire: i === 0 })
  for (const e of h.enemies) expect(e.hp).toBeCloseTo(e.max - 3.8)
})
it('Sturm fügt Feinde hinzu und verstärkt ihre Panzerung', () => {
  const a = scene(0)
  const b = begin(createRun(1, [0, 0, 0], true))
  expect(b.enemies.length).toBeGreaterThan(a.enemies.length)
  expect(b.enemies[0].hp).toBeGreaterThan(a.enemies[0].hp)
})

it('Minenrochen zerplatzt in einen Ring aus acht roten Splittern', () => {
  const g = scene(3)
  const ray = g.enemies.find((e) => e.kind === 'manta')!
  g.enemies = [ray]
  Object.assign(ray, { ox: 115, oy: 195, x: 115, y: 195, hp: 0.5 })
  for (let i = 0; i < 36; i++) tick(g, { ...idle, fire: i === 0 })
  expect(g.enemies).toHaveLength(0)
  expect(g.shots.filter((s) => s.hostile)).toHaveLength(8)
})
it('Scharfschütze fixiert vor dem Schuss einen Punkt und zieht nicht nach', () => {
  const g = scene(1)
  const unit = g.enemies.find((e) => e.kind === 'sniper')!
  g.enemies = [unit]
  Object.assign(unit, { ox: 185, oy: 74, x: 185, y: 74, cool: 0.5 })
  tick(g, idle)
  const lock = unit.tx
  for (let i = 0; i < 62; i++) tick(g, { ...idle, axis: 1 })
  expect(unit.tx).toEqual(lock)
  expect(g.player.x).toBeGreaterThan(lock + 35)
  const shot = g.shots[0]
  expect(Math.hypot(shot.vx, shot.vy)).toBeCloseTo(306)
})
