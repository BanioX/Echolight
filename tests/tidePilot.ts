import { tick, type World } from '../src/game'
// Double jump between the piers, drop through the marked deck to use
// the hidden battery, then hold lance range until the guardian falls.
export function pilotRoute(g: World) {
  const p = g.player
  let goal = 0
  let airborne = false
  let climbed = false
  let hits = 0
  for (let n = 0; n < 120 * 60 && !g.end; n++) {
    const ground = g.map.platforms[p.ground]
    let jump = false
    if (ground) {
      const edge = ground.x + ground.w
      const spike = g.map.spikes.find((s) => s.y === ground.y && s.x > p.x && s.x < p.x + 23)
      if (spike || (edge - p.x < 14 && edge < g.map.width)) {
        const next = g.map.platforms.filter((f) => f.x > edge).sort((a, b) => a.x - b.x)[0]
        goal = spike ? spike.x + spike.w + 20 : next.x + 26
        jump = airborne = true
      }
    } else if (airborne && p.air && p.vy >= 0) {
      jump = true
      airborne = false
    }
    climbed ||= !!p.wall
    const guard = g.enemies.find((e) => e.elite)
    const wait = guard && p.x > guard.ox - 95
    const axis = (!ground && p.x >= goal) || wait ? 0 : 1
    const battery = g.map.pickups.find((o) => o.kind === 'battery')
    const drop = !!battery && !!ground && battery.y > p.y && Math.abs(p.x - battery.x) < 8
    tick(g, { swap: g.run.weapon !== 2, axis: drop ? 0 : axis, jump, held: true, dash: false, fire: true, drop })
    if (g.events.some((e) => e.sound === 'hurt' || e.sound === 'fall')) hits++
    g.events.length = 0
  }
  return { climbed, hits }
}

export function pilotArena(g: World) {
  const p = g.player
  for (let n = 0; n < 120 * 60 && !g.end; n++) {
    const near = g.shots.some((s) => s.hostile && Math.hypot(s.x - p.x, s.y - p.y + 12) < 42)
    const dash = near && p.ready <= 0
    tick(g, {
      swap: g.run.weapon !== 0,
      axis: dash ? (p.x < 240 ? 1 : -1) : 0,
      jump: near && !dash && p.ground >= 0,
      held: true,
      fire: true,
      dash,
      drop: false,
    })
  }
}
