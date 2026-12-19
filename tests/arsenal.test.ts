import { expect, it } from 'vitest'
import { begin, changeWeapon, tick, type World } from '../src/game'
import { createRun } from '../src/progression'

const idle = { jump: false, axis: 0, drop: false, dash: false, fire: false, held: false }

function range(weapon: number, positions: number[]) {
  const g = begin({ ...createRun(1), tideWon: true, weapon })
  const pod = g.enemies.find((e) => e.kind === 'pod')!
  g.enemies = positions.map((x) => ({ ...pod, x, ox: x, y: g.player.y - 12, cool: 2 }))
  return g
}

function wait(g: World, ticks: number) {
  for (let i = 0; i < ticks; i++) tick(g, idle)
}

it('behält die Freischaltung der Lanze auch nach dem Sieg in der Flutkammer bei', () => {
  function cycle(stage: number, tideWon = false, echoes = 0) {
    const g = begin({ ...createRun(1), stage, tideWon, echoes })
    const weapons = []
    do {
      weapons.push(g.run.weapon)
      changeWeapon(g)
    } while (g.run.weapon && weapons.length < 6)
    return weapons
  }
  expect(cycle(0)).toEqual([0, 1])
  expect(cycle(3)).toEqual([0, 1, 2])
  expect(cycle(0, true)).toEqual([0, 1, 3, 4])
  expect(cycle(0, true, 1)).toEqual([0, 1, 2, 3, 4])
  for (const stage of [9, 10, 11]) expect(cycle(stage)).toEqual([0, 1, 2, 3, 4])
})

it('trifft mit dem Bumerang jede Wache einmal pro Richtung und umgeht den Frontschild im Rückflug', () => {
  const g = range(3, [84, 120, 155])
  g.enemies[1].kind = 'sentry'
  tick(g, { ...idle, fire: true })
  expect(g.events.some((e) => e.sound === 'boomerang')).toBe(true)
  changeWeapon(g)
  wait(g, 40)
  expect(g.enemies.map((e) => e.max - e.hp)).toEqual([2, 0, 2])
  wait(g, 60)
  expect(g.enemies.map((e) => e.max - e.hp)).toEqual([4, 2, 4])
  expect(g.shots).toHaveLength(0)
})

it('lenkt den gespeicherten Bumerang im Sprung zurück zur Spielfigur', () => {
  const g = range(3, [])
  tick(g, { ...idle, fire: true })
  wait(g, 55)
  const resumed: World = JSON.parse(JSON.stringify(g))
  expect(resumed.shots[0].returning).toBe(true)
  tick(resumed, { ...idle, jump: true, held: true })
  expect(resumed.shots[0].vy).toBeLessThan(0)
  wait(resumed, 50)
  expect(resumed.shots).toHaveLength(0)
})

it('trifft mit dem Splitter einmal direkt und sprengt nur ungeschützte Nachbarn im Umkreis', () => {
  const g = range(4, [100, 128, 140, 180])
  g.enemies[1].kind = 'sentry'
  g.enemies[2].y -= 32
  tick(g, { ...idle, fire: true })
  expect(g.events.some((e) => e.sound === 'burst')).toBe(true)
  wait(g, 40)
  const damage = g.enemies.map((e) => e.max - e.hp)
  expect(damage[0]).toBeCloseTo(3.4)
  expect(damage[1]).toBe(0)
  expect(damage[2]).toBeCloseTo(2.55)
  expect(damage[3]).toBe(0)
  expect(g.shots).toHaveLength(0)
})

it('zündet Splitter auch am Ende der Flugbahn und verstärkt die Explosion mit Schub', () => {
  const g = range(4, [260])
  g.run.mods.push(10)
  tick(g, { ...idle, fire: true })
  wait(g, 62)
  expect(g.enemies[0].max - g.enemies[0].hp).toBeCloseTo(2.55 * 1.25)
  expect(g.shots).toHaveLength(0)
})

it.each([3, 4])(
  'beschleunigt Waffe %i mit Turbine und Boost und lässt den Doppelstern einen Puls abfeuern',
  (gun) => {
    const plain = range(gun, [])
    const boosted = range(gun, [])
    boosted.run.mods.push(0, 4)
    boosted.fury = 1
    for (const g of [plain, boosted]) tick(g, { ...idle, fire: true })
    expect(boosted.player.cool).toBeCloseTo(plain.player.cool / 1.35 / 1.6)
    expect(boosted.shots).toHaveLength(2)
    expect(boosted.shots[0].gun).toBe(gun)
    expect(boosted.shots[1].gun).toBeUndefined()
    expect(boosted.shots[1].echo).toBe(true)
  },
)
