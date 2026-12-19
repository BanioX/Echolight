import type { Sound } from './audio'
import { terrain } from './terrain'
import type { Run } from './progression'

export const dt = 1 / 120
export type Input = { axis: number; jump: boolean; held: boolean; dash: boolean; fire: boolean; drop: boolean }
export type Point = { x: number; y: number }
type Shot = Point & { vx: number; vy: number; life: number; power: number; hostile: boolean; echo: boolean }
export type Enemy = Point & {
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
  tx: number
  ty: number
  vx: number
  vy: number
}
export type Effect = Point & { sound: Sound | 'spark'; dx: number; dy: number }
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
const dist = (x: number, y: number) => Math.sqrt(x * x + y * y)
const approach = (a: number, b: number, n: number) => a + clamp(b - a, -n, n)

function enemy(kind: string, x: number, y: number, elite: boolean, boss: boolean, run: Run): Enemy {
  const hp =
    (boss
      ? [76, 118, 170][Math.floor(run.stage / 3)]
      : (elite ? 14 : kind === 'pod' ? 5 : kind === 'crab' ? 3 : 2) +
        Math.floor(run.stage / 3) * (elite ? 4 : 1)) * (run.hard ? 1.35 : 1)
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
export function begin(run: Run) {
  const map = terrain(run.stage, run.seed)
  const boss = run.stage % 3 === 2,
    zone = Math.floor(run.stage / 3)
  const enemies = map.enemies.map((e) => enemy(e.kind, e.x, e.y, !!e.elite, false, run))
  if (boss) enemies.push(enemy(['warden', 'serpent', 'core'][zone], 350, 91, true, true, run))
  const y = map.platforms[0].y
  return {
    run,
    map,
    boss,
    zone,
    enemies,
    shots: [] as Shot[],
    time: 0,
    cam: 0,
    events: [] as Effect[],
    end: '' as '' | 'dead' | 'clear',
    freeze: 0,
    shield: run.mods.includes(8),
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
      air: 1 + Number(run.mods.includes(5)),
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
  if (g.shield) g.shield = false
  else g.run.hp = Math.max(0, g.run.hp - 1)
  p.inv = 1.45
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
  r.kills++
  r.coins += e.boss ? 20 : e.elite ? 7 : 2
  r.score += (e.boss ? 1600 : e.elite ? 400 : 100) * (1 + Math.min(4, g.chain))
  emit(g, 'kill', e.x, e.y, e.boss ? 3 : e.elite ? 2 : 1)
  g.freeze = Math.max(g.freeze, e.boss ? 0.13 : e.elite ? 0.07 : 0.027)
  if (has(g, 9) && r.kills % 5 === 0 && r.hp < r.max) {
    r.hp++
    emit(g, 'heal', g.player.x, g.player.y - 20)
  }
  if (e.elite) emit(g, 'checkpoint', e.x, e.y)
  if (e.boss) {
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
  g.shots.push({
    x,
    y,
    vx: v * Math.cos(angle),
    vy: v * Math.sin(angle),
    life: hostile ? 4 : g.boss || echo ? 1.25 : 0.48,
    power: force(g) * (echo ? 0.67 : 1),
    hostile,
    echo,
  })
}
function shoot(g: World) {
  const p = g.player
  const target = nearest(g, p.x, p.y - 12, g.boss ? 470 : 166)
  const dx = target ? target.x - p.x : p.face * 100,
    dy = target ? target.y - p.y + 12 : 0
  const a = Math.atan2(dy, dx)
  if (Math.abs(dx) > 4 && Math.abs(p.vx) < 15) p.face = Math.sign(dx)
  shot(g, p.x, p.y - 12, a, 400, false)
  if (has(g, 0)) shot(g, p.x - 9 * Math.cos(a), p.y - 12 - 9 * Math.sin(a), a, 388, false, true)
  emit(g, 'shot', p.x + 10 * Math.cos(a), p.y - 12 + 10 * Math.sin(a), Math.cos(a), Math.sin(a))
  p.cool = 0.17 / (has(g, 4) ? 1.35 : 1) / (g.fury > 0 ? 1.6 : 1)
  p.fired = 0.095
}
function movement(g: World, k: Input) {
  const p = g.player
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
  if (k.jump) p.buffer = 0.135
  if (k.axis && p.dash <= 0) p.face = k.axis
  if (k.dash && p.ready <= 0 && p.dash <= 0) {
    p.dash = 0.134
    p.ready = dashTime(g)
    p.vy = 0
    p.ground = -1
    emit(g, 'dash', p.x, p.y - 11, p.face)
  }
  let oldY = p.y
  const wasGrounded = p.ground >= 0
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
    if (ground && k.drop && ground.h + ground.y < 269) {
      p.drop = 0.13
      p.ground = -1
      p.y += 2
      p.coyote = 0
    }
    if (p.buffer > 0 && (p.ground >= 0 || p.coyote > 0 || p.air > 0)) {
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
    p.vx = approach(clamp(p.vx, -158, 158), k.axis * 144, (p.ground >= 0 ? 1770 : 1250) * dt)
    p.vy = Math.min(385, p.vy + 860 * dt)
    if (k.fire && p.cool <= 0) shoot(g)
  }
  const oldX = p.x
  p.x = clamp(p.x + p.vx * dt, 9, g.map.width - 9)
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
      p.x = left ? f.x - 5.1 : f.x + f.w + 5.1
      p.vx = 0
    }
  }
  p.y = Math.max(38, p.y + p.vy * dt)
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
      p.air = 1 + Number(has(g, 5))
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
  }
  if (!wasGrounded && p.ground >= 0) emit(g, 'jump', p.x, p.y, 0, 1)
  if (p.y > 278) {
    hurt(g, p.x, true)
    p.x = p.respawn
    p.y = p.respawnY
    p.vy = p.vx = p.dash = 0
    p.air = 1 + Number(has(g, 5))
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
  g.map.pickups = g.map.pickups.filter((o) => {
    const d = dist(o.x - p.x, o.y - p.y + 12)
    if (o.kind === 'heart' && r.hp >= r.max) return true
    if (d < (has(g, 6) ? 100 : 26)) {
      if (d > 15) {
        o.x += (p.x - o.x) * dt * 14
        o.y += (p.y - 12 - o.y) * dt * 14
      } else {
        if (o.kind === 'heart') {
          r.hp = Math.min(r.max, r.hp + 2)
          emit(g, 'heal', o.x, o.y)
        }
        if (o.kind === 'gem') {
          r.coins += 5
          r.score += 100
          g.fury = 5
          emit(g, 'pickup', o.x, o.y)
        }
        if (o.kind === 'coin') {
          r.coins++
          r.score += 10
          emit(g, 'gold', o.x, o.y)
        }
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
  const p = g.player
  const low = e.hp / e.max < 0.5
  const angle = Math.atan2(e.ty - e.y, e.tx - e.x)
  const quick = (g.run.hard ? 0.8 : 1) * (low && e.boss ? 0.78 : 1)
  if (e.boss) {
    const i = e.phase++ % 3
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
    e.cool = (g.zone === 0 ? 1.7 : 1.5) * quick
  } else {
    if (e.kind === 'wasp') {
      e.vx = 198 * Math.cos(angle)
      e.vy = 198 * Math.sin(angle)
    } else volley(g, e, e.elite ? 5 : e.kind === 'pod' ? 3 : 1, 0.23, 95 + g.zone * 10, angle)
    e.cool = (e.elite ? 1.4 : 2.3) * quick
  }
}
function enemies(g: World) {
  const p = g.player
  for (const e of g.enemies) {
    if (e.hp <= 0 || e.x < g.cam - 65 || e.x > g.cam + 512) continue
    e.touch -= dt
    e.flash -= dt
    e.age += dt
    const dx = p.x - e.x,
      dy = p.y - 12 - e.y
    e.face = dx < 0 ? -1 : 1
    if (e.kind === 'crab') e.x = e.ox + Math.sin(e.age * 2) * 17
    else if (e.kind !== 'pod') {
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
    if (e.boss || ((e.kind !== 'crab' || e.elite) && dist(dx, dy) < 240)) {
      e.cool -= dt
      const tele = e.boss ? 0.56 : 0.4
      if (e.cool <= tele && e.charge === 0) {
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
      if (p.dash > 0 && e.touch <= 0) {
        e.touch = 0.48
        g.chain++
        g.chainTime = 1.3
        g.run.chain = Math.max(g.run.chain, g.chain)
        g.run.coins += Math.min(g.chain, 3)
        p.ready = 0
        p.air = 1 + Number(has(g, 5))
        damage(g, e, (has(g, 7) ? 10 : 5) * force(g))
        emit(g, 'echo', e.x, e.y, 24, g.chain)
      } else if (e.touch <= 0) hurt(g, e.x)
    }
  }
  g.enemies = g.enemies.filter((e) => e.hp > 0)
}
function projectiles(g: World) {
  const p = g.player
  const keep: Shot[] = []
  for (const s of g.shots) {
    s.life -= dt
    s.x += s.vx * dt
    s.y += s.vy * dt
    if (s.life <= 0 || s.x < g.cam - 80 || s.x > g.cam + 560 || s.y < 0 || s.y > 270) continue
    if (s.hostile) {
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
        } else {
          hurt(g, s.x)
          continue
        }
      }
    } else {
      const e = g.enemies.find((e) => e.hp > 0 && dist(e.x - s.x, e.y - s.y) < (e.boss ? 29 : e.elite ? 17 : 13))
      if (e) {
        damage(g, e, s.power)
        if (has(g, 3)) {
          const next = nearest(g, e.x, e.y, 114, e)
          if (next) {
            damage(g, next, s.power * 0.8)
            emit(g, 'spark', e.x, e.y, next.x, next.y)
          }
        }
        continue
      }
    }
    keep.push(s)
  }
  g.shots = g.end ? [] : keep
}
export function tick(g: World, input: Input) {
  if (g.end) return
  if (g.freeze > 0) {
    g.freeze -= dt
    return
  }
  g.time += dt
  g.run.elapsed += dt
  g.chainTime -= dt
  g.fury -= dt
  if (g.chainTime <= 0) g.chain = 0
  movement(g, input)
  if (g.end) return
  collect(g)
  enemies(g)
  if (!g.end) projectiles(g)
  if (
    !g.end &&
    !g.boss &&
    g.player.x > g.map.width - 60 &&
    Math.abs(g.player.y - g.map.platforms.find((f) => f.x + f.w === g.map.width)!.y) < 32 &&
    gateOpen(g)
  )
    g.end = 'clear'
  if (g.end === 'clear') g.run.score += 500
}
