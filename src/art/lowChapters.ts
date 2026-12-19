// Low Signal Act III-V biome scenery and interactive toy renderers.
// Matches the native 480x270 procedural pixel style of src/art/low.ts.
import {
  type Ink,
  arch,
  box,
  caustics,
  dice,
  height,
  ink,
  kelp,
  light,
  line,
  masonry,
  mechanism,
  oval,
  pipe,
  ribs,
  ridge,
  wash,
  width,
} from './low'

const { sin, cos, round, sqrt, PI } = Math

function crane(c: Ink, x: number, y: number, h: number, metal: string, edge: string) {
  box(c, ink, x - 4, y, 9, h)
  box(c, metal, x - 3, y, 7, h)
  box(c, edge, x - 2, y, 2, h)
  for (let j = y + 6; j < y + h - 4; j += 14) {
    box(c, ink, x - 3, j, 7, 2)
    box(c, edge, x - 2, j, 3, 1)
  }
  box(c, ink, x - 22, y - 3, 52, 7)
  box(c, metal, x - 21, y - 2, 50, 5)
  box(c, edge, x - 20, y - 2, 48, 2)
  line(c, ink, x + 22, y + 4, x + 22, y + 46, 2)
  line(c, '#6c7c8c', x + 22, y + 4, x + 22, y + 46, 1)
  box(c, ink, x + 19, y + 45, 7, 5)
  box(c, '#d89b60', x + 20, y + 46, 5, 3)
}

function coralFan(c: Ink, x: number, y: number, size: number, color: string, tip: string) {
  const roll = dice(x * 7 + y)
  for (let i = -3; i <= 3; i++) {
    const h = size * (0.62 + roll(40) / 100)
    const lean = i * 0.24
    for (let j = 0; j < h; j++) {
      const px = x + j * lean + sin(j * 0.14 + i) * 2
      const py = y - j
      box(c, j > h * 0.72 ? tip : color, px, py, 2, 2)
      if (j % 9 === 0 && j > 6) box(c, tip, px + (i < 0 ? -3 : 3), py - 1, 3, 2)
    }
  }
}

function crystalSpire(c: Ink, x: number, y: number, h: number, w: number, dark: string, mid: string, lit: string) {
  for (let j = 0; j < h; j++) {
    const t = j / h
    const span = Math.max(1, round(w * (t < 0.75 ? 1 : 1 - (t - 0.75) * 4)))
    box(c, ink, x - span - 1, y - j, span * 2 + 3)
    box(c, dark, x - span, y - j, span * 2 + 1)
    box(c, mid, x - span, y - j, Math.max(1, round(span * 1.15)))
    box(c, lit, x - span, y - j, Math.max(1, round(span * 0.35)))
  }
}

function shipyard(back: Ink, front: Ink) {
  const roll = dice(241)
  wash(back, '#11162a', '#212945', '#3e2d3f', '#141728')
  masonry(back, '#1d2236', '#4a3d46', 240)
  for (let x = 58; x < width; x += 152) {
    arch(back, x, 118, 62, 126, '#142038', '#684e52')
    crane(back, x + 18, 28, 198, '#3d3948', '#8c695e')
    box(front, '#272438', x - 6, 152, 12, 18)
    light(front, x, 160, 26, '#ffba6e68')
    box(front, '#ffd08f', x - 2, 157, 4, 6)
    for (let i = 0; i < 12; i++) box(back, '#f0b67d2e', x - 48 + roll(96), 44 + roll(150), 2, 1 + roll(3))
  }
  for (let x = 18; x < width; x += 180) {
    pipe(front, x, 0, 232, 20, '#3e4252', '#8f6e62')
  }
}

function drydock(back: Ink, front: Ink) {
  const roll = dice(252)
  wash(back, '#0f162c', '#1e2c48', '#3c2e44', '#121526')
  caustics(back, 26, '#ffcf9818', 250)
  ridge(back, 178, '#1b2238', 253, 0.7)
  for (let x = 70; x < width; x += 170) {
    // Distant riveted ship hull prow silhouettes.
    for (let j = 0; j < 110; j++) {
      const span = Math.max(8, round(46 - j * 0.25))
      box(back, ink, x - span - 1, 78 + j, span * 2 + 2)
      box(back, j % 18 < 2 ? '#59474e' : '#25293e', x - span, 78 + j, span * 2)
      box(back, '#7c5d5a', x - span + 2, 78 + j, 4)
    }
    crane(front, x + 62, 16, 212, '#3a3c4e', '#8f7264')
    for (let i = 0; i < 14; i++) box(front, '#ffc98448', x - 34 + (i * 11) % 68, 96 + roll(90), 2, 1)
  }
  for (const [x, y] of [[126, 136], [336, 128], [552, 144]]) {
    light(front, x, y, 28, '#ffb66858')
    box(front, ink, x - 5, y - 6, 10, 14)
    box(front, '#e8ae72', x - 3, y - 4, 6, 9)
  }
}

function rivetArmory(back: Ink, front: Ink) {
  wash(back, '#181427', '#2f243b', '#4d303d', '#151526')
  masonry(back, '#251f33', '#614548', 260)
  for (let x = 84; x < width; x += 196) {
    arch(back, x, 118, 70, 128, '#1b1a2e', '#8a5d54')
    light(back, x, 140, 74, '#ff9a5258')
    mechanism(back, x, 138, 38, '#342c3d', '#7d5f59', '#cf8962', '#ffbc6b')
    pipe(front, x + 74, -4, 240, 22, '#443c4d', '#a87860')
    pipe(front, x - 62, 174, 122, 14, '#3d3647', '#946c5c', true)
  }
  for (let x = 40; x < width; x += 96) {
    box(front, '#2d2336', x - 6, 184, 12, 16)
    light(front, x, 190, 16, '#ffb26668')
    box(front, '#ffd48a', x - 2, 187, 4, 5)
  }
}

function wreckBasin(back: Ink, front: Ink) {
  wash(back, '#12152a', '#242a46', '#4a3140', '#121426')
  arch(back, 240, 128, 194, 138, '#1b2238', '#8c6258')
  ribs(back, 240, 130, 194, '#181d30', '#6d4e4d')
  mechanism(back, 240, 102, 54, '#2a283d', '#735a56', '#d99364', '#382a34')
  light(back, 240, 102, 92, '#ffab5e48')
  for (const dx of [-1, 1]) {
    crane(front, 240 + dx * 184, 12, 220, '#363244', '#8f695b')
    light(front, 240 + dx * 150, 118, 36, '#ffc87a68')
    box(front, '#ffd48c', 240 + dx * 150 - 3, 115, 6, 6)
  }
  caustics(back, 20, '#ffcb9420', 270)
}

function lanternReef(back: Ink, front: Ink) {
  const roll = dice(281)
  wash(back, '#102136', '#1e3d52', '#473056', '#101d32')
  caustics(back, 18, '#b5f5ec2e', 280)
  ridge(back, 182, '#1d324c', 283, 0.8)
  for (let x = 52; x < width; x += 144) {
    arch(back, x, 124, 58, 126, '#152e46', '#7d5f82')
    coralFan(back, x - 34, 226, 68, '#7b486c', '#e698b6')
    coralFan(front, x + 36, 228, 52, '#3a6e7a', '#8cf0de')
    light(front, x, 134, 34, '#ff9ec24c')
    oval(front, ink, x, 134, 6)
    oval(front, '#ffadc8', x, 134, 4)
    box(front, '#fff4f8', x - 1, 132, 2, 2)
    for (let i = 0; i < 10; i++) box(back, '#ffc7df38', x - 40 + roll(80), 60 + roll(120), 2, 2)
  }
}

function coralArch(back: Ink, front: Ink) {
  wash(back, '#161b34', '#2d2f52', '#5c345a', '#13192e')
  caustics(back, 24, '#f5c2df28', 290)
  for (let x = 76; x < width; x += 164) {
    ribs(back, x, 118, 72, '#342446', '#9e6288')
    coralFan(back, x - 18, 224, 78, '#8a4d72', '#f2a2bc')
    coralFan(front, x + 28, 226, 62, '#2d6876', '#7ff5df')
    light(front, x, 110, 44, '#ffbfd642')
  }
  for (let x = 36; x < width; x += 116) kelp(front, x, 232, 46 + (x % 24), '#224a58')
}

function choirBasin(back: Ink, front: Ink) {
  const roll = dice(301)
  wash(back, '#181430', '#332752', '#5c345c', '#131a32')
  caustics(back, 20, '#e8beff22', 300)
  for (let x = 74; x < width; x += 168) {
    arch(back, x, 116, 64, 128, '#1a2748', '#8d6492')
    for (let i = -2; i <= 2; i++) {
      const px = x + i * 16
      const top = 74 + Math.abs(i) * 14 + roll(8)
      pipe(back, px - 5, top, 152, 10, i % 2 ? '#59426c' : '#3d6376', i % 2 ? '#c492b8' : '#8ce8de')
    }
    light(front, x, 116, 52, '#d8a6ff48')
    coralFan(front, x - 48, 228, 56, '#7a4468', '#f2a4be')
  }
}

function mirrorGate(back: Ink, front: Ink) {
  wash(back, '#0e1d33', '#1d3c52', '#1f445c', '#0b192d')
  caustics(back, 20, '#a8f8ef2e', 310)
  for (let x = 68; x < width; x += 156) {
    arch(back, x, 122, 58, 128, '#143148', '#689ea6')
    arch(back, x, 124, 46, 128, '#193b52', '#4c7685')
    light(back, x, 122, 62, '#8ef5ea44')
    for (let y = 148; y < 224; y += 8) box(back, '#92f8ee22', x - 34, y, 68, 1)
    pipe(front, x + 64, -4, 240, 14, '#365466', '#8ac4c8')
  }
  box(back, '#8cf8ee26', 0, 200, width, 2)
}

function glacialRelay(back: Ink, front: Ink) {
  wash(back, '#0d1933', '#1b365e', '#264d75', '#0e1b33')
  caustics(back, 16, '#bceeff36', 320)
  ridge(back, 180, '#1c3a62', 321, 0.9)
  for (let x = 58; x < width; x += 156) {
    crystalSpire(back, x - 18, 228, 118, 22, '#244872', '#4a85b0', '#b8efff')
    crystalSpire(front, x + 34, 228, 76, 14, '#1e3c62', '#3d749e', '#9fe8ff')
    light(front, x, 118, 48, '#90e2ff4c')
    pipe(back, x + 68, -4, 236, 14, '#344c6c', '#98bedc')
  }
}

function frostGallery(back: Ink, front: Ink) {
  wash(back, '#0c1830', '#183359', '#24466c', '#0b1830')
  for (let x = 68; x < width; x += 162) {
    arch(back, x, 118, 60, 128, '#132b4d', '#7daed4')
    ribs(back, x, 118, 68, '#19355c', '#6a9ec4')
    // Hanging icicles beneath the arch crown.
    for (let i = -3; i <= 3; i++) {
      const h = 16 + ((Math.abs(i * 17) + x) % 24)
      for (let j = 0; j < h; j++) {
        const w = Math.max(1, round((1 - j / h) * 4))
        box(front, '#9ae6ff', x + i * 16 - w / 2, 46 + j, w, 1)
      }
    }
    light(front, x, 126, 42, '#88ddff46')
  }
  caustics(back, 22, '#ccf6ff2c', 330)
}

function cryoCistern(back: Ink, front: Ink) {
  wash(back, '#0d1a31', '#1a3656', '#214266', '#0c182c')
  masonry(back, '#172b48', '#4b7396', 340)
  for (let x = 84; x < width; x += 188) {
    arch(back, x, 122, 66, 126, '#142a48', '#6899bd')
    mechanism(back, x, 128, 36, '#233b5c', '#6089ad', '#9ce6ff', '#1c4066')
    pipe(front, x + 76, -6, 240, 20, '#324c6b', '#8cb9d9')
    crystalSpire(front, x - 52, 228, 52, 11, '#244b73', '#4e8bb5', '#bff2ff')
    light(front, x, 128, 56, '#90e8ff40')
  }
}

function cryoVault(back: Ink, front: Ink) {
  wash(back, '#0a162e', '#173259', '#25527a', '#0a162b')
  caustics(back, 14, '#c8f6ff3a', 350)
  arch(back, 240, 122, 196, 140, '#122949', '#7db6db')
  ribs(back, 240, 124, 196, '#112542', '#6da7cc')
  crystalSpire(back, 240, 226, 168, 42, '#1f456f', '#4b8eb8', '#c8f4ff')
  light(back, 240, 100, 116, '#8ce8ff5c')
  for (const dx of [-1, 1]) {
    crystalSpire(front, 240 + dx * 165, 228, 120, 26, '#1c3c64', '#407ca6', '#9fe6ff')
    light(front, 240 + dx * 145, 96, 36, '#aaf0ff64')
    box(front, '#d4f8ff', 240 + dx * 145 - 2, 92, 5, 8)
  }
}

function abyssalDescent(back: Ink, front: Ink) {
  wash(back, '#080b1f', '#121c3c', '#1a2a50', '#070a1a')
  for (let x = 58; x < width; x += 148) {
    line(back, '#3b4a6e', x, 0, x, 240, 4)
    line(back, '#7c94b8', x + 1, 0, x + 1, 240, 1)
    for (let y = 16; y < 228; y += 18) {
      box(back, ink, x - 3, y, 10, 5)
      box(back, '#6d7b99', x - 2, y + 1, 8, 3)
    }
    light(front, x + 2, 96 + (x % 42), 34, '#7cf2e23c')
    box(front, '#ffd68a', x - 1, 94 + (x % 42), 4, 4)
  }
  caustics(back, 12, '#7ce8de22', 360)
}

function silentTrench(back: Ink, front: Ink) {
  const roll = dice(371)
  wash(back, '#080b1e', '#111d3a', '#1d2d4e', '#070a19')
  masonry(back, '#151c36', '#465270', 370)
  for (let x = 66; x < width; x += 164) {
    arch(back, x, 122, 60, 126, '#0e172e', '#596a88')
    light(front, x, 148, 36, '#ffd27a44')
    box(front, '#ffd88a', x - 2, 144, 4, 6)
    for (let i = 0; i < 12; i++) box(back, '#8cf5e636', x - 44 + roll(88), 52 + roll(140), 2, 2)
  }
  ridge(back, 194, '#101830', 372, 0.7)
}

function lighthouseRoot(back: Ink, front: Ink) {
  wash(back, '#10142a', '#1f2848', '#33304f', '#0f1428')
  arch(back, 240, 124, 136, 132, '#18243f', '#8c7462')
  ribs(back, 240, 124, 136, '#1a2238', '#786259')
  light(back, 240, 120, 118, '#ffd28458')
  // Giant brass lighthouse base column rising through the sanctuary.
  pipe(front, 214, 0, 224, 52, '#5e4b4c', '#cf9c74')
  for (const dx of [-1, 1]) {
    box(front, '#272940', 240 + dx * 124 - 6, 152, 12, 20)
    light(front, 240 + dx * 124, 160, 34, '#ffcb7a70')
    box(front, '#ffdfa0', 240 + dx * 124 - 3, 157, 6, 6)
    pipe(back, 240 + dx * 210 - 10, 0, 232, 20, '#364154', '#7e91a6')
  }
}

function abyssalCore(back: Ink, front: Ink) {
  wash(back, '#070a1c', '#111b3b', '#182c4f', '#060918')
  arch(back, 240, 122, 202, 144, '#0f1b38', '#7c6b66')
  ribs(back, 240, 124, 202, '#0d1832', '#64595c')
  const x = 240
  const y = 96
  light(back, x, y, 136, '#ffd27a52')
  light(back, x, y, 88, '#5ef8e64c')
  for (const [r, col] of [[78, '#3f3d52'], [60, '#96765d'], [44, '#2b4d66'], [28, '#59f2df']] as const) {
    oval(front, ink, x, y, r + 2)
    oval(front, col, x, y, r)
    oval(front, '#101d38', x, y, r - 4)
  }
  oval(front, '#ffda88', x, y, 15)
  oval(front, '#e6fffb', x, y, 8)
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    line(front, '#826b5e', x + cos(a) * 24, y + sin(a) * 24, x + cos(a) * 80, y + sin(a) * 80, 2)
  }
  for (const dx of [-1, 1]) {
    pipe(front, x + dx * 188 - 8, 0, 152, 16, '#28364d', '#768ca6')
    light(front, x + dx * 188, 132, 34, '#ffd78478')
    box(front, '#ffdf9a', x + dx * 188 - 3, 129, 7, 5)
  }
  caustics(back, 16, '#90f8ec28', 390)
}

export const chapterRooms: Array<(back: Ink, front: Ink) => void> = [
  shipyard,
  drydock,
  rivetArmory,
  wreckBasin,
  lanternReef,
  coralArch,
  choirBasin,
  mirrorGate,
  glacialRelay,
  frostGallery,
  cryoCistern,
  cryoVault,
  abyssalDescent,
  silentTrench,
  lighthouseRoot,
  abyssalCore,
]

export function chapterParticleColor(stage: number) {
  if (stage <= 27) return '#ffc98d'
  if (stage <= 30) return '#ffb2cf'
  if (stage === 31) return '#92f8ee'
  if (stage <= 35) return '#b5eeff'
  return stage === 39 ? '#ffdf8c' : '#8ef5ea'
}

export function drawPad(c: Ink, x: number, y: number, w: number, t: number, reduced: boolean) {
  c.save()
  c.translate(round(x), round(y))
  const half = round(w / 2)
  const lift = reduced ? 0 : round((sin(t * 6 + x * 0.05) + 1) * 1.2)
  light(c, 0, -6, half + 8, '#5dffc748')
  // Riveted floor base plate.
  box(c, ink, -half - 1, -3, w + 2, 5)
  box(c, '#3d475d', -half, -2, w, 3)
  // Twin spring coils.
  for (const dx of [-half + 5, half - 7]) {
    box(c, ink, dx - 1, -8 - lift, 4, 6 + lift)
    box(c, '#8b9ab0', dx, -7 - lift, 2, 5 + lift)
  }
  // Glowing bounce cap.
  box(c, ink, -half, -11 - lift, w, 5)
  box(c, '#387f80', -half + 1, -10 - lift, w - 2, 3)
  box(c, '#62f8df', -half + 2, -10 - lift, w - 4, 2)
  box(c, '#e6fffb', -4, -10 - lift, 8, 1)
  c.restore()
}

export function drawBarrier(c: Ink, x: number, y: number, w: number, h: number, t: number, reduced: boolean) {
  c.save()
  const pulse = reduced ? 0.85 : 0.65 + 0.35 * sin(t * 5 + x * 0.08)
  box(c, ink, x - 1, y - 1, w + 2, h + 2)
  box(c, '#383d54', x, y, w, h)
  box(c, '#585f78', x + 1, y + 1, 2, h - 2)
  box(c, '#202438', x + w - 3, y + 1, 2, h - 2)
  // Horizontal seam bars & hazard rivets.
  for (let row = y + 8; row < y + h - 4; row += 12) {
    box(c, ink, x + 1, row, w - 2, 2)
    box(c, '#7c8299', x + 2, row, w - 4, 1)
  }
  // Bright amber fault cracks showing this wall can be smashed open.
  c.globalAlpha = pulse
  for (let j = 0; j < h - 8; j += 6) {
    const cx = x + round(w / 2) + ((j % 12 === 0 ? -2 : 2))
    box(c, '#ffad5e', cx - 1, y + 4 + j, 3, 4)
    box(c, '#fff4b8', cx, y + 5 + j, 1, 2)
  }
  c.restore()
}

export function drawMover(c: Ink, x: number, y: number, w: number, t: number, reduced: boolean) {
  c.save()
  const ix = round(x)
  const iy = round(y)
  const thr = reduced ? 3 : 2 + round((sin(t * 16 + ix) + 1) * 1.5)
  // Twin underside stabilizer thrusters.
  for (const dx of [7, w - 11]) {
    box(c, '#47ffe2', ix + dx, iy + 12, 4, thr)
    box(c, '#e6fffb', ix + dx + 1, iy + 12, 2, Math.max(1, thr - 1))
  }
  box(c, ink, ix, iy - 1, w, 14)
  box(c, '#2d3752', ix + 1, iy + 3, w - 2, 9)
  box(c, '#566480', ix + 2, iy + 4, w - 4, 4)
  // Bright top collision edge matching tiles.ts.
  box(c, '#8ef8e8', ix + 1, iy, w - 2, 1)
  box(c, '#49aba6', ix + 1, iy + 1, w - 2, 1)
  box(c, '#295f75', ix + 2, iy + 2, w - 4, 1)
  for (let px = ix + 4; px < ix + w - 4; px += 14) {
    box(c, '#e8fffb', px, iy, Math.min(4, ix + w - 2 - px), 1)
  }
  c.restore()
}

export function drawTape(c: Ink, x: number, y: number, t: number, reduced: boolean) {
  c.save()
  const bob = reduced ? 0 : round(sin(t * 4.5 + x * 0.07) * 2)
  c.translate(round(x), round(y + bob))
  light(c, 0, 0, 16, '#ffdf6156')
  // Pixel archival cassette tape housing with dual glowing reels.
  box(c, ink, -8, -6, 16, 12)
  box(c, '#2b3452', -7, -5, 14, 10)
  box(c, '#ffcb6b', -6, -4, 12, 3)
  box(c, '#fff6c2', -5, -4, 6, 1)
  for (const dx of [-3, 3]) {
    oval(c, ink, dx, 1, 2)
    oval(c, '#49ffe1', dx, 1, 1)
    if (!reduced && sin(t * 10 + dx) > 0) box(c, '#ffffff', dx, 1, 1, 1)
  }
  box(c, '#161b30', -2, 3, 4, 1)
  c.restore()
}

export const chapterArtReady = sqrt(PI) > 0
