import type { Enemy, Shot } from './game'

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

export function steerSeeker(shot: Shot, target: Enemy, dt: number) {
  const heading = Math.atan2(shot.vy, shot.vx)
  const desired = Math.atan2(target.y - shot.y, target.x - shot.x)
  const error = Math.atan2(Math.sin(desired - heading), Math.cos(desired - heading))
  const turn = dt * 6
  const angle = heading + Math.max(-turn, Math.min(turn, error))
  shot.vx = Math.cos(angle) * seeker.speed
  shot.vy = Math.sin(angle) * seeker.speed
}
