export const names = [
  'Mondkai',
  'Wellenbrecher',
  'Hafenwache',
  'Schmelzwerk',
  'Glutkanal',
  'Der Hochofen',
  'Himmelsbrücke',
  'Serverkrone',
  'Das letzte Licht',
  'Sturmdeich',
  'Glockenriff',
  'Flutkammer',
]
export const bosses = ['ANKER • 01', 'PYRA • 02', 'NOX • 03', 'SIRENE • 04', 'KLÖPPEL • 05']
export const shop = [
  ['Panzerung', 'Ein zusätzliches Herz beim Start.', 'heart'],
  ['Impuls', 'Puls und Dash verursachen 10 % mehr Schaden.', 'pulse'],
  ['Rücklauf', 'Der Dash lädt 8 % schneller auf.', 'dash'],
] as const
export const cost = (tier: number) => [35, 90, 180][tier]
export const upgrades = [
  ['Doppelstern', 'Ein zweiter Puls folgt jedem Schuss.', 'pulse'],
  ['Nachbeben', 'Dein Dash endet in einer Druckwelle.', 'dash'],
  ['Reserve', 'Ein Herz mehr Kapazität. Heilt sofort 3 Herzen.', 'heart'],
  ['Kettenblitz', 'Treffer springen zum nächsten Gegner über.', 'spark'],
  ['Turbine', 'Dein Puls feuert 35 % schneller.', 'pulse'],
  ['Aufwind', 'Ein zusätzlicher Sprung in der Luft.', 'wing'],
  ['Sog', 'Sammle Beute aus großer Entfernung ein.', 'gold'],
  ['Flutwelle', 'Der Dash richtet doppelten Schaden an.', 'dash'],
  ['Leuchtpanzer', 'Ein Schutzschild pro Abschnitt. Blockt einen Treffer.', 'crystal'],
  ['Lebensfunke', 'Jeder fünfte Abschuss heilt ein Herz.', 'heart'],
  ['Schub', 'Puls und Dash sind 25 % stärker.', 'spark'],
  ['Zeitkern', 'Feindliche Schüsse fliegen 25 % langsamer.', 'daily'],
  ['Tiefenstern', 'Sturzschläge feuern neun durchdringende Strahlen.', 'spark'],
  ['Gegenstrom', 'Rückwürfe laden den Dash und geben 3 Sekunden Boost.', 'dash'],
  ['Notpanzer', 'Schild, sobald der nächste Treffer tödlich wäre.', 'crystal'],
] as const
export type LowRoomProgress = {
  defeated: number[]
  collected: number[]
  shieldSpent?: boolean
  relays?: number[]
  plugs?: number[]
  coils?: number[]
  barriers?: number[]
}
export type LowProgress = {
  rooms: Partial<Record<number, LowRoomProgress>>
  entry: number | null
  air: boolean
  shield: boolean
  seal: boolean
  complete: boolean
  echoClear?: boolean
  tapes?: number[]
  dredgerClear?: boolean
  leviathanClear?: boolean
  abyssClear?: boolean
}
export function createRun(seed: number, rank = [0, 0, 0], hard = false, echoes = 0) {
  const max = 6 + rank[0]
  return {
    seed,
    echoes,
    weapon: 0,
    tideWon: false,
    trial: 'crossing' as 'crossing' | 'race' | 'depth',
    rank: [...rank],
    hard,
    stage: 0,
    max,
    hp: max,
    coins: 0,
    kills: 0,
    chain: 0,
    mods: [] as number[],
    visited: [] as number[],
    low: undefined as LowProgress | undefined,
    elapsed: 0,
    score: 0,
  }
}
export type Run = ReturnType<typeof createRun>
export function offers(run: Run) {
  if (run.low) return []
  let state = (run.seed + run.stage * 7159) >>> 0
  // Preserve the original campaign draws. Reserve one slot for a tide module while any remain.
  const available = upgrades.map((_, id) => id).filter((i) => !run.mods.includes(i))
  const classic = available.filter((id) => id < 12)
  const tide = available.filter((id) => id >= 12)
  const choices = []
  for (let i = 0; i < 3; i++) {
    const pool = run.stage >= 9 && i === 0 && tide.length ? tide : classic
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    choices.push(pool.splice(Math.floor((state / 4294967296) * pool.length), 1)[0])
  }
  return choices
}
export function advance(run: Run, id: number) {
  if (!offers(run).includes(id) || run.stage === 8 || run.stage >= 11) return
  run.mods.push(id)
  if (id === 2) run.max++
  run.stage++
  if (run.trial === 'depth') {
    if (id === 2) run.hp = Math.min(run.max, run.hp + 3)
    return
  }
  run.hp = Math.min(run.max, run.hp + (id === 2 ? 3 : 0) + (run.stage % 3 === 0 ? 2 : 1))
}
export function clock(time: number) {
  return [Math.floor(time / 60), Math.floor(time % 60)].map((x) => String(x).padStart(2, '0')).join(':')
}
