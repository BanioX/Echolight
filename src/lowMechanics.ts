import type { World } from './game'
import { lowRoom } from './low'
import type { Vent } from './terrain'

export const arc = {
  name: 'Schallbogen',
  color: '#8ef6ff',
  detail: 'Durchdringt mehrere Gegner und schlägt ferne Signalglocken an.',
  sound: 'burst',
  speed: 310,
  power: 2.6,
  cool: 0.62,
  life: 0.58,
} as const

export const relayRadius = 16
export const arenaClearRadius = 135

export function ventCycle(vent: Vent, time: number) {
  const period = Math.max(0.1, vent.period)
  const local = ((time + (vent.phase ?? 0)) % period + period) % period
  const active = vent.active >= period || local < vent.active
  const charge = active ? 1 : Math.min(1, (local - vent.active) / Math.max(0.05, period - vent.active))
  return { active, charge, local }
}

export function ventActive(vent: Vent, time: number) {
  return ventCycle(vent, time).active
}

export function inVent(vent: Vent, x: number, y: number) {
  return x >= vent.x - 4 && x <= vent.x + vent.w + 4 && y >= vent.y && y <= vent.y + vent.h + 2
}

export function relayLit(g: World, id: number) {
  return !!g.run.low?.rooms[g.run.stage]?.relays?.includes(id)
}

export function relaysLitCount(g: World) {
  return g.run.low?.rooms[g.run.stage]?.relays?.length ?? 0
}

export function relaysOpen(g: World, required: number) {
  return relaysLitCount(g) >= required
}

export function ringRelay(g: World, id: number) {
  if (!g.run.low) return false
  const relay = g.map.relays?.[id]
  if (!relay) return false
  const room = lowRoom(g.run)
  const list = (room.relays ??= [])
  if (list.includes(id)) return false
  list.push(id)
  g.events.push({ sound: 'bell', x: relay.x, y: relay.y, dx: 0, dy: 0 })
  g.events.push({ sound: 'echo', x: relay.x, y: relay.y, dx: g.run.stage === 23 ? arenaClearRadius : 30, dy: 0 })
  // Refresh aerial movement when striking a relay mid-air for fluid traversal.
  if (g.player.ground < 0) {
    if (g.run.low.air) g.player.air = Math.max(g.player.air, 1)
    g.player.ready = Math.min(g.player.ready, 0)
  }
  if (g.run.stage === 23) {
    g.shots = g.shots.filter((s) => {
      if (!s.hostile || Math.hypot(s.x - relay.x, s.y - relay.y) > arenaClearRadius) return true
      g.events.push({ sound: 'spark', x: relay.x, y: relay.y, dx: s.x, dy: s.y })
      return false
    })
  }
  return true
}
