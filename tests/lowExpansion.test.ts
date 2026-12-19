import { describe, expect, it } from 'vitest'
import { begin, changeWeapon, dt, tick, type Enemy, type Input, type World } from '../src/game'
import { allowedLowWeapons, doorAt, exploreLow, isLow, lowAbilities, lowDoorOpen, lowRoom, retryLow, startLow, travelLow } from '../src/low'
import { lowChart, lowRoomCount } from '../src/lowChart'
import { lowEnemyProfile, lowSalvo } from '../src/lowEnemies'
import { ringRelay, ventActive } from '../src/lowMechanics'
import { doors, lowTerrain, objective, roomName, story } from '../src/lowWorld'
import { read, write } from '../src/store'

const deepRooms = [20, 21, 22, 23]
const allLowRooms = [12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23]
const idle: Input = { axis: 0, jump: false, held: false, dash: false, fire: false, drop: false }

function step(g: World, input: Partial<Input> = {}) {
  tick(g, { ...idle, ...input })
  g.events.length = 0
}

function supported(t: ReturnType<typeof lowTerrain>, x: number, y: number) {
  return t.platforms.some((p) => p.y === y && p.x <= x && x <= p.x + p.w)
}

function setup(stage: number, visited: number[], extra: Partial<NonNullable<World['run']['low']>> = {}, hard = false) {
  const { run } = startLow(7)
  run.stage = stage
  run.hard = hard
  run.visited = [...visited]
  run.low = { ...run.low!, air: true, ...extra }
  return begin(run)
}

function place(g: World, x: number, y: number) {
  const ground = g.map.platforms.findIndex((p) => p.y === y && p.x <= x && p.x + p.w >= x)
  expect(ground, `${g.run.stage} @ ${x},${y}`).not.toBe(-1)
  Object.assign(g.player, { x, y, ground, vx: 0, vy: 0 })
}

function waitForCharge(g: World, e: Enemy) {
  for (let i = 0; i < 420 && e.charge === 0; i++) tick(g, idle)
  expect(e.charge).toBeGreaterThan(0)
  return lowSalvo(e, g.run.hard)!
}

function waitForLaunch(g: World, e: Enemy) {
  for (let i = 0; i < 165 && e.charge > 0; i++) tick(g, idle)
  expect(e.charge).toBe(0)
  return g.shots
}

function expectLaunch(g: World, rays: NonNullable<ReturnType<typeof lowSalvo>>) {
  expect(g.shots).toHaveLength(rays.length)
  for (const [i, s] of g.shots.entries()) {
    const r = rays[i]
    expect(s.hostile).toBe(true)
    expect(s.vx).toBeCloseTo(Math.cos(r.angle) * r.speed)
    expect(s.vy).toBeCloseTo(Math.sin(r.angle) * r.speed)
    expect(s.x - dt * s.vx).toBeCloseTo(r.x)
    expect(s.y - dt * s.vy).toBeCloseTo(r.y)
  }
}

describe('Low Signal deep wing expansion', () => {
  it('defines deterministic deep wing rooms, valid doors, and bilingual texts', () => {
    expect(lowRoomCount).toBe(28)
    for (const id of allLowRooms) {
      const t = lowTerrain(id, 17)
      expect(t).toEqual(lowTerrain(id, 17))
      expect(t.platforms.every((p) => p.x >= 0 && p.w > 0 && p.x + p.w <= t.width && p.y > 0 && p.y + p.h <= 270)).toBe(true)
      expect(t.pickups.some((p) => p.kind === 'coin')).toBe(false)
      for (const s of t.spikes) expect(supported(t, s.x, s.y) && supported(t, s.x + s.w, s.y)).toBe(true)
      const list = doors(id)
      expect(new Set(list.map((d) => `${d.x}:${d.y}`)).size).toBe(list.length)
      for (const d of list) {
        expect(supported(t, d.x, d.y), `door ${id}->${d.to}`).toBe(true)
        if (d.arrival) expect(supported(lowTerrain(d.to, 17), d.arrival.x, d.arrival.y), `arrival ${id}->${d.to}`).toBe(true)
      }
      expect(roomName(id, false).length).toBeGreaterThan(0)
      expect(roomName(id, true).length).toBeGreaterThan(0)
      expect(story(id, false).length).toBeLessThanOrEqual(95)
      expect(story(id, true).length).toBeLessThanOrEqual(95)
      expect(objective(id, allLowRooms, false).length).toBeGreaterThan(0)
      expect(objective(id, allLowRooms, true).length).toBeGreaterThan(0)
    }
    expect(deepRooms.every((id) => isLow(setup(id, [12, 13, 14, 15, 16, id]).run))).toBe(true)
    const html = lowChart(setup(20, [12, 13, 14, 15, 16, 20]).run, false)
    expect(html).toContain('data-room="20"')
    expect(html).toContain('data-room="21"')
    expect(html).toContain('data-room="22"')
    expect(html).toContain('data-room="23"')
    expect(html).toContain('data-edge="14-22"')
  })

  it('activates relays by Pulse, Whip, Dash, or Arc, gates doors, and persists across reload', () => {
    const g = setup(20, [12, 13, 14, 15, 16, 20])
    g.enemies = []
    const exitDoor = doors(20).find((d) => d.to === 21)!
    expect(lowDoorOpen(g, exitDoor)).toBe(false)

    // Hit relay 0 with a Pulse shot
    const r0 = g.map.relays![0]
    place(g, r0.x - 40, 222)
    g.player.y = r0.y + 12
    g.player.ground = -1
    g.player.air = 0
    g.player.ready = 0.5
    tick(g, { ...idle, fire: true })
    for (let i = 0; i < 40 && !lowRoom(g.run).relays?.includes(0); i++) tick(g, idle)
    expect(lowRoom(g.run).relays).toEqual([0])
    expect(g.player.air).toBe(1)
    expect(g.player.ready).toBeLessThanOrEqual(0)
    expect(lowDoorOpen(g, exitDoor)).toBe(false)

    // Hit relay 1 with Whip
    g.run.weapon = 8
    const r1 = g.map.relays![1]
    place(g, r1.x - 40, 154)
    g.player.cool = 0
    g.player.face = 1
    tick(g, { ...idle, fire: true })
    expect(lowRoom(g.run).relays).toEqual([0, 1])
    expect(lowDoorOpen(g, exitDoor)).toBe(true)

    // Reload preserves lit relays and unlocked door
    const reloaded: World = JSON.parse(JSON.stringify(g))
    expect(lowDoorOpen(reloaded, exitDoor)).toBe(true)
    expect(ringRelay(reloaded, 0)).toBe(false)
    expect(lowRoom(reloaded.run).relays).toEqual([0, 1])

    // Dash also activates a relay
    const dashRoom = setup(22, [12, 13, 14, 15, 16, 20, 21, 22])
    const rd = dashRoom.map.relays![0]
    place(dashRoom, rd.x - 24, 152)
    dashRoom.player.face = 1
    step(dashRoom, { dash: true, axis: 1 })
    for (let i = 0; i < 10; i++) step(dashRoom, { axis: 1 })
    expect(lowRoom(dashRoom.run).relays).toEqual([0])
  })

  it('lifts the player in active updraft vents and stays deterministic', () => {
    const g = setup(21, [12, 13, 14, 15, 16, 20, 21])
    g.enemies = []
    const v = g.map.vents![0]
    expect(ventActive(v, 0.2)).toBe(true)
    expect(ventActive(v, v.active + 0.1)).toBe(false)
    place(g, v.x + 22, 222)
    const startY = g.player.y
    for (let i = 0; i < 45; i++) step(g)
    expect(g.player.y).toBeLessThan(startY - 35)
    expect(g.player.ground).toBe(-1)
  })

  it('unlocks Arc in Turbine Vault, pierces foes and rings distant relays', () => {
    const g = setup(20, [12, 13, 14, 15, 16, 20])
    lowRoom(g.run).relays = [0, 1]
    const toTurbine = doors(20).find((d) => d.to === 21)!
    place(g, toTurbine.x, toTurbine.y)
    g.passage = 'low'
    const entered = travelLow(g)
    expect(entered.run.stage).toBe(21)
    expect(lowAbilities(entered.run).arc).toBe(true)
    expect(entered.run.weapon).toBe(9)
    expect(allowedLowWeapons(entered.run)).toEqual([0, 5, 7, 8, 9])

    entered.enemies = [
      { ...begin(entered.run).enemies[0], id: 10, boss: false, elite: false, x: 100, y: 210, ox: 100, oy: 210, hp: 10, max: 10, cool: 10 },
      { ...begin(entered.run).enemies[0], id: 11, boss: false, elite: false, x: 140, y: 210, ox: 140, oy: 210, hp: 10, max: 10, cool: 10 },
    ]
    entered.map.relays = [{ x: 120, y: 210 }]
    entered.player.x = 60
    entered.player.y = 222
    entered.player.face = 1
    entered.player.cool = 0
    step(entered, { fire: true })
    expect(entered.shots.some((s) => s.gun === 9 && Array.isArray(s.struck))).toBe(true)
    for (let i = 0; i < 40; i++) step(entered)
    expect(entered.enemies[0].hp).toBeLessThan(10)
    expect(entered.enemies[1].hp).toBeLessThan(10)
    expect(lowRoom(entered.run).relays).toEqual([0])

    // Weapon cycle includes Arc and returns to Pulse cleanly
    entered.run.weapon = 9
    changeWeapon(entered)
    expect(entered.run.weapon).toBe(0)
  })

  it('collects the vital Resonance Heart once for +1 max HP, full heal and shield', () => {
    const g = setup(22, [12, 13, 14, 15, 16, 20, 21, 22])
    g.run.hp = 2
    const maxBefore = g.run.max
    const vital = g.map.pickups.find((p) => p.kind === 'vital')!
    place(g, vital.x, 148)
    step(g)
    expect(g.run.max).toBe(maxBefore + 1)
    expect(g.run.hp).toBe(g.run.max)
    expect(g.shield).toBe(true)
    expect(g.map.pickups.some((p) => p.kind === 'vital')).toBe(false)

    // Re-entering room 22 does not respawn vital pickup
    const reentered = begin(JSON.parse(JSON.stringify(g.run)))
    expect(reentered.map.pickups.some((p) => p.kind === 'vital')).toBe(false)
    expect(reentered.run.max).toBe(maxBefore + 1)
  })

  it.each([
    ['buoy', false, 4],
    ['buoy', true, 8],
    ['angler', false, 3],
    ['angler', true, 4],
  ] as const)('matches warning rays and real shots for %s (Storm %s)', (kind, hard, count) => {
    const g = setup(21, [12, 13, 14, 15, 16, 20, 21], {}, hard)
    const foe = g.enemies.find((e) => e.kind === kind)!
    g.enemies = [foe]
    g.player.x = foe.x - 100
    g.cam = Math.max(0, g.player.x - 171)
    const rays = waitForCharge(g, foe)
    expect(rays).toHaveLength(count)
    g.player.x -= 40
    waitForLaunch(g, foe)
    expectLaunch(g, rays)
  })

  it.each([false, true])('telegraphs all 4 Herald boss phases identically to shots (Storm %s)', (hard) => {
    const g = setup(23, [12, 13, 14, 15, 16, 20, 21, 22, 23], {}, hard)
    const boss = g.enemies.find((e) => e.boss)!
    expect(boss.kind).toBe('herald')
    expect(boss.hp).toBe(lowEnemyProfile('herald')!.health * (hard ? 1.35 : 1))
    g.player.x = 120
    g.player.inv = 30
    const patterns: number[][] = []
    for (let phase = 0; phase < 4; phase++) {
      const rays = waitForCharge(g, boss)
      expect(boss.phase).toBe(phase)
      patterns.push(rays.map((r) => r.x))
      waitForLaunch(g, boss)
      expectLaunch(g, rays)
      g.shots = []
    }
    expect(boss.phase).toBe(0)
    expect(new Set(patterns.map((p) => JSON.stringify(p))).size).toBe(4)
  })

  it('clears shots with arena bells, resets them on retry, rewards Herald victory once and opens Pump Room shortcut', () => {
    // Shortcut from room 22 back to room 14
    const lift = setup(22, [12, 13, 14, 15, 16, 20, 21, 22])
    const back = doors(22).find((d) => d.to === 14)!
    place(lift, back.x, back.y)
    lift.passage = 'low'
    const pump = travelLow(lift)
    expect(pump.run.stage).toBe(14)
    expect(pump.player.x).toBe(760)
    const shortcut = doors(14).find((d) => d.to === 22)!
    expect(lowDoorOpen(pump, shortcut)).toBe(true)

    // Arena bell clears hostile shots in room 23 and resets on death/retry
    const arena = setup(23, [12, 13, 14, 15, 16, 20, 21, 22, 23])
    const bell = arena.map.relays![0]
    arena.shots.push({ x: bell.x + 25, y: bell.y, vx: 0, vy: 0, life: 3, power: 1, hostile: true, echo: false })
    expect(ringRelay(arena, 0)).toBe(true)
    expect(arena.shots).toHaveLength(0)
    arena.end = 'dead'
    const retried = retryLow(arena)
    expect(lowRoom(retried.run).relays).toEqual([])

    // Defeating Herald rewards +1 max HP, shield, score, and returns to Sunken Lift via exploreLow
    const beforeMax = retried.run.max
    const beforeScore = retried.run.score
    const boss = retried.enemies.find((e) => e.boss)!
    Object.assign(boss, { x: retried.player.x + 50, y: retried.player.y - 12, ox: retried.player.x + 130, oy: retried.player.y - 12, hp: 1 })
    tick(retried, { ...idle, fire: true })
    for (let i = 0; i < 40 && !retried.end; i++) step(retried)
    expect(retried.end).toBe('clear')
    expect(retried.run.low?.echoClear).toBe(true)
    expect(retried.run.max).toBe(beforeMax + 1)
    expect(retried.run.hp).toBe(retried.run.max)
    expect(retried.shield).toBe(true)
    expect(retried.run.score).toBe(beforeScore + 1600 + 2400 + 500)
    const backToLift = exploreLow(retried)
    expect(backToLift.run.stage).toBe(22)
    expect(lowDoorOpen(backToLift, doors(22).find((d) => d.to === 23)!)).toBe(false)
  })

  it('validates deep wing saves and preserves 12-bit tutorial flags', () => {
    const store = new Map<string, string>()
    const originalStorage = globalThis.localStorage
    const originalMatch = globalThis.matchMedia
    Object.defineProperty(globalThis, 'matchMedia', { value: () => ({ matches: false }), configurable: true })
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
      },
      configurable: true,
    })
    try {
      const save = read()
      const arena = setup(23, [12, 13, 14, 15, 16, 20, 21, 22, 23], { echoClear: true })
      arena.run.weapon = 9
      arena.end = 'clear'
      lowRoom(arena.run).relays = [0, 1]
      lowRoom(arena.run).plugs = [0]
      lowRoom(arena.run).coils = [0]
      save.lowActive = arena
      save.lowTutorials = (1 << 11) | 1
      expect(write(save)).toBe(true)
      const loaded = read()
      expect(loaded.lowActive).toEqual(arena)
      expect(loaded.lowTutorials).toBe(2049)
    } finally {
      Object.defineProperty(globalThis, 'localStorage', { value: originalStorage, configurable: true })
      Object.defineProperty(globalThis, 'matchMedia', { value: originalMatch, configurable: true })
    }
  })

  it('pulls plugs, zips to hooks, rings bells and yanks foes with the Magnetic Lasso', () => {
    // Pull-plug yields reward once and persists across reload
    const g = setup(13, [12, 13])
    g.enemies = []
    g.map.pickups = []
    g.run.weapon = 7
    const plug = g.map.plugs![0]
    place(g, plug.x - 50, plug.y)
    step(g, { fire: true })
    expect(lowRoom(g.run).plugs).toEqual([0])
    expect(g.fury).toBeGreaterThanOrEqual(4.9)
    const scoreAfterPlug = g.run.score
    expect(scoreAfterPlug).toBe(100)
    const reloaded: World = JSON.parse(JSON.stringify(g))
    reloaded.player.cool = 0
    step(reloaded, { fire: true })
    expect(reloaded.run.score).toBe(scoreAfterPlug)

    // Grapple hook zips LUX upward and refreshes air jump and dash
    const hookRoom = setup(20, [12, 13, 14, 15, 16, 20])
    hookRoom.enemies = []
    hookRoom.map.pickups = []
    hookRoom.map.plugs = []
    hookRoom.map.relays = []
    hookRoom.run.weapon = 7
    const hook = hookRoom.map.hooks![0]
    place(hookRoom, 700, 222)
    hookRoom.player.air = 0
    hookRoom.player.ready = 0.6
    step(hookRoom, { fire: true })
    expect(hookRoom.player.ground).toBe(-1)
    expect(hookRoom.player.vy).toBeLessThan(-200)
    expect(hookRoom.player.air).toBe(1)
    expect(hookRoom.player.ready).toBeLessThanOrEqual(0)

    // Lasso rings an unlit signal bell
    const bellRoom = setup(20, [12, 13, 14, 15, 16, 20])
    bellRoom.enemies = []
    bellRoom.map.pickups = []
    bellRoom.map.plugs = []
    bellRoom.map.hooks = []
    bellRoom.run.weapon = 7
    const relay = bellRoom.map.relays![0]
    place(bellRoom, relay.x - 80, 222)
    step(bellRoom, { fire: true })
    expect(lowRoom(bellRoom.run).relays).toEqual([0])

    // Lasso yanks a normal enemy toward LUX and interrupts charge
    const yankRoom = setup(14, [12, 13, 14])
    yankRoom.map.pickups = []
    yankRoom.map.plugs = []
    yankRoom.map.hooks = []
    yankRoom.run.weapon = 7
    const foe = yankRoom.enemies.find((e) => e.kind === 'eel')!
    yankRoom.enemies = [foe]
    Object.assign(foe, { x: yankRoom.player.x + 100, y: yankRoom.player.y - 12, ox: yankRoom.player.x + 100, oy: yankRoom.player.y - 12, charge: 0.7 })
    step(yankRoom, { fire: true })
    expect(foe.vx).toBeLessThan(-100)
    expect(foe.charge).toBe(0)
    expect(foe.stun).toBeGreaterThan(0)
  })

  it('discharges storm coils, chains whip sparks between foes and grants midair hang-time', () => {
    const g = setup(14, [12, 13, 14])
    g.run.weapon = 8
    const coil = g.map.coils![0]
    const target = { ...g.enemies[0], id: 20, x: coil.x + 40, y: coil.y - 16, ox: coil.x + 40, oy: coil.y - 16, hp: 12, max: 12, boss: false, elite: false, cool: 5 }
    const chained = { ...target, id: 21, x: coil.x + 95, y: coil.y - 16, ox: coil.x + 95, oy: coil.y - 16, hp: 12, max: 12 }
    g.enemies = [target, chained]
    g.shots = [{ x: coil.x + 50, y: coil.y - 16, vx: 0, vy: 0, life: 2, hostile: true, echo: false, power: 1 }]
    place(g, coil.x - 42, coil.y)
    g.player.y = coil.y - 18
    g.player.ground = -1
    g.player.vy = 40
    g.player.face = 1
    tick(g, { ...idle, fire: true })
    expect(lowRoom(g.run).coils).toEqual([0])
    expect(g.shots).toHaveLength(0)
    expect(g.fury).toBeGreaterThanOrEqual(3.4)
    expect(target.hp).toBeLessThan(target.max - 5)
    expect(chained.hp).toBeLessThan(chained.max)
    expect(g.player.vy).toBeLessThanOrEqual(-135)

    // Boss room coil resets on retry
    const arena = setup(23, [12, 13, 14, 15, 16, 20, 21, 22, 23])
    lowRoom(arena.run).coils = [0]
    arena.end = 'dead'
    const retried = retryLow(arena)
    expect(lowRoom(retried.run).coils).toEqual([])
  })
})
