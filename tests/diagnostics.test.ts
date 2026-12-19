import { describe, expect, it } from 'vitest'
import { executeLocalCommand } from '../src/diagnostics'

describe('local diagnostics commands', () => {
  const sample = { dt: 1 / 120, room: 14, actors: { enemies: 3, shots: 5, effects: 1 }, position: { x: 12.5, y: 28 }, hp: 4, boss: false }

  it('reports local simulation state through explicit commands', () => {
    expect(executeLocalCommand('position', sample, 60)).toContain('x=12.50 y=28.00')
    expect(executeLocalCommand('actors', sample, 60)).toContain('Gegner=3')
    expect(executeLocalCommand('status', sample, 60)).toContain('Raum=14')
  })

  it('never evaluates command text and reports unknown commands', () => {
    expect(executeLocalCommand('globalThis.x=1', sample, 60)).toContain('Unbekannter Befehl')
    expect(executeLocalCommand('clear', sample, 60)).toBe('clear')
  })

  it('localizes the read-only help response', () => {
    expect(executeLocalCommand('help', sample, 60, true)).toContain('Local read-only')
  })
})
