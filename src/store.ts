import { trialIds } from './expedition'
import type { World } from './game'
import { allowedLowWeapons } from './low'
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
    lowActive: null as World | null,
    lowCompleted: false,
    lowTutorials: 0,
    language: 'de' as 'de' | 'en',
    fps: false,
    debug: false,
  }
}
export type Save = ReturnType<typeof fresh>
const isRoom = (value: number) => Number.isInteger(value) && value >= 12 && value <= 39
const isIndexList = (value: unknown) =>
  Array.isArray(value) && value.every((index) => Number.isSafeInteger(index) && index >= 0)
const bossRooms = [19, 23, 27, 35, 39]

function readLow(value: unknown): World | null {
  const g = value as World | undefined
  const r = g?.run
  const p = r?.low
  if (
    !g || !r || !p || !isRoom(r.stage) ||
    !Array.isArray(r.visited) || !r.visited.every(isRoom) ||
    !r.visited.includes(r.stage) || new Set(r.visited).size !== r.visited.length ||
    (p.entry !== null && (!isRoom(p.entry) || !r.visited.includes(p.entry))) ||
    typeof p.air !== 'boolean' || typeof p.shield !== 'boolean' || typeof p.seal !== 'boolean' ||
    typeof p.complete !== 'boolean' ||
    (p.echoClear !== undefined && typeof p.echoClear !== 'boolean') ||
    (p.dredgerClear !== undefined && typeof p.dredgerClear !== 'boolean') ||
    (p.leviathanClear !== undefined && typeof p.leviathanClear !== 'boolean') ||
    (p.abyssClear !== undefined && typeof p.abyssClear !== 'boolean') ||
    (p.tapes !== undefined && !isIndexList(p.tapes)) ||
    (g.end === 'clear' && (
      (r.stage === 19 && !p.complete) ||
      (r.stage === 23 && !p.echoClear) ||
      (r.stage === 27 && !p.dredgerClear) ||
      (r.stage === 35 && !p.leviathanClear) ||
      (r.stage === 39 && !p.abyssClear)
    )) ||
    !p.rooms || typeof p.rooms !== 'object' || Array.isArray(p.rooms) ||
    !Number.isSafeInteger(r.seed) || !Number.isFinite(r.hp) ||
    !Number.isSafeInteger(r.max) || r.max < 1 || r.hp > r.max ||
    !Number.isFinite(r.elapsed) || r.elapsed < 0 ||
    !allowedLowWeapons(r).includes(r.weapon) || !Array.isArray(r.mods) ||
    !((g.end === '' && r.hp > 0) || g.end === 'dead' || (g.end === 'clear' && bossRooms.includes(r.stage))) ||
    g.vault || !g.map || !Number.isFinite(g.map.width) ||
    !Array.isArray(g.map.platforms) || !g.map.platforms.length ||
    !Array.isArray(g.map.pickups) || !Array.isArray(g.map.spikes) || !Array.isArray(g.map.signs) ||
    !g.player || !Number.isFinite(g.player.x) || !Number.isFinite(g.player.y) ||
    !Array.isArray(g.shots) || !Array.isArray(g.events) || !Array.isArray(g.enemies)
  ) return null
  if (!Object.entries(p.rooms).every(([id, room]) =>
    isRoom(Number(id)) && r.visited.includes(Number(id)) && room &&
    isIndexList(room.defeated) && isIndexList(room.collected) &&
    (room.shieldSpent === undefined || typeof room.shieldSpent === 'boolean') &&
    (room.relays === undefined || isIndexList(room.relays)) &&
    (room.plugs === undefined || isIndexList(room.plugs)) &&
    (room.coils === undefined || isIndexList(room.coils)) &&
    (room.barriers === undefined || isIndexList(room.barriers)),
  )) return null
  return g
}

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
    for (const k of ['hard', 'muted', 'reduced', 'lowCompleted', 'fps', 'debug'] as const)
      if (typeof s[k] === 'boolean') value[k] = s[k]
    value.rank = s.rank
    if (s.language === 'en') value.language = 'en'
    if (Number.isSafeInteger(s.lowTutorials)) value.lowTutorials = s.lowTutorials & 268435455
    value.echoes = Number(s.echoes) & 7
    value.rescued = !!s.rescued
    value.lowActive = readLow(s.lowActive)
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
