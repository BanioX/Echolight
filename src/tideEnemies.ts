import type { Enemy, Point } from './game'

type Ray = Point & { angle: number; speed: number }

// The charge display and the simulation share the exact launch points and bearings.
// Only the locked target, attack index and difficulty determine the pattern.
export function tideSalvo(e: Enemy, hard: boolean) {
  if (e.kind !== 'skater' && e.kind !== 'prism' && e.kind !== 'siren') return
  const rays: Ray[] = []
  const add = (x: number, y: number, angle: number, speed: number) => {
    rays.push({ x, y, angle, speed })
  }
  const aim = Math.atan2(e.ty - e.y, e.tx - e.x)
  if (e.kind === 'skater') {
    // A quick crest and a slow wake. The armoured variant also covers the air.
    const direction = e.tx < e.x ? Math.PI : 0
    add(e.x, e.y, direction, 200)
    add(e.x, e.y, direction, 125)
    if (e.elite) add(e.x, e.y, direction + (direction ? 0.31 : -0.31), 156)
  } else if (e.kind === 'prism') {
    // Offset perpendicular to the sightline so both beams cross at the same instant.
    for (const offset of [-26, 0, 26]) {
      if (!offset && !e.elite) continue
      const x = e.x - offset * Math.sin(aim)
      const y = e.y + offset * Math.cos(aim)
      add(x, y, Math.atan2(e.ty - y, e.tx - x), offset ? 155 : 110)
    }
  } else if (e.phase === 0) {
    // A choir across the ceiling sings in unison at the marked position.
    const voices = hard ? 7 : 5
    for (let i = 0; i < voices; i++) {
      const x = (480 * (i + 0.5)) / voices
      const dx = e.tx - x,
        dy = e.ty - 8
      add(x, 8, Math.atan2(dy, dx), Math.hypot(dx, dy) / (hard ? 1.4 : 1.65))
    }
  } else if (e.phase === 1 || e.phase === 4) {
    // Below half health a fifth beat interleaves falling and rising currents.
    const step = hard ? 44 : 56
    for (let i = -11; i <= 11; i++) {
      const x = e.tx + i * step
      if (x < 0 || x > 480) continue
      const down = e.phase === 4 && i % 2 !== 0
      add(x, down ? 8 : 258, ((down ? 1 : -1) * Math.PI) / 2, hard ? 203 : 174)
    }
  } else if (e.phase === 2) {
    // Alternating fast and slow notes split into two rings.
    const count = hard ? 22 : 18
    for (let i = 0; i < count; i++) {
      add(e.x, e.y, aim + (i * 2 * Math.PI) / count, i % 2 ? 87 : 145)
    }
  } else {
    // The wave always travels from the far wall, leaving time to jump or parry.
    const right = e.tx > 240
    for (let i = -5; i <= 5; i++) {
      const y = e.ty + i * (hard ? 42 : 50)
      if (y >= 25 && y < 230) add(right ? 2 : 478, y, right ? 0 : Math.PI, hard ? 236 : 207)
    }
  }
  return rays
}
