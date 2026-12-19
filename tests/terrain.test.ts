import { describe, expect, it } from 'vitest'
import { terrain, type Terrain } from '../src/terrain'

type Landing = { left: number; right: number; y: number }

// Split each platform into continuous stretches of safe footing. Crossing even
// a short row of spikes on a single platform now requires a jump in the graph.
function landings(t: Terrain): Landing[] {
  const result: Landing[] = []
  for (const p of t.platforms) {
    let left = p.x + 8
    const right = p.x + p.w - 8
    const spikes = t.spikes
      .filter((s) => s.y === p.y && s.x < p.x + p.w && s.x + s.w > p.x)
      .sort((a, b) => a.x - b.x)
    for (const s of spikes) {
      if (left <= s.x - 10) result.push({ left, right: s.x - 10, y: p.y })
      left = Math.max(left, s.x + s.w + 10)
    }
    if (left <= right) result.push({ left, right, y: p.y })
  }
  return result
}

function canJump(a: Landing, b: Landing) {
  // Double jump at the first apex. Leave 20% horizontal slack and 3px of
  // headroom for frame timing. The dash remains available for recovery.
  const g = 860
  const drop = (260 ** 2 + 240 ** 2) / (2 * g) + b.y - a.y
  if (drop < 3) return false
  const seconds = (260 + 240) / g + Math.sqrt((2 * drop) / g)
  const distance = Math.max(0, b.left - a.right, a.left - b.right)
  return distance <= 144 * 0.8 * seconds
}

function hasRoute(t: Terrain): boolean {
  const all = landings(t)
  const start = all.find((a) => a.y === t.platforms[0].y && a.left <= 38 && 38 <= a.right)
  if (!start) return false
  const queue = [start]
  const seen = new Set(queue)
  for (const a of queue) {
    for (const b of all) {
      const climb =
        b.y < a.y &&
        b.left > a.right &&
        b.left - a.right <= 94 &&
        t.platforms.some((p) => p.x + 8 === b.left && p.y === b.y && p.h + p.y === 270)
      if (!seen.has(b) && (canJump(a, b) || climb)) {
        seen.add(b)
        queue.push(b)
      }
    }
  }
  const gate = t.width - 42
  const exit = queue.some(
    (a) =>
      a.left <= gate &&
      gate <= a.right &&
      t.platforms.some((p) => p.y === a.y && p.x <= gate && p.x + p.w === t.width),
  )
  // A graph false positive at the exit should not hide an inaccessible reward.
  const gems = t.pickups.filter((item) => item.kind === 'gem')
  return (
    exit &&
    gems.every((gem) => queue.some((a) => a.left <= gem.x && gem.x <= a.right && a.y > gem.y && a.y - gem.y <= 24))
  )
}

function checkObjects(t: Terrain) {
  const supported = (x: number, y: number, w: number) =>
    t.platforms.some((p) => p.y === y && p.x <= x && x + w <= p.x + p.w)
  for (const p of t.platforms) {
    expect(p.x >= 0 && p.w > 0 && p.x + p.w <= t.width).toBe(true)
    expect(p.y > 0 && p.h > 0 && p.y + p.h <= 270).toBe(true)
    if (p.y + p.h < 270) expect(p.h >= 12 && p.h <= 22).toBe(true)
  }
  for (const s of t.spikes) {
    expect(s.w > 0 && supported(s.x, s.y, s.w)).toBe(true)
  }
  for (const { x, y } of [...t.pickups, ...t.enemies]) {
    expect(x > 0 && x < t.width && y > 0 && y < 270).toBe(true)
    expect(
      t.platforms.find((p) => x > p.x && x < p.x + p.w && y > p.y && y < p.y + p.h),
      `Objekt bei ${x}/${y} in Plattform`,
    ).toBeUndefined()
    expect(
      t.spikes.find((s) => x > s.x && x < s.x + s.w && y >= s.y - 9 && y <= s.y),
      `Objekt bei ${x}/${y} in Dornen`,
    ).toBeUndefined()
  }
  for (const e of t.enemies) {
    if (e.kind !== 'crab' && e.kind !== 'pod') continue
    const feet = e.y + (e.kind === 'pod' ? 11 : 9)
    expect(supported(e.x, feet, 0), `${e.kind} bei ${e.x}/${e.y} in der Luft`).toBe(true)
    expect(t.spikes.some((s) => s.y === feet && s.x <= e.x && e.x <= s.x + s.w)).toBe(false)
  }
  for (const sign of t.signs) {
    expect(sign.x >= 0 && sign.x <= t.width && sign.y >= 0 && sign.y <= 270).toBe(true)
    expect(sign.text.trim().length).toBeGreaterThan(0)
  }
}

describe('Plattformer', () => {
  it('erkennt unüberwindbare Lücken und Dornenfelder auf durchgehendem Boden', () => {
    const t: Terrain = {
      width: 480,
      enemies: [],
      signs: [],
      pickups: [],
      spikes: [],
      platforms: [{ x: 0, y: 220, w: 480, h: 50 }],
    }
    expect(hasRoute(t)).toBe(true)
    t.spikes.push({ x: 120, y: 220, w: 240 })
    expect(hasRoute(t)).toBe(false)
    t.spikes = []
    t.platforms[0].w = 120
    t.platforms.push({ x: 360, y: 220, w: 120, h: 50 })
    expect(hasRoute(t)).toBe(false)
  })

  for (let stage = 0; stage < 9; stage++) {
    const boss = stage % 3 === 2
    it(`Abschnitt ${stage + 1} hat gültige Objekte und reproduzierbare Geometrie`, () => {
      expect(terrain(stage, 73)).toEqual(terrain(stage, 73))
      const layouts = new Set<string>()
      for (const seed of [0, 1, 73, 342, 7858, 0xffffffff]) {
        const t = terrain(stage, seed)
        checkObjects(t)
        layouts.add(JSON.stringify(t.platforms))
        if (boss) {
          expect(t.width).toBe(480)
          expect(t.enemies).toHaveLength(0)
          expect(t.platforms.some((p) => p.x === 0 && p.w === t.width && p.y + p.h === 270)).toBe(true)
        } else {
          expect(t.width >= 1900 && t.width <= 2800).toBe(true)
          const elite = t.enemies.filter((e) => e.elite)
          expect(elite).toHaveLength(1)
          expect(elite[0].x).toBeGreaterThan((t.width * 2) / 3)
        }
      }
      if (!boss) expect(layouts.size).toBeGreaterThan(1)
    })

    it(`Abschnitt ${stage + 1} erlaubt Wege zu Tor und Edelsteinen mit Klettern ohne Dash oder Dornentreffer`, () => {
      for (let seed = 0; seed < 100; seed++) {
        const t = terrain(stage, seed)
        expect(hasRoute(t), 'Seed ' + seed).toBe(true)
      }
    })
  }
})
