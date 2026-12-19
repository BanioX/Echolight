import { begin, tick, dt } from '../src/game'
import { createRun, offers, advance } from '../src/progression'
import { expect, it } from 'vitest'

// A deterministic input-only run. Slow down in the air over the target ledge,
// use single jumps over spikes and turn projectiles around during boss fights.
it('spielt ohne Eingriff in den Zustand vom ersten Sprung bis zum Kern', () => {
  const seed = 1
  const r = createRun(seed)
  for (let i = 0; i < 9; i++) {
    let g = begin(r)
    const p = g.player
    let last = -5,
      goal = 0,
      twice = true

    let frames = 0
    for (; frames < 120 * 65 && !g.end; frames++) {
      let jump = false,
        axis = goal && p.ground < 0 && p.x >= goal ? 0 : 1,
        dash = false
      if (g.boss) {
        axis = 0

        const threat = g.shots.find((s) => s.hostile && Math.hypot(s.x - p.x, s.y - p.y + 12) < 42)
        if (threat && p.ready <= 0) {
          dash = true
          axis = p.x < 240 ? 1 : -1
        } else if (threat && p.ground >= 0) jump = true
      } else {
        const f = g.map.platforms[p.ground]
        if (f) {
          const edge = f.x + f.w - p.x
          if (
            (edge < 16 && p.x < g.map.width - 100) ||
            g.map.spikes.some((s) => s.x - p.x < 23 && s.x - p.x > 0 && Math.abs(s.y - p.y) < 6)
          ) {
            jump = true
            last = g.time
            twice = edge < 16
            goal = twice
              ? (g.map.platforms.filter((a) => a.x > f.x + f.w - 3).sort((a, b) => a.x - b.x)[0]?.x || 0) + 32
              : 0
          }
        } else if (twice && g.time - last > 0.305 && p.vy >= 0 && p.air > 0) jump = true
      }
      tick(g, { jump, held: true, axis, dash, fire: true, drop: false })
      g.events.length = 0
    }
    expect(g.end, 'Abschnitt ' + (i + 1)).toBe('clear')
    expect(r.hp).toBeGreaterThan(0)
    advance(r, offers(r)[0])
  }
})

const quiet = { axis: 0, held: false, jump: false, drop: false, fire: false, dash: false }
it('setzt nach einem Treffer den Dash zurück und erlaubt eine Kette', () => {
  const g = begin(createRun(10))
  const e = g.enemies[0]
  g.enemies = [
    { ...e, x: 72, ox: 72, y: 205 },
    { ...e, x: 158, ox: 158, y: 205 },
  ]
  for (let i = 0; i < 40; i++) tick(g, { ...quiet, dash: i === 0 || i === 24 })
  expect(g.run.chain).toBe(2)
  expect(g.run.hp).toBe(g.run.max)
  expect(g.run.kills).toBe(2)
  expect(g.player.ready).toBeLessThanOrEqual(0)
})
it('erkennt den Rückwurf und verbraucht den Luftsprung nur einmal', () => {
  const g = begin(createRun(1))
  g.shots.push({ x: 60, y: 201, vx: -95, vy: 0, hostile: true, echo: false, life: 1, power: 1 })
  tick(g, { ...quiet, dash: true })
  expect(g.shots[0].hostile).toBe(false)
  const h = begin(createRun(4))
  for (let i = 0; i < 65; i++) tick(h, { ...quiet, jump: i % 30 === 0, held: true })
  expect(h.events.filter((e) => e.sound === 'double')).toHaveLength(1)
  expect(h.player.air).toBe(0)
})
it('überlebt Speichern, Wiederaufnahme und den Verlust des letzten Herzens', () => {
  const g = begin(createRun(78))
  for (let i = 0; i < 60; i++) tick(g, { ...quiet, axis: 1, fire: true })
  const copy = JSON.parse(JSON.stringify(g))
  tick(g, quiet)
  tick(copy, quiet)
  expect(copy).toEqual(g)
  copy.run.hp = 1
  copy.player.y = 281
  tick(copy, quiet)
  expect(copy.end).toBe('dead')
})
it('wiederholt Module nicht und respektiert Werkstattstufen', () => {
  const r = createRun(453, [2, 1, 0])
  expect(r.hp).toBe(8)
  for (let i = 0; i < 8; i++) {
    const pick = offers(r)
    expect(new Set(pick).size).toBe(3)
    expect(pick.some((id) => r.mods.includes(id))).toBe(false)
    advance(r, pick[0])
  }
  expect(r.mods).toHaveLength(8)
})
