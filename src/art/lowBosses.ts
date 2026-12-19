import type { Pixels } from './actors'

const { sin, cos, round, sqrt, PI } = Math

function urchin(p: Pixels, t: number, q: number) {
  const glow = q > 0.6 ? 'w' : q > 0 ? 'e' : 'm'
  const bob = round(sin(t * 6))
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4 + t * 0.25
    const rx = round(cos(a) * (12 + q * 3))
    const ry = round(sin(a) * (12 + q * 3))
    p.line(0, bob, rx, ry + bob, 'k', 2)
    p.line(0, bob, rx, ry + bob, i % 2 ? 'z' : 'u')
    p.disc(rx, ry + bob, 1, q > 0.4 ? 'w' : 'p')
  }
  p.disc(0, bob, 8, 'k')
  p.disc(0, bob, 7, 'v')
  p.disc(0, bob - 1, 6, 'z')
  p.disc(0, bob, 4, 'k')
  p.disc(0, bob, 3, glow)
  p.box(-1, bob - 1, 2, 1, 'w')
}

function barnacle(p: Pixels, t: number, q: number) {
  const lit = q > 0.6 ? 'w' : q > 0 ? 'e' : 'c'
  p.box(-11, 4, 22, 6, 'k')
  p.box(-10, 5, 20, 4, 'g')
  p.box(-9, 5, 18, 2, 'y')
  for (let y = -8; y <= 4; y++) {
    const r = 6 + round((y + 8) * 0.35)
    p.box(-r - 1, y, r * 2 + 3, 1, 'k')
    p.box(-r, y, r * 2 + 1, 1, y < -3 ? 'i' : 'd')
    p.box(-r + 1, y, 3, 1, 'l')
    p.box(r - 3, y, 2, 1, 'n')
  }
  const open = round(q * 3)
  p.box(3, -5 - open, 9, 6 + open * 2, 'k')
  p.box(4, -4 - open, 7, 4 + open * 2, 'h')
  p.disc(10, -2, 2 + round(q * 2), q > 0.2 ? lit : 't')
  if (sin(t * 7) > 0.4 || q > 0.2) p.box(10, -3, 2, 2, 'w')
}

function jelly(p: Pixels, t: number, q: number) {
  const glow = q > 0.6 ? 'w' : q > 0 ? 'e' : 'c'
  for (const dx of [-6, -2, 2, 6]) {
    let lx = dx
    for (let i = 1; i <= 5; i++) {
      const nx = dx + round(sin(t * 6 + dx + i * 0.8) * (1.8 + q))
      p.line(lx, 2 + (i - 1) * 3, nx, 2 + i * 3, 'k', 1)
      p.line(lx, 2 + (i - 1) * 3, nx, 2 + i * 3, dx % 4 === 0 ? 't' : 'u')
      lx = nx
    }
    p.disc(lx, 17, 1, glow)
  }
  for (let y = -11; y <= 2; y++) {
    const r = round(10 * sqrt(1 - (Math.min(0, y + 1) / 11) ** 2))
    p.box(-r - 1, y, r * 2 + 3, 1, 'k')
    p.box(-r, y, r * 2 + 1, 1, y < -6 ? 'c' : y < -1 ? 'a' : 'h')
    p.box(-r + 2, y, 2, 1, 'w')
    p.box(r - 3, y, 2, 1, 'd')
  }
  p.box(-9, 2, 18, 2, 'k')
  p.box(-8, 2, 16, 1, 'u')
  p.disc(0, -3, 3, 'k')
  p.disc(0, -3, 2, glow)
  p.box(-1, -4, 1, 1, 'w')
}

function beetle(p: Pixels, t: number, q: number) {
  const step = round(sin(t * 14) * 2)
  p.pair(() => {
    p.line(6, 3, 11, 7 + step, 'k', 1)
    p.line(6, 3, 11, 7 + step, 'g')
    p.box(10, -2, 5, 4, 'k')
    p.box(11, -1, 3, 2, q > 0.3 ? 'e' : 'y')
  })
  for (let y = -9; y <= 5; y++) {
    const r = round(11 * sqrt(1 - ((y + 2) / 9) ** 2))
    p.box(-r - 1, y, r * 2 + 3, 1, 'k')
    p.box(-r, y, r * 2 + 1, 1, y < -4 ? 'o' : y < 1 ? 'g' : 'd')
    if (y % 4 === 0) p.box(-r + 1, y, r * 2 - 1, 1, 'y')
    p.box(-r + 2, y, 2, 1, 'e')
  }
  p.disc(0, -1, 4, 'k')
  p.disc(0, -1, 3, q > 0.5 ? 'w' : 'f')
  p.box(-1, -2, 2, 2, 'e')
}

function owl(p: Pixels, t: number, q: number) {
  const wing = round(sin(t * 8) * 3 + q * 2)
  p.pair(() => {
    p.line(6, -1, 15, -6 - wing, 'k', 2)
    p.line(6, -1, 14, -6 - wing, 'b', 1)
    p.line(8, -2, 14, -6 - wing, 's')
    p.line(3, -10, 7, -14, 'k', 1)
    p.line(3, -10, 7, -14, 'c')
  })
  p.stamp(-7, -10, [
    '..kkkkkkkkkkk..',
    '.kssllbbllsssk.',
    'klssddddddssslk',
    'kbbdnxxxxndbbbk',
    'kbidnxyyynidbbk',
    'kddinxxxxndiddk',
    '.kddiibbiiddkk.',
    '..kddoiiooddk..',
    '...kkkyyykkk...',
    '.....kkkkk.....',
  ])
  p.disc(0, -5, 2, 'k')
  p.disc(0, -5, 1, q > 0.35 ? 'w' : 'f')
  if (q > 0.25) p.disc(0, 3, round(q * 3), q > 0.7 ? 'w' : 'y')
}

function dredger(p: Pixels, t: number, q: number) {
  const pump = round(sin(t * 5) * (2 + q * 3))
  const glow = q > 0.65 ? 'w' : q > 0.25 ? 'e' : 'o'
  p.pair(() => {
    // Heavy gantry arms and twin dredging claws.
    p.line(16, -10, 29, -4 + pump, 'k', 3)
    p.line(16, -10, 29, -4 + pump, 'g', 2)
    p.line(17, -10, 28, -5 + pump, 'y')
    p.stamp(24, -10 + pump, [
      '.kkkkkkk..',
      'kggyyyyyk.',
      'kgykddkgyk',
      'kggk..kggk',
      'koyk..kyok',
      '.kk....kk.',
    ])
    p.box(10, 14, 9, 10, 'k')
    p.box(11, 15, 7, 8, 'i')
    p.box(12, 16, 5, 2, 'y')
    for (let i = 0; i < 3; i++) p.box(12 + i * 2, 24, 1, 2 + ((Math.floor(t * 14) + i) % 3), glow)
  })
  // Riveted barge chassis.
  p.box(-22, -20, 44, 34, 'k')
  p.box(-20, -18, 40, 30, 'd')
  p.box(-19, -17, 38, 6, 'g')
  p.box(-18, -16, 36, 2, 'y')
  p.box(-19, 6, 38, 5, 'o')
  for (let x = -18; x < 18; x += 6) p.box(x, 6, 3, 5, 'k')
  // Rotating furnace turbine eye.
  p.disc(0, -3, 12, 'k')
  p.disc(0, -3, 10, 'g')
  p.disc(0, -3, 8, 'n')
  for (let i = 0; i < 8; i++) {
    const a = t * 2 + (i * PI) / 4
    p.box(round(cos(a) * 6) - 1, -3 + round(sin(a) * 6) - 1, 2, 2, i % 2 ? 'y' : 'o')
  }
  p.disc(0, -3, 4 + round(q * 2), q > 0.45 ? 'f' : 'r')
  p.disc(0, -3, 2, glow)
  p.box(-1, -4, 2, 2, 'w')
  // Floodlight turret crown.
  p.box(-10, -28, 20, 9, 'k')
  p.box(-9, -27, 18, 7, 'i')
  p.box(-6, -25, 12, 3, glow)
}

function leviathan(p: Pixels, t: number, q: number) {
  const glow = q > 0.65 ? 'w' : q > 0.25 ? 'c' : 't'
  const wave = round(sin(t * 4) * 3)
  // Sweeping glacier crystal dorsal fins.
  p.pair(() => {
    for (let i = 0; i < 3; i++) {
      const x = 14 + i * 8
      const y = -20 + i * 7 + (i % 2 ? wave : -wave)
      p.line(10, -4 + i * 5, x, y, 'k', 3)
      p.line(10, -4 + i * 5, x, y, 'a', 2)
      p.line(11, -5 + i * 5, x, y, 'c')
      p.disc(x, y, 2, glow)
    }
    p.line(10, 12, 24, 22 - wave, 'k', 2)
    p.line(10, 12, 24, 22 - wave, 's', 1)
    p.disc(24, 22 - wave, 2, 'c')
  })
  // Layered ice-armored crest shell.
  for (let y = -24; y <= 18; y++) {
    const r = round(20 * sqrt(1 - ((y + 3) / 23) ** 2))
    p.box(-r - 2, y, r * 2 + 4, 1, 'k')
    p.box(-r, y, r * 2, 1, y < -13 ? 's' : y < 2 ? 'a' : 'h')
    p.box(-r + 2, y, Math.max(2, round(r * 0.6)), 1, y < -6 ? 'w' : 'c')
    p.box(r - 5, y, 3, 1, 'd')
  }
  // Articulated jaw fangs & frozen lens core.
  p.pair(() => {
    p.box(7, 15, 4, 7 + round(q * 3), 'k')
    p.box(8, 16, 2, 5 + round(q * 3), 's')
    p.box(8, 16, 1, 4 + round(q * 3), 'w')
  })
  p.disc(0, -3, 11, 'k')
  p.disc(0, -3, 9, 'n')
  p.disc(0, -3, 7, 'a')
  p.disc(0, -3, 4 + round(q * 2), glow)
  p.box(-2, -6, 3, 2, 'w')
  p.disc(0, -24, 5, 'k')
  p.disc(0, -24, 3, 'c')
  p.box(-1, -25, 2, 2, 'w')
}

function monolith(p: Pixels, t: number, q: number) {
  const glow = q > 0.6 ? 'w' : q > 0.2 ? 'e' : 't'
  // Orbiting broken lighthouse astrolabe rings.
  for (let i = 0; i < 24; i++) {
    if (i % 6 === 5) continue
    const a = (i * PI) / 12 + t * 0.7
    const ox = round(cos(a) * 32)
    const oy = round(sin(a) * 26)
    p.box(ox - 2, oy - 2, 5, 5, 'k')
    p.box(ox - 1, oy - 1, 3, 3, i % 2 ? 'y' : 'c')
  }
  // Six articulated beacon vanes.
  p.pair(() => {
    for (let i = 0; i < 3; i++) {
      const sway = round(sin(t * 4 + i) * (2 + q * 3))
      const y = -18 + i * 16 + sway
      p.line(12, -4 + i * 4, 28, y, 'k', 3)
      p.line(13, -4 + i * 4, 27, y, i === 1 ? 'g' : 'h', 2)
      p.line(14, -5 + i * 4, 27, y, i === 1 ? 'y' : 't')
      p.disc(28, y, 3, 'k')
      p.disc(28, y, 2, glow)
    }
  })
  // Towering obsidian-and-brass monolith pillar.
  for (let y = -30; y <= 26; y++) {
    const r = y < -18 ? 10 + round((y + 30) * 0.5) : y > 14 ? Math.max(4, 16 - (y - 14)) : 16
    p.box(-r - 2, y, r * 2 + 4, 1, 'k')
    p.box(-r, y, r * 2, 1, y % 12 < 2 ? 'y' : 'n')
    p.box(-r + 1, y, 4, 1, 'b')
    p.box(r - 4, y, 3, 1, 'd')
    if (y > -16 && y < 14 && y % 6 === 0) p.box(-r + 3, y, r * 2 - 6, 1, 'a')
  }
  // Central Fresnel lighthouse core lens.
  p.disc(0, -2, 12, 'k')
  p.disc(0, -2, 10, 'g')
  p.disc(0, -2, 9, 'y')
  p.disc(0, -2, 7, 'n')
  p.disc(0, -2, 5 + round(q * 2), q > 0.45 ? 'e' : 't')
  p.disc(0, -2, 3, glow)
  p.box(-1, -4, 2, 2, 'w')
}

export function drawChapterFoe(kind: string, p: Pixels, t: number, charge: number): boolean {
  switch (kind) {
    case 'urchin':
      urchin(p, t, charge)
      return true
    case 'barnacle':
      barnacle(p, t, charge)
      return true
    case 'jelly':
      jelly(p, t, charge)
      return true
    case 'beetle':
      beetle(p, t, charge)
      return true
    case 'owl':
      owl(p, t, charge)
      return true
    case 'dredger':
      dredger(p, t, charge)
      return true
    case 'leviathan':
      leviathan(p, t, charge)
      return true
    case 'monolith':
      monolith(p, t, charge)
      return true
    default:
      return false
  }
}
