import { beforeEach, describe, expect, it, vi } from 'vitest'
import { begin, changeWeapon, tick, type Input, type World } from '../src/game'
import { allowedLowWeapons, doorAt, exploreLow, isLow, lowAbilities, lowDoorOpen, retryLow, startLow, travelLow } from '../src/low'
import { lowEnemyPosition, lowEnemyProfile, lowSalvo } from '../src/lowEnemies'
import { lowRoomCount } from '../src/lowChart'
import { doors, lowTerrain, objective, roomName, story } from '../src/lowWorld'
import {
  barrierBroken,
  breakBarrier,
  collectTape,
  echoTapes,
  lowBossCount,
  moverOffset,
  moverRect,
  padHit,
  tapeCollected,
  totalTapes,
} from '../src/lowToys'
import { read, write } from '../src/store'
import { coilCharged, relayLit } from '../src/lowMechanics'

const idle: Input = { axis: 0, jump: false, held: false, dash: false, fire: false, drop: false }
const step = (g: World, input: Partial<Input> = {}) => tick(g, { ...idle, ...input })

function makeStorage() {
  const map = new Map<string, string>()
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    clear: () => map.clear(),
  }
}

function setup(stage: number, visited: number[], hard = false) {
  const g = startLow(7)
  g.run.stage = stage
  g.run.visited = [...new Set([12, ...visited, stage])]
  g.run.hard = hard
  g.run.low!.air = true
  const w = begin(g.run)
  return w
}

describe('Echolight 3.2 · The Deep Harbor (28 rooms)', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', makeStorage())
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
  })

  it('registers all 28 connected rooms with valid platforms, doors, and DE/EN copy', () => {
    expect(lowRoomCount).toBe(28)
    expect(totalTapes).toBe(8)
    expect(echoTapes.length).toBe(8)

    const seenTapes = new Set<number>()
    for (let stage = 12; stage <= 39; stage++) {
      const a = lowTerrain(stage, 123)
      const b = lowTerrain(stage, 123)
      expect(a).toEqual(b)
      expect(a.platforms.length).toBeGreaterThan(0)
      expect(roomName(stage, false).length).toBeGreaterThan(0)
      expect(roomName(stage, true).length).toBeGreaterThan(0)
      expect(story(stage, false).length).toBeGreaterThan(0)
      expect(story(stage, true).length).toBeGreaterThan(0)
      expect(objective(stage, [12, stage], false).length).toBeGreaterThan(0)
      expect(objective(stage, [12, stage], true).length).toBeGreaterThan(0)

      for (const p of a.platforms) {
        expect(p.x).toBeGreaterThanOrEqual(0)
        expect(p.x + p.w).toBeLessThanOrEqual(a.width)
      }
      for (const d of doors(stage)) {
        expect(d.to).toBeGreaterThanOrEqual(12)
        expect(d.to).toBeLessThanOrEqual(39)
        const onFloor = a.platforms.some((p) => d.x >= p.x - 8 && d.x <= p.x + p.w + 8 && Math.abs(d.y - p.y) <= 2)
        expect(onFloor, `Door in room ${stage} to ${d.to} at (${d.x},${d.y})`).toBe(true)
      }
      for (const tape of a.tapes ?? []) seenTapes.add(tape.id)
    }

    // Physical tapes 0, 1, 3, 4, 5, 6, 7 exist in rooms; Tape 2 comes from Dredger boss in room 27.
    expect([...seenTapes].sort((x, y) => x - y)).toEqual([0, 1, 3, 4, 5, 6, 7])
  })

  it('supports moving platforms, spring pads, breakable barriers, and one-time Echo-Tapes', () => {
    const g = setup(24, [12, 13, 14, 15, 20, 24])
    const mover = g.map.movers![0]
    const r0 = moverRect(mover, 0)
    const r1 = moverRect(mover, mover.period / 4)
    expect(r1.x).toBeCloseTo(r0.x + mover.dx, 1)

    // Ride the moving ferry horizontally.
    g.player.x = r0.x + 30
    g.player.y = r0.y
    g.player.ground = g.map.platforms.length
    const startX = g.player.x
    const off0 = moverOffset(mover, 0).dx
    step(g)
    expect(g.player.x - startX).toBeCloseTo(moverOffset(mover, g.time).dx - off0, 3)

    // Spring pad bounce refreshes air jump and dash.
    const pad = g.map.pads![0]
    expect(padHit(pad, pad.x, pad.y + 1, pad.y - 3)).toBe(true)
    g.player.x = pad.x
    g.player.y = pad.y - 2
    g.player.vy = 40
    g.player.ground = -1
    g.player.air = 0
    g.player.ready = 0.8
    step(g)
    expect(g.player.vy).toBeLessThan(-300)
    expect(g.player.air).toBe(1)
    expect(g.player.ready).toBe(0)

    // Echo-Tape collection is one-time and grants +400 score and +1 HP.
    const tape = g.map.tapes![0]
    g.run.hp = 2
    const score = g.run.score
    expect(collectTape(g, tape.id)).toBe(true)
    expect(collectTape(g, tape.id)).toBe(false)
    expect(tapeCollected(g.run, tape.id)).toBe(true)
    expect(g.run.score).toBe(score + 400)
    expect(g.run.hp).toBe(3)

    // Solid barrier blocks normal walking, breaks on Dash.
    const drydock = setup(25, [12, 13, 14, 15, 20, 24, 25])
    const b = drydock.map.barriers![0]
    drydock.player.x = b.x - 6
    drydock.player.y = 222
    drydock.player.ground = 0
    step(drydock, { axis: 1 })
    expect(drydock.player.x).toBeLessThanOrEqual(b.x - 4.9)
    expect(barrierBroken(drydock, 0)).toBe(false)

    drydock.player.x = b.x - 8
    drydock.player.y = 222
    step(drydock, { dash: true, axis: 1 })
    for (let i = 0; i < 6; i++) step(drydock, { axis: 1 })
    expect(barrierBroken(drydock, 0)).toBe(true)
    expect(breakBarrier(drydock, 0)).toBe(false)
  })

  it('unlocks Volt Lance (10) at Rivet Armory (26) and Tide Nova (11) at Glacial Relay (32)', () => {
    const yard = setup(25, [12, 13, 14, 15, 20, 24, 25])
    const toArmory = doors(25).find((d) => d.to === 26)!
    yard.player.x = toArmory.x
    yard.player.y = toArmory.y
    yard.player.ground = yard.map.platforms.findIndex((p) => p.y === toArmory.y && toArmory.x >= p.x && toArmory.x <= p.x + p.w)
    yard.run.low!.rooms[25] = { defeated: [], collected: [], relays: [0, 1] }
    expect(doorAt(yard)?.to).toBe(26)
    expect(lowDoorOpen(yard, toArmory)).toBe(true)
    step(yard, { drop: true })
    const armory = travelLow(yard)
    expect(armory.run.stage).toBe(26)
    expect(armory.run.weapon).toBe(10)
    expect(lowAbilities(armory.run).volt).toBe(true)
    expect(allowedLowWeapons(armory.run)).toContain(10)
    expect(armory.events.some((e) => e.sound === 'upgrade' && e.dx === 10)).toBe(true)

    // Volt Lance breaks barriers and charges storm coils from afar.
    const cistern = setup(34, [12, 13, 14, 15, 20, 24, 25, 26, 32, 34])
    cistern.run.weapon = 10
    const b = cistern.map.barriers![0]
    cistern.player.x = b.x - 90
    cistern.player.y = 222
    cistern.player.face = 1
    cistern.player.ground = 0
    cistern.enemies = []
    step(cistern, { fire: true })
    for (let i = 0; i < 40; i++) step(cistern)
    expect(barrierBroken(cistern, 0)).toBe(true)

    const coil = cistern.map.coils![0]
    cistern.player.x = coil.x - 90
    cistern.player.y = coil.y
    cistern.player.face = 1
    cistern.player.cool = 0
    cistern.player.ground = cistern.map.platforms.findIndex((p) => p.y === coil.y && coil.x >= p.x && coil.x <= p.x + p.w)
    step(cistern, { fire: true })
    for (let i = 0; i < 40; i++) step(cistern)
    expect(coilCharged(cistern, 0)).toBe(true)

    // Tide Nova clears hostile shots, rings nearby bells, breaks barriers, and stuns/damages foes.
    const relay = setup(32, [12, 13, 14, 15, 20, 24, 25, 26, 32])
    relay.run.weapon = 11
    expect(lowAbilities(relay.run).nova).toBe(true)
    expect(allowedLowWeapons(relay.run)).toContain(11)
    const b32 = relay.map.barriers![0]
    relay.player.x = b32.x - 36
    relay.player.y = 222
    relay.player.ground = 0
    relay.map.relays = [{ x: relay.player.x + 30, y: 205 }]
    relay.shots.push({ x: relay.player.x + 40, y: 210, vx: -50, vy: 0, life: 2, power: 1, hostile: true, echo: false })
    relay.enemies = [{ ...relay.enemies[0], x: relay.player.x + 35, y: 210, ox: relay.player.x + 35, oy: 210, hp: 10, max: 10 }]
    step(relay, { fire: true })
    expect(barrierBroken(relay, 0)).toBe(true)
    expect(relayLit(relay, 0)).toBe(true)
    expect(relay.shots.some((s) => s.hostile)).toBe(false)
    expect(relay.enemies[0].hp).toBeLessThan(10)

    changeWeapon(relay)
    expect(allowedLowWeapons(relay.run)).toContain(relay.run.weapon)
  })

  it('matches telegraphs to fired salvos for all new enemies and bosses in normal and Storm modes', () => {
    const kinds = ['urchin', 'barnacle', 'jelly', 'beetle', 'owl', 'dredger', 'leviathan', 'monolith']
    for (const hard of [false, true]) {
      for (const kind of kinds) {
        const profile = lowEnemyProfile(kind)!
        expect(profile, kind).toBeDefined()
        const g = setup(39, [12, 39], hard)
        const boss = ['dredger', 'leviathan', 'monolith'].includes(kind)
        for (let phase = 0; phase < profile.phases; phase++) {
          const e = {
            ...g.enemies[0],
            kind,
            boss,
            elite: boss,
            phase,
            x: 300,
            y: 120,
            ox: 300,
            oy: 120,
            tx: 120,
            ty: 180,
            hp: profile.health,
            max: profile.health,
            cool: 0.004,
            charge: 0.99,
          }
          expect(lowEnemyPosition(e, g.map.width)).toEqual({ x: 300, y: 120 })
          const expected = lowSalvo(e, hard)!
          expect(expected.length).toBeGreaterThan(0)
          g.enemies = [e]
          g.shots = []
          step(g)
          expect(g.shots.length).toBe(expected.length)
          expected.forEach((ray, i) => {
            expect(g.shots[i].x).toBeCloseTo(ray.x + Math.cos(ray.angle) * ray.speed / 120, 3)
            expect(g.shots[i].y).toBeCloseTo(ray.y + Math.sin(ray.angle) * ray.speed / 120, 3)
            expect(Math.hypot(g.shots[i].vx, g.shots[i].vy)).toBeCloseTo(ray.speed, 3)
          })
        }
      }
    }
  })

  it('awards boss rewards, Tape 03 from Dredger, resets boss relays/coils on retry, and explores back', () => {
    const cases: Array<{ stage: number; back: number; flag: 'dredgerClear' | 'leviathanClear' | 'abyssClear' }> = [
      { stage: 27, back: 26, flag: 'dredgerClear' },
      { stage: 35, back: 34, flag: 'leviathanClear' },
      { stage: 39, back: 38, flag: 'abyssClear' },
    ]
    for (const c of cases) {
      const g = setup(c.stage, [12, 13, 14, 15, 20, 24, 25, 26, 32, 34, 38, c.stage])
      expect(isLow(g.run)).toBe(true)
      expect(g.boss).toBe(true)
      const prevMax = g.run.max
      g.run.weapon = 10
      const foe = g.enemies.find((e) => e.boss)!
      foe.hp = 0.5
      g.player.x = 160
      g.player.y = 130
      g.player.face = 1
      for (let i = 0; i < 100 && !g.end; i++) step(g, { fire: true })
      expect(g.end, `stage=${c.stage} p=${Math.round(g.player.x)},${Math.round(g.player.y)} foe=${Math.round(foe.x)},${Math.round(foe.y)} hp=${foe.hp} shots=${g.shots.length}`).toBe('clear')
      expect(g.run.low![c.flag]).toBe(true)
      expect(g.run.max).toBe(prevMax + 1)
      if (c.stage === 27) expect(tapeCollected(g.run, 2)).toBe(true)
      expect(lowBossCount(g.run)).toBe(1)

      const explored = exploreLow(g)
      expect(explored.run.stage).toBe(c.back)
    }

    // Retry resets bells/coils on room 39.
    const finale = setup(39, [12, 38, 39])
    finale.run.low!.rooms[39] = { defeated: [], collected: [], relays: [0, 1], coils: [0] }
    finale.end = 'dead'
    const retried = retryLow(finale)
    expect(retried.run.low?.rooms[39]?.relays).toEqual([])
    expect(retried.run.low?.rooms[39]?.coils).toEqual([])
  })

  it('persists rooms 24-39, barriers, tapes, boss clears, and 28-bit lowTutorials mask safely', () => {
    const g = setup(39, [12, 24, 26, 27, 32, 35, 38, 39])
    g.run.low!.tapes = [0, 1, 2, 3, 4, 5, 6, 7]
    g.run.low!.dredgerClear = true
    g.run.low!.leviathanClear = true
    g.run.low!.abyssClear = true
    g.run.low!.rooms[39] = { defeated: [0], collected: [], barriers: [0] }
    g.end = 'clear'

    const save = read()
    save.lowActive = g
    save.lowTutorials = (1 << 27) | 1
    expect(write(save)).toBe(true)

    const loaded = read()
    expect(loaded.lowActive?.run.stage).toBe(39)
    expect(loaded.lowActive?.run.low?.tapes).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
    expect(loaded.lowActive?.run.low?.abyssClear).toBe(true)
    expect(loaded.lowActive?.run.low?.rooms[39]?.barriers).toEqual([0])
    expect(loaded.lowTutorials).toBe((1 << 27) | 1)

    // Corrupted clear state without abyssClear must be rejected.
    const bad = structuredClone(loaded)
    bad.lowActive!.run.low!.abyssClear = false
    write(bad)
    expect(read().lowActive).toBeNull()
  })
})
