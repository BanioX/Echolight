import { pilotRoute, pilotArena } from './tidePilot'
import { expect, it } from 'vitest'
import { tideTerrain } from '../src/tideTerrain'
import { begin, type World } from '../src/game'
import { advance, createRun, offers } from '../src/progression'

it('Flutkammer hat durchgängigen Boden und Platz für den Boss', () => {
  const map = tideTerrain(11, 1)
  expect(map.width).toBe(480)
  expect(map.platforms[0]).toEqual({ x: 0, y: 222, w: 480, h: 48 })
  expect(map.enemies).toEqual([])
  expect(map.spikes).toEqual([])
  expect(map).toEqual(tideTerrain(11, 2))
})

for (const stage of [9, 10]) {
  it('prüft Landungen, Patrouillen und Beute in Abschnitt ' + (stage + 1), () => {
    expect(tideTerrain(stage, 1)).toEqual(tideTerrain(stage, 1))
    const layouts = new Set<string>()
    for (const seed of [0, 1, 2, 29, 57, 2999, 0xffffffff]) {
      const map = tideTerrain(stage, seed)
      const { platforms, pickups, enemies, spikes, width } = map
      layouts.add(JSON.stringify(platforms))
      const end = platforms[platforms.length - 1]
      expect(end.x + end.w).toBe(width)
      expect(platforms[0].x).toBe(0)
      expect(platforms[0].w).toBeGreaterThan(100)
      const elite = enemies.filter((e) => e.elite)
      expect(elite).toHaveLength(1)
      expect(elite[0].x).toBeGreaterThan(end.x)
      expect(enemies.some((e) => e.kind === 'skater')).toBe(true)
      expect(enemies.some((e) => e.kind === 'prism')).toBe(true)
      for (const p of platforms) {
        expect(p.x >= 0 && p.w > 0 && p.x + p.w <= width).toBe(true)
        expect(p.y >= 80 && p.h >= 16 && p.y + p.h <= 270).toBe(true)
      }
      for (const s of spikes) {
        expect(platforms.some((p) => p.y === s.y && p.x + 40 <= s.x && p.x + p.w >= s.x + s.w + 40)).toBe(true)
      }
      for (const { x, y } of [...pickups, ...enemies]) {
        expect(x > 0 && x < width && y > 38 && y < 270).toBe(true)
        expect(platforms.some((p) => p.x < x && x < p.x + p.w && p.y <= y && y < p.y + p.h)).toBe(false)
        expect(spikes.some((s) => s.x <= x && x <= s.x + s.w && s.y - 10 <= y && y <= s.y)).toBe(false)
      }
      for (const e of enemies) {
        if (!['skater', 'crab', 'pod', 'sentry'].includes(e.kind)) continue
        const feet = e.y + (e.kind === 'skater' ? 10 : e.kind === 'crab' ? 9 : 11)
        const reach = e.kind === 'skater' ? 24 : e.kind === 'crab' ? 17 : 0
        expect(
          platforms.some(
            (p) => p.y === feet && p.y + p.h === 270 && p.x <= e.x - reach && p.x + p.w >= e.x + reach,
          ),
        ).toBe(true)
        expect(spikes.some((s) => s.y === feet && e.x + reach >= s.x && e.x - reach <= s.x + s.w)).toBe(false)
      }
      for (const type of ['gem', 'battery', 'heart', 'shell']) {
        const rewards = pickups.filter((p) => p.kind === type)
        expect(rewards.length).toBeGreaterThan(0)
        for (const { x, y } of rewards)
          expect(platforms.some((p) => p.x <= x && x <= p.x + p.w && p.y > y && p.y - y <= 20)).toBe(true)
      }
    }
    expect(layouts.size).toBeGreaterThan(1)
  })
}

function cross(g: World) {
  const { climbed, hits } = pilotRoute(g)
  expect(g.end, JSON.stringify([g.run.stage, g.run.seed, g.player.x, g.player.y, g.run.hp])).toBe('clear')
  expect(climbed).toBe(true)
  expect(g.map.pickups.some((o) => o.kind === 'battery')).toBe(false)
  return hits
}

it('überquert beide Strecken ohne Dash oder Schaden durch Dornen', () => {
  for (const stage of [9, 10]) {
    for (const seed of [1, 73, 294, 0xffffffff]) {
      const run = createRun(seed)
      run.stage = stage
      const g = begin(run)
      g.enemies = []
      expect(cross(g)).toBe(0)
    }
  }
})

it('besiegt beide Wächter mit echten Eingaben in einem Lauf', () => {
  const run = createRun(1)
  run.stage = 9
  cross(begin(run))
  advance(run, offers(run)[0])
  expect(run.stage).toBe(10)
  cross(begin(run))
})

it('schafft die gesamte Springflut samt SIRENE innerhalb des Zeitlimits mit regulären Eingaben', () => {
  const r = createRun(1)
  r.stage = 9
  r.weapon = 3
  r.trial = 'race'
  for (let i = 0; i < 2; i++) {
    cross(begin(r))
    advance(r, offers(r)[0])
  }
  const g = begin(r)
  pilotArena(g)
  expect(g.end).toBe('clear')
  expect(r.elapsed).toBeLessThan(120)
})
