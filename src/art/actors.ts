import type { Enemy } from '../game'
import { tideSalvo } from '../tideEnemies'
import { lowSalvo } from '../lowEnemies'
import { drawChapterFoe } from './lowBosses'

// One logical pixel per cell. All offsets are integral, including the joints
// between armour plates, so flipping a sprite never blurs its outline.
type Ctx = CanvasRenderingContext2D
const colors: Record<string, string> = {
  k: '#08081c',
  n: '#111535',
  d: '#292957',
  i: '#42437a',
  b: '#5869a3',
  l: '#9ea7db',
  s: '#d1ddff',
  w: '#fffefa',
  t: '#1df7d0',
  c: '#b0ffff',
  a: '#1688ad',
  h: '#115578',
  x: '#711339',
  r: '#c3264c',
  f: '#ff375d',
  p: '#ff8994',
  g: '#914341',
  o: '#ed7842',
  y: '#ffc54d',
  e: '#fff29f',
  v: '#542696',
  z: '#9147ea',
  u: '#d788ff',
  m: '#ff4cbc',
  j: '#ffc6f7',
}
const sides = [-1, 1]
export class Pixels {
  constructor(
    private ctx: Ctx,
    private flash: boolean,
  ) {}

  box(x: number, y: number, w: number, h: number, color: string) {
    this.ctx.fillStyle = this.flash ? (color === 'k' ? colors.i : colors.w) : colors[color]
    this.ctx.fillRect(Math.round(x), Math.round(y), w, h)
  }

  stamp(x: number, y: number, rows: string[]) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; ) {
        let end = i + 1
        while (row[i] === row[end]) end++
        if (row[i] !== '.') this.box(x + i, y + j, end - i, 1, row[i])
        i = end
      }
    })
  }

  // Stacked bevels make both the screws and the iris housings.
  disc(x: number, y: number, r: number, color: string) {
    for (let i = -r; i <= r; ++i) {
      const w = Math.floor(Math.sqrt((r + 0.3) ** 2 - i ** 2))
      this.box(x - w, y + i, 2 * w + 1, 1, color)
    }
  }

  line(x: number, y: number, X: number, Y: number, color: string, radius = 0) {
    const n = Math.max(1, Math.abs(x - X), Math.abs(y - Y))
    for (let i = 0; i <= n; ++i)
      this.box(
        x + ((X - x) * i) / n - radius,
        y + ((Y - y) * i) / n - radius,
        radius * 2 + 1,
        radius * 2 + 1,
        color,
      )
  }

  // Draw one side of an articulated chassis and mirror it about the axle.
  pair(draw: () => void) {
    for (const side of sides) {
      this.ctx.save()
      this.ctx.scale(side, 1)
      if (side < 0) this.ctx.translate(-1, 0)
      draw()
      this.ctx.restore()
    }
  }
}

export type Pose = 'idle' | 'run' | 'up' | 'fall' | 'dash' | 'fire' | 'climb'

const helmet = [
  '....kkkkkkkkk..',
  '..kksswwwwwwwk.',
  '.klsswwwwsssssk',
  '.kllssskkkkkkkw',
  'kdddddsnnhhhnnk',
  'kbblldknahananl',
  'kbaccdknctnctns',
  'kbahadknttnttns',
  'kibbidknatanatl',
  '.kddbbsknnnnnsk',
  '..kbbllssssssk.',
  '...kkkkkkkkkk..',
]

// Each step contains offsets from the hip, plus how high the foot lifts.
const stride = [
  [5, 0],
  [3, 0],
  [-1, 0],
  [-5, 1],
  [-7, 3],
  [-4, 4],
  [0, 3],
  [4, 2],
]
export function hero(ctx: Ctx, x: number, y: number, facing: number, pose: Pose, t: number, flash: boolean) {
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  ctx.scale(facing < 0 ? -1 : 1, 1)
  const p = new Pixels(ctx, flash)
  const run = pose === 'run',
    up = pose === 'up',
    fall = pose === 'fall',
    dash = pose === 'dash'
  const step = Math.floor(t * 16) % 8
  const bob = dash ? 3 : run ? (step % 4 === 2 ? 0 : -1) : Math.sin(t * 4) > 0.3 ? 0 : 1
  const hip = -7 + bob,
    lean = dash ? 4 : run ? 2 : up ? 1 : 0

  function leg(near: boolean) {
    const sign = near ? 1 : -1
    const [dx, lift] =
      pose === 'climb'
        ? [3, step < 4 === near ? 6 : 0]
        : run
          ? stride[(step + (near ? 0 : 4)) % 8]
          : dash
            ? [-6 + sign * 3, 1 + sign]
            : up
              ? [sign * 4, near ? 4 : 1]
              : fall
                ? [-sign * 3, near ? 0 : 2]
                : [-sign * 2, 0]
    const yy = -3 - lift
    p.line(-sign * 2, hip, dx, yy, 'k', 2)
    p.line(-sign * 2, hip, dx, yy, near ? 'l' : 'b', 1)
    if (near) p.box(dx, yy - 1, 2, 1, 's')
    p.stamp(dx - 2, yy, near ? ['kbbblk', 'kibblkk', 'kkkkkkk'] : ['kiibik', 'kddibkk', 'kkkkkkk'])
  }
  leg(false)
  const swing = run ? Math.round(Math.cos((step * Math.PI) / 4) * 4) : 0
  p.line(lean + 3, hip - 5, 5 + swing, hip - (up ? 7 : 1), 'k', 2)
  p.line(lean + 3, hip - 5, 5 + swing, hip - (up ? 7 : 1), 'b', 1)
  leg(true)
  p.stamp(-5, hip - 6, [
    '.kkkkkkkkkk',
    'kbbiibssslk',
    'kddiibbbblk',
    'kcttidittik',
    'kddiibbbblk',
    'ktttidddidk',
    '.kkkkkkkkk.',
  ])

  // Split scarf. The travelling wave goes taut during a dash.
  const flap = (i: number) =>
    hip -
    7 +
    Math.round(
      (dash ? 0.5 : 1.5) * Math.sin(i * 0.58 - Math.floor(t * 12) * 0.7) + i * (fall ? -0.62 : up ? 0.26 : -0.12),
    )
  const length = dash ? 19 : run ? 17 : 14
  for (let i = length; i >= 0; --i) {
    const dy = flap(i),
      dx = lean - 2 - i
    p.box(dx - 1, dy - 1, 3, i > length - 2 ? 3 : 5, 'k')
  }
  for (let i = length; i >= 0; --i) {
    const dy = flap(i),
      dx = lean - 2 - i
    p.box(dx, dy, 1, i > length - 2 ? 1 : 3, 'r')
    p.box(dx, dy, 1, i > length - 2 ? 1 : 2, 'f')
    if (i % 6 < 3) p.box(dx, dy, 1, 1, 'p')
  }
  const handX = pose === 'climb' ? 5 : pose === 'fire' ? 9 : dash || up ? -8 : fall ? -9 : -4 - swing
  const handY =
    pose === 'climb'
      ? hip - (step < 4 ? 10 : 3)
      : hip - (pose === 'fire' ? 5 : fall ? 6 : dash ? 3 : up ? 2 : Math.abs(swing) >> 1)
  p.line(lean - 4, hip - 5, handX, handY, 'k', 2)
  p.line(lean - 4, hip - 5, handX, handY, 'l', 1)
  p.box(lean - 5, hip - 6, 3, 2, 'w')
  p.stamp(handX - 2, handY - 2, ['.kkk.', 'kbbik', 'kctak', 'kidbk', '.kkk.'])
  if (pose === 'fire') p.stamp(handX + 2, handY - 2, ['.t.', 'kct', 'kwwc', 'kct', '.t.'])

  p.stamp(lean - 5, hip - 8, ['kpppppfffpk', 'krfffffffrk', '.krrrxxxkk.'])
  const top = hip - 19
  p.line(lean - 3, top + 2, lean - 5, top - 2, 'k', 1)
  p.line(lean - 3, top + 2, lean - 5, top - 2, 'l')
  p.disc(lean - 5, top - 2, 1, 't')
  p.box(lean - 5, top - 3, 1, 2, Math.sin(t * 7) > 0 ? 'w' : 'c')
  p.box(lean + 8, top + 3, 1, 6, 'k')
  p.stamp(lean - 7, top, helmet)
  for (const ex of [lean + 1, lean + 4]) {
    if (dash || (pose === 'idle' && t % 3.7 > 3.57)) {
      p.box(ex, top + 5, 2, 4, 'n')
      p.box(ex, top + 7, 2, 1, 't')
    } else p.box(ex, top + (fall ? 7 : 6), 1, 1, 'c')
  }
  ctx.restore()
}

function crab(p: Pixels, f: number, charge: number) {
  for (const side of sides) {
    for (let i = 0; i < 2; ++i) {
      const step = (f + i * 2 + side) & 3
      const x = (8 - i * 4) * side + (step === 2 ? 1 : step === 0 ? -1 : 0)
      const y = step === 1 ? 6 : 8
      p.line(side * 4, 2, x, 4, 'k', 1)
      p.line(x, 4, x - side, y - 1, 'k', 1)
      p.line(x, 4, x - side, y - 1, 'l')
      p.box(x - 1, 3, 2, 2, 'r')
    }
  }
  p.pair(() => {
    p.stamp(6, -5 - (f & 1), ['.kk.kk', 'kprkfk', 'kfrkfk', 'krrrxk', '.kxdk.', '.kbik.', '.kkk..'])
  })
  p.stamp(-7, -7 + (f & 1), [
    '....kkkkkkk....',
    '..kkpffpfffkk..',
    '.kpfffffrrrfpk.',
    '.kffrrrxxrrrfk.',
    'krrxkkkkkkkxxrk',
    'krxknnnnnnnnkxk',
    'kxxknnnyeyeykdk',
    'kbbiknnnoookkik',
    '.kdiikkkkkkbbk.',
    '..kkdiddidikk..',
    '....kkkkkkk....',
  ])
  if (charge > 0.25) p.box(0, -1 + (f & 1), 5, 2, 'w')
}

function drone(p: Pixels, f: number, charge: number) {
  p.pair(() => {
    p.stamp(5, -5 + [0, -2, 0, 1][f], [
      '..kkkkk',
      '.kspffk',
      'kffffrk',
      'krrrxk.',
      'kdidik.',
      '.kffk..',
      '..kyk..',
      '...o...',
    ])
    p.line(3, 3, 6, 7 - (f & 1), 'k', 1)
    p.line(3, 3, 6, 7 - (f & 1), 'p')
  })
  p.stamp(-6, -7, [
    '...kkk.kkk...',
    '..kppkkffrk..',
    '.kffrrrrrrrk.',
    'kffrxkkkkxxrk',
    'kfrxkdbbbikrk',
    'krrkbnxxxnikk',
    'kxxkinfpfndbk',
    'kdikbnpwfnibk',
    '.kdbknffxnkk.',
    '..kiiknnnkxk.',
    '...kkkrrxkk..',
    '.....kkkkk...',
  ])
  if (charge > 0.15) p.disc(1, 0, Math.round(1 + charge), charge > 0.75 ? 'w' : 'y')
}

function pod(p: Pixels, f: number, charge: number) {
  p.stamp(-10, 3, [
    '...kkkkkkkkkkkkkkk...',
    '..kibibibibibibibik..',
    '.kkidididididididikk.',
    '.klbbbllllbbbbblllbk.',
    'kivvzviiivzzzziiizvik',
    'kddnnnnnnnnnnnnnnnddk',
    'kbiikidididididikiibk',
    'kkkkkkkkkkkkkkkkkkkkk',
  ])
  p.stamp(-10, -10, [
    '....kkkkkkkkkkk...',
    '...kuuuuzuuuuuuk..',
    '..kuuzzvzzuuuzzzk.',
    '.kuzzvvvzzzzzzzzvk',
    'kzvvvkkkkkkvvvvvvk',
    'kvvvkibbbidkikkkkk',
    'kivkblnnnibdkmmmpk',
    'kidkbnvzvnbdknnnnk',
    'kddkbnzjznidkkkkkk',
    'knnkbnvzvnidkiiiik',
    '.kddkibbbidkiiiik.',
    '..kddkkkkkkdddkk..',
    '...kkkkkkkkkkk....',
  ])
  p.box(-4, -3, 2, 2, f & 1 ? 'j' : 'm')
  p.stamp(3 - Math.round(charge * 2), -4, ['.kkk.kkkkk', 'klibkbuuzk', 'kidbizzzvk', 'knndivvvdk', '.kkkkkkkkk'])
  if (charge > 0.08) p.disc(11 - Math.round(charge * 2), -2, Math.round(charge * 2), charge > 0.7 ? 'w' : 'm')
}

function wasp(p: Pixels, f: number, charge: number) {
  const wing = [-8, -7, 8, 6][f]
  for (let i = 0; i < 2; ++i) {
    const dx = -9 + i * 9
    p.line(-1, 0, dx, wing + i, 'k', 1)
    p.line(-1, 0, dx, wing + i, 'l')
    p.line(-2, 0, dx - 1, wing + i, 'c')
    p.line(-2, 0, dx + 1, wing + i, 't')
  }
  p.stamp(-11, -4, [
    '.....kkkkkkk..kkkkk..',
    '...kkoykkyeykkeeyyyk.',
    '..kyyokkoyykkyyyookk.',
    '.koookkoyookkoogknnk.',
    'kgggkkoggggkggknnpwk.',
    '.kkkddkdiddkidkknnfk.',
    '....kkkdkdkkiikkkkk..',
    '.......kkk..kkoyoooyek',
    '..............kkkkkkk',
  ])
  p.line(2, 2, -2, 6, 'k', 1)
  p.line(2, 2, -2, 6, 'o')
  if (charge > 0.15) p.disc(8, 0, Math.round(charge * 2), 'w')
}

// Salvage colossus. The pressure gauge in the chest opens as the two
// ballast fists brace for release.
function warden(p: Pixels, t: number, q: number) {
  const pump = Math.round(2 * Math.sin(t * 4)) - Math.round(q * 4)
  const glow = q > 0.7 ? 'w' : q > 0.3 ? 'e' : 'f'
  p.pair(() => {
    p.stamp(8, -27, [
      '.kkkkkk..',
      'kllbbibk.',
      'kiddddik.',
      'kibibbik.',
      'kiddidik.',
      'kibbibik.',
      'kddddddk.',
      'klbbibik.',
      'kdddidik.',
      'kiddddibk',
      'kbbbiibik',
    ])
    p.box(10, -24, 4, 1, glow)
    p.box(10, -21, 4, 1, glow)
    p.stamp(9, 10, [
      'kddibibik',
      'kdiibibik',
      'kiddbdidk',
      'klllllbbk',
      'kidddidik',
      'klllllbik',
      'kdddiddik',
      'kllbbbbik',
      'kdddddddk',
      '.koyyyok.',
      '..koyok..',
      '...ey....',
      '...oy....',
    ])
    for (let i = 0; i < 5; i++)
      p.box(
        11 + i,
        21,
        1,
        1 + Math.round((Math.sin(t * 15 + i * 6) + 1) * 1.5) + (2 - Math.abs(i - 2)),
        i === 2 ? 'w' : 'o',
      )

    // Shoulder arch with striped hazard plating, telescoping piston, iron fist.
    p.box(17, -5, 10, 18, 'k')
    for (let i = 0; i < 4; ++i) {
      p.box(18, -3 + 3 * i, 8, 2, 'i')
      p.box(19, -3 + 3 * i, 3, 2, 'l')
      p.box(25, -3 + 3 * i, 1, 2, 'b')
    }
    p.stamp(13, -16, [
      '...kkkkkkkkkkk...',
      '..kppppppppfffk..',
      '.kpfffffffffrrrk.',
      'kpffrrrrrrrrrrrxk',
      'kfrxkrrrrrrrrkxxk',
      'krrxxxxxxxxxxxxrk',
      'kddoooookkyoookkk',
      'kdoyoyokkyoyokkok',
      'kdoyyokkyoyokkyok',
      'kdoyokkyoyokkyook',
      'kddnnnnnnnnnnnddk',
      'kllbbbbbbbbbbbbik',
      'kkiddddddddddddk.',
      '..kkkkkkkkkkkkk..',
    ])
    p.stamp(16, 6 + pump, [
      '..kkkkkkkkkkk..',
      '.klssslbbblbbk.',
      'kbibibbbibibibk',
      'kddidididididdk',
      'kpfppffffffffrk',
      'kffrrfrffrrfrxk',
      'krrrxrxxxxxxxxk',
      'krrrkknnnnnkkrk',
      'krxxkddiiiddkxk',
      'kxxxkidbbbiddxk',
      'krrxkddiiiddkxk',
      'krrrkkdddddkkrk',
      'knnnnnnnnnnnnnk',
      'kllikllikllikbk',
      'kbbikbbikbbikik',
      'kddnkddnkddkknk',
      '.kkk.kkk.kkk.k.',
    ])
    for (let i = 0; i < 3; i++) p.box(21 + i * 2, 14 + pump, 1, 3, glow)
  })

  p.disc(0, 4, 16, 'k')
  p.disc(0, 4, 15, 'b')
  p.disc(0, 5, 14, 'd')
  p.pair(() => {
    p.stamp(6, -4, [
      'kppppffffk.',
      'krfffffrrrk',
      'kxxrrrxxxxk',
      'kndddddddnk',
      'kklbbbbbbik',
      'kidddddddk.',
      'kkllbbbik..',
      '.kidddddk..',
      '..kllbbik..',
      '..kddddk...',
    ])
  })
  p.disc(0, 7, 9, 'k')
  p.disc(0, 7, 8, 'g')
  p.disc(0, 7, 7, 'n')
  for (let i = 0; i < 12; ++i) {
    const a = t * 1.5 + (i * Math.PI) / 6
    p.box(7 * Math.cos(a) - 1, 6 + 7 * Math.sin(a), 2, 2, i % 2 ? 'o' : 'y')
  }
  p.disc(0, 7, Math.round(3 + 2 * q), q > 0.2 ? 'y' : 'r')
  p.disc(0, 7, 2, glow)
  p.box(-1, 5, 2, 2, 'w')
  p.disc(0, -13, 12, 'k')
  p.disc(0, -13, 11, 'p')
  p.disc(0, -12, 11, 'r')
  p.disc(0, -11, 10, 'x')
  p.disc(0, -11, 9, 'b')
  p.disc(0, -11, 8, 'd')
  p.disc(0, -11, 7, 'k')
  p.box(-6, -12, 13, 3, 'x')
  p.disc(1, -11, 5, 'x')
  p.disc(1, -11, 4, 'r')
  p.disc(1, -11, 3, glow)
  p.box(1, -13, 2, 5, 'e')
  p.box(0, -13, 1, 2, 'w')
  p.pair(() => {
    p.disc(11, -12, 3, 'k')
    p.disc(11, -12, 2, 'i')
    p.box(10, -13, 2, 1, 'l')
    p.stamp(3, -23, ['.ppp..', '..fff.', '...rrr', '.kkxxx', '.yykk.'])
  })
}

// A segmented cable with a hardened dragon prow. One wave propagates
// through the tail while a faster pulse travels in the other direction.
function serpent(p: Pixels, t: number, q: number) {
  const hot = q > 0.6 ? 'w' : 'c'
  for (let i = 0; i < 12; ++i) {
    const x = -33 + i * 4
    const y = Math.round((12 - i * 0.64) * Math.sin(i * 0.55 - t * 3.9))
    const r = 3 + Math.floor(i / 2)
    const h = r + Math.round(i * 0.63) + 3
    const lit = Math.floor(t * 17 + i) % 6 === 0
    if (i % 2 === 0) {
      for (let d = 0; d < 7; ++d) {
        p.line(x + 2 - d, y - 2, x - h + 2, y - h, 'k', 1)
      }
      for (let d = 0; d < 7; ++d) p.line(x - 4 + d, y - 2, x - h + 2, y - h, d < 2 ? 'v' : d < 5 ? 'z' : 'u')
      p.line(x, y + 1, x - r, y + h - 2, 'k', 1)
      p.line(x, y + 1, x - r, y + h - 2, 'u')
    }
    p.disc(x, y, r, 'k')
    p.disc(x, y, r - 1, 'c')
    p.disc(x, y + 1, r - 1, 'a')
    p.disc(x, y + 1, r - 2, 'd')
    p.disc(x, y, r - 3, 'h')
    p.box(x - 2, y - 1, 4, 2, lit ? 'w' : 't')
    p.box(x - 2, y + 1, 4, 1, 'a')
    if (i > 3) p.box(x - 2, y + r - 2, 3, 1, 'l')
  }
  const open = Math.round(3 * q + Math.sin(t * 6))
  // Lower jaw and porcelain fangs.
  p.line(11, 1, 15, 9 + open, 'k', 3)
  p.line(11, 1, 15, 9 + open, 'b', 2)
  p.line(11, 1, 15, 9 + open, 'i')
  p.stamp(10, 5 + open, [
    '...k.....k.....k.....k..',
    '..ksk...ksk...ksk...ksk.',
    'kkklkkkklskkkklskkkklskk',
    'kvvzzzzzzzzzzzvvvzzzzzzk',
    'kdiibbbllllllllllbbblbk.',
    '.kddiiibbbbbbbbbbiiidk..',
    '..kkddiddiiidddidkkk....',
    '....kkllbllblbkkk.......',
    '......kkkkkkkk..........',
  ])
  p.stamp(6, -12, [
    '...kkkkkkkkkkk.................',
    '..klssssssssslkk...............',
    '.klllccllbblssslkk.............',
    'kbblaaabbibbbllsslk............',
    'kbblhlbbiiibbbllsslkk..........',
    'kbiddidddkkkkkbllllllkk........',
    'kiddkiiiknnnnnkkiibblllkk......',
    'kiddkdddkknnnnnnkiiibbllskkk...',
    'kdiikiiikkffpppppkddibbllllsk..',
    'kdbiibbbikkfffffkkkddillbbyybk.',
    'kiibbbbbbiikkkkknnbbbbbbbbggik.',
    'kbblllllbiidibbbbblllllllbbibk.',
    'kidiiibbbbiibbbddddddddddddddk.',
    'kdddiiddiibbbddnnnnnnnkkkkkkk..',
    'kndibbbibddnnnnnkkllkklskkssk..',
    'kddiiiidnnkkkkkk..lk..sl..sl...',
    '.kdddddddkk...........l...l....',
    '..kkkkkkk......................',
  ])
  p.line(16, -4, 23, -4, q > 0.5 ? 'w' : 'f')
  p.box(20, -4, 2, 2, 'e')
  p.disc(11, 0, 6, 'k')
  p.disc(11, 0, 5, 'b')
  p.disc(11, 0, 4, 'd')
  p.disc(11, 0, 3, 'a')
  p.disc(11, 0, 2, hot)
  // Swept antennae and flexible light whiskers.
  for (let i = 0; i < 2; i++) {
    const x = i * 8,
      y = -21 + i
    p.line(11 + x, -10, x, y, 'k', 2)
    p.line(11 + x, -10, x, y, 'z', 1)
    p.line(12 + x, -11, x, y, 'u')
    p.disc(x, y, 1, hot)
    let last = 4 + i * 4
    for (let j = 0; j < 20; ++j) {
      const next = Math.round(5 + j * 0.75 + 2 * Math.sin(t * 5 + i * 2 + j * 0.44))
      p.line(17 - j + i * 5, last, 16 - j + i * 5, next, i ? 'u' : hot)
      last = next
    }
  }
  if (q > 0.15) {
    p.disc(32, 6, Math.round(q * 5), 'a')
    p.disc(32, 6, Math.round(q * 4), 'c')
    p.disc(32, 6, Math.round(q * 2), 'w')
  }
}

// A broken aureole, six-bladed wings and a vertical aperture that opens
// with the attack. The accents echo the crystals on the shore.
function core(p: Pixels, t: number, q: number) {
  const radiance = q > 0.65 ? 'w' : 'j'
  for (let i = 0; i < 72; i++) {
    const a = (i * Math.PI) / 36 + t * 0.36
    const x = 23 * Math.cos(a),
      y = 23 * Math.sin(a)
    if (i % 6 === 5) continue
    p.box(x - 1, y - 1, 3, 3, 'v')
    p.box(x, y, 2, 2, i % 6 ? 'u' : radiance)
    if (!(i % 6)) p.box(x * 1.15, y * 1.15, 1, 1, 'j')
  }
  p.pair(() => {
    for (let i = 5; i >= 0; --i) {
      const sway = Math.round(3 * Math.sin(t * 3 - i * 0.75))
      const x = 36 - Math.abs(i - 2) * 2
      const y = -27 + i * 10 + sway - Math.round(q * 3)
      const root = -8 + i * 3
      for (let j = -3; j <= 3; ++j) p.line(13, root + j, x, y, 'k', 2)
      for (let j = -4; j <= 4; j++) {
        const c = ['j', 'u', 'z', 'v', 'd', 'v', 'm', 'u', 'z'][j + 4]
        p.line(13, root + j, x, y, c)
        p.line(13, root + j, x - 4, y + Math.sign(j), c)
      }
      p.line(17, root, x - 1, y, 'm')
      p.line(x - 2, y + (i < 3 ? 1 : -1), x + 1, y, radiance)
      p.disc(19, root + Math.round((y - root) * 0.4), 1, 'w')
    }
    p.stamp(11, -13, [
      '.......kkk',
      '......kssk',
      '.....kllbk',
      '....kbbibk',
      '...kbliidk',
      '..kllbiddk',
      '.klbbiddk.',
      'kbbiiddk..',
      'kdiivvzk..',
      'kddvzzuk..',
      'kddvzukk..',
      'kddvukk...',
      'kdvukkk...',
      'kddvukk...',
      'kddvzukk..',
      'kddvzzuk..',
      'kdiivvzk..',
      'kbbiiddk..',
      '.klbbiddk.',
      '..kllbiddk',
      '...kbliidk',
      '....kbbibk',
      '.....kllbk',
      '......kssk',
      '.......kkk',
    ])
    for (const side of sides) {
      p.line(5, 12 * side, 10, 21 * side, 'k', 2)
      p.line(5, 12 * side, 10, 21 * side, 'z', 1)
      p.line(5, 12 * side, 10, 21 * side, 'j')
    }
  })
  for (const side of sides) {
    for (let i = 0; i < 22; ++i) {
      const r = Math.round((21 - i) * 0.28)
      const y = (11 + i) * side
      p.box(-r - 1, y, 2 * r + 3, 1, 'k')
      p.box(-r, y, 2 * r + 1, 1, 'v')
      p.box(-r, y, r + 1, 1, 'u')
      p.box(0, y, 1, 1, radiance)
    }
    p.box(-2, 28 * side, 5, 1, 'w')
  }
  p.disc(0, 0, 16, 'k')
  p.disc(0, 0, 15, 'l')
  p.disc(0, 0, 14, 'b')
  p.disc(0, 0, 13, 'd')
  for (let i = 0; i < 16; ++i) {
    const a = (i * Math.PI) / 8 - t * 0.6
    const x = Math.cos(a),
      y = Math.sin(a)
    p.line(12 * x, 12 * y, 15 * x, 15 * y, 'k')
    p.box(13 * x - 1, 13 * y - 1, 2, 2, i % 4 ? 'm' : 'w')
  }
  p.disc(0, 0, 12, 'k')
  p.disc(0, 0, 11, 'v')
  p.disc(0, 0, 10, 'z')
  p.disc(0, 0, 9, 'm')
  p.disc(0, 0, 8, 'f')
  p.disc(0, 0, 7, radiance)
  p.disc(0, 0, 6, 'm')
  for (let i = -8; i <= 8; i++) {
    const r = Math.round((8 - Math.abs(i)) * (0.38 + q * 0.25))
    p.box(-r, i, r * 2 + 1, 1, 'k')
  }
  if (q > 0.1) p.disc(0, 0, Math.round(q * 4), radiance)
  p.box(-5, -6, 3, 3, 'w')
  p.box(-7, -3, 2, 2, 'w')
  p.box(4, 4, 2, 1, 'j')
}

// A hydrofoil on twin luminous runners. The upper blade drops as the gun winds up.
function skater(p: Pixels, f: number, q: number) {
  const lift = Math.round(3 * q)
  p.stamp(-11, -10 + lift, [
    'kkk........',
    'klykk......',
    '.kyyykk....',
    '..kooyykk..',
    '...kggooykk',
    '....kkkkkkk',
  ])
  p.pair(() => {
    p.box(2, 2, 4, 5, 'k')
    p.box(3, 3, 2, 3, 'b')
  })
  p.stamp(-12, -5 + Math.round(q * 2), [
    '.......kkkkkkkkk........',
    '..kkkkkcctttttttkkk.....',
    'kktctttttaaaaaaahhhkk...',
    '.kaaaaahhkkkkkkkkkkkkkk.',
    '..khhhhknnnnyyyyyyyynkkk',
    '...kkkdknnnooooggggnkakk',
    '.....kdbkkkkkkkkkkkthhk.',
    '......kbbiiibbiiibakk...',
    '.......kdkknkkknkkk.....',
    '.......kik..kik.........',
  ])
  p.stamp(-10, 6, [
    '....kkkkkkkkkkkk....kk',
    '.kkkllllllbbbbllkkkklk',
    'kctttttttttttttttttak.',
    '.kkkkkkkkkkkkkkkkkkk..',
  ])
  p.box(-13 - f, 8, 2 + f, 1, f & 1 ? 'c' : 'a')
  if (q) p.disc(10, 1, Math.round(3 * q), q > 0.7 ? 'w' : 'f')
}

function prism(p: Pixels, t: number, q: number) {
  const a = Math.round(Math.sin(t * 5) + q * 4)
  p.pair(() => {
    p.stamp(5 + a, -9, [
      '.....kk',
      '....kjk',
      '...kuzk',
      '..kuzvk',
      '.kuzvk.',
      'kuzvvk.',
      'kzvvk..',
      'kvkk...',
      'kk.....',
    ])
    p.line(6 + a, 1, 10 + a, 6, 'k', 1)
    p.line(6 + a, 1, 10 + a, 6, 'u')
    p.disc(10 + a, 6, 1, 'j')
  })
  for (let y = -11; y <= 11; y++) {
    const r = Math.round((11 - Math.abs(y)) * 0.72)
    p.box(-r - 1, y, r * 2 + 3, 1, 'k')
    p.box(-r, y, r * 2 + 1, 1, y < 0 ? 'z' : 'v')
    p.box(-r, y, r + 1, 1, y < 0 ? 'j' : 'u')
  }
  p.disc(0, 0, 6, 'k')
  p.disc(0, 0, 4, 'm')
  p.disc(0, 0, 3, q > 0.6 ? 'w' : 'y')
  p.box(-1, -3, 3, 7, 'x')
  p.box(0, -2, 1, 4, 'w')
}

// A diving bell crowned with organ pipes. Flexible light cables unfurl
// under the rim while the mouth of the resonator opens to sing.
function siren(p: Pixels, t: number, q: number) {
  const lit = q > 0.68 ? 'w' : q > 0 ? 'e' : 'c'
  p.pair(() => {
    for (let j = 0; j < 3; j++) {
      let x = 4 + j * 6
      for (let i = 1; i <= 10 - j; i++) {
        const y = 4 + i * 3
        const next = Math.round(4 + j * 6 + i * (0.4 + q) + (1 + i / 2) * Math.sin(t * 4 - i * 0.65 + j))
        p.line(x, y - 3, next, y, j === 1 ? 'a' : 'v', 1)
        p.line(x, y - 3, next, y, j === 1 ? 't' : 'u')
        if (i % 3 === 0) p.box(next, y - 1, 1, 1, lit)
        if (i === 10 - j) {
          p.disc(next, y, 3, 'k')
          p.disc(next, y, 2, j === 1 ? 't' : 'm')
          p.disc(next, y, 1, lit)
        }
        x = next
      }
    }
    for (let i = 0; i < 3; i++) {
      const x = 12 + i * 6
      const y = -25 + i * 5 - Math.round(q * (3 + i))
      p.box(x, y, 6, -y, 'k')
      p.box(x + 1, y + 1, 4, -y - 1, 'g')
      p.box(x + 2, y + 1, 2, -y - 1, 'y')
      p.stamp(x - 1, y, ['kkkkkkkk', 'keyyyyok', 'kgnnnngk', '.kkkkkk.'])
      p.box(x + 2, y + 5, 2, 3, lit)
    }
    p.disc(23, 2, 9, 'k')
    p.disc(23, 2, 8, 'o')
    p.disc(23, 2, 7, 'y')
    p.disc(23, 2, 6, 'd')
    p.disc(23, 2, 5, 'k')
    p.disc(23, 2, Math.round(2 + 2 * q), lit)
    p.disc(23, 2, 1, 'a')
  })
  // Stepped enamel shell, with bright ribs along the curved surface.
  for (let i = -21; i <= 10; i++) {
    const r = Math.round(21 * Math.sqrt(1 - (Math.min(0, i) / 22) ** 2)) + Math.max(0, i - 4)
    p.box(-r - 1, i, r * 2 + 3, 1, 'k')
    p.box(-r, i, r * 2 + 1, 1, i < -19 ? 'c' : i < -14 ? 't' : i < 7 ? 'a' : 'g')
    p.box(1 - r, i, r * 2 - 1, 1, i < -18 ? 't' : i < -12 ? 'a' : i < 7 ? 'h' : i === 8 ? 'e' : 'y')
    if (i < 7) {
      for (const sign of sides) {
        const x = Math.round(r * 0.72) * sign
        p.box(x - 2, i, 5, 1, 'd')
        p.box(x - 1, i, 3, 1, i < -13 ? 'e' : 'o')
        p.box(x, i, 1, 1, 'y')
      }
    }
  }
  p.disc(0, -4, 15, 'k')
  p.disc(0, -4, 14, 'b')
  p.disc(0, -5, 13, 's')
  p.disc(0, -5, 12, 'n')
  p.pair(() => {
    p.stamp(1, -12, [
      '.......kkk...',
      '......kccsk..',
      '....kkcsllk..',
      '..kkcsllbk...',
      'kkcsllbbk....',
      'ksllbbik.....',
      '.kkkkkk......',
    ])
    p.line(3, -4, 9, -6, 'f', 1)
    p.line(4, -4, 9, -6, q > 0.4 ? 'w' : 'e')
    p.line(10, -2, 11, 4, 'c')
    p.line(9, 4, 8, 7, 'a')
    p.line(1, -16, 10, -24, 'k', 2)
    p.line(1, -16, 10, -24, 'y', 1)
    p.line(1, -16, 10, -24, 'e')
  })
  p.stamp(-4, -30, [
    '....k....',
    '...kek...',
    '..kewyk..',
    '.keyyyok.',
    'keyoooogk',
    'kyogggggk',
    '.koggggk.',
    '..kgggk..',
    '...kyk...',
    '...kyk...',
    '..koyok..',
    '.koyyyok.',
    'koyeyyyok',
  ])
  const mouth = Math.round(3 * q)
  p.disc(0, 5, 7 + mouth, 'k')
  p.disc(0, 5, 6 + mouth, 'o')
  p.disc(0, 5, 5 + mouth, 'y')
  p.disc(0, 5, 4 + mouth, 'x')
  p.disc(0, 5, 3 + mouth, 'f')
  p.disc(0, 5, 1 + mouth, q ? 'w' : 'p')
}

function eel(p: Pixels, t: number, q: number) {
  const tail = (x: number) => Math.round(Math.sin(t * 11 + x * 0.36) * (5 - x * 0.13))
  for (let i = 19; i >= 0; i--) {
    const y = tail(i)
    const r = 1 + Math.round((19 - i) / 7)
    p.box(-i - 2, y - r, 2, 2 * r + 2, 'k')
    p.box(-i - 1, y - r + 1, 1, 2 * r, i % 3 ? 'a' : 't')
    if (i % 4 === 0) p.box(-i - 1, y - r, 1, 1, 'c')
  }
  p.stamp(-6, -7, [
    '...kkk....kkk..',
    '..kaan.kkkcck..',
    '.khaakkaaattk..',
    'khhaaaaaakkcak.',
    'kaaaaattttkaakk',
    'kaattatcwtkaak.',
    '.khaaaaaakkcdk.',
    '..khhhahhkkakk.',
    '...kkkkkakkkk..',
    '.......kkk.....',
  ])
  p.box(2, -2, 3, 2, q ? 'w' : 'y')
  p.box(7, 0, 7, 2, 'k')
  p.box(11, 0, 3, 1, q ? 'y' : 'o')
  if (q > 0.55) p.box(14, -1, 3, 2, 'w')
}

function chime(p: Pixels, t: number, q: number) {
  const wing = Math.round(Math.sin(t * 7) * 2 + q * 3)
  p.pair(() => {
    p.line(5, -1, 13, -6 - wing, 'k', 2)
    p.line(5, -1, 12, -6 - wing, 'v', 1)
    p.line(7, -2, 12, -6 - wing, 'u')
  })
  p.stamp(-8, -13, [
    '.......kkk.......',
    '......kyeyk......',
    '......kookk......',
    '.....kkkkykk.....',
    '....koyyyygok....',
    '...koygooyyyok...',
    '..koygoggggyyok..',
    '..kyyoggogggoak..',
    '..kyyoggggggoak..',
    '..kyoggoooggoak..',
    '.koyogooyoggoogk.',
    '.kyyoggoyooggoak.',
    'koyoyoyoyoyoyookk',
    'kyyyyyyyyyyyyyyok',
    'kxxkkkkkkkkkkoxxk',
    '.kkkkkkkkkkkkkkk.',
    '......kgygk......',
    '......kgygk......',
    '.....kgogoak.....',
    '......kkkkk......',
  ])
  p.box(-1, -6, 3, 3, 'k')
  p.box(0, -6, 1, 2, q ? 'w' : 'm')
  if (q) p.disc(0, 7, Math.ceil(q * 3), q > 0.6 ? 'w' : 'u')
}

function clapper(p: Pixels, t: number, q: number) {
  const swing = Math.round(Math.sin(t * 5) * (3 - q * 3))
  p.pair(() => {
    p.line(15, -10, 27, -17, 'k', 3)
    p.line(16, -10, 27, -17, 'i', 2)
    p.line(17, -11, 26, -18, 'l')
    p.disc(25, -17, 6, 'k')
    p.disc(25, -17, 4, 'g')
    p.disc(25, -17, 2, q ? 'e' : 'o')
    p.line(17, 1, 26, 10, 'k', 3)
    p.line(17, 1, 26, 9, 'h', 1)
    p.disc(26, 10, 3, 'a')
  })
  // A suspended clapper hangs inside a bronze horseshoe and its ceramic armature.
  for (let y = -24; y < 17; y++) {
    const w = Math.round(19 * Math.sqrt(1 - (Math.min(0, (y + 7) / 20)) ** 2)) + Math.max(0, y - 11)
    p.box(-w - 2, y, 2 * w + 4, 1, 'k')
    p.box(-w, y, 2 * w, 1, y % 10 < 2 ? 'y' : y > 7 ? 'o' : 'g')
    p.box(-w + 3, y, 3, 1, y < 5 ? 'e' : 'o')
    p.box(w - 5, y, 3, 1, 'x')
    if (y > -13) p.box(-w + 8, y, 2 * w - 16, 1, 'k')
    if (y > -11) p.box(-w + 10, y, 2 * w - 19, 1, 'n')
  }
  p.box(-21, 15, 42, 5, 'k')
  p.box(-20, 16, 40, 1, 'y')
  p.box(-20, 17, 40, 2, 'g')
  p.pair(() => {
    p.disc(13, -3, 6, 'k')
    p.disc(13, -3, 4, 'i')
    p.disc(13, -3, 2, q ? 'c' : 'a')
    p.box(17, 11, 3, 1, 'e')
  })
  p.disc(0, -16, 6, 'k')
  p.disc(0, -16, 4, 'o')
  p.disc(0, -16, 2, q > 0.5 ? 'w' : 'y')
  p.line(0, -11, swing, 12, 'g', 2)
  p.line(0, -10, swing, 12, 'y')
  const rise = Math.round(q * 4)
  p.disc(swing, 12 - rise, 7, 'k')
  p.disc(swing, 12 - rise, 6, 'r')
  p.disc(swing, 12 - rise, 4, q > 0.45 ? 'e' : 'o')
  p.disc(swing - 1, 11 - rise, 2, q ? 'w' : 'y')
}

function buoy(p: Pixels, t: number, q: number) {
  const pulse = q > 0.55 ? 'w' : q > 0 ? 'e' : 't'
  p.line(0, 9, 0, 17, 'k', 1)
  p.line(0, 9, 0, 17, 'i')
  for (const [dx, dy] of [[0, -11], [0, 11], [-11, 0], [11, 0]]) {
    p.line(0, 0, dx, dy, 'k', 2)
    p.line(0, 0, dx, dy, 'g', 1)
    p.disc(dx, dy, 2, 'k')
    p.disc(dx, dy, 1, q > 0.2 ? 'y' : 'o')
  }
  p.disc(0, 0, 8, 'k')
  p.disc(0, 0, 7, 'g')
  p.disc(0, 0, 6, 'b')
  p.disc(0, 0, 5, 'h')
  p.disc(0, 0, 3, 'k')
  p.disc(0, 0, 2, q > 0.4 ? pulse : Math.sin(t * 5) > 0 ? 't' : 'a')
  p.box(-1, -1, 2, 1, 'w')
}

function angler(p: Pixels, t: number, q: number) {
  const fin = Math.round(Math.sin(t * 10) * 2)
  p.line(-7, 0, -15, -4 + fin, 'k', 2)
  p.line(-7, 0, -15, -4 + fin, 'h', 1)
  p.line(-7, 0, -15, 5 - fin, 'k', 2)
  p.line(-7, 0, -15, 5 - fin, 'a', 1)
  p.line(2, -7, 8, -13, 'k', 1)
  p.line(2, -7, 8, -13, 'l')
  p.disc(10, -11, q > 0.4 ? 3 : 2, 'k')
  p.disc(10, -11, q > 0.4 ? 2 : 1, q > 0.55 ? 'w' : q > 0 ? 'e' : 'c')
  p.stamp(-9, -7, [
    '...kkkkkkkkkk....',
    '.kkhhbaaaaaabkk..',
    'khhbbbaattttbbak.',
    'kddibbaaawwabbfk.',
    'kbbibaaaaaatbbhk.',
    'kddibbbhhbbkkkkk.',
    '.kddiibbbksssksk.',
    '..kddddbkkkkkkkk.',
    '...kkkkkk..kk.k..',
  ])
  p.box(4, -2, 2, 2, q ? 'w' : 'y')
  if (q > 0.3) p.box(9, -1, 3, 2, 'w')
}

function herald(p: Pixels, t: number, q: number) {
  const vibe = Math.round(Math.sin(t * 7) * (1 + q * 2))
  const glow = q > 0.65 ? 'w' : q > 0.25 ? 'e' : 'c'
  p.pair(() => {
    // Twin vertical tuning-fork pylons framing the acoustic core.
    p.box(21 + vibe, -24, 7, 36, 'k')
    p.box(22 + vibe, -23, 5, 34, 'g')
    p.box(23 + vibe, -22, 2, 32, 'y')
    p.box(25 + vibe, -22, 1, 32, 'e')
    p.disc(24 + vibe, -25, 4, 'k')
    p.disc(24 + vibe, -25, 2, glow)
    p.line(12, 0, 22 + vibe, 2, 'k', 2)
    p.line(12, 0, 22 + vibe, 2, 'i', 1)
    p.disc(24 + vibe, 13, 3, 'k')
    p.disc(24 + vibe, 13, 2, q > 0.3 ? 'f' : 'a')
  })
  // Layered bronze-and-enamel acoustic dome.
  for (let y = -23; y <= 14; y++) {
    const r = Math.round(18 * Math.sqrt(1 - (Math.min(0, (y + 4) / 21)) ** 2)) + Math.max(0, y - 9)
    p.box(-r - 2, y, r * 2 + 4, 1, 'k')
    p.box(-r, y, r * 2, 1, y < -17 ? 'c' : y < -11 ? 'a' : y < 6 ? 'd' : 'g')
    p.box(1 - r, y, r * 2 - 2, 1, y < -16 ? 't' : y < -10 ? 'h' : y < 6 ? 'i' : 'y')
    if (y >= -10 && y <= 5) {
      p.box(-r + 4, y, 2, 1, 'b')
      p.box(r - 6, y, 2, 1, 'n')
    }
  }
  p.box(-19, 14, 38, 4, 'k')
  p.box(-18, 15, 36, 1, 'y')
  p.box(-18, 16, 36, 1, 'g')
  // Diamond crystal resonator aperture.
  for (let y = -11; y <= 11; y++) {
    const w = Math.max(0, 10 - Math.abs(y))
    p.box(-w - 1, y - 1, w * 2 + 3, 1, 'k')
    p.box(-w, y - 1, w * 2 + 1, 1, w > 5 ? 'h' : 't')
  }
  p.disc(0, -1, 5 + Math.round(q * 2), 'k')
  p.disc(0, -1, 4 + Math.round(q * 2), q > 0.5 ? 'e' : 'a')
  p.disc(0, -1, 3, glow)
  p.box(-1, -3, 2, 2, 'w')
  // Suspended echo chime beneath the frame.
  p.line(0, 18, 0, 23, 'g', 1)
  p.disc(0, 24, 4, 'k')
  p.disc(0, 24, 3, q > 0.4 ? 'e' : 'o')
  p.disc(0, 24, 1, 'w')
}

// Draw the actual shot paths, with arrows flowing from each launch point.
export function enemyWarning(c: Ctx, e: Enemy, hard: boolean, reduced: boolean) {
  const low = lowSalvo(e, hard)
  const rays = low ?? tideSalvo(e, hard)
  if (!rays) return false
  c.save()
  const ring =
    (e.kind === 'siren' && e.phase === 2) ||
    (e.kind === 'clapper' && e.phase === 1) ||
    (e.kind === 'herald' && e.phase === 1) ||
    (['dredger', 'leviathan', 'monolith'].includes(e.kind) && e.phase === 1)
  const length = ring ? 82 : e.boss ? 540 : 275
  c.strokeStyle = low ? '#ff916e' : '#ff7886'
  c.fillStyle = '#ffdf8f'
  for (const r of rays) {
    c.save()
    c.translate(r.x, r.y)
    c.rotate(r.angle)
    c.globalAlpha = 0.32 + e.charge * 0.4
    c.setLineDash([3, 5])
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(length, 0)
    c.stroke()
    c.globalAlpha = 0.65 + e.charge * 0.35
    c.fillRect(-2, -2, 5, 5)
    c.setLineDash([])
    c.strokeStyle = '#fff3ac'
    const x = (ring ? 36 : 10) + (reduced && low ? 0.65 : e.charge) * r.speed * 0.26
    c.beginPath()
    c.moveTo(x - 4, -3)
    c.lineTo(x, 0)
    c.lineTo(x - 4, 3)
    c.stroke()
    c.restore()
  }
  if (
    e.kind === 'prism' ||
    (e.kind === 'siren' && e.phase === 0) ||
    (e.kind === 'clapper' && e.phase === 3) ||
    (e.kind === 'herald' && e.phase === 3) ||
    (['dredger', 'leviathan', 'monolith'].includes(e.kind) && e.phase === 3)
  ) {
    c.beginPath()
    c.arc(e.tx, e.ty, 15 - 10 * e.charge, 0, Math.PI * 2)
    c.stroke()
  }
  c.restore()
  return true
}

export function foe(
  ctx: Ctx,
  kind: string,
  x: number,
  y: number,
  facing: number,
  t: number,
  flash: boolean,
  charge: number,
) {
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  ctx.scale(facing < 0 ? -1 : 1, 1)
  const p = new Pixels(ctx, flash)
  const f = Math.floor(t * (kind === 'wasp' ? 24 : 10)) & 3
  if (drawChapterFoe(kind, p, t, charge)) {
    ctx.restore()
    return
  }
  switch (kind) {
    case 'eel':
      eel(p, t, charge)
      break
    case 'chime':
      chime(p, t, charge)
      break
    case 'clapper':
      clapper(p, t, charge)
      break
    case 'buoy':
      buoy(p, t, charge)
      break
    case 'angler':
      angler(p, t, charge)
      break
    case 'herald':
      herald(p, t, charge)
      break
    case 'skater':
      skater(p, f, charge)
      break
    case 'prism':
      prism(p, t, charge)
      break
    case 'siren':
      siren(p, t, charge)
      break
    case 'sentry':
      pod(p, f, charge)
      // Split the ceramic shell for a few frames before the salvo.
      for (const sign of [-1, 1]) {
        const y = sign * (5 + Math.round(charge * 9))
        p.box(6, y - 5, 7, 11, 'k')
        p.box(7, y - 4, 5, 9, 'a')
        p.box(10, y - 4, 2, 9, 'c')
        p.box(8, y - 2, 2, 4, 'w')
      }
      break
    case 'sniper':
      p.pair(() => {
        p.line(2, -3, 11, -8, 'k', 2)
        p.line(3, -3, 11, -8, 'z', 1)
        p.line(3, 2, 8, 6, 'k', 1)
        p.box(7, 5, 3, 2, 'm')
      })
      p.disc(0, 0, 8, 'k')
      p.disc(0, 0, 6, 'v')
      p.box(0, -2, 14, 5, 'k')
      p.box(4, 0, 10, 1, 'p')
      p.disc(0, 0, 4, 'f')
      p.disc(1, 0, 2, charge ? 'w' : 'y')
      if (charge) p.disc(14, 0, Math.round(3 * charge), 'w')
      break
    case 'manta':
      p.pair(() => {
        p.line(4, 1, 14, f < 2 ? -6 : 5, 'k', 3)
        p.line(4, 1, 14, f < 2 ? -6 : 5, 'r', 2)
        p.line(5, -1, 14, f < 2 ? -8 : 3, 'o', 1)
        p.line(4, 6, 7, 11, 'p')
      })
      p.disc(0, 0, 9, 'k')
      p.disc(0, 0, 7, 'x')
      p.disc(0, 0, 5, 'o')
      p.disc(0, 0, 3, charge ? 'w' : 'y')
      p.box(-1, -3, 2, 5, 'k')
      p.box(-1, 3, 2, 1, 'k')
      break
    case 'crab':
      crab(p, f, charge)
      break
    case 'drone':
      drone(p, f, charge)
      break
    case 'pod':
      pod(p, f, charge)
      break
    case 'wasp':
      wasp(p, f, charge)
      break
    case 'warden':
      warden(p, t, charge)
      break
    case 'serpent':
      serpent(p, t, charge)
      break
    case 'core':
      core(p, t, charge)
      break
  }
  ctx.restore()
}
