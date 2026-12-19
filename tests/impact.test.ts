import { describe, expect, it } from 'vitest'
import { begin, tick, type Input } from '../src/game'
import { startLow } from '../src/low'
import { createRun } from '../src/progression'

const idle: Input = { axis: 0, jump: false, held: false, dash: false, fire: false, drop: false }
const fire = { ...idle, fire: true }

function encounter() {
  const { run } = startLow(1)
  run.stage = 14
  run.visited.push(13, 14)
  const g = begin(run)
  const foe = g.enemies.find((e) => e.kind === 'chime')!
  g.enemies = [foe]
  const { x, y } = g.player
  Object.assign(foe, { x: x + 23, y: y - 12, ox: x + 23, oy: y - 12, cool: 1 })
  return { g, foe }
}

describe('Low Signal impacts', () => {
  it('punches at close range, recoils the enemy and uses the fire cooldown', () => {
    const { g, foe } = encounter()
    const x = g.player.x
    const hp = foe.hp
    tick(g, fire)
    expect(foe.hp).toBe(hp - 4)
    expect(foe.x).toBeGreaterThan(x + 23)
    expect(g.player.x).toBe(x)
    expect(g.player.cool).toBeGreaterThan(0)
    expect(g.shots).toEqual([])
    expect(g.events.some((event) => event.sound === 'impact')).toBe(true)
    tick(g, fire)
    expect(foe.hp).toBe(hp - 4)
  })

  it('fires the equipped weapon when no enemy is in punch range', () => {
    const { g, foe } = encounter()
    foe.x = foe.ox = g.player.x + 80
    const hp = foe.hp
    tick(g, fire)
    expect(foe.hp).toBe(hp)
    expect(g.shots).toContainEqual(expect.objectContaining({ gun: 0, hostile: false }))
  })

  it('does not punch before finding Pulse or during the campaign', () => {
    const { g, foe } = encounter()
    g.run.visited = [12]
    const hp = foe.hp
    tick(g, fire)
    expect(foe.hp).toBe(hp)
    expect(g.shots).toEqual([])

    const campaign = begin(createRun(1, [0, 0, 0], false, 0))
    campaign.enemies = [{ ...foe, x: campaign.player.x + 23, y: campaign.player.y - 12 }]
    tick(campaign, fire)
    expect(campaign.shots).toContainEqual(expect.objectContaining({ gun: 0, hostile: false }))
  })

  it('bounces on a descending crown hit and refreshes the unlocked air jump', () => {
    const { g, foe } = encounter()
    const x = g.player.x
    const hp = g.run.hp
    const foeHp = foe.hp
    g.run.low!.air = true
    Object.assign(foe, { x, ox: x, y: 160, oy: 160 })
    Object.assign(g.player, { y: 149, vy: 180, ground: -1, air: 0 })
    tick(g, idle)
    expect(g.player).toMatchObject({ y: 150, vy: -280, air: 1, ground: -1 })
    expect(foe.hp).toBe(foeHp - 3)
    expect(g.run.hp).toBe(hp)
    expect(g.events.some((event) => event.sound === 'impact')).toBe(true)
  })

  it('keeps side collisions and exempts bosses from bouncing', () => {
    const { g, foe } = encounter()
    const hp = g.run.hp
    const foeHp = foe.hp
    Object.assign(foe, { x: g.player.x + 14, y: 160, ox: g.player.x + 14, oy: 160 })
    Object.assign(g.player, { y: 151, vy: 180, ground: -1 })
    tick(g, idle)
    expect(g.run.hp).toBeLessThan(hp)
    expect(foe.hp).toBe(foeHp)

    const bossFight = encounter()
    const boss = bossFight.foe
    const p = bossFight.g.player
    Object.assign(boss, { boss: true, x: p.x, ox: p.x, y: 160, oy: 160 })
    Object.assign(p, { y: 149, vy: 180, ground: -1, inv: 1 })
    tick(bossFight.g, idle)
    expect(p.vy).toBeGreaterThan(0)
    expect(boss.hp).toBe(foeHp)
  })
})
