import type { Enemy, Point } from './game'

type Profile = { health: number; range: number; telegraph: number; recovery: number; phases: number }
type Ray = Point & { angle: number; speed: number }

const profiles: Partial<Record<string, Profile>> = {
  eel: { health: 4, range: 210, telegraph: 0.54, recovery: 2.05, phases: 1 },
  chime: { health: 6, range: 228, telegraph: 0.66, recovery: 2.24, phases: 1 },
  clapper: { health: 92, range: 480, telegraph: 0.80, recovery: 1.85, phases: 4 },
  buoy: { health: 5, range: 225, telegraph: 0.62, recovery: 2.35, phases: 1 },
  angler: { health: 7, range: 245, telegraph: 0.58, recovery: 2.15, phases: 1 },
  herald: { health: 108, range: 480, telegraph: 0.78, recovery: 1.75, phases: 4 },
  urchin: { health: 6, range: 210, telegraph: 0.64, recovery: 2.4, phases: 1 },
  barnacle: { health: 8, range: 255, telegraph: 0.62, recovery: 2.2, phases: 1 },
  jelly: { health: 7, range: 230, telegraph: 0.58, recovery: 2.1, phases: 1 },
  beetle: { health: 9, range: 220, telegraph: 0.54, recovery: 2.0, phases: 1 },
  owl: { health: 7, range: 295, telegraph: 0.72, recovery: 2.3, phases: 1 },
  dredger: { health: 124, range: 480, telegraph: 0.76, recovery: 1.68, phases: 4 },
  leviathan: { health: 138, range: 480, telegraph: 0.74, recovery: 1.62, phases: 4 },
  monolith: { health: 162, range: 480, telegraph: 0.72, recovery: 1.52, phases: 5 },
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
  if (e.kind === 'buoy' || e.kind === 'urchin') {
    return { x: ox, y: oy + Math.sin(age * 2.2) * 5 }
  }
  if (e.kind === 'barnacle') return { x: ox, y: oy }
  if (e.kind === 'jelly') {
    return { x: ox + Math.sin(age * 1.3) * 18, y: oy + Math.sin(age * 2.6) * 14 }
  }
  if (e.kind === 'beetle') {
    return { x: Math.max(18, Math.min(width - 18, ox + Math.sin(age * 1.9) * 32)), y: oy }
  }
  if (e.kind === 'owl') {
    return { x: Math.max(18, Math.min(width - 18, ox + Math.cos(age * 1.7) * 24)), y: oy + Math.sin(age * 3.4) * 8 }
  }
  if (e.kind === 'angler') {
    return {
      x: Math.max(18, Math.min(width - 18, ox + Math.sin(age * 1.6) * 26)),
      y: oy + Math.sin(age * 3.2) * 11,
    }
  }
  if (e.kind === 'herald') {
    return { x: ox - 80 + Math.cos(age * 1.15) * 95, y: oy + Math.sin(age * 2.3) * 14 }
  }
  if (e.kind === 'dredger') {
    return { x: ox - 86 + Math.sin(age * 1.1) * 90, y: oy + Math.cos(age * 2.2) * 12 }
  }
  if (e.kind === 'leviathan') {
    return { x: ox - 80 + Math.cos(age * 1.05) * 102, y: oy + Math.sin(age * 2.1) * 18 }
  }
  if (e.kind === 'monolith') {
    return { x: ox - 84 + Math.cos(age * 1.18) * 92, y: oy + Math.sin(age * 2.36) * 15 }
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
  } else if (e.kind === 'buoy') {
    for (let i = 0; i < 4; i++) add(e.x, e.y, (i * Math.PI) / 2, 128 * quick)
    if (hard || e.elite) {
      for (let i = 0; i < 4; i++) add(e.x, e.y, Math.PI / 4 + (i * Math.PI) / 2, 96 * quick)
    }
  } else if (e.kind === 'urchin') {
    const count = hard || e.elite ? 8 : 6
    for (let i = 0; i < count; i++) add(e.x, e.y, (i * 2 * Math.PI) / count, 118 * quick)
  } else if (e.kind === 'barnacle') {
    const b = aim(e.x, e.y)
    for (const o of hard || e.elite ? [-0.26, 0, 0.26] : [-0.18, 0.18]) add(e.x, e.y, b + o, 182 * quick)
  } else if (e.kind === 'jelly') {
    for (let i = 0; i < 4; i++) add(e.x, e.y, Math.PI / 4 + (i * Math.PI) / 2, 138 * quick)
    if (hard || e.elite) add(e.x, e.y, Math.PI / 2, 174 * quick)
  } else if (e.kind === 'beetle') {
    add(e.x + direction * 11, e.y + 3, direction < 0 ? Math.PI : 0, 170 * quick)
    add(e.x - direction * 11, e.y + 3, direction < 0 ? 0 : Math.PI, 140 * quick)
    if (hard || e.elite) add(e.x, e.y - 6, aim(e.x, e.y - 6), 192 * quick)
  } else if (e.kind === 'owl') {
    const b = aim(e.x, e.y)
    add(e.x, e.y - 2, b, 248 * quick)
    add(e.x, e.y + 3, b + direction * 0.11, 212 * quick)
    if (hard || e.elite) add(e.x, e.y - 4, b - direction * 0.11, 212 * quick)
  } else if (e.kind === 'angler') {
    const x = e.x + direction * 11
    const y = e.y - 2
    add(x, y, aim(x, y) - 0.16, 192 * quick)
    add(x, y, aim(x, y) + 0.16, 192 * quick)
    add(e.x + direction * 6, e.y + 9, direction < 0 ? Math.PI : 0, 135 * quick)
    if (hard || e.elite) add(x, y, aim(x, y), 218 * quick)
  } else if (e.kind === 'herald' || e.kind === 'dredger' || e.kind === 'leviathan' || e.kind === 'monolith') {
    if (e.phase === 0) {
      const lanes = hard ? [52, 86, 120, 154, 188, 214] : e.kind === 'dredger' ? [92, 142, 186, 212] : [64, 114, 164, 210]
      lanes.forEach((y, i) => {
        const fromRight = (i + (e.kind === 'leviathan' ? 1 : 0)) % 2 === 1
        add(fromRight ? 477 : 3, y, fromRight ? Math.PI : 0, (e.kind === 'monolith' ? 204 : 190) * quick)
      })
    } else if (e.phase === 1) {
      const count = e.kind === 'monolith' ? (hard ? 16 : 12) : e.kind === 'leviathan' ? (hard ? 14 : 12) : hard ? 14 : 10
      const bearing = aim(e.x, e.y)
      for (let i = 0; i < count; i++) {
        add(e.x, e.y, bearing + (i * 2 * Math.PI) / count, (i % 2 === 0 ? 146 : 100) * quick)
      }
    } else if (e.phase === 2) {
      const step = hard ? 48 : e.kind === 'monolith' ? 54 : 66
      const offset = e.tx < 240 ? 22 : 44
      for (let x = offset; x <= 466; x += step) {
        if (Math.abs(x - 240) > 26) add(x, 14, Math.PI / 2, (e.kind === 'dredger' ? 182 : 168) * quick)
      }
    } else if (e.phase === 3) {
      for (const x of [38, 442]) {
        const y = 52
        const bearing = aim(x, y)
        const speed = Math.hypot(e.tx - x, e.ty - y) / (hard ? 1.06 : 1.3)
        add(x, y, bearing, speed)
        add(x, y, bearing + (x < 240 ? 0.14 : -0.14), speed * 0.92)
      }
    } else {
      // Phase 4 (Monolith finale): converging diagonal X-storm around the arena.
      for (const y of [60, 120, 180]) {
        add(4, y, 0.22, 182 * quick)
        add(476, y, Math.PI - 0.22, 182 * quick)
      }
      add(e.x, e.y, aim(e.x, e.y), 215 * quick)
    }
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
