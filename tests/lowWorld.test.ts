import { describe, expect, it } from 'vitest'
import { doors, lowTerrain, objective, roomName, story } from '../src/lowWorld'

const rooms = [12, 13, 14, 15, 16, 17, 18, 19]
const supported = (t: ReturnType<typeof lowTerrain>, x: number, y: number) =>
  t.platforms.some((p) => p.y === y && p.x <= x && x <= p.x + p.w)

describe('Low Signal world map', () => {
  it('uses safe, deterministic rooms of the authored scale', () => {
    for (const id of rooms) {
      const t = lowTerrain(id, 17)
      expect(t).toEqual(lowTerrain(id, 17))
      const expectedWidth = id === 19 ? 480 : id === 17 ? 620 : id === 12 ? 1000 : id === 18 ? 1100 : undefined
      if (expectedWidth) expect(t.width).toBe(expectedWidth)
      else expect(t.width).toBeGreaterThanOrEqual(1200)
      expect(t.platforms.some((p) => p.x <= 38 && p.x + p.w >= 38 && p.y === 222)).toBe(true)
      expect(t.platforms.every((p) => p.x >= 0 && p.w > 0 && p.x + p.w <= t.width && p.y > 0 && p.y + p.h <= 270)).toBe(true)
      expect(t.pickups.some((p) => p.kind === 'coin')).toBe(false)
      for (const s of t.spikes) expect(supported(t, s.x, s.y) && supported(t, s.x + s.w, s.y)).toBe(true)
    }
    expect(lowTerrain(12, 0).enemies).toHaveLength(0)
    expect(lowTerrain(12, 0).spikes).toHaveLength(0)
    expect(lowTerrain(14, 0).enemies.some((e) => e.kind === 'eel')).toBe(true)
    expect(lowTerrain(14, 0).enemies.some((e) => e.kind === 'chime')).toBe(true)
    expect(lowTerrain(14, 0).pickups.some((p) => p.kind === 'air')).toBe(true)
    expect(lowTerrain(19, 0).enemies).toEqual([{ x: 350, y: 155, kind: 'clapper', elite: true }])
  })

  it('places every door on a platform and keeps arrivals on safe ground', () => {
    for (const id of rooms) {
      const t = lowTerrain(id, 4)
      const list = doors(id)
      expect(new Set(list.map((d) => `${d.x}:${d.y}`)).size).toBe(list.length)
      for (const d of list) expect(supported(t, d.x, d.y), `door ${id}→${d.to}`).toBe(true)
      for (const d of list) {
        if (!d.arrival) continue
        const target = lowTerrain(d.to, 4)
        expect(supported(target, d.arrival.x, d.arrival.y), `arrival ${id}→${d.to}`).toBe(true)
      }
    }
    const highGate = doors(13).find((d) => d.to === 15)!
    expect(highGate).toMatchObject({ needs: 14, ability: 'air', guardian: true })
    const airStair = lowTerrain(14, 0).platforms.filter((p) => [1060, 1170, 1262].includes(p.x))
    expect(airStair.map((p) => p.y)).toEqual([188, 154, 124])
    expect(lowTerrain(15, 0).platforms.some((p) => p.x === 1250 && p.y === 126)).toBe(true)
    expect(doors(14)[0]).toMatchObject({ ability: 'air', to: 13 })
    expect(doors(15).find((d) => d.to === 16)).toMatchObject({ ability: 'dash', guardian: true })
    expect(doors(16).find((d) => d.to === 19)).toMatchObject({ guardian: true })
    expect(doors(19)).toEqual([])
    expect(doors(12).find((d) => d.to === 17)).toMatchObject({ needs: 15, dashSeal: true })
  })

  it('adds high-route rewards after the existing saved pickup indices', () => {
    const tower = lowTerrain(13, 0)
    const gallery = lowTerrain(16, 0)
    const hideaway = lowTerrain(17, 0)
    expect(tower.pickups[0]).toEqual({ x: 1086, y: 74, kind: 'heart' })
    expect(gallery.pickups[0]).toEqual({ x: 1508, y: 140, kind: 'heart' })
    expect(hideaway.pickups[0]).toEqual({ x: 356, y: 138, kind: 'gem' })
    for (const [terrain, kind] of [[tower, 'gem'], [gallery, 'shell'], [hideaway, 'shell']] as const) {
      const reward = terrain.pickups[1]
      expect(reward.kind).toBe(kind)
      expect(reward.y).toBeLessThan(80)
      expect(supported(terrain, reward.x, reward.y + 18)).toBe(true)
    }
  })

  it('provides short room dialogue and contextual bilingual objectives', () => {
    for (const id of rooms) {
      expect(roomName(id, false).length).toBeGreaterThan(0)
      expect(roomName(id, true).length).toBeGreaterThan(0)
      expect(story(id, false).length).toBeLessThanOrEqual(95)
      expect(story(id, true).length).toBeLessThanOrEqual(95)
      expect(objective(id, [], false).length).toBeGreaterThan(0)
      expect(objective(id, [], true).length).toBeGreaterThan(0)
    }
    expect(objective(13, [], false)).not.toEqual(objective(13, [14], false))
    expect(story(12, false)).toMatch(/drei/i)
    expect(story(19, true)).toContain('lift')
  })
})
