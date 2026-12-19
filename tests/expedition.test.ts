import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { awardTide, embark, raceSeconds, trialIds, trials } from '../src/expedition'
import { read, write } from '../src/store'
import { begin, tick, dt } from '../src/game'
import { advance, createRun, offers } from '../src/progression'

const idle = { axis: 0, jump: false, held: false, fire: false, dash: false, drop: false }
beforeEach(() => {
  let raw: string | null = null
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.stubGlobal('localStorage', { getItem: () => raw, setItem: (_: string, v: string) => (raw = v) })
})
afterEach(() => vi.unstubAllGlobals())

it('lädt ältere Läufe ohne Expeditionsdaten', () => {
  const active = begin(createRun(93))
  const { trial, tideWon, ...old } = active.run
  localStorage.setItem(
    'echolight.arcade.v2',
    JSON.stringify({ active: { ...active, run: old }, rank: [1, 2, 3], money: 530 }),
  )
  const saved = read()
  expect(saved.active?.run).toEqual(active.run)
  expect(saved.tideActive).toBeNull()
  expect(saved.money).toBe(530)
  expect(saved.times).toEqual({ race: 0, crossing: 0, depth: 0 })
})

it.each(trialIds)('speichert %s neben einem Kammerbesuch einschließlich Rückweg', (trial) => {
  const save = read()
  save.surface = begin(createRun(74))
  save.active = begin(save.surface.run, true)
  save.tideActive = begin(embark(save, trial, 59))
  const r = save.tideActive.run
  r.elapsed = 53
  expect(write(save)).toBe(true)
  expect(read()).toEqual(save)
  awardTide(save, r)
  expect(save.times[trial]).toBe(53)
  expect(save.active.run.tideWon).toBe(true)
  expect(r.coins).toBe(trials[trial].bonus)
  const slower = embark(save, trial, 60)
  slower.elapsed = 61
  awardTide(save, slower)
  expect(save.times[trial]).toBe(53)
  expect(save.tideWins).toBe(2)
  expect(save.wins).toBe(0)
  expect(save.money).toBe(0)
})

it('verwirft eine beendete Expedition beim Laden ohne die Kampagne zu verlieren', () => {
  const save = read()
  save.active = begin(createRun(38))
  save.tideActive = begin(embark(save, 'race', 71))
  save.tideActive.end = 'dead'
  write(save)
  expect(read().active).toEqual(save.active)
  expect(read().tideActive).toBeNull()
})

it('beendet nur die Springflut nach 120 Sekunden aktiver Simulation', () => {
  for (const trial of trialIds) {
    const g = begin(embark(read(), trial, 1))
    g.run.elapsed = raceSeconds - 1.5 * dt
    tick(g, idle)
    expect(g.end).toBe('')
    tick(g, idle)
    expect(g.end).toBe(trial === 'race' ? 'dead' : '')
  }
})

it.each(trialIds)('prüft Schaden und Torheilung für %s', (trial) => {
  const r = embark(read(), trial, 1)
  const g = begin(r)
  g.player.y = 300
  tick(g, idle)
  expect(r.hp).toBe(trial === 'depth' ? 4 : 5)
  advance(r, offers(r)[0])
  expect(r.hp).toBe(trial === 'depth' ? 4 : 6)
  expect(r.stage).toBe(10)
})
