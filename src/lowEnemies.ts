import type { Enemy, Point } from './game'

type Profile = { health: number; range: number; telegraph: number; recovery: number; phases: number }
type Ray = Point & { angle: number; speed: number }

const profiles: Partial<Record<string, Profile>> = {
  eel: { health: 4, range: 210, telegraph: 0.54, recovery: 2.05, phases: 1 },
  chime: { health: 6, range: 228, telegraph: 0.66, recovery: 2.24, phases: 1 },
  clapper: { health: 92, range: 480, telegraph: 0.80, recovery: 1.85, phases: 4 },
}

export function lowEnemyProfile(kind: string) {
  return profiles[kind]
}

export function lowEnemyPosition(e: Enemy, width: number): Point | undefined {
  if (!lowEnemyProfile(e.kind)) return
  if (e.charge > 0) return { x: e.x, y: e.y }
  const { age, ox, oy } = e
  if (e.kind === 'eel') {
    return { x: Math.max(16, Math.min(width - 16, ox + Math.sin(age * 2.7) * 21)), y: oy + Math.sin(age * 5.4) * 6 }
  }
  if (e.kind === 'chime') return { x: ox + Math.sin(age * 1.4) * 13, y: oy + Math.sin(age * 2.8) * 7 }
  if (e.kind === 'clapper') {
    return { x: ox - 57 + Math.cos(age * 1.23 + 0.55) * 82, y: oy + Math.sin(age * 2.46) * 15 }
  }
}

// Warning art and real shots use these same bearings after the target locks.
export function lowSalvo(e: Enemy, hard: boolean): Ray[] | undefined {
  if (!lowEnemyProfile(e.kind)) return
  const rays: Ray[] = []
  const add = (x: number, y: number, angle: number, speed: number) => rays.push({ x, y, angle, speed })
  const aim = (x: number, y: number) => Math.atan2(e.ty - y, e.tx - x)
  const quick = hard ? 1.17 : 1
  const direction = e.tx < e.x ? -1 : 1

  if (e.kind === 'eel') {
    // The faster needle leaves the jaw. The second traces the floor below it.
    const x = e.x + direction * 10
    add(x, e.y, aim(x, e.y), 205 * quick)
    add(x, e.y + 8, direction < 0 ? Math.PI : 0, 132 * quick)
    if (hard || e.elite) add(x, e.y - 4, aim(x, e.y - 4) - direction * 0.24, 154 * quick)
  } else if (e.kind === 'chime') {
    const y = e.y + 9
    const offsets = hard || e.elite ? [-0.61, -0.28, 0.28, 0.61] : [-0.39, 0.39]
    for (const offset of offsets) add(e.x, y, aim(e.x, y) + offset, 158 * quick)
    // The centre is a safe line. Two notes separate around the locked target.
  } else if (e.phase === 0) {
    // Alternating banks fire across the arena, each row with a fixed escape gap.
    const lanes = hard ? [45, 83, 121, 159, 197, 231] : [57, 105, 153, 203]
    const first = e.tx < 240 ? 1 : 0
    lanes.forEach((y, i) => {
      const fromRight = (i + first) % 2 === 1
      add(fromRight ? 477 : 3, y, fromRight ? Math.PI : 0, 198 * quick)
    })
  } else if (e.phase === 1) {
    // Two slow notes on each side of a fast one leave openings near the bell.
    const count = hard ? 16 : 12
    const bearing = aim(e.x, e.y)
    for (let i = 0; i < count; i++) {
      add(e.x, e.y, bearing + (i * 2 * Math.PI) / count, (i % 3 === 0 ? 143 : 101) * quick)
    }
  } else if (e.phase === 2) {
    // The diagonal fall leaves clear lanes that move across the floor.
    const step = hard ? 43 : 58
    const drift = e.tx < 240 ? -1 : 1
    for (let x = -160; x <= 640; x += step) {
      if (x >= 4 && x <= 476) add(x, 14, Math.PI / 2 + drift * 0.32, 178 * quick)
    }
  } else {
    // Strike through the marked point from both ends of the crane rail.
    for (const x of [36, 444]) {
      const y = 65
      const bearing = aim(x, y)
      const speed = Math.hypot(e.tx - x, e.ty - y) / (hard ? 1.12 : 1.36)
      add(x, y, bearing, speed)
      if (hard) add(x, y, bearing + (x < 240 ? 0.17 : -0.17), speed * 0.9)
    }
  }
  return rays
}
