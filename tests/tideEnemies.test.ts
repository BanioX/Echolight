import { expect, it } from 'vitest'
import { begin, tick, dt } from '../src/game'
import { createRun } from '../src/progression'
import { tideSalvo } from '../src/tideEnemies'

const still = { axis: 0, held: true, jump: false, drop: false, fire: false, dash: false }
function tide(stage: number, hard = false) {
  const run = createRun(1, [0, 0, 0], hard)
  run.stage = stage
  return begin(run)
}

it.each(['skater', 'prism'])('hält beim Laden von %s die Schussbahnen fest', (kind) => {
  const g = tide(9)
  const e = g.enemies.find((e) => e.kind === kind && !e.elite)!
  g.enemies = [e]
  g.map.platforms = [{ x: 0, y: 210, w: g.map.width, h: 60 }]
  g.map.spikes = []
  g.player.x = e.x - 150
  g.player.y = 210
  g.cam = g.player.x - 160
  for (let i = 0; i < 120 && !e.charge; i++) tick(g, still)
  expect(e.charge).toBeGreaterThan(0)
  const rays = tideSalvo(e, false)!
  expect(rays).toHaveLength(2)
  if (kind === 'skater') {
    expect(e.y).toBe(e.oy)
    expect(Math.abs(e.x - e.ox)).toBeLessThanOrEqual(16)
    expect(rays[0].angle).toBe(Math.PI)
    expect(rays[0].speed).toBeGreaterThan(rays[1].speed)
  } else {
    for (const r of rays) expect(r.angle).toBeCloseTo(Math.atan2(e.ty - r.y, e.tx - r.x))
  }
  for (let i = 0; i < 90 && !g.shots.length; i++) tick(g, { ...still, axis: -1 })
  expect(g.player.x).toBeLessThan(e.tx - 50)
  expect(g.shots).toHaveLength(2)
  for (const [i, shot] of g.shots.entries()) {
    const r = rays[i]
    expect(shot.hostile).toBe(true)
    expect(shot.vx).toBeCloseTo(Math.cos(r.angle) * r.speed)
    expect(shot.vy).toBeCloseTo(Math.sin(r.angle) * r.speed)
    expect(shot.x - dt * shot.vx).toBeCloseTo(r.x)
    expect(shot.y - dt * shot.vy).toBeCloseTo(r.y)
  }
})

it.each([false, true])('kündigt den fünften Takt erst unter halber Energie an (Sturm %s)', (hard) => {
  const g = tide(11, hard)
  const boss = g.enemies.find((e) => e.boss)!
  expect(boss.kind).toBe('siren')
  expect(Number.isFinite(boss.hp)).toBe(true)
  g.player.inv = 30
  const beats: number[] = []
  for (let i = 0; i < 120 * 20 && beats.length < 9; i++) {
    tick(g, still)
    if (g.events.some((ev) => ev.sound === 'siren')) {
      beats.push(boss.phase)
      if (beats.length === 5) boss.hp = boss.max * 0.49
    }
    g.events.length = 0
  }
  expect(beats).toEqual([0, 1, 2, 3, 0, 1, 2, 3, 4])
  const rays = tideSalvo(boss, hard)!
  expect(rays.some((r) => r.angle > 0)).toBe(true)
  expect(rays.some((r) => r.angle < 0)).toBe(true)
})

it('besiegt SIRENE mit Puls und Rückwürfen ohne Module oder Werkstatt', () => {
  const g = tide(11)
  const p = g.player
  for (let i = 0; i < 120 * 50 && !g.end; i++) {
    const near = g.shots.some((s) => s.hostile && Math.hypot(s.x - p.x, s.y - p.y + 12) < 42)
    const dash = near && p.ready <= 0
    const jump = near && !dash && p.ground >= 0
    const axis = dash ? (p.x < 240 ? 1 : -1) : 0
    tick(g, { ...still, fire: true, dash, jump, axis })
  }
  expect(g.events.some((ev) => ev.sound === 'echo')).toBe(true)
  expect(g.end).toBe('clear')
  expect(g.shots).toHaveLength(0)
})
