import { expect, it } from 'vitest'
import { begin, tick, type Input, type Shot, type World } from '../src/game'
import { allowedLowWeapons, lowRoom, startLow } from '../src/low'

const idle: Input = { axis: 0, jump: false, held: false, dash: false, fire: false, drop: false }
const fire: Input = { ...idle, fire: true }

function room(stage: number, weapon: number) {
  const { run } = startLow(1)
  run.stage = stage
  run.visited.push(13, 14)
  run.weapon = weapon
  return begin(run)
}

function settle(g: World, ticks = 100) {
  for (let i = 0; i < ticks; i++) tick(g, idle)
}

it('filters weapon IDs by room visits while preserving their cycle order', () => {
  const { run } = startLow(1)
  expect(allowedLowWeapons(run)).toEqual([0])
  run.visited.push(13)
  expect(allowedLowWeapons(run)).toEqual([0, 7])
  run.visited.push(14, 16, 17)
  expect(allowedLowWeapons(run)).toEqual([0, 5, 6, 7, 8])
})

it('pulls the nearest available pickup in range, preserves air and collects only once', () => {
  const g = room(14, 7)
  g.enemies = []
  const { x, y } = g.player
  const air = { x: x + 50, y: y - 12, kind: 'air', id: 0 } as const
  const heart = { x: x + 70, y: y - 12, kind: 'heart', id: 1 } as const
  const coin = { x: x + 136, y: y - 12, kind: 'coin', id: 2 } as const
  const distant = { x: x + 150, y: y - 12, kind: 'gem', id: 3 } as const
  g.map.pickups = [{ ...air }, { ...heart }, { ...coin }, { ...distant }]
  tick(g, fire)
  expect(g.tool?.kind).toBe('lasso')
  expect(g.map.pickups[2].x).toBeLessThan(coin.x)
  expect(g.map.pickups[2].x).toBeGreaterThan(x + 100)
  expect(g.shots).toEqual([])
  expect(lowRoom(g.run).collected).toEqual([])
  settle(g)
  expect(g.run.score).toBe(10)
  expect(lowRoom(g.run).collected).toEqual([2])
  expect(g.map.pickups).toEqual([air, heart, distant])
  expect(g.run.low?.air).toBe(false)
  expect(g.tool).toBeUndefined()
})

it('continues pulling a room pickup after reloading mid-pull', () => {
  const g = room(14, 7)
  g.enemies = []
  const { x, y } = g.player
  g.map.pickups = [{ x: x + 140, y: y - 12, id: 0, kind: 'gem' }]
  tick(g, fire)
  expect(g.pulledPickup).toBe(0)
  expect(lowRoom(g.run).collected).toEqual([])
  const loaded: World = JSON.parse(JSON.stringify(g))
  settle(loaded)
  expect(loaded.map.pickups).toEqual([])
  expect(lowRoom(loaded.run).collected).toEqual([0])
  expect(loaded.run.score).toBe(100)
})

it('whips several targets, stuns normal foes and clears only hostile shots in its sweep', () => {
  const g = room(19, 8)
  g.player.x = 210
  const { x, y } = g.player
  const boss = g.enemies.find((e) => e.boss)!
  const front = { ...boss, id: 10, boss: false, elite: false, x: x + 35, y: y - 22, cool: 0.001 }
  const rear = { ...front, id: 11, x: x - 30, cool: 2 }
  Object.assign(boss, { x: x + 83, y: y - 18 })
  g.enemies = [front, rear, boss]
  const shot = (dx: number, hostile: boolean, dy = 0): Shot => ({
    x: x + dx, y: y - 12 + dy, hostile, vx: 0, vy: 0, life: 2, echo: false, power: 1,
  })
  g.shots = [shot(19, true), shot(-22, true), shot(26, true, -45), shot(150, false)]
  tick(g, fire)
  expect(g.tool?.kind).toBe('whip')
  expect(front.hp).toBeLessThan(front.max)
  expect(front.stun).toBeGreaterThan(0)
  expect(rear.hp).toBe(rear.max)
  expect(boss.hp).toBeLessThan(boss.max)
  expect(boss.stun).toBeUndefined()
  expect(g.shots.map((s) => s.x)).toEqual([x - 22, x + 26, x + 150])
  const hp = front.hp
  tick(g, fire)
  expect(front.hp).toBe(hp)
})

it('awards the normal Low Signal finale score when the whip defeats the boss', () => {
  const g = room(19, 8)
  g.player.x = 210
  const boss = g.enemies.find((e) => e.boss)!
  Object.assign(boss, { x: g.player.x + 80, y: g.player.y - 12, hp: 1 })
  tick(g, fire)
  expect(g.end).toBe('clear')
  expect(g.run.low?.complete).toBe(true)
  expect(g.run.score).toBe(2100)
  settle(g)
  expect(g.run.score).toBe(2100)
})
