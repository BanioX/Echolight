import type { World } from './game'
import { lowRoom } from './low'
import type { Hook, Vent } from './terrain'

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
export const coilRadius = 175
export const coilClearRadius = 145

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

export function plugPulled(g: World, id: number) {
  return !!g.run.low?.rooms[g.run.stage]?.plugs?.includes(id)
}

export function pullPlug(g: World, id: number) {
  if (!g.run.low) return false
  const plug = g.map.plugs?.[id]
  if (!plug) return false
  const room = lowRoom(g.run)
  const list = (room.plugs ??= [])
  if (list.includes(id)) return false
  list.push(id)
  const r = g.run
  if (plug.reward === 'heart') {
    r.hp = Math.min(r.max, r.hp + 2)
    g.events.push({ sound: 'heal', x: plug.x, y: plug.y - 16, dx: 0, dy: 0 })
  } else if (plug.reward === 'shell') {
    g.shield = true
    g.events.push({ sound: 'pickup', x: plug.x, y: plug.y - 16, dx: 0, dy: 0 })
  } else {
    g.fury = Math.max(g.fury, 5)
    r.score += 100
    g.events.push({ sound: 'pickup', x: plug.x, y: plug.y - 16, dx: 0, dy: 0 })
  }
  g.events.push({ sound: 'impact', x: plug.x, y: plug.y - 10, dx: 0, dy: 0 })
  g.events.push({ sound: 'echo', x: plug.x, y: plug.y - 12, dx: 40, dy: 0 })
  g.events.push({ sound: 'upgrade', x: plug.x, y: plug.y - 18, dx: 0, dy: 0 })
  g.freeze = Math.max(g.freeze, 0.04)
  return true
}

export function zipToHook(g: World, hook: Hook) {
  const p = g.player
  const dx = hook.x - p.x
  const dy = hook.y - (p.y - 12)
  p.ground = -1
  p.coyote = 0
  p.drop = 0
  p.vx = Math.max(-290, Math.min(290, dx * 3.4))
  p.vy = Math.min(-215, dy * 2.5)
  p.face = dx < -4 ? -1 : dx > 4 ? 1 : p.face
  if (g.run.low?.air) p.air = Math.max(p.air, 1)
  p.ready = Math.min(p.ready, 0)
  g.events.push({ sound: 'boomerang', x: hook.x, y: hook.y, dx: 0, dy: 0 })
  g.events.push({ sound: 'echo', x: hook.x, y: hook.y, dx: 28, dy: 0 })
}

export function coilCharged(g: World, id: number) {
  return !!g.run.low?.rooms[g.run.stage]?.coils?.includes(id)
}

export function crackCoil(g: World, id: number, damageEnemy: (enemy: World['enemies'][number], amount: number) => void) {
  if (!g.run.low) return false
  const coil = g.map.coils?.[id]
  if (!coil) return false
  const room = lowRoom(g.run)
  const list = (room.coils ??= [])
  if (list.includes(id)) return false
  list.push(id)
  g.fury = Math.max(g.fury, 3.5)
  g.events.push({ sound: 'bell', x: coil.x, y: coil.y - 18, dx: 0, dy: 0 })
  g.events.push({ sound: 'echo', x: coil.x, y: coil.y - 18, dx: coilRadius, dy: 0 })
  g.shots = g.shots.filter((s) => {
    if (!s.hostile || Math.hypot(s.x - coil.x, s.y - (coil.y - 16)) > coilClearRadius) return true
    g.events.push({ sound: 'spark', x: coil.x, y: coil.y - 16, dx: s.x, dy: s.y })
    return false
  })
  const power = 5 * (1 + 0.1 * g.run.rank[1])
  for (const e of g.enemies) {
    if (e.hp <= 0 || Math.hypot(e.x - coil.x, e.y - (coil.y - 16)) > coilRadius) continue
    if (!e.boss) {
      e.stun = 0.45
      e.charge = 0
      e.cool = Math.max(e.cool, 0.9)
    }
    g.events.push({ sound: 'spark', x: coil.x, y: coil.y - 16, dx: e.x, dy: e.y })
    damageEnemy(e, power)
  }
  return true
}
