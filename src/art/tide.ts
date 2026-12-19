// Black Tide. Paint the scenery once, then pan its planes independently.
type Ink = CanvasRenderingContext2D
const { sin, cos, round, sqrt, PI } = Math
const night = '#0b102b'

function plane(width: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = 270
  return canvas.getContext('2d')!
}

function dice(seed: number) {
  return (n: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((seed * n) / 4294967296)
  }
}

function box(c: Ink, color: string, x: number, y: number, w = 1, h = 1) {
  c.fillStyle = color
  c.fillRect(round(x), round(y), round(w), round(h))
}

function wash(c: Ink, y: number, end: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, y, 0, end)
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
  c.fillStyle = g
  c.fillRect(0, y, c.canvas.width, end - y)
}

function light(c: Ink, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + '00')
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}

function oval(c: Ink, color: string, x: number, y: number, r: number, h = r) {
  for (let i = -h; i <= h; i++) {
    const dx = round(sqrt(1 - (i / h) ** 2) * r)
    box(c, color, x - dx, y + i, dx * 2 + 1)
  }
}

function cable(c: Ink, x: number, y: number, end: number, top: number, sag: number, size = 1) {
  for (let j = x; j <= end; j++) {
    const u = (j - x) / (end - x)
    box(c, night, j, y + (top - y) * u + 4 * sag * u * (1 - u), 1, size + 1)
  }
}

function sky(c: Ink) {
  const roll = dice(708)
  wash(c, 0, 270, '#070b2b', '#184063', '#237a85', '#111d49', night)
  const x = 294,
    y = 65
  light(c, x, y, 120, '#4df5df8c')
  light(c, x, y, 55, '#a2fffb8c')
  for (let i = 0; i < 220; i++) box(c, '#c5fbff95', roll(640), roll(120))
  oval(c, '#b5fff8', x, y, 36)
  oval(c, '#7ddee2', x, y, 35)
  for (let i = 0; i < 95; i++) {
    const a = roll(360),
      d = roll(30)
    const col = ['#9cece5', '#58bcca', '#6acdda'][roll(3)]
    for (let j = 0; j < 10; j++)
      oval(c, col, x + cos(a) * d + roll(8) - 4, y + sin(a) * d + roll(6) - 3, 1 + roll(3))
  }
  // Ragged cloud banks with luminous undersides.
  for (let i = 0; i < 47; i++) {
    const cx = roll(670) - 15,
      cy = roll(134)
    if (Math.abs(cx - x) < 85 && cy < 90 && cy > 31) continue
    const dark = cy < 68 ? '#111c43' : '#21456a'
    for (let j = 0; j < 18; j++) {
      const dx = roll(112) - 56,
        h = 1 + roll(10) * (1 - Math.abs(dx) / 56)
      const v = cy + round(dx * 0.11) - roll(4)
      oval(c, '#61c9d656', cx + dx, v + 2, 14, round(h))
      oval(c, dark, cx + dx, v, 16, round(h))
      box(c, '#07133247', cx + dx - 16, v, roll(36), 2)
    }
  }
  for (let i = 0; i < 500; i++) box(c, '#7adaec2a', roll(640), 94 + roll(54), 4 + roll(30))
  // Offshore signal masts and the sea wall.
  let last = -5,
    height = 97
  for (const x of [64, 154, 216, 378, 453, 596, 650]) {
    const y = x === 378 ? 50 : 74 + roll(48)
    cable(c, last, height, x, y, 17)
    cable(c, last, height, x, y, 25)
    last = x
    height = y
    for (let i = 0; i < 24; i++) {
      const dx = roll(90) - 45,
        top = y + 53 + Math.abs(dx) + roll(20)
      box(c, '#102347', x + dx, top, 9, 86)
      for (let j = 0; j < 3; j++) box(c, '#53c2d8', x + dx + 2, top + 5 + j * 4, 2)
    }
    box(c, night, x - 1, y - 10, 3, 98)
    for (let j = 0; j < 106; j++) {
      const w = round(2 + j * 0.13)
      box(c, night, x - w, y + j, w * 2)
      box(c, '#263c60', x - w + 1, y + j, w * 0.6)
      if (j % 16 < 3) box(c, night, x - w - 2, y + j, w * 2 + 4)
    }
    box(c, night, x - 11, y + 12, 23, 14)
    box(c, night, x - 14, y + 26, 29, 4)
    light(c, x, y + 20, 26, '#ff976a99')
    for (let j = -8; j <= 8; j += 4) box(c, '#ffc577', x + j, y + 16, 2, 7)
    light(c, x, y - 10, 7, '#ff5299')
    box(c, '#ff7f94', x, y - 10, 2, 2)
  }
  wash(c, 120, 175, '#348db800', '#337496')
  wash(c, 158, 270, '#12486b00', '#10436a', night)
  for (let i = 0; i < 600; i++) {
    const x = roll(640)
    box(c, x % 83 < 31 ? '#60d6da40' : '#0f235e7b', x, 158 + roll(38), roll(13))
  }
}

// Scan the wave from crest to trough. Streaks follow the curved face of
// the barrel, then the foam rolls forward and spills back over the hollow.
function breaker(c: Ink, x: number, y: number, scale: number) {
  const roll = dice(((x + 960) % c.canvas.width) + y)
  const X = (a: number) => x + a * scale
  const Y = (a: number) => y + a * scale
  const left = (v: number) => 31 - sqrt(v) * 7 - v * v * 0.015
  const right = (v: number) => (v < 13 ? 31 + sqrt(v) * 7 : 58 - sqrt(1 - ((v - 48) / 35) ** 2) * 40)
  for (let i = 0; i < 83 * scale; i++) {
    const v = i / scale
    const a = left(v),
      b = right(v)
    box(c, '#13355b', X(a), y + i, (b - a) * scale + 2)
    const bands = ['#247498', '#1c6386', '#1b527b', '#203f69']
    for (let j = 0; j < 4; j++) {
      const w = (b - a) * (0.95 - j * 0.17) * (0.4 + v / 120)
      box(c, bands[j], X(a + (b - a - w) * 0.82), y + i, w * scale + roll(3))
    }
  }
  for (let i = 0; i < 95; i++) {
    const start = roll(70),
      stop = start + roll(18),
      pos = roll(100) / 100
    const color = ['#3e93ac75', '#0c244b79', '#71d4d950'][roll(3)]
    for (let j = start; j < Math.min(82, stop); j++) {
      const v = left(j) * pos + right(j) * (1 - pos)
      box(c, color, X(v), Y(j), 1 + roll(3), 2)
    }
  }
  function foam(a: number, b: number) {
    const px = X(a),
      py = Y(b)
    oval(c, '#4ba4b7', px, py + 3, 3 + roll(4), 2 + roll(4))
    oval(c, '#79cbd2', px, py, 2 + roll(4), 1 + roll(4))
    box(c, '#b8effa', px - 1, py - 3, 2 + roll(3), 2)
    for (let i = 0; i < 4; i++) box(c, '#8edfef', px + roll(24) - 7, py - roll(20), 1 + roll(2))
  }
  for (let j = 73; j >= 0; j--) foam(left(j) + roll(9), j + sin(j / 4) * 3)
  for (let i = 0; i < 50; i++) {
    const v = (i * PI) / 90
    foam(31 + 38 * sin(v) + roll(6), 24 - 24 * cos(v) + roll(7) - 3)
  }
  for (let i = 0; i < 40; i++) {
    const a = i / 4
    foam(48 + a * 2 + roll(8), 10 + (a * a) / 4 + roll(4))
  }
}

function storm(back: Ink, mid: Ink, near: Ink) {
  sky(back)
  for (let x = 32; x < 960; x += 160) breaker(mid, x, 138, 0.62)
  wash(mid, 155, 221, '#11335c00', '#13355b')
  for (let x = 64; x < 1280; x += 320) breaker(near, x, 112 + (x % 3) * 10, 1.22)
  wash(near, 166, 270, '#142b5200', '#11264a', night)
  const roll = dice(220)
  for (let j = 0; j < 1700; j++) {
    const x = roll(960),
      y = roll(72) + 183
    box(near, x % 95 < 30 ? '#4889af52' : '#07183e61', x, y + sin(x / 13) * 5, 1 + roll(12))
  }
}

function chain(c: Ink, x: number, y: number, end: number) {
  for (; y < end; y += 12) {
    box(c, night, x - 4, y, 9, 9)
    box(c, '#454062', x - 3, y + 1, 6, 7)
    box(c, '#181737', x - 2, y + 2, 5, 5)
    box(c, night, x - 2, y + 6, 4, 9)
    box(c, '#665072', x - 1, y + 7, 1, 7)
  }
}

function bell(c: Ink, x: number, y: number, h: number) {
  const roll = dice(x)
  chain(c, x, (y % 12) - 12, y)
  oval(c, '#493243', x, y, 9)
  oval(c, night, x, y, 5)
  for (let j = 0; j < h; j++) {
    const u = j / h
    const w = round(h * (0.12 + 0.29 * sqrt(Math.min(1, u * 4)) + 0.23 * u ** 7))
    const edge = u > 0.93 || Math.abs(u - 0.75) < 0.035 || Math.abs(u - 0.23) < 0.03
    const a = w + (edge ? 3 : 0)
    box(c, night, x - a, y + j, a * 2)
    box(c, '#372c46', x - a + 1, y + j, a * 1.9)
    box(c, edge ? '#784055' : '#684354', x - a + 2, y + j, a * 1.18)
    box(c, '#a5634e', x - a * 0.89, y + j, a * 0.49)
    box(c, '#dc8d57', x - a * 0.78, y + j, a * 0.14)
    for (const i of [-0.42, 0.09, 0.62]) box(c, '#312640', x + a * i, y + j, 2)
    if (edge) box(c, '#ffc16a7d', x - a, y + j, a * 1.85)
    for (let k = 0; k < 5; k++) box(c, '#20294473', x - w + roll(2 * w), y + j, 2, roll(5))
  }
  for (let i = -3; i <= 3; i++) {
    const a = x + round((i * h) / 10)
    box(c, night, a - 2, y + h * 0.8, 5, h / 10)
    box(c, '#ffab53', a - 1, y + h * 0.81, 2, h / 14)
  }
  oval(c, night, x, y + h, round(h * 0.65), 5)
  oval(c, '#ff9349', x, y + h, round(h * 0.58), 2)
  light(c, x, y + h, h * 0.8, '#ff994aac')
  box(c, night, x - 3, y + h - 1, 6, 11)
  oval(c, '#4b2f47', x, y + h + 10, 6)
}

// Encrusted ruins of the belfry, behind the bronze bells.
function reef(back: Ink, mid: Ink, near: Ink) {
  const roll = dice(815)
  wash(back, 0, 270, '#359c9c', '#126179', '#143957', '#131637', night)
  for (let i = 0; i < 2; i++) {
    const col = i ? '#0e2041' : '#1a4763'
    for (let x = -40 + i * 65; x < 700; x += 112) {
      const top = roll(75) + 42 * i
      for (let j = -56; j <= 56; j++) {
        const bottom = 40 - sqrt(1 - (j / 56) ** 2) * 40
        if (top + bottom > 53 || i === 0) {
          box(back, col, x + j, top + bottom, 1, 14 + roll(8))
          if (!roll(3)) box(back, col, x + j, top + bottom, 1, 38 + roll(22))
        }
      }
      box(back, col, x + 44, top + 29, 24, 210)
      box(back, col, x + 39, top + 29, 34, 14)
      box(back, col, x + 48, top + 12, 15, 38)
      for (let j = 0; j < 4; j++) box(back, '#63b5a91a', x + 45 + j * 4, top + 45, 2, 164)
    }
  }
  for (let j = 0; j < 56; j++) {
    const x = roll(720),
      w = 2 + roll(14)
    for (let y = 0; y < 224; y++) box(back, '#85ffdc0c', x - 0.47 * y, y, w * (1 + y * 0.006))
  }
  for (let i = 0; i < 650; i++) box(back, '#90f4cf40', roll(640), roll(31) ** 2 / 31, roll(20))
  wash(back, 42, 238, '#0e193600', '#12557471', '#111033')
  for (let i = 0; i < 80; i++) {
    const x = roll(800),
      y = 211 - roll(48)
    box(mid, '#111431', x, y, 32, 140)
    box(mid, '#203452', x, y, 5, 140)
    for (let j = 0; j < 5; j++) {
      box(mid, '#142441', x, y + 14 * j, 32, 10)
      box(mid, '#0a142c', x + roll(19), y + 14 * j + 2, 12, 7)
    }
    for (let j = 0; j < 7; j++) {
      const a = x + roll(33)
      const h = roll(24)
      for (let k = 0; k < h; k++) box(mid, '#142441', a + sin(k / 4) * 3, y - k, 3, 2)
      if (roll(3) === 0) {
        light(mid, a, y - h, 9, '#ff814094')
        box(mid, '#f89d62', a + sin(h / 4) * 3, y - h, 2, 2)
      }
    }
  }
  for (const [x, y, h] of [
    [73, 54, 80],
    [309, 32, 51],
    [415, 63, 70],
    [653, 48, 98],
  ])
    bell(mid, x, y, h)
  for (const x of [0, 190, 487, 822, 935]) {
    const y = roll(75) + 76
    for (let i = 0; i < 10; i++) {
      const dx = x - 20 + roll(23)
      box(near, night, dx, y + i * 14, 31, 15)
      box(near, '#182043', dx, y + i * 14, 12, 13)
      box(near, '#244057', dx, y + i * 14, 31, 2)
      for (let j = 0; j < 3; j++) box(near, '#143752', dx + roll(10), y + i * 14 + 2, 2, 21)
    }
    // Branching fans of glowing coral.
    for (let j = 0; j < 27; j++) {
      const dx = roll(128) - 64,
        dy = roll(59) + 4,
        b = y + 40 + roll(50)
      for (let i = 0; i < dy; i++) {
        const u = i / dy
        box(near, '#743345', x + u * dx + sin(i / 5) * 2, b - i, 4 - 2 * u, 2)
      }
      light(near, x + dx, b - dy, 14, '#ff7c446f')
      oval(near, '#fea163', x + dx, b - dy, 1 + roll(2), 2)
    }
  }
}

function chamber(c: Ink) {
  const roll = dice(719)
  wash(c, 0, 270, '#090b23', '#321f57', '#493465', '#181134')
  light(c, 240, 84, 157, '#a05dea99')
  // The dial and its radial vanes form a halo behind the sentry.
  for (const [radius, col] of [
    [126, night],
    [123, '#533977'],
    [117, '#151334'],
    [102, '#854aaf'],
    [100, night],
    [95, '#c979eb'],
    [94, '#512f75'],
    [84, night],
    [80, '#664287'],
    [79, '#271b4e'],
    [64, '#40236b'],
    [63, '#27184b'],
  ] as const)
    oval(c, col, 240, 108, radius)
  for (let i = 0; i < 72; i++) {
    const angle = (i * PI) / 36
    const dot = (r: number, color: string, w: number) => {
      box(c, color, 240 + r * cos(angle) - w / 2, 108 + r * sin(angle) - w / 2, w, w)
    }
    if (i % 6 === 0) {
      for (let r = 65; r <= 124; r++) dot(r, '#171339', 5)
      for (let r = 87; r <= 100; r++) dot(r, '#a776ce', 2)
      dot(110, night, 13)
      dot(110, '#654883', 10)
      dot(110, '#df9eff', 4)
      light(c, 240 + 110 * cos(angle), 108 + 110 * sin(angle), 21, '#e386ff75')
    } else {
      for (let r = 104; r < (i % 3 === 0 ? 115 : 110); r++) dot(r, '#71418a', 2)
      dot(89, '#c480df', 3)
    }
  }
  for (let i = 0; i < 22; i++) {
    const x = 240 + cos((i * PI) / 11) * 52
    const y = 108 + sin((i * PI) / 11) * 52
    box(c, '#654684', x - 1, y - 1, 2, 2)
  }
  light(c, 240, 108, 72, '#9863cc75')
  // Twin organ pipes, perforated louvers and suspension cables.
  for (let side = 0; side < 2; side++) {
    c.save()
    if (side) {
      c.translate(480, 0)
      c.scale(-1, 1)
    }
    for (let i = 0; i < 8; i++) {
      const x = 2 + i * 16,
        y = 39 + i * 8
      box(c, night, x, y - 6, 16, 186)
      box(c, '#393057', x + 2, y - 6, 12, 186)
      box(c, '#665486', x + 10, y + 1, 3, 174)
      box(c, '#2b2250', x + 3, y - 2, 5, 180)
      box(c, night, x + 2, y + 3, 12, 24)
      for (let j = 0; j < 7; j++) box(c, '#9959bc', x + 4, y + 6 + j * 3, 8)
      for (let b = y + 30; b < 226; b += 39) {
        box(c, night, x - 1, b, 17, 7)
        box(c, '#484064', x, b + 1, 15, 3)
        box(c, '#9781c2', x + 10, b + 1, 3, 2)
      }
      light(c, x + 9, y + 15, 18, '#d26bfd56')
    }
    for (let i = 0; i < 4; i++) {
      cable(c, -5, 11 + i * 6, 191, -12, 48 + i * 7, 4)
      cable(c, -5, 11 + i * 6, 118, -6, 73 + i * 11, 2)
    }
    for (const x of [19, 55]) chain(c, x, -8, 228)
    for (let i = 0; i < 2; i++) {
      const x = 25 + i * 57
      for (let j = 0; j < 91; j++) {
        box(
          c,
          j % 12 < 3 ? '#ba7ee057' : '#51cfff35',
          x + roll(20),
          56 + i * 17 + roll(100),
          1 + roll(3),
          8 + roll(45),
        )
      }
      light(c, x + 10, 63 + i * 17, 43, '#8892ef73')
    }
    c.restore()
  }
  wash(c, 122, 196, '#0b102b00', '#1e234a')
  wash(c, 189, 270, '#445285', '#171d48', night)
  for (let i = 0; i < 890; i++) {
    const x = roll(480)
    box(c, x % 60 < 25 ? '#cd76fb5b' : '#18204b9a', x, 189 + roll(48), 2 + roll(15))
  }
}

function paint(stage: number) {
  const back = plane(stage === 11 ? 480 : 640)
  const mid = plane(stage === 11 ? 1 : 800),
    near = plane(stage === 11 ? 1 : 960)
  if (stage === 9) storm(back, mid, near)
  else if (stage === 10) reef(back, mid, near)
  else chamber(back)
  const fog = plane(480)
  wash(fog, 0, 270, '#07061f36', '#0b09202c', '#09072a6b', '#080623b5')
  return { stage, back: back.canvas, mid: mid.canvas, near: near.canvas, fog: fog.canvas }
}

let art: ReturnType<typeof paint> | undefined
function drift(c: Ink, layer: HTMLCanvasElement, shift: number, y: number) {
  const x = Math.max(0, round(shift)) % layer.width
  const width = Math.min(480, layer.width - x)
  c.drawImage(layer, x, 0, width, 270, 0, y, width, 270)
  if (width < 480) c.drawImage(layer, 0, 0, 480 - width, 270, width, y, 480 - width, 270)
}

export function drawTide(c: Ink, stage: number, cam: number, t: number, reduced: boolean): void {
  if (art?.stage !== stage) art = paint(stage)
  if (reduced) {
    t = 0
    cam = 0
  }
  drift(c, art.back, stage === 11 ? 0 : Math.min(160, cam * 0.055), 0)
  if (stage === 9) {
    drift(c, art.mid, cam * 0.13 + t * 7, round(3 * sin(t * 2)))
    drift(c, art.near, cam * 0.26 + t * 13, round(5 * sin(t * 2.5)))
    c.fillStyle = '#8acbe254'
    for (let i = 0; i < 96; i++) {
      const y = (i * 77 + t * (140 + (i % 7) * 13)) % 270
      const x = (i * 199 + 4800 - cam * 0.47 - y * 0.5) % 480
      for (let j = 0; j < 3; j++) c.fillRect(round(x) - j, round(y) + 2 * j, 1, 2)
    }
  } else {
    if (stage === 10) {
      // A few small shoals move together behind the hanging bells.
      c.fillStyle = '#0e2341b0'
      for (let i = 0; i < 21; i++) {
        const x =
          round((1400 - ((t * 12) % 700) - cam * 0.08 + Math.floor(i / 7) * 237 + ((i * 31) % 61)) % 700) - 70
        const y = round(55 + Math.floor(i / 7) * 38 + ((i * 23) % 17) + sin(t * 1.8 + i) * 2)
        c.fillRect(x, y, 7, 2)
        c.fillRect(x + 2, y - 1, 3, 4)
        c.fillRect(x + 7, y - 1, 2, 4)
      }
      drift(c, art.mid, Math.min(320, cam * 0.113), 0)
      drift(c, art.near, Math.min(480, cam * 0.17), 0)
    } else {
      c.fillStyle = '#99c6fe61'
      for (let i = 0; i < 64; i++) {
        const x = 25 + (i % 2) * 57 + ((i * 7) % 19)
        const y = 81 + round((i * 47 + t * 113) % 102)
        c.fillRect(i % 4 < 2 ? x : 479 - x, y, 1, 7)
      }
      c.fillStyle = '#aebfff66'
      for (let i = 0; i < 50; i++)
        c.fillRect(round(((i * 107) % 480) + 4 * sin(t * 2 + i)), 189 + ((i * 13) % 32), 2 + (i % 9), 1)
    }
    for (let i = 0; i < 70; i++) {
      const x = (i * 179 + 4800 - cam * 0.31 + sin(t + i) * 5) % 480
      const y = 270 - ((i * 73 + t * (6 + (i % 11))) % 270)
      box(c, i % 6 ? '#a4effca8' : '#ffc278c4', x, y, i % 7 ? 1 : 2, 2)
    }
  }
  c.drawImage(art.fog, 0, 0)
}
