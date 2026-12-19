import { trialIds } from './expedition'
import type { World } from './game'
const key = 'echolight.arcade.v2'
function fresh() {
  return {
    rank: [0, 0, 0],
    money: 0,
    attempts: 0,
    best: 0,
    wins: 0,
    hardWins: 0,
    furthest: 0,
    chain: 0,
    music: 42,
    fx: 65,
    muted: false,
    reduced: matchMedia('(prefers-reduced-motion:reduce)').matches,
    hard: false,
    echoes: 0,
    rescued: false,
    detour: null as World | null,
    surface: null as World | null,
    tideActive: null as World | null,
    tideWins: 0,
    tideBest: 0,
    tideAttempts: 0,
    times: { crossing: 0, race: 0, depth: 0 },
    active: null as World | null,
  }
}
export type Save = ReturnType<typeof fresh>
export function read() {
  const value = fresh()
  try {
    const s = JSON.parse(localStorage.getItem(key) || 'null')
    if (
      !s ||
      !Array.isArray(s.rank) ||
      s.rank.length !== 3 ||
      !s.rank.every((n: number) => Number.isInteger(n) && n >= 0 && n <= 3)
    )
      return value
    for (const k of [
      'tideWins',
      'tideBest',
      'tideAttempts',
      'money',
      'attempts',
      'wins',
      'hardWins',
      'best',
      'chain',
      'furthest',
      'music',
      'fx',
    ] as const)
      if (Number.isSafeInteger(s[k]) && s[k] >= 0) value[k] = s[k]
    for (const k of ['hard', 'muted', 'reduced'] as const) if (typeof s[k] === 'boolean') value[k] = s[k]
    value.rank = s.rank
    value.echoes = Number(s.echoes) & 7
    value.rescued = !!s.rescued
    for (const id of trialIds) {
      const time = s.times?.[id]
      if (Number.isFinite(time) && time > 0) value.times[id] = time
    }
    const w = s.tideActive
    if (
      w?.run &&
      [9, 10, 11].includes(w.run.stage) &&
      trialIds.includes(w.run.trial) &&
      w.run.hp > 0 &&
      Number.isFinite(w.run.elapsed) &&
      w.run.elapsed >= 0 &&
      (!w.end || (w.end === 'clear' && w.run.stage < 11)) &&
      !w.vault &&
      w.map?.platforms?.length &&
      w.player &&
      Array.isArray(w.shots) &&
      Array.isArray(w.events) &&
      Array.isArray(w.enemies) &&
      Array.isArray(w.run.mods)
    )
      value.tideActive = w
    if (s.surface?.map?.platforms?.length && s.active?.vault) value.surface = s.surface
    const a = s.active
    if (
      a?.run?.stage >= 0 &&
      a.run.stage <= 8 &&
      a.run.hp > 0 &&
      a.map?.platforms?.length &&
      a.player &&
      Array.isArray(a.shots) &&
      Array.isArray(a.events) &&
      Array.isArray(a.enemies) &&
      Array.isArray(a.run.mods)
    ) {
      // Keep the live 2.0 geometry until the next gate.
      a.vault ??= false
      a.passage ??= ''
      a.run.echoes ??= value.echoes
      a.run.weapon ??= 0
      a.run.trial = 'crossing'
      a.run.tideWon = value.tideWins > 0
      a.player.wall ??= 0
      a.player.kick ??= 0
      a.player.diving ??= false
      if (a.vault && !value.surface) return value
      if (!a.vault && s.detour?.vault && s.detour.run?.stage === a.run.stage && s.detour.run.seed === a.run.seed)
        value.detour = s.detour
      value.active = a
    }
  } catch {}
  return value
}
export function write(s: Save) {
  try {
    localStorage.setItem(key, JSON.stringify(s))
    return true
  } catch {
    return false
  }
}
