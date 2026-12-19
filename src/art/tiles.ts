// All coordinates are native pixels. Only the loose pickups and gates need
// another draw each frame. Cliffs, docks and their dressing use a stable seed.
import type { Terrain } from '../terrain'

type Pickup = Terrain['pickups'][number]['kind']
type Context = CanvasRenderingContext2D
const ink = '#080819'
const steel = '#484667'
const dark = '#23223f'
const light = '#7776a0'

const zones = [
  { white: '#acfff4', glow: '#34e9d2', edge: '#258f99', dim: '#215775', plate: '#333870' },
  { white: '#ffedb1', glow: '#ffad49', edge: '#ce5943', dim: '#73303f', plate: '#563451' },
  { white: '#ffe4ff', glow: '#d895ff', edge: '#8651e6', dim: '#503680', plate: '#383461' },
]
type Theme = (typeof zones)[number]
const lowThemes: Theme[] = [
  { white: '#e1f8f6', glow: '#a9e2dc', edge: '#5aabb0', dim: '#3d657c', plate: '#333956' },
  { white: '#ffedce', glow: '#f3bc8e', edge: '#ae766a', dim: '#673f56', plate: '#574153' },
  { white: '#ddffe9', glow: '#a4dfc1', edge: '#579d91', dim: '#366775', plate: '#354e5d' },
  { white: '#e2f8ff', glow: '#9edbee', edge: '#528ea9', dim: '#3d6681', plate: '#334662' },
  { white: '#ffe9ed', glow: '#e8b7d0', edge: '#a4719c', dim: '#694f7b', plate: '#534469' },
  { white: '#f5eaff', glow: '#c9b4f9', edge: '#9b7cdc', dim: '#604c9a', plate: '#443462' },
  { white: '#ffeecc', glow: '#ffc390', edge: '#c27c6b', dim: '#814857', plate: '#674255' },
  { white: '#dffdf5', glow: '#97dfd1', edge: '#4b9c9e', dim: '#2e6175', plate: '#35465c' },
  { white: '#dbfff8', glow: '#82d8d0', edge: '#458a99', dim: '#275269', plate: '#2a4156' },
  { white: '#fff0d6', glow: '#efb981', edge: '#9f6b64', dim: '#5b3f57', plate: '#443652' },
  { white: '#e4f6ff', glow: '#9ccbe9', edge: '#5680a6', dim: '#365173', plate: '#33405b' },
  { white: '#e8fffb', glow: '#98f0e4', edge: '#4ba3ad', dim: '#2d5c78', plate: '#31445f' },
  // Shipyard (24-27)
  { white: '#fff2d8', glow: '#f3be83', edge: '#a66b56', dim: '#63414a', plate: '#3d374a' },
  { white: '#ffefd4', glow: '#eab57c', edge: '#9a685b', dim: '#593e4f', plate: '#38384e' },
  { white: '#ffe8cc', glow: '#ffb875', edge: '#b56e58', dim: '#693c47', plate: '#443548' },
  { white: '#fff0d6', glow: '#ffbe7d', edge: '#b8725a', dim: '#6c404b', plate: '#3f364c' },
  // Glass Reef (28-30) & Mirror Gate (31)
  { white: '#ffeef6', glow: '#f2b8d4', edge: '#a86b92', dim: '#5e4369', plate: '#393d5c' },
  { white: '#ffedf4', glow: '#f0b2ce', edge: '#b06c90', dim: '#694068', plate: '#3d385a' },
  { white: '#f7eaff', glow: '#d8b0f7', edge: '#9668b8', dim: '#553f7d', plate: '#3b375e' },
  { white: '#e2fffb', glow: '#90f2e6', edge: '#4ea1aa', dim: '#2b5973', plate: '#2c445c' },
  // Cryo Vault (32-35)
  { white: '#e8faff', glow: '#a2e2ff', edge: '#5694c4', dim: '#325a8a', plate: '#2c4366' },
  { white: '#e6f9ff', glow: '#98dbff', edge: '#4e8dbd', dim: '#2c5480', plate: '#293e5e' },
  { white: '#ebf9ff', glow: '#a6e5ff', edge: '#5a99c7', dim: '#335d8a', plate: '#2e4466' },
  { white: '#efffFF', glow: '#b0ecff', edge: '#62a4cf', dim: '#366591', plate: '#2f496e' },
  // Abyssal Core (36-39)
  { white: '#e6fffb', glow: '#90e8e0', edge: '#4b8da6', dim: '#294c70', plate: '#263452' },
  { white: '#fff2d8', glow: '#e8d094', edge: '#7a8a9e', dim: '#374869', plate: '#29324d' },
  { white: '#fff5d8', glow: '#ffd48c', edge: '#a68068', dim: '#4d4661', plate: '#33344f' },
  { white: '#fff7de', glow: '#ffdf92', edge: '#62b8be', dim: '#2c5273', plate: '#283654' },
]

class Pen {
  constructor(
    readonly ctx: Context,
    readonly x: number,
    readonly y: number,
  ) {}
  box(x: number, y: number, w: number, h: number, c: string) {
    if (w <= 0 || h <= 0) return
    this.ctx.fillStyle = c
    this.ctx.fillRect(this.x + Math.round(x), this.y + Math.round(y), w, h)
  }
  dot(x: number, y: number, c: string) {
    this.box(x, y, 1, 1, c)
  }
  halo(x: number, y: number, r: number, c: string) {
    const g = this.ctx.createRadialGradient(this.x + x, this.y + y, 0, this.x + x, this.y + y, r)
    g.addColorStop(0, c + '91')
    g.addColorStop(1, c + '00')
    this.ctx.fillStyle = g
    this.ctx.fillRect(this.x + x - r, this.y + y - r, r * 2, r * 2)
  }
}

type Dice = (max: number) => number
function random(seed: number): Dice {
  let s = seed | 0
  return (n) => {
    s = (Math.imul(1664525, s) + 1013904223) | 0
    return Math.floor(((s >>> 0) / 4294967296) * n)
  }
}

// Irregular ledges with a slanted, moonlit fracture face and dark seams.
function basalt(p: Pen, w: number, h: number, roll: Dice) {
  p.box(0, 0, w, h, ink)
  const shades = ['#151332', '#252051', '#34326d', '#212055', '#1a1c40']
  for (let y = 3; y < h; y += 19) {
    for (let x = -roll(16); x < w; ) {
      const top = Math.max(1, y - roll(9))
      const width = 12 + roll(23),
        height = 17 + roll(16)
      const color = shades[roll(shades.length)]
      const slope = roll(3) - 1
      const corner = 2 + roll(6)
      const left = 2 + roll(6),
        tilt = roll(3),
        ridge = roll(3) + 2
      for (let j = 0; j < height; j++) {
        const a = x + Math.max(0, corner - j) + Math.round(Math.max(0, j - 4) * slope * 0.35)
        const b = x + width - Math.max(0, j - height + 5) + Math.trunc(Math.sin(j * 0.25) * 2)
        const sap = Math.max(1, Math.min(b - a, left + Math.round(j * 0.15)))
        p.box(a - 1, top + j, b - a + 2, 1, ink)
        p.box(a, top + j, b - a, 1, j < ridge ? color : '#11112c')
        p.box(a, top + j, sap, 1, j < 11 ? color : '#201d49')
        if (tilt === 1 && j > 3) p.box(b - 3, top + j, 2, 1, '#282150')
        if (tilt === 2 && j > 4 && j < 13) p.box(a + sap + 4, top + j, 2, 1, '#211b47')
        if (j < corner + 2) p.box(a, top + j, 2, 1, '#454082')
        if (j === 0) p.box(a, top + j, b - a - 3, 1, '#3f427f')
        if (j > 5 && roll(5) === 0) p.box(a + 2, top + j, 2, 1, '#373373')
      }
      x += width
    }
  }
  p.box(0, 14, w, h, '#09072242')
}

// Ribbed conduits disappear into the cliff. Two strips at each end read
// as clamps, even when only part of a conduit is visible.
function pipe(p: Pen, x: number, y: number, h: number, t: Theme) {
  p.box(x, y, 9, h, ink)
  p.box(x + 1, y, 6, h, dark)
  p.box(x + 1, y, 3, h, steel)
  p.box(x + 2, y, 1, h, light)
  p.box(x + 6, y, 1, h, t.dim)
  for (let j = y + 4; j < y + h; j += 17) {
    p.box(x - 1, j, 11, 4, ink)
    p.box(x, j + 1, 9, 1, steel)
    p.box(x + 1, j + 1, 3, 1, light)
    p.box(x, j + 2, 9, 1, dark)
  }
}

function rack(p: Pen, x: number, y: number, w: number, t: Theme, roll: Dice) {
  p.box(x, y, w, 18, ink)
  p.box(x + 1, y + 1, w - 2, 15, t.plate)
  p.box(x + 1, y + 1, w - 2, 1, steel)
  p.box(x + 2, y + 3, w - 4, 12, dark)
  for (let j = 4; j <= 12; j += 4) {
    p.box(x + 3, y + j, w - 6, 3, ink)
    p.box(x + 5, y + j + 1, 6, 1, steel)
    for (let i = 13; i < w - 4; i += 3) {
      p.box(x + i, y + j + 1, 2, 1, roll(5) ? t.dim : roll(2) ? t.glow : '#6caee7')
    }
  }
}

function furnace(p: Pen, x: number, y: number, t: Theme, roll: Dice) {
  p.box(x, y, 30, 29, ink)
  p.box(x + 1, y + 1, 28, 27, t.plate)
  p.box(x + 1, y + 1, 26, 1, steel)
  p.box(x + 3, y + 3, 24, 23, '#21152b')
  for (const i of [2, 26]) for (const j of [2, 25]) p.dot(x + i, y + j, light)
  if (roll(2)) {
    for (let i = 0; i < 6; i++) {
      p.box(x + 5 + i * 4, y + 5, 3, 19, ink)
      p.box(x + 6 + i * 4, y + 6 + roll(6), 1, 12, t.edge)
    }
    for (const v of [8, 18]) p.box(x + 3, y + v, 24, 2, dark)
  } else {
    // A recess with a six-bladed extractor.
    for (let j = -11; j <= 11; j++) {
      const r = Math.round(Math.sqrt(121 - j * j))
      p.box(x + 15 - r, y + 14 + j, 2 * r + 1, 1, ink)
      for (let i = -r; i <= r; i++) {
        const d = Math.sqrt(i * i + j * j)
        const edge = Math.cos(6 * Math.atan2(j, i) + d * 0.68)
        if (d < 3 || edge > 0.15) p.dot(x + 15 + i, y + 14 + j, d < 3 ? t.dim : edge < 0.65 ? t.plate : steel)
      }
    }
    p.box(x + 14, y + 13, 3, 3, t.edge)
  }
}

function factory(p: Pen, w: number, h: number, zone: number, t: Theme, roll: Dice) {
  p.box(0, 0, w, h, '#0e0c24')
  for (let x = 2; x < w; ) {
    if (roll(4) === 0 || w - x < 20) {
      pipe(p, x, 0, h, t)
      x += 11
    } else if (zone === 1) {
      for (let y = 5; y < h; y += 30) furnace(p, x, y, t, roll)
      x += 32
    } else {
      const rackWidth = 24 + roll(16)
      for (let y = 5; y < h; y += 17) rack(p, x, y, rackWidth, t, roll)
      x += rackWidth + 1
    }
  }
  p.box(0, 11, w, h, '#09041e39')
  p.box(0, 33, w, h, '#09041e4a')
}

// Signal cable bundles droop between buried wall anchors.
function cables(p: Pen, w: number, roll: Dice) {
  for (let x = 3 + roll(26); x < w - 44; x += 76 + roll(57)) {
    const span = Math.min(w - 7 - x, 43 + roll(37))
    const depth = 8 + roll(12)
    for (let i = 0; i <= span; i++) {
      const f = (4 * i * (span - i)) / (span * span)
      const y = f * depth + 3
      p.box(x + i, y, 1, 3, ink)
      if (i < span * 0.5) p.dot(x + i, y, '#393871')
      p.box(x + i, y + f * 4 + 1, 1, 2, ink)
      if (i % 17 === 9) p.box(x + i, y - 1, 2, 4, steel)
    }
    for (const u of [x, x + span]) {
      p.box(u - 3, 3, 7, 5, ink)
      p.box(u - 2, 4, 5, 3, '#33396e')
      p.dot(u, 5, '#4fcaca')
    }
  }
}

function shelves(p: Pen, w: number, t: Theme, roll: Dice) {
  // Broken clumps of sea grass along the illuminated shore.
  for (let i = roll(8); i < w; i += 5 + roll(11)) {
    for (let j = 0; j < 7; j++) {
      const x = i + roll(8),
        h = 1 + roll(4)
      p.box(x, -h, 1, h, t.dim)
      p.dot(x + roll(3) - 1, -h, t.edge)
      p.box(x, 3, 1, roll(6), t.dim)
    }
  }
  // Small embedded crystal fans only grow from the ends of cliffs.
  if (w > 32) {
    const center = roll(2) ? w - 10 : 10
    for (const k of [-1, 1, 0]) {
      const h = 5 + roll(4) + (k === 0 ? 4 : 0)
      for (let j = 1; j <= h; j++) {
        const x = center + k * (3 + Math.floor(j * 0.45))
        const r = Math.min(2, h - j)
        p.box(x - r - 1, -j, 2 * r + 3, 1, ink)
        p.box(x - r, -j, 2 * r + 1, 1, j < 4 ? t.dim : t.edge)
        p.box(x - r, -j, 1, 1, j < 5 ? t.edge : t.glow)
        if (j > h - 2) p.dot(x, -j, t.white)
      }
    }
  }
}

function plate(p: Pen, w: number, h: number, t: Theme, roll: Dice) {
  // Chamfered metal underside, rivets, status strips and diagonal paint.
  p.box(0, 1, w, h - 5, ink)
  for (let j = 0; j < 4; j++) p.box(j, h - 4 + j, w - j * 2, 1, ink)
  p.box(1, 2, w - 2, h - 7, dark)
  p.box(2, h - 5, w - 4, 1, t.dim)
  p.box(4, h - 4, w - 8, 1, steel)
  p.box(5, h - 3, w - 10, 1, dark)
  for (let i = 3; i < w - 5; i += 21) {
    const width = Math.min(19, w - i - 2)
    p.box(i, 4, width, h - 10, t.plate)
    p.box(i, 5, width, h - 11, ink)
    if (width > 9) {
      if (roll(3)) {
        p.box(i + 1, 5, width - 2, h - 12, dark)
        p.box(i + 2, 6, width - 4, 1, steel)
        p.box(i + 2, 7, 3, 1, t.edge)
        if (h > 15) p.box(i + 5, 9, width - 8, 1, ink)
      } else {
        for (let j = 0; j < 3; j++)
          for (let u = 0; u < width - 5; u += 6) p.box(i + u + 3 - j, 5 + j, 3, 1, t.edge)
      }
    }
  }
  for (const x of [2, w - 7]) {
    p.box(x, 3, 5, h - 7, steel)
    p.box(x, 4, 1, h - 8, light)
    p.box(x + 2, 5, 2, 2, ink)
    p.dot(x + 2, 5, t.white)
  }
  p.box(Math.floor(w / 2) - 5, h - 4, 10, 2, ink)
  p.box(Math.floor(w / 2) - 3, h - 4, 6, 1, t.glow)
}

export function platform(ctx: Context, x: number, y: number, w: number, h: number, zone: number, seed: number, lowStage?: number) {
  const t = lowThemes[(lowStage ?? 0) - 12] ?? zones[zone] ?? zones[0],
    roll = random(seed)
  const p = new Pen(ctx, Math.round(x), Math.round(y))
  ctx.save()
  ctx.beginPath()
  ctx.rect(p.x, p.y - 15, w, h + 15)
  ctx.clip()
  if (y + h >= 270) {
    if (zone === 0) {
      basalt(p, w, h, roll)
      cables(p, w, roll)
      if (w > 76) pipe(p, 16 + roll(w - 40), 4, h, t)
      shelves(p, w, t, roll)
    } else {
      factory(p, w, h, zone, t, roll)
      plate(p, w, 14, t, roll)
    }
    p.box(0, 0, 2, h, ink)
    p.box(w - 2, 0, 2, h, ink)
    p.box(1, 2, 1, 9, t.edge)
    p.box(w - 2, 2, 1, 9, t.edge)
  } else plate(p, w, h, t, roll)
  // A continuous bright line has its top exactly on the collision surface.
  p.box(0, -1, w, 5, ink)
  p.box(1, 0, w - 2, 1, t.glow)
  p.box(1, 1, w - 2, 1, t.edge)
  p.box(2, 2, w - 4, 1, t.dim)
  for (let i = 0; i < w; i += 14 + roll(7)) {
    p.box(i + 1, 0, 2 + roll(7), 1, t.white)
    p.dot(i, 1, ink)
    p.box(i, 2, 3 + roll(5), 1, t.edge)
  }
  ctx.restore()
}

export function spikes(ctx: Context, x: number, y: number, w: number) {
  const p = new Pen(ctx, Math.round(x), Math.round(y))
  const n = Math.max(1, Math.round(w / 8))
  p.box(0, -2, w, 3, ink)
  p.box(0, -1, w, 1, '#ff355c')
  for (let i = 0; i < n; i++) {
    const mid = Math.floor(((i + 0.5) * w) / n)
    p.halo(mid, -3, 9, '#f12156')
    for (let j = 0; j < 8; j++) {
      const r = Math.floor(j * 0.41)
      p.box(mid - r - 1, j - 9, r * 2 + 3, 1, ink)
      p.box(mid - r, j - 9, r * 2 + 1, 1, '#c51848')
      p.box(mid - r, j - 9, r, 1, '#ff4663')
      p.dot(mid - r, j - 9, j < 4 ? '#fff2e0' : '#ffa492')
    }
  }
}

const heart = [
  '.###...###.',
  '#wwp###ppp#',
  '#wppppppup#',
  '#pppppppuu#',
  '#pppppppuu#',
  '.#pppppuu#.',
  '..#pppuu#..',
  '...#puu#...',
  '....#u#....',
  '.....#.....',
]
const gem = [
  '.....w.....',
  '....wcw....',
  '...wcttc...',
  '..wcttttc..',
  '.wcccttttm.',
  'wccccttttmm',
  '.bcccctttm.',
  '..bbccctm..',
  '...bbccm...',
  '....bbm....',
  '.....m.....',
]
const battery = [
  '....#####....',
  '...#wwyya#...',
  '.###########.',
  '.#wyyyyyyya#.',
  '.#y##wwy##a#.',
  '.#y#wwy###a#.',
  '.#y#wwwww#a#.',
  '.#y###yww#a#.',
  '.#y##yww##a#.',
  '.#y##ww###a#.',
  '.#yyyyyyyya#.',
  '.#aaaaaaaaa#.',
  '..#########..',
]
const shell = [
  '.....###.....',
  '...##www##...',
  '.##wwctttt##.',
  '#wcttmmmtttc#',
  '#wtmmmbbbbmt#',
  '#ctmmcwcbbmt#',
  '#ctmmwwwbbmt#',
  '.#tmmctcbbt#.',
  '.#ctmmbbbtm#.',
  '..#ctbbbtm#..',
  '...#ctttm#...',
  '....#ctm#....',
  '.....###.....',
]
const air = [
  '###...#...###',
  '#wch..#..hcw#',
  '#ccmh#w#hmcc#',
  '.#ctm#w#mtc#.',
  '.#ttb#w#btt#.',
  '..#tm#c#mt#..',
  '..#mm#c#mm#..',
  '...#b#t#b#...',
  '....##t##....',
  '.....#c#.....',
  '......#......',
]
const vital = [
  '.##..#..##.',
  '#y#.#w#.#y#',
  '#yc#####cy#',
  '#wctttttcw#',
  '#cttwpwttc#',
  '.#twwpwwt#.',
  '..#ttptt#..',
  '...#tpt#...',
  '....#y#....',
  '.....#.....',
]
const sprites: Record<Exclude<Pickup, 'coin'>, [string[], string]> = {
  gem: [gem, '#1ef7f2'],
  heart: [heart, '#ff336a'],
  battery: [battery, '#ff9922'],
  shell: [shell, '#3cb6ff'],
  air: [air, '#73e7cd'],
  vital: [vital, '#49ffe1'],
}
const palette: Record<string, string> = {
  '#': ink,
  w: '#ffffeb',
  p: '#ff4b76',
  u: '#c41557',
  t: '#1dfce5',
  c: '#96fffa',
  m: '#0a9db8',
  b: '#2878cb',
  h: '#4f9ab3',
  y: '#ffe445',
  a: '#ff8524',
}

export function loot(ctx: Context, kind: Pickup, x: number, y: number, t: number) {
  const phase = t * 4 + x * 0.045
  const p = new Pen(ctx, Math.round(x), Math.round(y + Math.sin(phase) * 1.6))
  if (kind === 'coin') {
    const r = Math.round(1 + Math.abs(Math.cos(phase * 0.85)) * 3)
    p.halo(0, 0, 9, '#ffb125')
    for (let j = -4; j <= 4; j++) {
      const d = Math.max(1, r - Math.max(0, Math.abs(j) - 2))
      p.box(-d - 1, j, 2 * d + 3, 1, ink)
      p.box(-d, j, 2 * d + 1, 1, j < 0 ? '#ffe979' : '#f8902d')
      p.dot(-d, j, j < 1 ? '#fffeb4' : '#ffdf51')
      p.dot(d, j, '#cf6318')
    }
    if (r > 2) {
      p.box(-1, -2, 3, 5, '#be631c')
      p.box(0, -2, 1, 5, '#ffcb33')
      p.box(-2, -3, 3, 1, '#fffaca')
    }
  } else {
    const [rows, glow] = sprites[kind] ?? sprites.gem
    const left = Math.floor(rows[0].length / 2)
    const top = Math.floor(rows.length / 2)
    p.halo(0, 0, rows.length > 11 ? 17 : 13, glow)
    for (let i = 0; i < rows.length; i++) {
      for (let j = 0; j < rows[i].length; j++) {
        const c = palette[rows[i][j]]
        if (c) p.dot(j - left, i - top, c)
      }
    }
  }
  if (Math.sin(phase) > 0.91) {
    p.box(2, -5, 5, 1, 'white')
    p.box(4, -7, 1, 5, 'white')
  }
}

export function gate(ctx: Context, x: number, y: number, open: boolean, t: number) {
  const p = new Pen(ctx, Math.round(x), Math.round(y))
  const glow = open ? '#15ffe1' : '#ff426c'
  const dim = open ? '#146874' : '#8b2449'
  p.halo(0, -25, 33, glow)
  p.box(-15, -43, 31, 43, ink)
  p.box(-13, -41, 27, 38, open ? '#104858' : '#34132f')
  for (let j = 0; j < 6; j++) {
    const v = Math.floor((j * 6 + t * 18) % 36)
    p.box(-12, -4 - v, 25, 1, open ? '#166377' : '#631d3b')
  }
  for (const k of [-1, 1]) {
    const left = k < 0 ? -20 : 14
    p.box(left, -40, 7, 41, ink)
    p.box(left + 1, -39, 5, 37, steel)
    p.box(left + 2, -38, 3, 36, dark)
    p.box(k * 13, -39, 1, 36, glow)
    p.box(k * 12, -39, 1, 36, dim)
    for (const j of [-37, -15]) {
      p.box(left, j, 7, 9, ink)
      p.box(left + 1, j + 1, 5, 6, steel)
      p.box(left + 2, j + 2, 3, 4, dim)
      p.box(left + 3, j + 2, 1, 4, glow)
    }
    for (let j = 0; j < 8; j++) {
      p.box(k * (10 + j) - 3, j - 48, 7, 1, ink)
      p.box(k * (10 + j) - 2, j - 48, 5, 1, steel)
    }
  }
  p.box(-14, -50, 29, 8, ink)
  p.box(-13, -49, 27, 2, light)
  p.box(-12, -47, 25, 4, dark)
  p.box(-8, -46, 17, 2, dim)
  p.box(-7 + (Math.floor(t * 13) % 13), -46, 3, 2, glow)
  p.box(-21, -5, 43, 5, ink)
  p.box(-20, -4, 41, 2, steel)
  p.box(-12, -4, 25, 2, glow)
  p.halo(0, -22, 15, glow)
  if (open) {
    for (const d of [-5, 2]) {
      const k = d + Math.round(Math.sin(t * 5))
      for (let j = -6; j <= 6; j++) {
        p.box(k + 2 - Math.abs(j), -22 + j, 4, 1, glow)
        p.dot(k + 4 - Math.abs(j), -22 + j, '#eeffff')
      }
    }
    for (let i = 0; i < 10; i++) p.dot(((i * 13) % 21) - 10, -5 - Math.floor((t * 15 + i * 18) % 35), glow)
  } else {
    p.box(-4, -29, 9, 7, glow)
    p.box(-3, -30, 7, 1, '#ff9da8')
    p.box(-2, -28, 5, 6, '#47162b')
    p.box(-6, -24, 13, 9, ink)
    p.box(-5, -23, 11, 7, glow)
    p.box(-5, -23, 11, 1, '#ffceda')
    p.box(-1, -21, 3, 2, ink)
    p.box(0, -19, 1, 2, ink)
  }
}
