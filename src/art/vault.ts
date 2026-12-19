import type { World } from '../game'
import { gateOpen } from '../game'
import { hasHatch, hatchX, hatchY, recovered, sealX } from '../depths'

type Ctx = CanvasRenderingContext2D
const signal = ['#45f8f1', '#ffbd60', '#e6a1ff']
function lamp(c: Ctx, x: number, y: number, color: string, r: number) {
  const light = c.createRadialGradient(x, y, 0, x, y, r)
  light.addColorStop(0, color + '96')
  light.addColorStop(1, color + '00')
  c.fillStyle = light
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
  c.fillStyle = color
  c.fillRect(x - 3, y - 1, 7, 2)
}

// Retain the skyline through the submerged pressure windows.
export function gallery(c: Ctx, g: World, cam: number, t: number) {
  const color = signal[g.zone]
  c.save()
  c.fillStyle = '#04091e80'
  c.fillRect(0, 0, 480, 270)
  c.beginPath()
  c.rect(0, 0, 480, 270)
  const start = 80 - (Math.floor(cam * 0.45) % 178)
  for (let x = start - 178; x < 600; x += 178) {
    c.moveTo(x + 76, 139)
    c.arc(x, 139, 76, 0, Math.PI * 2)
  }
  c.fillStyle = '#0b0c26'
  c.fill('evenodd')
  for (let x = start - 178; x < 600; x += 178) {
    c.save()
    c.translate(x, 139)
    for (const [r, w, col] of [
      [81, 9, '#21214a'],
      [76, 4, '#484668'],
      [72, 3, '#080822'],
    ] as const) {
      c.beginPath()
      c.arc(0, 0, r, 0, Math.PI * 2)
      c.strokeStyle = col
      c.lineWidth = w
      c.stroke()
    }
    for (let i = 0; i < 24; i++) {
      c.rotate(Math.PI / 12)
      c.fillStyle = i % 4 === 0 ? color : '#090d22'
      c.fillRect(-2, 78, 4, 3)
    }
    c.fillStyle = '#15173c'
    c.fillRect(-3, -71, 6, 142)
    c.fillRect(-72, -2, 144, 5)
    c.fillStyle = '#636397'
    c.fillRect(-4, -69, 1, 138)
    c.fillStyle = '#141637'
    c.fillRect(-86, -139, 172, 32)
    for (let j = 0; j < 15; j++) {
      c.fillStyle = '#060a21'
      c.fillRect(-78 + 11 * j, -126, 8, 13)
    }
    lamp(c, 0, -92, color, 32)
    c.globalAlpha = 0.1
    c.fillStyle = color
    c.beginPath()
    c.moveTo(-6, -92)
    c.lineTo(6, -92)
    c.lineTo(64, 75)
    c.lineTo(-44, 75)
    c.fill()
    c.restore()
  }
  for (let i = 0; i < 58; i++) {
    c.fillStyle = i % 4 ? '#b5dfff63' : color
    c.fillRect(
      Math.floor((i * 127 + 600 - cam * 0.23 + Math.cos(t + i) * 3) % 480),
      Math.floor(270 - ((i * 79 + t * (8 + (i % 9))) % 270)),
      1,
      2,
    )
  }
  c.restore()
}

function hatch(c: Ctx, x: number, y: number, color: string, open: boolean, t: number, seal = false) {
  c.save()
  c.translate(x, Math.round(y))
  c.fillStyle = '#090a20'
  c.fillRect(-26, -4, 52, 11)
  c.fillStyle = '#555780'
  c.fillRect(-25, -2, 50, 7)
  c.fillStyle = '#101637'
  c.fillRect(-20, -3, 40, 8)
  c.fillStyle = color
  for (let n = -16; n <= 16; n += 8) c.fillRect(n - 2, -2, 5, 3)
  lamp(c, 0, -2, color, 24)
  for (const side of [-1, 1]) {
    c.fillStyle = '#10132a'
    c.fillRect(side * 23 - 3, -13, 7, 14)
    lamp(c, side * 23, -11, color, 9)
  }
  const v = Math.round(-38 + Math.sin(t * 4) * 2)
  if (open) {
    c.fillStyle = color
    for (let i = 0; i < 6; i++) {
      c.fillRect(i, v - i, 2, 3)
      c.fillRect(-i - 1, v - i, 2, 3)
    }
    if (seal) {
      c.beginPath()
      c.moveTo(0, v - 23)
      c.lineTo(7, v - 15)
      c.lineTo(0, v - 7)
      c.lineTo(-7, v - 15)
      c.fill()
      c.fillStyle = '#fff'
      c.fillRect(-1, v - 19, 2, 7)
    }
  } else {
    c.fillStyle = color
    c.fillRect(-5, v - 6, 11, 8)
    c.strokeStyle = color
    c.lineWidth = 2
    c.strokeRect(-3, v - 10, 6, 5)
  }
  c.restore()
}

export function drawRoutes(c: Ctx, g: World, t: number) {
  if (g.vault) {
    hatch(c, 34, 224, '#ffcc73', true, t)
    hatch(c, sealX(g), 204, signal[g.zone], true, t, true)
  } else if (hasHatch(g) && !recovered(g)) {
    const open = gateOpen(g)
    hatch(c, hatchX(g), hatchY(g), open ? '#57ffde' : '#ff9275', open, t)
  }
  if (g.vault || g.run.stage % 3 === 1) {
    for (const f of g.map.platforms) {
      if (f.h < 145) continue
      for (let y = f.y + 10; y < 225; y += 17) {
        c.fillStyle = '#0a193a'
        c.fillRect(f.x - 2, y - 2, 10, 10)
        c.fillStyle = '#56f3de'
        for (let i = 0; i < 4; i++) c.fillRect(f.x + i, y + 3 - i, 7 - 2 * i, 1)
      }
    }
  }
}
