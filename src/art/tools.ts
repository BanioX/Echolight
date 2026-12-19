import type { World } from '../game'
import { lasso, whip } from '../lowArms'

type Ctx = CanvasRenderingContext2D
type Point = { x: number; y: number }

const rope = ['#153a45', lasso.color, '#e2fff4']
const current = ['#532b5b', whip.color, '#fff0f4']

function pixel(c: Ctx, x: number, y: number, size = 1) {
  const radius = (size - 1) / 2
  c.fillRect(Math.round(x - radius), Math.round(y - radius), size, size)
}

function trace(c: Ctx, points: Point[], color: string, size: number) {
  c.fillStyle = color
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    const dx = b.x - a.x
    const dy = b.y - a.y
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))))
    for (let n = 0; n <= steps; n++) pixel(c, a.x + dx * n / steps, a.y + dy * n / steps, size)
  }
}

function cord(c: Ctx, points: Point[], palette: string[]) {
  trace(c, points, palette[0], 5)
  trace(c, points, palette[1], 3)
  trace(c, points, palette[2], 1)
}

export function drawLassoTarget(c: Ctx, target: Point, spread = 9, color: string = lasso.color) {
  const x = Math.round(target.x)
  const y = Math.round(target.y)
  c.fillStyle = color
  for (const dx of [-1, 1]) {
    for (const dy of [-1, 1]) {
      c.fillRect(x + dx * spread - (dx > 0 ? 2 : 0), y + dy * spread, 3, 1)
      c.fillRect(x + dx * spread, y + dy * spread - (dy > 0 ? 2 : 0), 1, 3)
    }
  }
}

export function drawTool(c: Ctx, p: World['player'], tool: NonNullable<World['tool']>, reduced: boolean) {
  const isLasso = tool.kind === 'lasso'
  const palette = isLasso ? rope : current
  const progress = 1 - Math.min(1, tool.life / (isLasso ? lasso.duration : whip.duration))
  const time = reduced ? 0.4 : progress
  const origin = { x: p.x + p.face * 9, y: p.y - 11 }
  const angle = Math.atan2(tool.y - origin.y, tool.x - origin.x)
  const length = Math.hypot(tool.y - origin.y, tool.x - origin.x)
  const ux = Math.cos(angle)
  const uy = Math.sin(angle)
  const point = (along: number, across: number): Point => ({
    x: origin.x + ux * along - uy * across,
    y: origin.y + uy * along + ux * across,
  })

  c.save()
  c.globalAlpha = reduced ? 1 : Math.min(1, 0.38 + (1 - progress) * 1.9)
  if (isLasso) {
    const radius = 10 - time * 4
    const knot = Math.max(0, length - radius)
    const line = Array.from({ length: 13 }, (_, i) => {
      const u = i / 12
      return point(knot * u, Math.sin(u * Math.PI) * (5 - time * 10) + Math.sin(u * Math.PI * 3) * (1 - time) * 2)
    })
    const loop = Array.from({ length: 25 }, (_, i) => {
      const a = Math.PI + i * Math.PI / 12
      return point(length + radius * Math.cos(a), (radius + 3) * Math.sin(a))
    })
    cord(c, line, palette)
    cord(c, loop, palette)
    c.fillStyle = '#f2fff4'
    for (let i = 2; i < line.length; i += 3) pixel(c, line[i].x, line[i].y, 2)
  } else {
    const sweep = p.face * (19 - time * 34)
    const arc = Array.from({ length: 16 }, (_, i) => {
      const u = i / 15
      const bow = Math.sin(u * Math.PI)
      const crackle = i % 2 ? 1 : -1
      return point(length * u, bow * sweep + bow * crackle * (2 + 2 * u))
    })
    if (!reduced) {
      c.globalAlpha *= 0.35
      const trail = arc.map((p, i) => {
        const offset = Math.sin(i / 15 * Math.PI) * 6
        return { x: p.x + uy * offset, y: p.y - ux * offset }
      })
      trace(c, trail, palette[1], 2)
      c.globalAlpha /= 0.35
    }
    cord(c, arc, palette)
  }
  if (isLasso) drawLassoTarget(c, tool, reduced ? 7 : 5 + Math.round(progress * 7), palette[2])
  else {
    c.fillStyle = palette[1]
    pixel(c, tool.x, tool.y, reduced ? 3 : 5)
    c.fillStyle = palette[2]
    pixel(c, tool.x, tool.y, 3)
    if (!reduced) {
      c.fillRect(Math.round(tool.x - 5), Math.round(tool.y), 11, 1)
      c.fillRect(Math.round(tool.x), Math.round(tool.y - 5), 1, 11)
    }
  }
  c.restore()
}
