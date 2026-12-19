import type { Enemy, Point, Shot, World } from './game'
import type { Terrain } from './terrain'
import { plugPulled, relayLit } from './lowMechanics'

export const whorl = {
  name: 'Wirbel',
  color: '#ffdf7a',
  detail: 'Fängt einen roten Schuss ab und wirft seine Energie zurück.',
  sound: 'boomerang',
  speed: 275,
  power: 1.7,
  cool: 0.46,
} as const

export const seeker = {
  name: 'Sucher',
  color: '#a0b0ff',
  detail: 'Eine Leuchtspur, die zu nahen Gegnern einschwenkt.',
  sound: 'lance',
  speed: 225,
  power: 3.5,
  cool: 0.68,
} as const

export const lasso = {
  name: 'Magnetlasso',
  color: '#5dffc7',
  detail: 'Zieht Funde, Zugstecker und Gegner heran oder schwingt zu Zugankern.',
  sound: 'boomerang',
  speed: 880,
  power: 0,
  cool: 0.42,
  range: 145,
  duration: 0.22,
} as const

export const whip = {
  name: 'Elektropeitsche',
  color: '#ffaf80',
  detail: 'Peitscht Gegner mit Kettenfunken, löscht Schüsse und lädt Stromspulen.',
  sound: 'lance',
  speed: 0,
  power: 4,
  cool: 0.45,
  range: 92,
  duration: 0.18,
  stun: 0.32,
} as const

export type Pickup = Terrain['pickups'][number]
export type ToolEffect = Point & { kind: 'lasso' | 'whip'; life: number }
export type LassoAction = Point & {
  kind: 'pickup' | 'plug' | 'hook' | 'relay' | 'enemy'
  color: string
  pickup?: Pickup
  id?: number
  enemy?: Enemy
}

export function canCollect(g: World, pickup: Pickup) {
  return !(pickup.kind === 'heart' && g.run.hp >= g.run.max) && !(pickup.kind === 'shell' && g.shield)
}

export function lassoTarget(g: World) {
  const p = g.player
  let target: Pickup | undefined
  let range: number = lasso.range
  for (const pickup of g.map.pickups) {
    if (pickup.kind === 'air' || !canCollect(g, pickup)) continue
    const distance = Math.hypot(pickup.x - p.x, pickup.y - (p.y - 12))
    if (distance > range || (target && distance === range)) continue
    target = pickup
    range = distance
  }
  return target
}

export function lassoAction(g: World): LassoAction | undefined {
  const p = g.player
  const oy = p.y - 12
  let best: LassoAction | undefined
  let bestDist: number = lasso.range
  const pick = (candidate: LassoAction) => {
    const distance = Math.hypot(candidate.x - p.x, candidate.y - oy)
    if (distance > bestDist || (best && distance === bestDist)) return
    best = candidate
    bestDist = distance
  }
  for (const pickup of g.map.pickups) {
    if (pickup.kind === 'air' || !canCollect(g, pickup)) continue
    pick({ kind: 'pickup', x: pickup.x, y: pickup.y, color: lasso.color, pickup })
  }
  g.map.plugs?.forEach((plug, id) => {
    if (!plugPulled(g, id)) pick({ kind: 'plug', x: plug.x, y: plug.y - 10, color: '#ffdf61', id })
  })
  g.map.hooks?.forEach((hook, id) => {
    const distance = Math.hypot(hook.x - p.x, hook.y - oy)
    if (distance > 28) pick({ kind: 'hook', x: hook.x, y: hook.y, color: '#8ef6ff', id })
  })
  g.map.relays?.forEach((relay, id) => {
    if (!relayLit(g, id)) pick({ kind: 'relay', x: relay.x, y: relay.y, color: '#ffdf61', id })
  })
  if (best) return best

  let foe: Enemy | undefined
  let foeDist: number = lasso.range
  for (const e of g.enemies) {
    if (e.hp <= 0) continue
    const distance = Math.hypot(e.x - p.x, e.y - oy)
    if (distance > foeDist || (foe && distance === foeDist)) continue
    foe = e
    foeDist = distance
  }
  if (foe) return { kind: 'enemy', x: foe.x, y: foe.y, color: '#ffaf80', enemy: foe }
  return undefined
}

export function inWhipSweep(origin: Point, face: number, target: Point, padding = 0) {
  const forward = (target.x - origin.x) * face
  const height = Math.abs(target.y - origin.y)
  return forward >= 0 && Math.hypot(forward, height) <= whip.range + padding &&
    height <= 13 + forward * 0.38 + padding
}

export function steerSeeker(shot: Shot, target: Enemy, dt: number) {
  const heading = Math.atan2(shot.vy, shot.vx)
  const desired = Math.atan2(target.y - shot.y, target.x - shot.x)
  const error = Math.atan2(Math.sin(desired - heading), Math.cos(desired - heading))
  const turn = dt * 6
  const angle = heading + Math.max(-turn, Math.min(turn, error))
  shot.vx = Math.cos(angle) * seeker.speed
  shot.vy = Math.sin(angle) * seeker.speed
}
