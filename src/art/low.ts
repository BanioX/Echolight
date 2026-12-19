// Low Signal scenery. The static pixel layers are rasterised on room entry.
import { chapterParticleColor, chapterRooms } from './lowChapters'
export type Ink = CanvasRenderingContext2D
const { sin, cos, round, sqrt, PI } = Math
export const ink = '#080b1a'
export const width = 690
export const height = 270

function layer(w: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = height
  return canvas.getContext('2d')!
}

export function dice(seed: number) {
  return (n: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((seed * n) / 4294967296)
  }
}

export function box(c: Ink, color: string | CanvasGradient, x: number, y: number, w = 1, h = 1) {
  if (w <= 0 || h <= 0) return
  c.fillStyle = color
  c.fillRect(round(x), round(y), Math.max(1, round(w)), Math.max(1, round(h)))
}

export function light(c: Ink, x: number, y: number, r: number, color: string) {
  const fill = c.createRadialGradient(x, y, 0, x, y, r)
  fill.addColorStop(0, color)
  fill.addColorStop(1, color.slice(0, 7) + '00')
  c.fillStyle = fill
  c.fillRect(x - r, y - r, r * 2, r * 2)
}

export function oval(c: Ink, color: string, x: number, y: number, rx: number, ry = rx) {
  for (let i = -ry; i <= ry; i++) {
    const w = round(sqrt(1 - (i / ry) ** 2) * rx)
    box(c, color, x - w, y + i, 2 * w + 1)
  }
}

export function line(c: Ink, color: string, x: number, y: number, end: number, stop: number, size = 1) {
  const steps = Math.ceil(Math.max(Math.abs(end - x), Math.abs(stop - y), 1))
  for (let i = 0; i <= steps; i++) box(c, color, x + (end - x) * i / steps, y + (stop - y) * i / steps, size, size)
}

export function wash(c: Ink, ...colors: string[]) {
  const fill = c.createLinearGradient(0, 0, 0, height)
  colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color))
  box(c, fill, 0, 0, c.canvas.width, height)
}

function glint(c: Ink, x: number, y: number, color: string) {
  box(c, color, x - 2, y, 5)
  box(c, color, x, y - 2, 1, 5)
}

export function caustics(c: Ink, y: number, color: string, seed: number) {
  const roll = dice(seed)
  for (let i = 0; i < 102; i++) {
    const x = roll(c.canvas.width)
    const top = y + roll(33)
    for (let j = 0; j < 9; j++) {
      box(c, color, x + j * 3, top + Math.abs(j - 3) * 0.5, 1 + roll(6))
    }
  }
}

export function ridge(c: Ink, y: number, color: string, seed: number, scale = 1) {
  const roll = dice(seed)
  let top = y
  for (let x = 0; x < c.canvas.width; x += 2) {
    top = Math.max(y - 15 * scale, Math.min(y + 22 * scale, top + (roll(5) - 2) * scale))
    const cliff = top + sin(x / 54) * 15 * scale
    box(c, color, x, cliff, 2, height - cliff)
  }
}

function coast(back: Ink, front: Ink) {
  wash(back, '#0b102b', '#192b4c', '#132442', '#0a142e')
  const posts = [[118, 192], [210, 182], [429, 195], [524, 188], [623, 201]]
  for (const [x, y] of posts) {
    box(front, '#0b1126', x, y + 7, 3, 25)
    box(front, '#4f5974', x, y + 9, 1, 15)
    light(front, x + 1, y + 3, 15, '#ffbf8162')
    box(front, '#22243c', x - 3, y - 2, 8, 10)
    box(front, '#ce946f', x - 2, y, 6, 6)
    box(front, '#ffdcb0', x - 1, y + 1, 3, 3)
    box(front, '#392c3e', x + 1, y, 1, 6)
  }
  for (const pair of [[0, 1], [2, 3], [3, 4]]) {
    const [x, y] = posts[pair[0]]
    const [end, top] = posts[pair[1]]
    for (let i = x + 3; i <= end; i++) {
      const u = (i - x) / (end - x)
      const v = y + (top - y) * u + 14 * sin(u * PI)
      box(front, '#0d132a', i, v + 17, 1, 2)
      if (i % 4 === 0) box(front, '#60748374', i, v + 17)
    }
  }
}

export function arch(c: Ink, x: number, y: number, r: number, h: number, color: string, rim: string) {
  const radius = round(r * 0.56)
  for (let i = -radius; i < h; i++) {
    const span = i < 0 ? Math.max(1, round(r * sqrt(1 - (i / radius) ** 2))) : r
    box(c, rim, x - span - 2, y + i, span * 2 + 4)
    box(c, color, x - span, y + i, span * 2)
  }
}

export function masonry(c: Ink, dark: string, edge: string, seed: number) {
  const roll = dice(seed)
  for (let y = 0; y < 242; y += 17) {
    for (let x = (y % 2 ? -19 : -2); x < c.canvas.width; x += 43) {
      box(c, dark, x, y, 42, 16)
      box(c, edge, x + 1, y + 1, 40)
      box(c, '#b8cbe312', x + 3, y + 4 + roll(7), 3 + roll(13))
      box(c, '#03081b30', x + 3 + roll(14), y + 10, 4 + roll(10), 3)
    }
  }
}

export function ribs(c: Ink, x: number, y: number, r: number, color: string, rim: string) {
  for (let a = 0; a <= PI; a += 0.018) {
    const px = x + cos(a) * r
    const py = y - sin(a) * r * 0.72
    box(c, color, px - 3, py - 3, 7, 9)
    box(c, rim, px - 1, py, 2, 4)
  }
  for (const side of [-1, 1]) {
    const px = x + side * r
    box(c, color, px - 3, y, 7, height - y)
    box(c, rim, px - 1, y, 2, height - y)
    for (let j = y + 9; j < height; j += 19) box(c, color, px - 6, j, 13, 3)
  }
}

export function mechanism(c: Ink, x: number, y: number, r: number, body: string, metal: string, color: string, hub: string) {
  for (let i = 0; i < 24; i++) {
    const a = (2 * PI * i) / 24
    const rx = x + cos(a) * (r + 1)
    const ry = y + sin(a) * (r + 1)
    box(c, ink, rx - 4, ry - 3, 9, 7)
    box(c, metal, rx - 3, ry - 2, 6, 4)
  }
  oval(c, ink, x, y, r + 3)
  oval(c, metal, x, y, r + 1)
  oval(c, body, x, y, r)
  oval(c, color, x, y, r - 7)
  oval(c, ink, x, y, r - 9)
  for (let i = 0; i < 6; i++) {
    const a = (2 * PI * i) / 6
    line(c, metal, x, y, x + cos(a) * (r - 8), y + sin(a) * (r - 8), 4)
  }
  oval(c, body, x, y, round(r / 3))
  oval(c, metal, x, y, round(r / 3) - 2)
  oval(c, hub, x, y, Math.max(2, round(r / 3) - 6))
  box(c, color, x - 3, y - 1, 5)
}

function foot(back: Ink, front: Ink) {
  wash(back, '#171626', '#1a243e', '#393850', '#171b2e')
  masonry(back, '#262438', '#514651', 33)
  arch(back, 232, 135, 91, 101, '#0e243b', '#67525a')
  arch(back, 232, 133, 76, 105, '#142b45', '#373247')
  light(back, 227, 110, 92, '#706b9a84')
  for (let i = 0; i < 19; i++) box(back, '#7e8caa2d', 161 + i % 4 * 8, 109 + i * 6, 103 - i % 5 * 8)
  ribs(back, 232, 137, 100, '#363143', '#7a5960')
  for (const [x, y, r] of [[70, 149, 38], [411, 116, 65], [619, 151, 48]]) {
    line(front, ink, x, -2, x, y, 8)
    line(front, '#594452', x + 2, -2, x + 2, y, 3)
    // Flared copper funnels connect a thick vertical signal pipe to the shaft.
    for (let j = -r; j <= r; j++) {
      const span = r - Math.abs(j)
      const a = x - r + span * 0.3 + j * 0.34
      const w = 20 + span * 1.45
      box(front, ink, a - 2, y + j, w + 4)
      box(front, j < r * 0.25 ? '#75545c' : '#493b50', a, y + j, w)
      box(front, '#ae7766', a + 1, y + j, Math.max(2, w * 0.14))
    }
    oval(front, ink, x + 11, y + 1, round(r * 0.6), round(r * 0.65))
    oval(front, '#b08372', x + 10, y, round(r * 0.52), round(r * 0.6))
    oval(front, '#302939', x + 9, y, round(r * 0.43), round(r * 0.5))
    oval(front, '#171c31', x + 7, y + 1, round(r * 0.32), round(r * 0.45))
    light(front, x + 7, y, 31, '#dfa1652f')
  }
}

export function pipe(c: Ink, x: number, y: number, length: number, thick: number, metal: string, highlight: string, horizontal = false) {
  const draw = (a: number, b: number, w: number, h: number, color: string) => {
    if (horizontal) box(c, color, x + b, y + a, h, w)
    else box(c, color, x + a, y + b, w, h)
  }
  draw(-2, 0, thick + 4, length, ink)
  draw(0, 0, thick, length, metal)
  draw(2, 0, 3, length, highlight)
  draw(thick - 4, 0, 3, length, '#0b1428a5')
  for (let i = 10; i < length; i += 29) {
    draw(-3, i, thick + 6, 6, ink)
    draw(-2, i + 1, thick + 4, 2, metal)
    draw(-1, i + 1, 7, 1, highlight)
  }
}

function pumps(back: Ink, front: Ink) {
  const roll = dice(147)
  wash(back, '#122034', '#264d57', '#355e63', '#111c30')
  caustics(back, 49, '#c4ffdf24', 1127)
  for (let x = 42; x < width; x += 139) {
    pipe(back, x, -17, 193, 26, '#345761', '#608580')
    pipe(back, x - 60, 155, 87, 20, '#294550', '#52716d', true)
    arch(back, x + 48, 119, 42, 127, '#1b3848', '#61817a')
    box(back, '#71a09859', x + 15, 169, 62, 48)
    for (let i = 0; i < 35; i++) {
      const bx = x + 19 + roll(60)
      const y = 124 + roll(86)
      const color = '#ade7cf39'
      box(back, color, bx, y, 3)
      if (i % 5 === 0) {
        box(back, color, bx - 1, y + 1, 1, 3)
        box(back, color, bx + 3, y + 1, 1, 3)
        box(back, color, bx, y + 4, 3)
      }
    }
  }
  for (const [x, y] of [[153, 127], [363, 88], [593, 122]]) {
    pipe(front, x - 14, 5, 238, 28, '#4b5361', '#ae8370')
    pipe(front, x, y + 26, 132, 16, '#555765', '#b08a6f', true)
    mechanism(front, x, y + 29, 24, '#444553', '#8b706a', '#c99974', '#314b50')
    light(front, x, y + 28, 27, '#dfae6440')
  }
}

function shaft(back: Ink, front: Ink) {
  const roll = dice(456)
  wash(back, '#163a58', '#335571', '#202f52', '#121b37')
  light(back, 354, 28, 151, '#93d4d16d')
  for (let i = 0; i < 175; i++) {
    const x = roll(width)
    const y = roll(238)
    box(back, '#8eb9ce23', x, y, 1 + roll(11), 1)
  }
  for (let x = 63; x < width; x += 180) {
    arch(back, x, 118, 53, 110, '#243d63', '#58778a')
    for (let i = 0; i < 20; i++) box(back, '#c8dbe529', x - 45 + i * 5, 107 + roll(88), 2, 1 + roll(33))
    ribs(back, x, 108, 75, '#162940', '#466980')
    pipe(back, x + 84, -7, 265, 13, '#1b304a', '#50778c')
  }
  for (const [x, end] of [[33, 200], [260, 186], [489, 173]]) {
    for (let j = -10; j < end; j += 16) {
      box(front, '#11182e', x, j, 22, 4)
      box(front, '#5e879a', x + 1, j, 19)
    }
    for (const dx of [0, 20]) {
      box(front, '#12192d', x + dx - 2, 0, 5, end)
      box(front, '#54768f', x + dx - 1, 0, 1, end)
    }
    box(front, '#1b2340', x - 12, end, 45, 5)
  }
  for (const [x, y] of [[147,131], [350,87], [522,120]]) {
    box(front, '#181b35', x, y, 20, 41)
    box(front, '#385971', x + 1, y - 1, 18, 3)
    box(front, '#25415a', x + 2, y + 5, 16, 28)
    for (let j = 0; j < 4; j++) box(front, '#82adad', x + 5, y + j * 6 + 8, 9, 1)
    light(front, x + 10, y + 22, 31, '#78d8cd51')
  }
}

function gallery(back: Ink, front: Ink) {
  const roll = dice(320)
  wash(back, '#1b162f', '#45405b', '#69445e', '#201e3c')
  caustics(back, 24, '#d99ebe15', 616)
  for (let x = 74; x < width + 60; x += 161) {
    arch(back, x, 116, 64, 121, '#162844', '#786175')
    arch(back, x, 118, 55, 121, '#202b4e', '#504565')
    light(back, x, 134, 62, '#b07d825d')
    for (let i = -2; i <= 2; i++) {
      const at = x + i * 15
      const top = 112 + Math.abs(i) * 8
      const stop = 159 + Math.abs(i) * 10 + roll(13)
      box(back, '#120f2a', at, top - 41, 2, stop - top + 46)
      box(back, '#756175', at - 1, top - 15, 1, 15)
      box(back, '#50394a', at - 4, top, 9, stop - top)
      box(back, '#9a6d65', at - 4, top + 3, 3, stop - top - 5)
      box(back, '#c49672', at - 3, top + 7, 1, stop - top - 14)
      box(back, '#584155', at + 2, top + 6, 1, stop - top - 10)
      box(back, '#b58a6b', at - 4, stop - 4, 9)
    }
    ribs(front, x, 102, 75, '#231c38', '#55425e')
    for (const side of [-1, 1]) {
      const dx = x + side * 73
      box(front, '#322941', dx - 4, 162, 8, 20)
      light(front, dx, 171, 16, '#ecb2767f')
      box(front, '#e4af74', dx - 1, 168, 3, 7)
    }
  }
  // An old sound chart runs along the top of the viewing alcoves.
  for (let x = 8; x < width; x += 4) {
    const a = 4 + Math.abs(sin(x * 0.05) * cos(x * 0.14)) * 10
    box(front, '#aa75884c', x, 42 - a / 2, 1, a)
    box(front, '#e3a2ad40', x, 42)
  }
}

function secret(back: Ink, front: Ink) {
  const roll = dice(501)
  wash(back, '#100e2b', '#2c1a50', '#3a315a', '#0f142e')
  light(back, 227, 130, 145, '#a881d666')
  for (let x = 0; x < width; x += 3) {
    const span = 28 + sin(x / 23) * 12 + cos(x / 70) * 26
    box(back, '#1a1836', x, 0, 3, span)
    box(front, '#272144', x, span - 7, 3, 8)
    if (!roll(3)) box(front, '#79558683', x, span + 1, 2, 1 + roll(8))
  }
  ridge(back, 176, '#292141', 52, 0.6)
  for (let i = 0; i < 163; i++) {
    const x = roll(width)
    const y = 41 + roll(165)
    box(back, ['#dda5ed55', '#86aac655', '#bbbaff63'][roll(3)], x, y, 1, 1 + Number(i % 9 === 0))
  }
  for (const [x, y, size] of [[17, 212, 75], [163, 223, 47], [289, 189, 43], [422, 220, 92], [618, 197, 51]]) {
    light(front, x + 7, y - 22, size, '#b272db65')
    for (let i = 0; i < 7; i++) {
      const top = 13 + roll(size)
      const base = x - 27 + i * 9
      const lean = (i - 3) * 0.135
      for (let j = 0; j < top; j++) {
        const span = Math.min(4 + i % 3, Math.ceil((top - j) / 4))
        const t = base + j * lean
        box(front, '#18192e', t - span - 1, y - j, span * 2 + 3)
        box(front, i % 2 ? '#513d79' : '#585998', t - span, y - j, span * 2 + 1)
        box(front, j < top * 0.45 ? '#6f5797' : '#b07fc4', t - span, y - j, 2)
        if (j < top * 0.4) box(front, '#2c2a53', t, y - j, span)
      }
    }
  }
}

export function kelp(c: Ink, x: number, y: number, size: number, color: string) {
  const roll = dice(x + y)
  for (let i = 0; i < 5; i++) {
    const h = size * (0.45 + roll(70) / 100)
    const base = x + (i - 2) * 6
    for (let j = 0; j < h; j++) {
      const side = sin(j * 0.1 + i) * j * 0.12 + (i - 2) * j * 0.06
      const top = y - j
      box(c, color, base + side, top, 2, 2)
      if (j % 13 < 3) box(c, color, base + side - (i % 2) * 6, top - 2, 7, 2)
    }
  }
}

function trial(back: Ink, front: Ink) {
  const roll = dice(914)
  wash(back, '#271c30', '#69394d', '#4c324b', '#19172e')
  light(back, 339, 52, 128, '#ec937367')
  caustics(back, 19, '#eca68a23', 85)
  ridge(back, 188, '#34253c', 33)
  for (let x = 26; x < width; x += 110) {
    const y = 11 + roll(53)
    const end = x + 33 + roll(39)
    line(front, '#2b2134', x, 0, end, 198 + roll(28), 6)
    line(front, '#975b6587', x + 1, 0, end + 1, 197, 1)
    box(front, '#221b2e', x - 9, y, 17, 28)
    box(front, '#78545a', x - 8, y + 1, 15, 24)
    for (let j = 0; j < 20; j += 6) box(front, '#30263b', x - 8 + j * 0.38, y + j, 8, 3)
    kelp(front, x + 10, 235, 42 + roll(39), '#342138')
  }
  for (let i = 0; i < 104; i++) box(back, '#f2a78649', roll(width), 34 + roll(170), 1 + roll(4))
}

function bell(back: Ink, front: Ink) {
  wash(back, '#143044', '#234d5d', '#184054', '#0d1a33')
  caustics(back, 16, '#a8ebd94f', 91)
  arch(back, 240, 125, 181, 136, '#203f52', '#5f8190')
  ribs(back, 240, 129, 181, '#112d40', '#516c77')
  ridge(back, 170, '#163244', 143, 0.8)
  for (let x = 37; x < 480; x += 75) kelp(back, x, 226, 43 + x % 31, '#152d41')
  const roll = dice(14)
  light(back, 239, 86, 116, '#75c6bb63')
  const x = 239
  const y = 33
  box(front, ink, x - 15, 0, 31, 45)
  pipe(front, x - 10, 0, 36, 20, '#49535d', '#8c9a8e')
  for (let j = 0; j < 104; j++) {
    const f = j / 104
    const a = 14 + 40 * sqrt(f) + 27 * f ** 5
    box(front, '#142638', x - a - 2, y + j, 2 * a + 4)
    box(front, '#425963', x - a, y + j, 2 * a)
    box(front, '#6e7c72', x - a + 3, y + j, a * 0.86)
    box(front, '#596b6e', x + a * 0.32, y + j, a * 0.62)
    box(front, '#8d9580', x - a * 0.75, y + j, a * 0.15)
    if (j >= 7) box(front, '#294657', x - a + roll(round(2 * a)), y + j, 2 + roll(5))
    if ([18, 46, 81, 97].some((band) => Math.abs(j - band) < 2)) {
      box(front, '#293e4b', x - a - 1, y + j, 2 * a + 2)
      box(front, '#85918a', x - a, y + j, a * 1.5)
    }
  }
  oval(front, '#111e32', x, 137, 83, 11)
  oval(front, '#7e8880', x, 138, 81, 8)
  oval(front, '#242e3d', x, 140, 73, 5)
  for (let j = -1; j <= 1; j++) {
    const sx = x + j * 17
    box(front, '#384854', sx - 4, 104, 8, 13)
    box(front, '#bcad85', sx - 2, 105, 2, 8)
  }
  for (const dx of [-1, 1]) {
    pipe(front, x + dx * 211 - 8, -5, 131, 16, '#263949', '#656f77')
    light(front, x + dx * 211, 124, 31, '#ffd17e78')
    box(front, '#e3b775', x + dx * 211 - 3, 123, 7, 3)
  }
}

function conduit(back: Ink, front: Ink) {
  const roll = dice(204)
  wash(back, '#0c1c31', '#18374b', '#204958', '#0d192b')
  caustics(back, 36, '#90f2e622', 207)
  for (let x = 58; x < width; x += 156) {
    arch(back, x, 122, 58, 126, '#12293e', '#4d7382')
    pipe(back, x - 68, -4, 240, 18, '#284552', '#5c818a')
    light(back, x, 138, 48, '#6ad6cd48')
    for (let j = 0; j < 200; j += 14) {
      box(front, '#152236', x + 52, j, 5, 9)
      box(front, '#586d7d', x + 53, j + 1, 2, 6)
    }
    box(front, '#22283e', x - 5, 166, 10, 18)
    light(front, x, 173, 18, '#ffbf7b66')
    box(front, '#f1bd7f', x - 2, 170, 4, 6)
    for (let i = 0; i < 16; i++) {
      box(back, '#92ebd630', x - 34 + roll(68), 110 + roll(108), 2, 2 + roll(4))
    }
  }
  ridge(back, 198, '#102437', 88, 0.7)
}

function turbine(back: Ink, front: Ink) {
  wash(back, '#14172b', '#242c44', '#39324e', '#13162a')
  masonry(back, '#21253a', '#4a4a5e', 411)
  for (let x = 92; x < width; x += 210) {
    arch(back, x, 126, 74, 122, '#16233b', '#665b6b')
    mechanism(back, x, 134, 42, '#2d3145', '#6e646e', '#b2856c', '#24414f')
    light(back, x, 134, 62, '#d89b6e3a')
    pipe(front, x + 78, -8, 250, 22, '#3d4554', '#9e826e')
    pipe(front, x - 64, 168, 128, 14, '#363f52', '#82766d', true)
  }
  caustics(back, 22, '#ffdcb018', 219)
}

function lift(back: Ink, front: Ink) {
  wash(back, '#111b32', '#1d324f', '#243c59', '#0e172c')
  light(back, 240, 62, 120, '#8ad5f048')
  for (let x = 64; x < width; x += 148) {
    arch(back, x, 118, 50, 128, '#152945', '#4c6782')
    ribs(back, x, 116, 62, '#182b44', '#4d6f89')
    for (const dx of [-18, 18]) {
      box(front, ink, x + dx - 1, 0, 4, 232)
      box(front, '#59748b', x + dx, 0, 2, 232)
      for (let y = 18; y < 224; y += 28) box(front, '#8ab2cc', x + dx, y, 2, 3)
    }
    box(front, '#27324a', x - 5, 164, 10, 14)
    light(front, x, 170, 20, '#ffcb8070')
    box(front, '#ffcb80', x - 2, 167, 4, 5)
  }
  pipe(front, 300, -4, 236, 18, '#384c60', '#7ca1b4')
}

function resonance(back: Ink, front: Ink) {
  wash(back, '#0f2538', '#1d465a', '#16384e', '#0b1830')
  caustics(back, 16, '#9bf5e842', 231)
  arch(back, 240, 126, 184, 136, '#18374d', '#588292')
  ribs(back, 240, 128, 184, '#0f263a', '#4a7080')
  ridge(back, 176, '#112a3d', 233, 0.8)
  for (let x = 36; x < 480; x += 72) kelp(back, x, 226, 40 + x % 30, '#12283c')
  const x = 240
  const y = 92
  light(back, x, y, 108, '#76f0e258')
  for (const r of [64, 48, 30]) {
    oval(front, ink, x, y, r + 2)
    oval(front, r === 64 ? '#3c5666' : r === 48 ? '#728988' : '#2a4a5a', x, y, r)
    oval(front, '#132a3e', x, y, r - 4)
  }
  pipe(front, x - 9, 0, 44, 18, '#465865', '#93a69c')
  oval(front, '#59e8d6', x, y, 12)
  oval(front, '#d4fff8', x, y, 6)
  for (const dx of [-1, 1]) {
    pipe(front, x + dx * 188 - 8, -5, 138, 16, '#273a4a', '#6d7c84')
    light(front, x + dx * 188, 130, 32, '#ffd78478')
    box(front, '#e8be7a', x + dx * 188 - 3, 129, 7, 3)
  }
}

const rooms = [coast, foot, pumps, shaft, gallery, secret, trial, bell, conduit, turbine, lift, resonance, ...chapterRooms]
let room: { stage: number; back: HTMLCanvasElement; front: HTMLCanvasElement } | undefined

export function drawLow(c: Ink, stage: number, cam: number, mapWidth: number, t: number, reduced: boolean, panorama: HTMLImageElement) {
  const arena = stage === 19 || stage === 23 || stage === 27 || stage === 35 || stage === 39
  if (room?.stage !== stage) {
    const back = layer(arena ? 480 : width)
    const front = layer(arena ? 480 : width)
    rooms[stage - 12](back, front)
    room = { stage, back: back.canvas, front: front.canvas }
  }

  const shift = cam / Math.max(1, mapWidth - 480)
  c.drawImage(room.back, -round(98 * shift), 0)
  if (stage === 12 && panorama.naturalWidth) {
    c.drawImage(panorama, 0, 2, 971, 536, -round(58 * shift), -16, 538, 302)
    box(c, '#07062222', 0, 0, 480, height)
    const fade = c.createLinearGradient(0, 150, 0, height)
    fade.addColorStop(0, '#07051e00')
    fade.addColorStop(1, '#07051e91')
    box(c, fade, 0, 150, 480, 120)
  }
  c.drawImage(room.front, -round((width - 480) * shift), 0)
  c.fillStyle = '#080f2294'
  c.fillRect(0, 229, 480, 41)
  if (!reduced) {
    c.save()
    for (let i = 0; i < 45; i++) {
      const x = (i * 127 + 1920 - cam * 0.16 + sin(t + i) * 6) % 480
      const y = height - ((i * 59 + t * (4 + i % 8)) % height)
      if (y < 15) continue
      c.globalAlpha = stage === 12 ? 0.46 + 0.25 * sin(t * 1.8 + i) : 0.17 + 0.13 * sin(t + i * 3)
      const tint = stage >= 24
        ? chapterParticleColor(stage)
        : stage === 12 ? '#a2e4ff' : stage === 17 ? '#dcabf0' : stage === 21 ? '#ffdca6' : stage >= 20 ? '#93f4ea' : '#cee5ec'
      box(c, tint, x, y, i % 7 ? 1 : 2)
      if (stage >= 14 && i % 8 === 0) {
        box(c, '#d3fce3', x - 1, y + 1, 1, 2)
        box(c, '#d3fce3', x + 2, y + 1, 1, 2)
        box(c, '#d3fce3', x, y + 3, 2)
      }
    }
    c.restore()
  }
}

export function drawRelay(c: Ink, x: number, y: number, lit: boolean, t: number, reduced: boolean) {
  c.save()
  c.translate(round(x), round(y))
  const bob = reduced || !lit ? 0 : round(sin(t * 4) * 1.5)
  const glow = lit ? '#49ffe1' : '#ffbc71'
  light(c, 0, bob, lit ? 24 : 15, lit ? '#49ffe162' : '#ffbc7140')
  line(c, ink, 0, -24, 0, -10 + bob, 3)
  line(c, '#607488', 0, -24, 0, -10 + bob, 1)
  box(c, ink, -5, -10 + bob, 11, 1)
  for (let row = 0; row < 14; row++) {
    const w = row < 4 ? 4 + row : row < 11 ? 8 + round((row - 4) * 0.45) : 11
    box(c, ink, -w - 1, row - 9 + bob, w * 2 + 3)
    box(c, lit ? '#3e7f85' : '#855f52', -w, row - 9 + bob, w * 2 + 1)
    box(c, lit ? '#8cf8e8' : '#e0aa72', -w + 1, row - 9 + bob, Math.max(2, round(w * 0.5)))
    if (row === 3 || row === 9) box(c, lit ? '#6ad4c8' : '#b58468', -w, row - 9 + bob, w * 2 + 1)
    box(c, lit ? '#24525c' : '#4a333b', round(w * 0.45), row - 9 + bob, Math.max(1, round(w * 0.5)))
  }
  box(c, ink, -12, 4 + bob, 25, 3)
  box(c, glow, -10, 5 + bob, 21, 1)
  oval(c, ink, 0, 9 + bob, 4)
  oval(c, glow, 0, 9 + bob, 2)
  box(c, '#fffdf0', -1, 8 + bob, 2)
  c.restore()
}

export function drawVent(c: Ink, x: number, y: number, w: number, h: number, active: boolean, charge: number, t: number, reduced: boolean) {
  c.save()
  const base = y + h
  if (active) {
    const fill = c.createLinearGradient(0, base, 0, y)
    fill.addColorStop(0, '#62f2e244')
    fill.addColorStop(1, '#62f2e205')
    box(c, fill, x + 2, y, w - 4, h)
    for (let i = 0; i < 6; i++) {
      const sx = x + 6 + ((i * 7) % Math.max(8, w - 12))
      const sy = reduced
        ? y + 12 + (i * 19) % Math.max(12, h - 18)
        : base - 6 - ((t * (72 + (i % 3) * 26) + i * 29) % Math.max(12, h - 8))
      box(c, '#bafff5', sx, sy, 1, 9)
      box(c, '#62e9dc88', sx + 1, sy + 2, 1, 6)
    }
  } else {
    box(c, '#ffbc7130', x + 4, base - 6, round((w - 8) * charge), 3)
  }
  // Riveted brass grate sitting flush on the floor surface.
  box(c, ink, x - 2, base - 3, w + 4, 5)
  box(c, '#495462', x, base - 2, w, 3)
  for (let gx = x + 3; gx < x + w - 3; gx += 6) {
    box(c, active ? '#6cfce6' : charge > 0.65 ? '#ffcb80' : '#23293a', gx, base - 1, 3, 2)
  }
  c.restore()
}

export function drawPlug(c: Ink, x: number, y: number, pulled: boolean, t: number, reduced: boolean) {
  c.save()
  c.translate(round(x), round(y))
  const bob = reduced || pulled ? 0 : round(sin(t * 5) * 1.4)
  // Riveted floor socket base sitting flush on the platform.
  box(c, ink, -10, -5, 20, 6)
  box(c, '#464d62', -9, -4, 18, 4)
  box(c, '#7c869c', -8, -4, 16, 1)
  box(c, pulled ? '#3f8c86' : '#d6a468', -5, -3, 10, 2)
  if (pulled) {
    light(c, 0, -5, 12, '#49ffe138')
    box(c, '#49ffe1', -2, -6, 4, 2)
    c.restore()
    return
  }
  light(c, 0, -14 + bob, 16, '#ffdf6152')
  // Coiled brass-and-gold cable rising into the pull handle ring.
  box(c, ink, -3, -12 + bob, 6, 8)
  box(c, '#b36b4a', -2, -11 + bob, 4, 6)
  box(c, '#f0be73', -1, -11 + bob, 2, 6)
  // Pull-ring handle.
  oval(c, ink, 0, -16 + bob, 6)
  oval(c, '#ffdf61', 0, -16 + bob, 5)
  oval(c, ink, 0, -16 + bob, 3)
  oval(c, '#1c243b', 0, -16 + bob, 2)
  box(c, '#fffbe6', -3, -19 + bob, 3, 1)
  c.restore()
}

export function drawHook(c: Ink, x: number, y: number, t: number, reduced: boolean) {
  c.save()
  c.translate(round(x), round(y))
  const glintOn = reduced || sin(t * 4.5 + x * 0.1) > 0.25
  light(c, 0, 0, 18, '#8ef6ff40')
  // Short suspension stem and rivet clamp.
  line(c, ink, 0, -18, 0, -7, 2)
  line(c, '#60748a', 0, -18, 0, -7, 1)
  box(c, ink, -4, -19, 8, 5)
  box(c, '#8d6c5a', -3, -18, 6, 3)
  box(c, '#d7ad78', -2, -18, 3, 1)
  // Hollow cyan grapple ring.
  oval(c, ink, 0, 0, 8)
  oval(c, '#5dffc7', 0, 0, 7)
  oval(c, ink, 0, 0, 4)
  oval(c, '#122238', 0, 0, 3)
  box(c, glintOn ? '#ffffff' : '#9cf8ff', -4, -5, 4, 1)
  c.restore()
}

export function drawCoil(c: Ink, x: number, y: number, charged: boolean, t: number, reduced: boolean) {
  c.save()
  c.translate(round(x), round(y))
  const glow = charged ? '#8ef6ff' : '#ffaf80'
  light(c, 0, -21, charged ? 24 : 18, charged ? '#8ef6ff5c' : '#ffaf8048')
  // Pedestal base.
  box(c, ink, -9, -5, 18, 6)
  box(c, '#3e475e', -8, -4, 16, 4)
  box(c, '#7d88a2', -7, -4, 14, 1)
  // Column and ceramic insulator discs.
  box(c, ink, -4, -21, 8, 17)
  box(c, '#59424b', -3, -20, 6, 15)
  box(c, '#a87d68', -2, -20, 2, 15)
  for (const ry of [-9, -13, -17]) {
    box(c, ink, -7, ry - 1, 14, 3)
    box(c, '#87665c', -6, ry, 12, 1)
    box(c, charged ? '#b5ffff' : '#f0b880', -4, ry, 4, 1)
  }
  // Glowing capacitor bulb.
  oval(c, ink, 0, -23, 6)
  oval(c, glow, 0, -23, 5)
  oval(c, '#fffdf2', -1, -24, 2)
  if (!reduced && (charged || sin(t * 9) > 0.3)) {
    box(c, '#ffffff', -8, -26, 3, 1)
    box(c, '#ffffff', 6, -21, 3, 1)
  }
  c.restore()
}

export function lowDoor(c: Ink, x: number, y: number, open: boolean, secretDoor: boolean, sealed: boolean, near: boolean, finished: boolean) {
  c.save()
  c.translate(round(x), round(y))
  const color = open || finished ? '#87f5e1' : '#ffbc71'
  if (secretDoor && sealed) {
    for (let row = 0; row < 29; row++) {
      const s = row < 8 ? row + 5 : 13 + (row % 7 === 0 ? 1 : 0)
      box(c, '#181b31', -s - 1, row - 31, s * 2 + 3)
      box(c, '#393751', -s, row - 30, s * 2 - 1)
      const crack = row % 8 - 4 + round(sin(row) * 2)
      box(c, '#13182c', crack, row - 31, 2)
      if (near && row % 3 === 0) box(c, color, crack, row - 31)
    }
    box(c, '#11172b', -11, -9, 6, 2)
    box(c, '#67647b', -12, -17, 8)
  } else {
    for (let row = 0; row < 39; row++) {
      const w = row < 12 ? round(15 * sqrt(1 - ((12 - row) / 13) ** 2)) : 15
      box(c, ink, -w - 2, row - 40, 2 * w + 5)
      box(c, secretDoor ? '#7e628e' : '#4d6076', -w, row - 39, w * 2 + 1)
      box(c, '#a6a9b1', -w, row - 39, row % 6 ? 1 : w * 2)
      if (row >= 4) {
        box(c, '#1a2338', -w + 3, row - 38, 2 * w - 5)
        box(c, open ? '#0b1728' : '#242538', -w + 5, row - 37, w * 2 - 9)
      }
    }
    if (open) {
      light(c, 0, -19, 26, '#47eacf6b')
      box(c, '#305a63', -10, -31, 1, 28)
      box(c, '#3f8386', 9, -31, 1, 28)
      box(c, '#477073', -8, -2, 16)
    } else {
      for (let i = -21; i < -3; i += 4) box(c, '#505164', -10, i, 21, 2)
    }
    box(c, '#172139', -18, -2, 37, 2)
    box(c, color, -6, -1, 13)
    box(c, '#11172a', -7, -38, 15, 8)
    box(c, color, -2, -36, 5, 2)
    box(c, '#ecfff8', -1, -36, 2)
    for (const side of [-1, 1]) box(c, color, 13 * side, -14, 1, 6)
    if (finished) {
      box(c, '#0e2634', -7, -23, 15, 13)
      line(c, color, -4, -17, -1, -14, 2)
      line(c, color, -1, -14, 4, -20, 2)
    } else if (near && open) glint(c, 0, -17, color)
  }
  c.restore()
}
