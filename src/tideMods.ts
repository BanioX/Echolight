import type { Shot, World } from './game'
import type { Run } from './progression'

type Fire = (g: World, x: number, y: number, angle: number, speed: number, hostile: boolean, echo: boolean) => Shot

export function tideDive(g: World, shot: Fire) {
  if (!g.run.mods.includes(12)) return
  // The outer two rays skim the deck at crab height.
  for (let i = 0; i <= 8; i++) {
    const ray = shot(g, g.player.x, g.player.y - 9, (-i * Math.PI) / 8, 288, false, true)
    ray.struck = []
    ray.power *= 2
  }
}

export function tideParry(g: World) {
  if (!g.run.mods.includes(13)) return
  g.player.ready = 0
  g.fury = Math.max(g.fury, 3)
}

export function tideShield(run: Run) {
  const lethal = run.trial === 'depth' ? 2 : 1
  return run.mods.includes(14) && run.hp > 0 && run.hp <= lethal
}

export function tideHurt(g: World) {
  if (!tideShield(g.run)) return
  g.shield = true
  g.events.push({ sound: 'echo', x: g.player.x, y: g.player.y - 12, dx: 36, dy: 0 })
}
