import { expect, it } from 'vitest'
import { begin, dt, tick, type Enemy, type World } from '../src/game'
import { startLow } from '../src/low'
import { lowEnemyProfile, lowSalvo } from '../src/lowEnemies'

const still = { axis: 0, held: false, jump: false, drop: false, fire: false, dash: false }
function room(stage: number, hard: boolean) {
  const run = startLow(1).run
  run.stage = stage
  run.hard = hard
  run.visited = [12, 13, 14, 15, 16, stage].filter((n, i, all) => all.indexOf(n) === i)
  return begin(run)
}

function waitForCharge(g: World, e: Enemy) {
  for (let i = 0; i < 420 && e.charge === 0; i++) tick(g, still)
  expect(e.charge).toBeGreaterThan(0)
  return lowSalvo(e, g.run.hard)!
}

function waitForLaunch(g: World, e: Enemy) {
  for (let i = 0; i < 165 && e.charge > 0; i++) tick(g, still)
  expect(e.charge).toBe(0)
  return g.shots
}

function expectLaunch(g: World, rays: NonNullable<ReturnType<typeof lowSalvo>>) {
  expect(g.shots).toHaveLength(rays.length)
  for (const [i, shot] of g.shots.entries()) {
    const ray = rays[i]
    expect(shot.hostile).toBe(true)
    expect(shot.vx).toBeCloseTo(Math.cos(ray.angle) * ray.speed)
    expect(shot.vy).toBeCloseTo(Math.sin(ray.angle) * ray.speed)
    expect(shot.x - dt * shot.vx).toBeCloseTo(ray.x)
    expect(shot.y - dt * shot.vy).toBeCloseTo(ray.y)
  }
}

it.each([
  ['eel', false, 2],
  ['eel', true, 3],
  ['chime', false, 2],
  ['chime', true, 4],
] as const)('fixiert Ursprung und Ziel bei %s (Sturm %s)', (kind, hard, count) => {
  const g = room(14, hard)
  const foe = g.enemies.find((e) => e.kind === kind)!
  g.enemies = [foe]
  g.player.x = foe.x - 98
  g.cam = Math.max(0, g.player.x - 171)
  const rays = waitForCharge(g, foe)
  const { x, y, tx, ty } = foe
  expect(rays).toHaveLength(count)
  g.player.x -= 58
  waitForLaunch(g, foe)
  expect({ x: foe.x, y: foe.y, tx: foe.tx, ty: foe.ty }).toEqual({ x, y, tx, ty })
  expectLaunch(g, rays)
})

it.each([false, true])('kündigt Klöppels vier Salven in fester Folge an (Sturm %s)', (hard) => {
  const g = room(19, hard)
  const foe = g.enemies.find((e) => e.boss)!
  expect(foe.kind).toBe('clapper')
  expect(foe.hp).toBe(lowEnemyProfile('clapper')!.health * (hard ? 1.35 : 1))
  g.player.x = 116
  g.player.inv = 30
  const signatures: number[][] = []
  for (let phase = 0; phase < 4; phase++) {
    const rays = waitForCharge(g, foe)
    expect(foe.phase).toBe(phase)
    signatures.push(rays.map((r) => r.x))
    waitForLaunch(g, foe)
    expectLaunch(g, rays)
    g.shots = []
  }
  expect(foe.phase).toBe(0)
  expect(new Set(signatures.map((s) => JSON.stringify(s))).size).toBe(4)
  expect(g.events.filter((e) => e.sound === 'siren')).toHaveLength(4)
})
