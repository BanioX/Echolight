import type { Enemy, Point, Shot, World } from './game'
import type { Terrain } from './terrain'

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
  detail: 'Zieht den nächsten verfügbaren Fund zu LUX.',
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
  detail: 'Trifft mehrere Gegner vor LUX und löscht feindliche Schüsse.',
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
