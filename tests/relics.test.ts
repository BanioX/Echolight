import { expect, it } from 'vitest'
import { begin, tick, type World } from '../src/game'
import { advance, createRun, offers } from '../src/progression'

const idle = { axis: 0, jump: false, held: false, dash: false, fire: false, drop: false }

function tide(...mods: number[]) {
  const g = begin({ ...createRun(453), stage: 9, mods })
  g.map.pickups = []
  return g
}

function incoming(g: World) {
  g.shots.push({
    x: g.player.x,
    y: g.player.y - 12,
    vx: -90,
    vy: 0,
    hostile: true,
    echo: false,
    life: 1,
    power: 1,
  })
}

it('behält die Modulauswahl alter Kampagnen bei', () => {
  const r = createRun(453)
  const original = [
    [4, 5, 11],
    [2, 9, 10],
    [11, 0, 8],
    [8, 5, 6],
    [6, 9, 1],
    [1, 0, 3],
    [0, 7, 10],
    [10, 9, 7],
  ]
  for (const ids of original) {
    expect(offers(r)).toEqual(ids)
    advance(r, ids[0])
  }
})

it('bietet am Deich und am Riff je ein neues Modul ohne Wiederholung an', () => {
  const found = new Set<number>()
  for (const seed of [1, 1000, 2000, 3000]) {
    const r = { ...createRun(seed), stage: 9 }
    for (const stage of [9, 10]) {
      const ids = offers(r)
      expect(new Set(ids).size).toBe(3)
      expect(ids.filter((id) => id >= 12)).toHaveLength(1)
      expect(ids.some((id) => r.mods.includes(id))).toBe(false)
      found.add(ids[0])
      advance(r, ids[0])
      expect(r.stage).toBe(stage + 1)
    }
  }
  expect(found).toEqual(new Set([12, 13, 14]))
})

it('entlädt die Batterie nur auf sichtbare Ziele und löscht auch Minensplitter', () => {
  const g = tide()
  const unit = g.enemies[0]
  g.enemies = [
    { ...unit, kind: 'manta', x: 105, hp: 1 },
    { ...unit, kind: 'sentry', x: 320, hp: 12 },
    { ...unit, kind: 'pod', x: 510, hp: 5 },
  ]
  g.map.pickups.push({ kind: 'battery', x: g.player.x, y: g.player.y - 12 })
  incoming(g)
  tick(g, { ...idle, fire: true })
  expect(g.enemies.map((e) => e.hp)).toEqual([4, 5])
  expect(g.run.kills).toBe(1)
  expect(g.events.filter((e) => e.sound === 'spark')).toHaveLength(2)
  expect(g.shots.map((s) => s.hostile)).toEqual([false])
  expect(g.run.hp).toBe(g.run.max)
  expect(g.map.pickups).toHaveLength(0)
})

it('lässt eine zweite Muschel liegen, bis der Schild verbraucht ist', () => {
  const g = tide()
  const shell = { kind: 'shell' as const, x: g.player.x, y: g.player.y - 12 }
  g.map.pickups.push(shell, { ...shell })
  tick(g, idle)
  expect(g.shield).toBe(true)
  expect(g.map.pickups).toHaveLength(1)
  incoming(g)
  tick(g, idle)
  expect(g.shield).toBe(false)
  expect(g.run.hp).toBe(g.run.max)
  for (let i = 0; i < 10; i++) tick(g, idle)
  expect(g.shield).toBe(true)
  expect(g.map.pickups).toHaveLength(0)
})

it('feuert beim Aufprall mit Tiefenstern neun durchdringende Strahlen', () => {
  const g = tide(12)
  const pod = g.enemies.find((e) => e.kind === 'pod')!
  g.enemies = [120, 160].map((x) => ({ ...pod, x, ox: x, y: g.player.y - 11 }))
  tick(g, { ...idle, jump: true })
  tick(g, { ...idle, drop: true })
  expect(g.shots).toHaveLength(9)
  expect(g.shots.every((s) => s.struck && s.echo && !s.hostile)).toBe(true)
  expect(g.shots.some((s) => s.vx < 0)).toBe(true)
  expect(g.shots.some((s) => s.vx > 0)).toBe(true)
  for (let i = 0; i < 70; i++) tick(g, idle)
  expect(g.enemies).toHaveLength(2)
  for (const e of g.enemies) expect(e.max - e.hp).toBeCloseTo(1.34)
})

it('lädt über Gegenstrom den Dash neu und kürzt keinen laufenden Boost', () => {
  for (const boost of [0, 5]) {
    const g = tide(13)
    g.fury = boost
    incoming(g)
    tick(g, { ...idle, dash: true })
    expect(g.player.ready).toBe(0)
    expect(g.fury).toBeGreaterThanOrEqual(boost ? 4.9 : 3)
  }
})

for (const trial of ['crossing', 'depth'] as const) {
  it('blockt mit Notpanzer genau einen tödlichen Treffer in ' + trial, () => {
    const g = tide(14)
    g.run.trial = trial
    const damage = trial === 'depth' ? 2 : 1
    g.run.hp = 2 * damage
    for (const shield of [true, false]) {
      g.freeze = g.player.inv = 0
      incoming(g)
      tick(g, idle)
      expect(g.run.hp).toBe(damage)
      expect(g.shield).toBe(shield)
    }
    g.freeze = g.player.inv = 0
    incoming(g)
    tick(g, idle)
    expect(g.end).toBe('dead')
  })
}
