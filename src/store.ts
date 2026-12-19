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
    for (const k of ['money', 'attempts', 'wins', 'hardWins', 'best', 'chain', 'furthest', 'music', 'fx'] as const)
      if (Number.isSafeInteger(s[k]) && s[k] >= 0) value[k] = s[k]
    for (const k of ['hard', 'muted', 'reduced'] as const) if (typeof s[k] === 'boolean') value[k] = s[k]
    value.rank = s.rank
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
    )
      value.active = a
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
