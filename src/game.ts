import { tideSalvo } from './tideEnemies'
import type { Sound } from './audio'
import { arms, chamber, atHatch, recovered, sealX } from './depths'
import { tideTerrain } from './tideTerrain'
import { isTide, raceSeconds } from './expedition'
import { tideDive, tideHurt, tideParry, tideShield } from './tideMods'
import { terrain } from './terrain'
import type { Run } from './progression'
import { allowedLowWeapons, doorAt, isLow, lowAbilities, lowDoorOpen, lowRoom } from './low'
import { doors, lowTerrain } from './lowWorld'
import { canCollect, inWhipSweep, lasso, lassoAction, steerSeeker, whip, type Pickup, type ToolEffect } from './lowArms'
import { lowEnemyPosition, lowEnemyProfile, lowSalvo } from './lowEnemies'
import { arc, crackCoil, inVent, pullPlug, relayRadius, ringRelay, ventActive, zipToHook } from './lowMechanics'
import {
  barrierBroken,
  breakBarrier,
  collectTape,
  hitsBarrier,
  moverOffset,
  moverRect,
  padHit,
  tapeCollected,
  tideNova,
  voltLance,
} from './lowToys'

export const dt = 1 / 120
export type Input = {
  axis: number
  jump: boolean
  held: boolean
  dash: boolean
  fire: boolean
  drop: boolean
  swap?: boolean
}
export type Point = { x: number; y: number }
export type Shot = Point & {
  vx: number
  vy: number
  life: number
  power: number
  hostile: boolean
  echo: boolean
  gun?: number
  struck?: number[]
  returning?: boolean
}
export type Enemy = Point & {
  id?: number
  kind: string
  elite: boolean
  boss: boolean
  ox: number
  oy: number
  hp: number
  max: number
  face: number
  cool: number
  age: number
  flash: number
  charge: number
  phase: number
  touch: number
  stun?: number
  tx: number
  ty: number
  vx: number
  vy: number
}
export type Effect = Point & { sound: Sound | 'spark'; dx: number; dy: number }
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
const dist = (x: number, y: number) => Math.sqrt(x * x + y * y)
const approach = (a: number, b: number, n: number) => a + clamp(b - a, -n, n)
const lowBossKinds = ['clapper', 'herald', 'dredger', 'leviathan', 'monolith']
const lowBossStages = [19, 23, 27, 35, 39]

function enemy(kind: string, x: number, y: number, elite: boolean, boss: boolean, run: Run): Enemy {
  const zone = Math.floor(run.stage / 3)
  const base: Record<string, number> = { sentry: 8, sniper: 4, manta: 6, pod: 5, crab: 3, skater: 4, prism: 4 }
  const profile = lowEnemyProfile(kind)
  const health = profile
    ? profile.health + (elite && !boss ? 7 : 0)
    : boss ? [76, 118, 170, 166][zone] : elite ? 14 + zone * 4 : (base[kind] ?? 2) + zone
  const hp = health * (run.hard ? 1.35 : 1)
  return {
    kind,
    x,
    y,
    ox: x,
    oy: y,
    elite,
    boss,
    hp,
    max: hp,
    face: -1,
    cool: boss ? 1.65 : 0.7 + (x % 40) / 120,
    age: 0,
    flash: 0,
    charge: 0,
    phase: 0,
    touch: 0,
    tx: x,
    ty: y,
    vx: 0,
    vy: 0,
  }
}
export function begin(run: Run, vault = false) {
  const low = isLow(run)
  const saved = low ? lowRoom(run) : undefined
  const map =
    low
      ? lowTerrain(run.stage, run.seed)
      : isTide(run)
      ? tideTerrain(run.stage, run.seed)
      : vault
        ? chamber(Math.floor(run.stage / 3))
        : terrain(run.stage, run.seed)
  const boss = low ? lowBossStages.includes(run.stage) : run.stage % 3 === 2,
    zone = Math.min(2, Math.floor(run.stage / 3))
  const enemies = map.enemies.flatMap((e, id) => {
    if (saved?.defeated.includes(id)) return []
    const actor = enemy(e.kind, e.x, e.y, !!e.elite, lowBossKinds.includes(e.kind), run)
    if (low) actor.id = id
    return [actor]
  })
  if (saved)
    map.pickups = map.pickups.map((pickup, id) => ({ ...pickup, id })).filter(({ id }) => !saved.collected.includes(id))
  if (!low && run.hard && !boss && !vault) {
    enemies.push(enemy('manta', 484, 56, false, false, run))
    enemies.push(enemy('sniper', map.width - 740, 66, false, false, run))
  }
  if (boss && !low)
    enemies.push(enemy(run.stage === 11 ? 'siren' : ['warden', 'serpent', 'core'][zone], 350, 91, true, true, run))
  const y = map.platforms[0].y
  return {
    run,
    vault,
    passage: '' as '' | 'enter' | 'exit' | 'relic' | 'low',
    map,
    boss,
    zone,
    enemies,
    shots: [] as Shot[],
    tool: undefined as ToolEffect | undefined,
    pulledPickup: undefined as number | Pickup | undefined,
    time: 0,
    cam: 0,
    events: [] as Effect[],
    end: '' as '' | 'dead' | 'clear',
    freeze: 0,
    shield: saved ? !!run.low?.shield && !saved.shieldSpent : run.mods.includes(8) || tideShield(run),
    fury: 0,
    chain: 0,
    chainTime: 0,
    player: {
      x: 38,
      y,
      vx: 0,
      vy: 0,
      face: 1,
      ground: 0,
      air: low ? Number(lowAbilities(run).air) : 1 + Number(run.mods.includes(5)),
      coyote: 0,
      buffer: 0,
      inv: 0,
      dash: 0,
      ready: 0,
      cool: 0,
      recovery: 0,
      drop: 0,
      respawn: 38,
      respawnY: y,
      fired: 0,
      wall: 0,
      kick: 0,
      diving: false,
    },
  }
}
export type World = ReturnType<typeof begin>
export function gateOpen(g: World) {
  return !g.enemies.some((e) => e.elite && e.hp > 0)
}
export const dashTime = (g: World) => 0.84 * (1 - g.run.rank[2] * 0.08)
const has = (g: World, i: number) => g.run.mods.includes(i)
const force = (g: World) => 1 + 0.1 * g.run.rank[1] + (has(g, 10) ? 0.25 : 0)
function emit(g: World, sound: Sound | 'spark', x: number, y: number, dx = 0, dy = 0) {
  g.events.push({ sound, x, y, dx, dy })
}
function hurt(g: World, from: number, pit = false) {
  const p = g.player
  if (!pit && (p.inv > 0 || p.dash > 0)) return
  if (g.shield) {
    g.shield = false
    if (g.run.low?.shield) lowRoom(g.run).shieldSpent = true
  }
  else {
    g.run.hp = Math.max(0, g.run.hp - (g.run.trial === 'depth' ? 2 : 1))
    tideHurt(g)
  }
  p.inv = g.run.hard ? 0.9 : 1.15
  p.diving = false
  p.wall = 0
  p.vy = -134
  p.vx = Math.sign(p.x - from) * 134
  g.chain = 0
  g.freeze = 0.052
  emit(g, pit ? 'fall' : 'hurt', p.x, p.y - 12)
  if (!g.run.hp) g.end = 'dead'
}
function damage(g: World, e: Enemy, n: number) {
  if (e.hp <= 0) return
  e.hp -= n
  e.flash = 0.09
  if (e.hp > 0) {
    emit(g, 'hit', e.x, e.y)
    return
  }
  const r = g.run
  if (e.id !== undefined && r.low) lowRoom(r).defeated.push(e.id)
  r.kills++
  if (!r.low) r.coins += e.boss ? 20 : e.elite ? 7 : 2
  r.score += (e.boss ? 1600 : e.elite ? 400 : 100) * (1 + Math.min(4, g.chain))
  emit(g, 'kill', e.x, e.y, e.boss ? 3 : e.elite ? 2 : 1)
  g.freeze = Math.max(g.freeze, e.boss ? 0.13 : e.elite ? 0.07 : 0.027)
  if (has(g, 9) && r.kills % 5 === 0 && r.hp < r.max) {
    r.hp++
    emit(g, 'heal', g.player.x, g.player.y - 20)
  }
  if (e.kind === 'manta') volley(g, e, 8, Math.PI / 4, 96, 0)
  if (e.elite) {
    emit(g, 'checkpoint', e.x, e.y)
    if (r.stage === 18 && r.low && !r.low.shield && gateOpen(g)) {
      r.low.shield = g.shield = true
      r.score += 900
      emit(g, 'upgrade', g.player.x, g.player.y - 20)
    }
  }
  if (e.boss) {
    if (r.low) {
      if (r.stage === 23) {
        if (!r.low.echoClear) {
          r.low.echoClear = true
          r.max++
          r.hp = r.max
          g.shield = true
          r.score += 2400
          emit(g, 'upgrade', g.player.x, g.player.y - 20)
        }
      } else if (r.stage === 27) {
        if (!r.low.dredgerClear) {
          r.low.dredgerClear = true
          r.max++
          r.hp = r.max
          g.shield = true
          r.score += 2600
          collectTape(g, 2)
          emit(g, 'upgrade', g.player.x, g.player.y - 20)
        }
      } else if (r.stage === 35) {
        if (!r.low.leviathanClear) {
          r.low.leviathanClear = true
          r.max++
          r.hp = r.max
          g.shield = true
          r.score += 3000
          emit(g, 'upgrade', g.player.x, g.player.y - 20)
        }
      } else if (r.stage === 39) {
        if (!r.low.abyssClear) {
          r.low.abyssClear = true
          r.max++
          r.hp = r.max
          g.shield = true
          r.score += 5000
          emit(g, 'upgrade', g.player.x, g.player.y - 20)
        }
      } else {
        r.low.complete = true
      }
    }
    g.end = 'clear'
    g.shots = []
  }
}
function nearest(g: World, x: number, y: number, range: number, ignore?: Enemy) {
  let result: Enemy | undefined
  for (const e of g.enemies) {
    if (e === ignore || e.hp <= 0 || e.x > g.cam + 488 || e.x < g.cam - 8) continue
    const d = dist(e.x - x, e.y - y)
    if (d < range) {
      result = e
      range = d
    }
  }
  return result
}
function shot(g: World, x: number, y: number, angle: number, speed: number, hostile: boolean, echo = false) {
  const v = speed * (hostile && has(g, 11) ? 0.75 : 1)
  const projectile: Shot = {
    x,
    y,
    vx: v * Math.cos(angle),
    vy: v * Math.sin(angle),
    life: hostile ? 4 : g.boss || echo ? 1.25 : 0.48,
    power: force(g) * (echo ? 0.67 : 1),
    hostile,
    echo,
  }
  g.shots.push(projectile)
  return projectile
}
function shoot(g: World) {
  const p = g.player
  const target = nearest(g, p.x, p.y - 12, g.boss ? 470 : 166)
  const dx = target ? target.x - p.x : p.face * 100,
    dy = target ? target.y - p.y + 12 : 0
  const a = Math.atan2(dy, dx)
  if (Math.abs(dx) > 4 && Math.abs(p.vx) < 15) p.face = Math.sign(dx)
  const gun = g.run.weapon
  const arm = arms[gun]
  const spread = gun === 1
  for (let i = spread ? -2 : 0; i <= (spread ? 2 : 0); i++) {
    const s = shot(g, p.x, p.y - 12, a + i * 0.18, arm.speed, false)
    s.gun = gun
    s.power *= arm.power
    if (spread) s.life = 0.34
    if (gun === 2) s.life = 0.72
    if (gun === 3) s.life = g.boss ? 0.75 : 0.43
    if (gun === 5) s.life = g.boss ? 1.25 : 0.76
    if (gun === 6) s.life = 1.55
    if (gun === 9) s.life = g.boss ? 1.15 : arc.life
    if (gun === 10) s.life = g.boss ? 0.95 : voltLance.life
    if (gun === 2 || gun === 3 || gun === 9 || gun === 10) s.struck = []
  }
  if (has(g, 0)) shot(g, p.x - 9 * Math.cos(a), p.y - 12 - 9 * Math.sin(a), a, 388, false, true)
  emit(g, arm.sound, p.x + 10 * Math.cos(a), p.y - 12 + 10 * Math.sin(a), Math.cos(a), Math.sin(a))
  p.cool = arm.cool / (has(g, 4) ? 1.35 : 1) / (g.fury > 0 ? 1.6 : 1)
  p.fired = 0.095
}
function useTideNova(g: World) {
  const p = g.player
  const origin = { x: p.x, y: p.y - 12 }
  const r = tideNova.radius
  p.cool = tideNova.cool / (g.fury > 0 ? 1.5 : 1)
  p.fired = 0.14
  emit(g, tideNova.sound, origin.x, origin.y)
  emit(g, 'echo', origin.x, origin.y, r)
  emit(g, 'impact', origin.x, origin.y)
  if (g.run.low && g.map.relays) {
    g.map.relays.forEach((relay, id) => {
      if (dist(relay.x - origin.x, relay.y - origin.y) <= r + 10) ringRelay(g, id)
    })
  }
  if (g.run.low && g.map.coils) {
    g.map.coils.forEach((coil, id) => {
      if (dist(coil.x - origin.x, coil.y - 16 - origin.y) <= r + 12) crackCoil(g, id, (e, amt) => damage(g, e, amt))
    })
  }
  if (g.run.low && g.map.barriers) {
    g.map.barriers.forEach((b, id) => {
      if (!barrierBroken(g, id) && hitsBarrier(b, origin.x, origin.y, r)) breakBarrier(g, id)
    })
  }
  g.shots = g.shots.filter((s) => {
    if (!s.hostile || dist(s.x - origin.x, s.y - origin.y) > r) return true
    emit(g, 'spark', origin.x, origin.y, s.x, s.y)
    return false
  })
  for (const e of g.enemies) {
    if (e.hp <= 0 || dist(e.x - origin.x, e.y - origin.y) > r + (e.boss ? 20 : 6)) continue
    if (!e.boss) {
      e.stun = 0.55
      e.charge = 0
      e.cool = Math.max(e.cool, 0.9)
    }
    emit(g, 'spark', origin.x, origin.y, e.x, e.y)
    damage(g, e, tideNova.power * force(g))
  }
  if (p.ground < 0) p.vy = Math.min(p.vy, -120)
}
function punch(g: World) {
  const p = g.player
  const target = nearest(g, p.x, p.y - 12, 30)
  if (!target || target.boss) return false
  p.face = Math.sign(target.x - p.x) || p.face
  p.cool = 0.26
  p.fired = 0.12
  target.touch = Math.max(target.touch, 0.28)
  target.vx = p.face * 160
  target.charge = 0
  target.cool = Math.max(target.cool, 0.48)
  emit(g, 'impact', target.x, target.y, p.face)
  emit(g, 'echo', target.x, target.y, 17)
  damage(g, target, 4 * force(g))
  return true
}
function useLasso(g: World) {
  const p = g.player
  const target = lassoAction(g)
  g.pulledPickup = target?.kind === 'pickup' ? (target.pickup?.id ?? target.pickup) : undefined
  g.tool = { kind: 'lasso', x: target?.x ?? p.x + p.face * lasso.range, y: target?.y ?? p.y - 12, life: lasso.duration }
  p.cool = lasso.cool
  p.fired = 0.12
  if (target) p.face = target.x < p.x ? -1 : 1
  if (target?.kind === 'plug' && target.id !== undefined) {
    pullPlug(g, target.id)
    return
  }
  if (target?.kind === 'hook') {
    zipToHook(g, { x: target.x, y: target.y })
    return
  }
  if (target?.kind === 'relay' && target.id !== undefined) {
    ringRelay(g, target.id)
    return
  }
  if (target?.kind === 'enemy' && target.enemy) {
    const e = target.enemy
    if (e.boss) {
      e.charge = Math.max(0, e.charge - 0.22)
      emit(g, 'guard', e.x, e.y)
      emit(g, 'echo', e.x, e.y, 20)
      damage(g, e, 1.5 * force(g))
    } else {
      const pullDir = Math.sign(p.x - e.x) || -p.face
      e.vx = pullDir * 230
      e.charge = 0
      e.stun = 0.45
      e.cool = Math.max(e.cool, 0.9)
      e.touch = Math.max(e.touch, 0.25)
      emit(g, 'impact', e.x, e.y, pullDir)
      emit(g, 'echo', e.x, e.y, 18)
    }
    return
  }
  emit(g, lasso.sound, p.x, p.y - 12)
}
function useWhip(g: World) {
  const p = g.player
  const origin = { x: p.x, y: p.y - 12 }
  g.tool = { kind: 'whip', x: p.x + p.face * whip.range, y: origin.y, life: whip.duration }
  p.cool = whip.cool
  p.fired = 0.12
  emit(g, whip.sound, origin.x, origin.y)
  let connected = false
  if (g.run.low && g.map.relays) {
    g.map.relays.forEach((relay, id) => {
      if (inWhipSweep(origin, p.face, relay, 10) && ringRelay(g, id)) connected = true
    })
  }
  if (g.run.low && g.map.coils) {
    g.map.coils.forEach((coil, id) => {
      if (inWhipSweep(origin, p.face, { x: coil.x, y: coil.y - 16 }, 14) && crackCoil(g, id, (e, amt) => damage(g, e, amt))) {
        connected = true
      }
    })
  }
  if (g.run.low && g.map.barriers) {
    g.map.barriers.forEach((b, id) => {
      if (!barrierBroken(g, id) && inWhipSweep(origin, p.face, { x: b.x + b.w / 2, y: b.y + b.h / 2 }, Math.max(b.w, b.h) / 2)) {
        if (breakBarrier(g, id)) connected = true
      }
    })
  }
  g.shots = g.shots.filter((s) => {
    if (!s.hostile || !inWhipSweep(origin, p.face, s)) return true
    emit(g, 'spark', origin.x, origin.y, s.x, s.y)
    return false
  })
  const struck: Enemy[] = []
  for (const e of g.enemies) {
    if (e.hp <= 0 || !inWhipSweep(origin, p.face, e, e.boss ? 18 : 0)) continue
    connected = true
    struck.push(e)
    if (!e.boss) {
      e.stun = whip.stun
      e.charge = 0
      e.cool = Math.max(e.cool, 0.85)
    }
    emit(g, 'spark', origin.x, origin.y, e.x, e.y)
    damage(g, e, whip.power * force(g))
  }
  // Arc bonus chain sparks forward between nearby enemies when the whip connects.
  if (struck.length > 0 && g.run.low) {
    for (const hit of struck) {
      const neighbor = g.enemies.find(
        (other) =>
          other !== hit &&
          other.hp > 0 &&
          (other.x - origin.x) * p.face >= 0 &&
          dist(other.x - hit.x, other.y - hit.y) <= 76,
      )
      if (!neighbor) continue
      emit(g, 'spark', hit.x, hit.y, neighbor.x, neighbor.y)
      damage(g, neighbor, 1.5 * force(g))
    }
  }
  if (p.ground < 0 && connected) p.vy = Math.min(p.vy, -135)
}
function bounce(g: World, oldY: number, extraJumps: number) {
  const p = g.player
  let crown = p.y
  let target: Enemy | undefined
  for (const e of g.enemies) {
    if (e.hp <= 0 || e.boss || e.touch > 0 || Math.abs(e.x - p.x) >= (e.elite ? 15 : 11)) continue
    const top = e.y - (e.elite ? 14 : 10)
    if (oldY <= top && top <= crown) {
      crown = top
      target = e
    }
  }
  if (!target) return
  p.y = crown
  p.vy = -280
  p.air = extraJumps
  p.coyote = 0
  p.buffer = 0
  target.touch = 0.32
  emit(g, 'impact', p.x, crown)
  emit(g, 'echo', p.x, crown, 21)
  damage(g, target, 3 * force(g))
}
export function changeWeapon(g: World) {
  const r = g.run
  const low = isLow(r)
  const available = low ? allowedLowWeapons(r) : [0]
  if (low) {
    if (available.length === 1) return
  } else {
    available.push(1)
    if (r.echoes || r.stage >= 3) available.push(2)
    if (r.tideWon || isTide(r)) available.push(3, 4)
  }
  r.weapon = available[(available.indexOf(r.weapon) + 1) % available.length]
  emit(g, 'switch', g.player.x, g.player.y - 12)
}
function movement(g: World, k: Input) {
  const p = g.player
  const low = g.run.low && lowAbilities(g.run)
  const extraJumps = low ? Number(low.air) : 1 + Number(has(g, 5))
  if (p.recovery > 0) {
    p.recovery -= dt
    if (!k.jump && !k.dash) return
    p.recovery = 0
  }
  p.inv -= dt
  p.buffer -= dt
  p.coyote -= dt
  p.ready -= dt
  p.cool -= dt
  p.fired -= dt
  p.drop -= dt
  p.kick -= dt
  if (k.swap) changeWeapon(g)
  if (low && k.drop) {
    const door = doorAt(g)
    if (door) {
      if (lowDoorOpen(g, door)) g.passage = 'low'
      else emit(g, 'guard', door.x, door.y - 10)
      return
    }
  }
  if (k.drop && p.ground >= 0 && ((g.vault && p.x < 66) || (atHatch(g) && gateOpen(g) && !recovered(g)))) {
    g.passage = g.vault ? 'exit' : 'enter'
    return
  }
  if (!low && k.drop && p.ground < 0 && p.dash <= 0 && !p.diving) {
    p.diving = true
    p.vy = 490
    p.buffer = 0
    p.wall = 0
    emit(g, 'dash', p.x, p.y)
  }
  if (p.wall && k.jump && !p.diving) {
    p.kick = 0.145
    p.vx = -p.wall * 184
    p.face = -p.wall
    p.vy = -269
    p.air = extraJumps
    p.wall = 0
    p.buffer = 0
    k = { ...k, jump: false }
    emit(g, 'double', p.x, p.y)
  }
  p.wall = 0
  if (k.jump) p.buffer = 0.135
  if (k.axis && p.dash <= 0 && p.kick <= 0) p.face = k.axis
  if ((!low || low.dash) && k.dash && p.ready <= 0 && p.dash <= 0) {
    p.diving = false
    p.dash = 0.134
    p.ready = dashTime(g)
    p.vy = 0
    p.ground = -1
    emit(g, 'dash', p.x, p.y - 11, p.face)
  }
  let oldY = p.y
  const wasGrounded = p.ground >= 0
  const staticCount = g.map.platforms.length
  const ridingIndex = low && g.map.movers && p.ground >= staticCount ? p.ground - staticCount : -1
  if (ridingIndex >= 0) {
    const m = g.map.movers![ridingIndex]
    const prev = moverOffset(m, g.time - dt)
    const cur = moverOffset(m, g.time)
    p.x = clamp(p.x + (cur.dx - prev.dx), 9, g.map.width - 9)
    p.y = m.y + cur.dy
    oldY = p.y
  }
  const dashing = p.dash > 0
  if (p.dash > 0) {
    p.vx = p.face * 610
    p.dash -= dt
    if (p.dash <= 0) {
      p.inv = Math.max(p.inv, 0.09)
      if (has(g, 1)) {
        emit(g, 'echo', p.x, p.y - 11, 54)
        for (const e of g.enemies) if (dist(p.x - e.x, p.y - 11 - e.y) < 54) damage(g, e, 3 * force(g))
      }
    }
  } else {
    const ground = g.map.platforms[p.ground]
    const canDrop = (ground && ground.h + ground.y < 269) || ridingIndex >= 0
    if (canDrop && k.drop) {
      p.drop = 0.13
      p.ground = -1
      p.y += 2
      p.coyote = 0
    }
    if (!p.diving && p.buffer > 0 && (p.ground >= 0 || p.coyote > 0 || p.air > 0)) {
      const aerial = p.ground < 0 && p.coyote <= 0
      if (aerial) p.air--
      p.vy = aerial ? -240 : -260
      p.ground = -1
      p.buffer = 0
      p.coyote = 0
      p.drop = 0
      emit(g, aerial ? 'double' : 'jump', p.x, p.y)
    }
    if (p.vy < -193 && !k.held) p.vy = -193
    if (p.kick <= 0) p.vx = approach(clamp(p.vx, -158, 158), k.axis * 144, (p.ground >= 0 ? 1770 : 1250) * dt)
    p.vy = p.diving ? 490 : Math.min(385, p.vy + 860 * dt)
    if (k.fire && p.cool <= 0) {
      if (!low) shoot(g)
      else if (g.run.weapon === 7) {
        if (low.lasso) useLasso(g)
      } else if (g.run.weapon === 8) {
        if (low.whip) useWhip(g)
      } else if (g.run.weapon === 11) {
        if (low.nova) useTideNova(g)
      } else if (low.pulse && !punch(g)) shoot(g)
    }
  }
  const oldX = p.x
  p.x = clamp(p.x + p.vx * dt, 9, g.map.width - 9)
  if (low && g.map.barriers) {
    g.map.barriers.forEach((b, id) => {
      if (barrierBroken(g, id)) return
      if (dashing && hitsBarrier(b, p.x, p.y - 12, 10)) {
        breakBarrier(g, id)
        return
      }
      if (p.y > b.y && p.y - 22 < b.y + b.h) {
        if (oldX <= b.x - 5 && p.x > b.x - 5) {
          p.x = b.x - 5.02
          p.vx = 0
        } else if (oldX >= b.x + b.w + 5 && p.x < b.x + b.w + 5) {
          p.x = b.x + b.w + 5.02
          p.vx = 0
        }
      }
    })
  }
  // Catch the last few pixels of a ledge. Deeper misses stop at its side.
  for (const f of g.map.platforms) {
    if (f.h + f.y < 270 || p.y <= f.y) continue
    const left = oldX < f.x - 5 && p.x >= f.x - 5
    const right = oldX > f.x + f.w + 5 && p.x <= f.x + f.w + 5
    if (!left && !right) continue
    if (p.y <= f.y + 6 && p.vy >= 0) {
      p.y = f.y
      p.vy = 0
      oldY = f.y
    } else {
      p.x = left ? f.x - 5.02 : f.x + f.w + 5.02
      p.vx = 0
      const side = left ? 1 : -1
      if (!low && k.axis === side && p.dash <= 0 && !p.diving && p.kick <= 0) {
        p.wall = side
        p.vy = Math.min(p.vy, -112)
        p.air = extraJumps
        if (p.y - f.y <= 3) {
          p.x += side * 7
          p.y = f.y
          oldY = p.y
          p.vy = 0
          p.wall = 0
        }
      }
    }
  }
  p.y = Math.max(38, p.y + p.vy * dt)
  if (low && !p.diving && p.dash <= 0 && g.map.vents) {
    for (const v of g.map.vents) {
      if (ventActive(v, g.time) && inVent(v, p.x, p.y - 10)) {
        p.vy = approach(p.vy, -190, 1550 * dt)
        p.ground = -1
        p.coyote = 0
        break
      }
    }
  }
  if (dashing && low && g.map.relays) {
    g.map.relays.forEach((relay, id) => {
      if (dist(relay.x - p.x, relay.y - (p.y - 12)) < relayRadius + 14) ringRelay(g, id)
    })
  }
  if (dashing && low && !g.run.low!.seal) {
    const seal = doors(g.run.stage).find((door) => door.dashSeal)
    if (seal && Math.abs(seal.x - p.x) <= 20 && Math.abs(seal.y - p.y) <= 16) {
      g.run.low!.seal = true
      emit(g, 'upgrade', seal.x, seal.y - 12)
      emit(g, 'echo', seal.x, seal.y - 12, 35)
    }
  }
  if (p.y === 38) p.vy = Math.max(0, p.vy)
  p.ground = -1
  if (p.vy >= 0 && p.dash <= 0) {
    for (const [i, f] of g.map.platforms.entries()) {
      if (
        p.x < f.x - 5 ||
        p.x > f.x + f.w + 5 ||
        oldY > f.y + 0.01 ||
        p.y < f.y ||
        (p.drop > 0 && f.h + f.y < 269)
      )
        continue
      p.ground = i
      p.y = f.y
      p.vy = 0
      p.air = extraJumps
      p.coyote = 0.092
      if (
        p.x > f.x + 8 &&
        p.x < f.x + f.w - 8 &&
        !g.map.spikes.some((s) => Math.abs(s.y - f.y) < 3 && p.x >= s.x - 17 && p.x <= s.x + s.w + 17)
      ) {
        const rx = clamp(p.x, f.x + 19, f.x + f.w - 36)
        if (!g.map.spikes.some((s) => s.y === f.y && rx >= s.x - 15 && rx <= s.x + s.w + 15)) {
          p.respawn = rx
          p.respawnY = f.y
        }
      }
    }
    if (low && p.ground < 0 && p.drop <= 0 && g.map.movers) {
      g.map.movers.forEach((m, i) => {
        if (p.ground >= 0) return
        const rect = moverRect(m, g.time)
        const prevTop = moverRect(m, g.time - dt).y
        if (p.x >= rect.x - 5 && p.x <= rect.x + rect.w + 5 && oldY <= Math.max(rect.y, prevTop) + 2 && p.y >= rect.y - 0.5) {
          p.ground = staticCount + i
          p.y = rect.y
          p.vy = 0
          p.air = extraJumps
          p.coyote = 0.092
        }
      })
    }
  }
  if (low && !dashing && p.vy >= 0 && g.map.pads) {
    for (const pad of g.map.pads) {
      if (padHit(pad, p.x, p.y, oldY)) {
        p.y = pad.y - 4
        p.vy = pad.power ?? -375
        p.ground = -1
        p.air = extraJumps
        p.ready = 0
        p.coyote = 0
        p.buffer = 0
        emit(g, 'double', pad.x, pad.y)
        emit(g, 'echo', pad.x, pad.y - 4, 24)
        break
      }
    }
  }
  if (low && !dashing && !wasGrounded && p.vy > 0) bounce(g, oldY, extraJumps)
  if (p.diving && p.ground >= 0) {
    p.diving = false
    p.ready = 0
    g.freeze = 0.055
    emit(g, 'impact', p.x, p.y)
    emit(g, 'echo', p.x, p.y, 52)
    tideDive(g, shot)
    if (g.vault && Math.abs(p.x - sealX(g)) <= 26 && p.y === 204) g.passage = 'relic'
    for (const e of g.enemies) if (dist(e.x - p.x, e.y - p.y) < 54) damage(g, e, 6 * force(g))
  }
  if (!wasGrounded && p.ground >= 0) emit(g, 'jump', p.x, p.y, 0, 1)
  if (p.y > 278) {
    hurt(g, p.x, true)
    p.x = p.respawn
    p.y = p.respawnY
    p.vy = p.vx = p.dash = 0
    p.air = extraJumps
    p.coyote = 0.12
    p.recovery = 0.34
  }
  for (const s of g.map.spikes)
    if (p.x > s.x - 4 && p.x < s.x + s.w + 4 && p.y > s.y - 7 && p.y < s.y + 12) hurt(g, s.x + s.w / 2)
  const target = clamp(p.x - 171, 0, g.map.width - 480)
  g.cam = approach(g.cam, target, Math.max(60, Math.abs(target - g.cam) * 10) * dt)
}
function collect(g: World) {
  const p = g.player,
    r = g.run
  if (r.low && g.map.tapes) {
    for (const tape of g.map.tapes) {
      if (!tapeCollected(r, tape.id) && dist(tape.x - p.x, tape.y - (p.y - 12)) < 22) collectTape(g, tape.id)
    }
  }
  g.map.pickups = g.map.pickups.filter((o) => {
    const pulled = g.pulledPickup === (o.id ?? o)
    if (!canCollect(g, o)) {
      if (pulled) g.pulledPickup = undefined
      return true
    }
    let d = dist(o.x - p.x, o.y - p.y + 12)
    if (pulled && g.tool?.kind === 'lasso') {
      if (d > 0) {
        const fraction = Math.min(1, lasso.speed * dt / d)
        o.x += (p.x - o.x) * fraction
        o.y += (p.y - 12 - o.y) * fraction
        d = dist(o.x - p.x, o.y - p.y + 12)
      }
      g.tool.x = o.x
      g.tool.y = o.y
    }
    if (d < (has(g, 6) ? 100 : 26)) {
      if (d > 15) {
        o.x += (p.x - o.x) * dt * 14
        o.y += (p.y - 12 - o.y) * dt * 14
      } else {
        if (o.kind === 'heart') {
          r.hp = Math.min(r.max, r.hp + 2)
          emit(g, 'heal', o.x, o.y)
        }
        if (o.kind === 'shell') {
          g.shield = true
          emit(g, 'pickup', o.x, o.y)
          emit(g, 'echo', p.x, p.y - 12, 32)
        }
        if (o.kind === 'air' && r.low) {
          r.low.air = true
          p.air = 1
          emit(g, 'upgrade', o.x, o.y)
          emit(g, 'echo', o.x, o.y, 32)
        }
        if (o.kind === 'vital' && r.low) {
          r.max++
          r.hp = r.max
          g.shield = true
          r.score += 500
          emit(g, 'upgrade', o.x, o.y)
          emit(g, 'echo', p.x, p.y - 12, 36)
        }
        if (o.kind === 'battery') {
          emit(g, 'bell', o.x, o.y)
          emit(g, 'echo', o.x, o.y, 240)
          for (const e of g.enemies) {
            if (e.hp <= 0 || e.x < g.cam || e.x > g.cam + 480 || e.y < 0 || e.y > 270) continue
            emit(g, 'spark', o.x, o.y, e.x, e.y)
            damage(g, e, 8 * force(g))
          }
          // Catch the shrapnel from any mantas destroyed by the discharge too.
          g.shots = g.shots.filter((s) => !s.hostile)
        }
        if (o.kind === 'gem') {
          if (!r.low) r.coins += 5
          r.score += 100
          g.fury = 5
          emit(g, 'pickup', o.x, o.y)
        }
        if (o.kind === 'coin') {
          if (!r.low) r.coins++
          r.score += 10
          emit(g, 'gold', o.x, o.y)
        }
        if (r.low && o.id !== undefined) lowRoom(r).collected.push(o.id)
        if (pulled) g.pulledPickup = undefined
        return false
      }
    }
    return true
  })
}
function volley(g: World, e: Enemy, count: number, gap: number, speed: number, angle: number) {
  for (let i = 0; i < count; i++) shot(g, e.x, e.y, angle + gap * (i - (count - 1) / 2), speed, true)
  emit(g, 'enemy', e.x, e.y)
}
// Telegraph each attack before committing to the target. The second phase
// shortens recovery and adds a projectile to each side of the pattern.
function attack(g: World, e: Enemy) {
  const low = e.hp / e.max < 0.5
  const angle = Math.atan2(e.ty - e.y, e.tx - e.x)
  const quick = (g.run.hard ? 0.8 : 1) * (low && e.boss ? 0.78 : 1)
  const profile = lowEnemyProfile(e.kind)
  if (profile) {
    for (const r of lowSalvo(e, g.run.hard) ?? []) shot(g, r.x, r.y, r.angle, r.speed, true)
    emit(g, 'enemy', e.x, e.y)
    e.phase = (e.phase + 1) % profile.phases
    e.cool = profile.recovery * quick
    return
  }
  const rays = tideSalvo(e, g.run.hard)
  if (rays) {
    for (const r of rays) shot(g, r.x, r.y, r.angle, r.speed, true)
    emit(g, 'enemy', e.x, e.y)
    if (e.boss) {
      e.phase = (e.phase + 1) % (low ? 5 : 4)
      e.cool = 1.82 * quick
    } else e.cool = (e.elite ? 1.5 : 2.2) * quick
    return
  }
  if (e.boss) {
    const i = e.phase++ % 3
    if (g.run.hard && i !== 1) volley(g, e, 6, Math.PI / 3, 72, angle + 0.4)
    if (i === 2) {
      for (let j = -1; j <= 1; j++) shot(g, clamp(e.tx + j * 15, 4, 476), 14, Math.PI / 2, 200, true)
    }
    if (e.kind === 'warden') {
      if (i === 1) volley(g, e, low ? 14 : 10, (Math.PI * 2) / (low ? 14 : 10), 79, angle)
      else volley(g, e, low ? 7 : 5, 0.22, i ? 128 : 103, angle)
    } else if (e.kind === 'serpent') {
      if (i === 1) {
        const a = Math.atan2(e.ty - e.y, e.tx - e.x)
        e.vx = 360 * Math.cos(a)
        e.vy = 360 * Math.sin(a)
      } else volley(g, e, low ? 9 : 7, 0.18, 123, angle)
    } else {
      if (i === 1) {
        for (let j = 0; j < 12; j++) {
          if (Math.abs(20 + j * 40 - e.tx) > 27) shot(g, 20 + j * 40, 9, Math.PI / 2, 122, true)
        }
        emit(g, 'enemy', e.x, e.y)
      } else volley(g, e, i === 2 ? 16 : 7, i === 2 ? Math.PI / 8 : 0.16, i === 2 ? 102 : 146, angle)
    }
    e.cool = (g.zone === 0 ? 1.5 : 1.27) * quick
  } else {
    if (e.kind === 'sniper') {
      volley(g, e, 1, 0, 306, angle)
      e.cool = 1.9 * quick
      return
    }
    if (e.kind === 'manta') {
      volley(g, e, 3, 0.32, 120, angle)
      e.cool = 2.1 * quick
      return
    }
    if (e.kind === 'wasp') {
      e.vx = 198 * Math.cos(angle)
      e.vy = 198 * Math.sin(angle)
    } else volley(g, e, e.elite ? 5 : e.kind === 'pod' ? 3 : 1, 0.23, 112 + g.zone * 14, angle)
    e.cool = (e.elite ? 1.18 : 2.06) * quick
  }
}
function enemies(g: World) {
  const p = g.player
  for (const e of g.enemies) {
    if (e.hp <= 0 || e.x < g.cam - 65 || e.x > g.cam + 512) continue
    e.touch -= dt
    e.flash -= dt
    if (e.stun && e.stun > 0) {
      e.stun -= dt
      continue
    }
    const tide = e.kind === 'siren' || e.kind === 'prism' || e.kind === 'skater'
    const profile = lowEnemyProfile(e.kind)
    // Hold the firing position until the telegraphed paths have been launched.
    if (!(tide || profile) || !e.charge) e.age += dt
    const dx = p.x - e.x,
      dy = p.y - 12 - e.y
    e.face = dx < 0 ? -1 : 1
    if (g.run.low && !e.boss && Math.abs(e.vx) > 10) {
      e.x = clamp(e.x + e.vx * dt, 16, g.map.width - 16)
      e.vx *= 0.90
    } else if (profile) {
      const spot = lowEnemyPosition(e, g.map.width)
      if (spot) {
        e.x = spot.x
        e.y = spot.y
      }
      if (e.charge) e.face = e.tx < e.x ? -1 : 1
    } else if (e.kind === 'skater') {
      e.x = e.ox + Math.sin(e.age * 3.6) * 16
      if (e.charge) e.face = e.tx < e.x ? -1 : 1
    } else if (e.kind === 'siren') {
      e.x = e.ox - 110 + 135 * Math.cos(e.age * 0.94 + 0.62)
      e.y = e.oy + 16 + Math.sin(e.age * 1.88 - 0.55) * 30
    } else if (e.kind === 'crab') e.x = e.ox + Math.sin(e.age * 2) * 17
    else if (e.kind !== 'pod' && e.kind !== 'sentry') {
      if (dist(e.vx, e.vy) > 6) {
        e.x = clamp(e.x + e.vx * dt, 25, g.map.width - 25)
        e.y = clamp(e.y + e.vy * dt, 55, 201)
        e.vx *= 0.988
        e.vy *= 0.988
      } else {
        const tx = e.ox + (e.boss ? Math.sin(e.age * 1.1) * 104 - 65 : Math.sin(e.age * 2) * 20)
        const ty = e.oy + (e.boss ? Math.sin(e.age * 1.7) * 36 + 12 : Math.sin(e.age * 3) * 12)
        e.x = approach(e.x, tx, dt * (e.boss ? 116 : 63))
        e.y = approach(e.y, ty, dt * 70)
      }
    }
    const range = profile?.range ?? (e.kind === 'sniper' ? 315 : 254)
    const inRange = (e.kind !== 'crab' || e.elite) && dist(dx, dy) < range
    if (e.boss || ((tide || profile) && e.charge > 0) || inRange) {
      e.cool -= dt
      const tele = profile?.telegraph ?? (e.kind === 'sniper' || e.kind === 'siren' ? 0.78 : tide || e.boss ? 0.56 : 0.4)
      if (e.cool <= tele && e.charge === 0) {
        if (lowBossKinds.includes(e.kind) || e.kind === 'siren') emit(g, 'siren', e.x, e.y)
        e.tx = p.x
        e.ty = p.y - 11
      }
      e.charge = clamp(1 - e.cool / tele, 0, 1)
      if (e.cool <= 0) {
        attack(g, e)
        e.charge = 0
      }
    }
    const rad = e.boss ? 25 : e.elite ? 14 : 10
    if (Math.abs(dx) < rad + 7 && Math.abs(dy) < rad + 10) {
      if (p.diving && p.y - 12 <= e.y && e.touch <= 0) {
        e.touch = 0.35
        damage(g, e, 5 * force(g))
      } else if (p.dash > 0 && e.touch <= 0) {
        e.touch = 0.48
        g.chain++
        g.chainTime = 1.3
        g.run.chain = Math.max(g.run.chain, g.chain)
        if (!g.run.low) g.run.coins += Math.min(g.chain, 3)
        p.ready = 0
        p.air = g.run.low ? Number(lowAbilities(g.run).air) : 1 + Number(has(g, 5))
        damage(g, e, (has(g, 7) ? 10 : 5) * force(g))
        emit(g, 'echo', e.x, e.y, 24, g.chain)
      } else if (e.touch <= 0) hurt(g, e.x)
    }
  }
  g.enemies = g.enemies.filter((e) => e.hp > 0)
}
function guarded(e: Enemy, dx: number) {
  return e.kind === 'sentry' && e.charge <= 0 && dx * e.face < 0
}
function explode(g: World, s: Shot, direct?: Enemy) {
  const radius = 72
  emit(g, 'echo', s.x, s.y, radius)
  for (const e of g.enemies) {
    if (e === direct || e.hp <= 0 || dist(e.x - s.x, e.y - s.y) > radius) continue
    if (guarded(e, e.x - s.x)) emit(g, 'guard', e.x, e.y)
    else damage(g, e, s.power * 0.75)
  }
}
function strike(g: World, s: Shot, e: Enemy) {
  s.struck?.push(e.ox)
  if (!s.echo && s.gun !== 2 && guarded(e, s.vx)) {
    emit(g, 'guard', s.x, s.y)
  } else {
    damage(g, e, s.power)
    if (has(g, 3)) {
      const next = nearest(g, e.x, e.y, 114, e)
      if (next) {
        damage(g, next, s.power * 0.8)
        emit(g, 'spark', e.x, e.y, next.x, next.y)
      }
    }
  }
  if (s.gun === 4) explode(g, s, e)
}
function projectiles(g: World) {
  const p = g.player
  const keep: Shot[] = []
  const discs = g.run.low ? g.shots.filter((s) => s.gun === 5) : []
  for (const s of g.shots) {
    s.life -= dt
    if (s.gun === 6) {
      const target = nearest(g, s.x, s.y, g.boss ? 280 : 190)
      if (target) steerSeeker(s, target, dt)
    }
    // A blade can hit each enemy once per leg. Steer toward the current catch
    // point every tick, so jumping or dashing changes its path through the crowd.
    if (
      s.gun === 3 &&
      !s.returning &&
      (s.life <= 0 || s.x <= g.cam || s.x >= g.cam + 480 || s.y <= 5 || s.y >= 265)
    ) {
      s.returning = true
      s.struck = []
      s.life = 1.6
    }
    if (s.returning) {
      const dx = p.x - s.x,
        dy = p.y - 12 - s.y
      const distance = dist(dx, dy)
      if (distance < 9) continue
      s.vx = (540 * dx) / distance
      s.vy = (540 * dy) / distance
    }
    s.x += s.vx * dt
    s.y += s.vy * dt
    if (s.x < g.cam - 80 || s.x > g.cam + 560 || s.y < 0 || s.y > 270) continue
    if (s.life <= 0) {
      if (s.gun === 4) explode(g, s)
      continue
    }
    if (s.hostile) {
      const disc = discs.find((d) => !d.echo && d.life > 0 && dist(d.x - s.x, d.y - s.y) < 16)
      if (disc) {
        const target = nearest(g, disc.x, disc.y, 450)
        const angle = target ? Math.atan2(target.y - disc.y, target.x - disc.x) : Math.atan2(disc.vy, disc.vx)
        disc.echo = true
        disc.power = 4 * force(g)
        disc.vx = 350 * Math.cos(angle)
        disc.vy = 350 * Math.sin(angle)
        emit(g, 'echo', disc.x, disc.y, 18)
        continue
      }
      if (dist(s.x - p.x, s.y - p.y + 12) < (p.dash > 0 ? 24 : 10)) {
        if (p.dash > 0) {
          const target = nearest(g, p.x, p.y, 500)
          const a = target ? Math.atan2(target.y - s.y, target.x - s.x) : Math.atan2(-s.vy, -s.vx)
          s.hostile = false
          s.vx = Math.cos(a) * 320
          s.vy = Math.sin(a) * 320
          s.power = 4 * force(g)
          s.echo = true
          emit(g, 'echo', s.x, s.y, 12)
          tideParry(g)
        } else {
          hurt(g, s.x)
          continue
        }
      }
    } else {
      if (g.run.low && s.gun === 10 && g.map.coils) {
        g.map.coils.forEach((coil, id) => {
          if (dist(coil.x - s.x, coil.y - 16 - s.y) < 20) crackCoil(g, id, (e, amt) => damage(g, e, amt))
        })
      }
      if (g.run.low && s.gun === 10 && g.map.barriers) {
        g.map.barriers.forEach((b, id) => {
          if (!barrierBroken(g, id) && hitsBarrier(b, s.x, s.y, 4)) breakBarrier(g, id)
        })
      }
      if (g.run.low && g.map.relays) {
        let hitRelay = false
        g.map.relays.forEach((relay, id) => {
          if (dist(relay.x - s.x, relay.y - s.y) < relayRadius + (s.gun === 9 || s.gun === 10 ? 8 : 2)) {
            if (ringRelay(g, id) && !s.struck) hitRelay = true
          }
        })
        if (hitRelay) continue
      }
      const e = g.enemies.find(
        (e) =>
          e.hp > 0 && !s.struck?.includes(e.ox) && dist(e.x - s.x, e.y - s.y) < (e.boss ? 29 : e.elite ? 17 : 13),
      )
      if (e) {
        strike(g, s, e)
        if (!s.struck) {
          if (s.gun === 5) s.life = 0
          continue
        }
      }
    }
    keep.push(s)
  }
  g.shots = g.end ? [] : keep
}
export function tick(g: World, input: Input) {
  if (g.end || g.passage) return
  if (g.freeze > 0) {
    g.freeze -= dt
    return
  }
  g.time += dt
  g.run.elapsed += dt
  if (g.run.trial === 'race' && g.run.elapsed >= raceSeconds) {
    g.end = 'dead'
    emit(g, 'fall', g.player.x, g.player.y)
    return
  }
  g.chainTime -= dt
  g.fury -= dt
  if (g.tool && (g.tool.life -= dt) <= 0) {
    g.tool = undefined
    g.pulledPickup = undefined
  }
  if (g.chainTime <= 0) g.chain = 0
  movement(g, input)
  if (g.passage || (g.end && g.tool?.kind !== 'whip')) return
  if (!g.end) {
    collect(g)
    enemies(g)
    if (!g.end) projectiles(g)
  }
  if (
    !g.end &&
    !g.boss &&
    !g.vault &&
    !g.run.low &&
    g.player.x > g.map.width - 60 &&
    Math.abs(g.player.y - g.map.platforms.find((f) => f.x + f.w === g.map.width)!.y) < 32 &&
    gateOpen(g)
  )
    g.end = 'clear'
  if (g.end === 'clear') g.run.score += 500
}
