import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { embark } from '../src/expedition'
import { begin } from '../src/game'
import { startLow } from '../src/low'
import { createRun } from '../src/progression'
import { read, write } from '../src/store'

const key = 'echolight.arcade.v2'

beforeEach(() => {
  let raw: string | null = null
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.stubGlobal('localStorage', { getItem: () => raw, setItem: (_key: string, value: string) => (raw = value) })
})
afterEach(() => vi.unstubAllGlobals())

it('bewahrt alte Läufe bei fehlendem oder defektem Low-Signal-Fortschritt', () => {
  const campaign = begin(createRun(318))
  const { visited, ...oldRun } = campaign.run
  const archive = { ...campaign, run: oldRun }
  const expedition = begin(embark(read(), 'crossing', 142))
  const { run, ...world } = startLow(973)
  for (const lowActive of [
    undefined,
    [],
    { ...world, run: { ...run, low: undefined } },
    { ...world, run: { ...run, low: { ...run.low, rooms: { 12: null } } } },
    { ...world, run: { ...run, low: { ...run.low, rooms: { 12: { defeated: [], collected: ['bad'] } } } } },
  ]) {
    localStorage.setItem(key, JSON.stringify({ rank: [0, 0, 0], active: archive, tideActive: expedition, lowActive }))
    const save = read()
    expect(save.active).toEqual(archive)
    expect(save.tideActive).toEqual(expedition)
    expect(save.lowActive).toBeNull()
  }
})

it('speichert Low-Signal-Fortschritt, Niederlage und Einstellungen', () => {
  const save = read()
  const low = startLow(42)
  low.run.low!.rooms[12] = { defeated: [], collected: [0] }
  low.run.hp = 0
  low.end = 'dead'
  save.lowActive = low
  save.lowTutorials = 1
  save.language = 'en'
  save.fps = true
  save.debug = true
  expect(write(save)).toBe(true)
  expect(read()).toEqual(save)
})

it.each([[7, 13], [8, 14]])('lädt Werkzeug %i nach dem Besuch von Raum %i', (weapon, room) => {
  const save = read()
  save.lowActive = startLow(42)
  save.lowActive.run.weapon = weapon
  expect(write(save)).toBe(true)
  expect(read().lowActive).toBeNull()

  for (let visited = 13; visited <= room; visited++) save.lowActive.run.visited.push(visited)
  expect(write(save)).toBe(true)
  expect(read().lowActive).toEqual(save.lowActive)
})
