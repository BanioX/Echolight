import { describe, expect, it } from 'vitest'
import { oneShot, stickState } from '../src/input'

describe('mobile stick', () => {
  it('keeps a deadzone and returns to neutral at center', () => {
    expect(stickState(0, 0, 100, true).axis).toBe(0)
    expect(stickState(20, 0, 100, true).axis).toBe(0)
    expect(stickState(0, 0, 100, true).drop).toBe(false)
  })

  it('switches direction when dragged across the center', () => {
    expect(stickState(60, 0, 100, true).axis).toBe(1)
    expect(stickState(-60, 0, 100, true).axis).toBe(-1)
  })

  it('maps a clear downward gesture to the available drop action', () => {
    expect(stickState(0, 60, 100, true).drop).toBe(true)
    expect(stickState(0, 60, 100, false).drop).toBe(false)
    expect(stickState(60, 60, 100, true).drop).toBe(false)
  })
})

describe('drop and door interaction', () => {
  it('fires once for a held gesture until it returns to neutral', () => {
    let held = false
    let state = oneShot(true, held, false)
    expect(state.trigger).toBe(true)
    held = state.active
    state = oneShot(true, held, false)
    expect(state.trigger).toBe(false)
    held = state.active
    state = oneShot(false, held, false)
    expect(state.trigger).toBe(false)
    held = state.active
    state = oneShot(true, held, false)
    expect(state.trigger).toBe(true)
  })
})
