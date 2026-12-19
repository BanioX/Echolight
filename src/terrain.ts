export type Relay = { x: number; y: number }
export type Vent = { x: number; y: number; w: number; h: number; period: number; active: number; phase?: number }
export type Plug = { x: number; y: number; reward: 'heart' | 'shell' | 'gem' }
export type Hook = { x: number; y: number }
export type Coil = { x: number; y: number }
export type Pad = { x: number; y: number; w?: number; power?: number }
export type Barrier = { x: number; y: number; w: number; h: number }
export type Mover = { x: number; y: number; w: number; dx: number; dy: number; period: number; phase?: number }
export type Tape = { x: number; y: number; id: number }
export type Terrain = {
  width: number
  platforms: { x: number; y: number; w: number; h: number }[]
  spikes: { x: number; y: number; w: number }[]
  pickups: { x: number; y: number; kind: 'coin' | 'heart' | 'gem' | 'battery' | 'shell' | 'air' | 'vital'; id?: number }[]
  enemies: {
    x: number
    y: number
    kind:
      | 'crab'
      | 'pod'
      | 'drone'
      | 'wasp'
      | 'sentry'
      | 'sniper'
      | 'manta'
      | 'skater'
      | 'prism'
      | 'eel'
      | 'chime'
      | 'clapper'
      | 'buoy'
      | 'angler'
      | 'herald'
      | 'urchin'
      | 'barnacle'
      | 'jelly'
      | 'beetle'
      | 'owl'
      | 'dredger'
      | 'leviathan'
      | 'monolith'
    elite?: boolean
  }[]
  signs: { x: number; y: number; text: string }[]
  relays?: Relay[]
  vents?: Vent[]
  plugs?: Plug[]
  hooks?: Hook[]
  coils?: Coil[]
  pads?: Pad[]
  barriers?: Barrier[]
  movers?: Mover[]
  tapes?: Tape[]
}

// Main paths and balconies use [left edge, top, width]. Ground encounters and
// health are anchored by x so they can follow the seeded height of the deck.
type Span = [x: number, y: number, width: number]
type Course = {
  path: Span[]
  balconies: Span[]
  crabs: number[]
  pods: number[]
  air: [number, number][]
  spikes: [number, number][]
  hearts: number[]
  signs: Terrain['signs']
}

const coast: Course = {
  path: [
    [0, 214, 148],
    [184, 198, 170],
    [398, 152, 124],
    [572, 202, 204],
    [824, 188, 108],
    [992, 148, 100],
    [1142, 192, 178],
    [1378, 220, 160],
    [1586, 214, 404],
  ],
  balconies: [
    [655, 142, 84],
    [1194, 130, 72],
  ],
  crabs: [286, 653, 748, 1470],
  pods: [1234],
  air: [[906, 121]],
  spikes: [[1428, 20]],
  hearts: [872],
  signs: [{ x: 402, y: 83, text: 'Doppelsprung' }],
}

const breakers: Course = {
  path: [
    [0, 200, 186],
    [246, 172, 92],
    [392, 130, 100],
    [560, 188, 100],
    [706, 226, 230],
    [994, 180, 126],
    [1184, 136, 90],
    [1336, 166, 70],
    [1476, 208, 158],
    [1688, 188, 94],
    [1844, 210, 420],
  ],
  balconies: [
    [745, 165, 74],
    [866, 123, 82],
    [1520, 144, 76],
  ],
  crabs: [301, 754, 813, 1535],
  pods: [1066],
  air: [
    [466, 84],
    [1230, 86],
    [1702, 121],
  ],
  spikes: [
    [843, 32],
    [1578, 24],
  ],
  hearts: [898, 1728],
  signs: [{ x: 132, y: 126, text: 'Echodash' }],
}

const furnace: Course = {
  path: [
    [0, 214, 250],
    [304, 192, 156],
    [520, 144, 114],
    [694, 164, 88],
    [844, 216, 238],
    [1144, 190, 152],
    [1366, 148, 116],
    [1546, 206, 238],
    [1848, 176, 82],
    [1996, 214, 404],
  ],
  balconies: [
    [354, 132, 76],
    [868, 154, 82],
    [998, 122, 72],
    [1636, 146, 80],
  ],
  crabs: [198, 913, 1028, 1216, 1618],
  pods: [386, 1428, 1742],
  air: [
    [724, 101],
    [1114, 128],
  ],
  spikes: [
    [128, 26],
    [972, 36],
    [1660, 32],
  ],
  hearts: [1026, 1886],
  signs: [],
}

const slag: Course = {
  path: [
    [0, 186, 158],
    [228, 212, 86],
    [386, 172, 106],
    [550, 136, 74],
    [700, 166, 104],
    [882, 210, 204],
    [1158, 186, 96],
    [1320, 148, 78],
    [1470, 186, 92],
    [1632, 226, 226],
    [1924, 188, 110],
    [2100, 206, 430],
  ],
  balconies: [
    [404, 110, 76],
    [910, 152, 76],
    [1044, 122, 82],
    [1696, 162, 108],
  ],
  crabs: [268, 752, 1044, 1682],
  pods: [444, 1514, 1980],
  air: [
    [628, 89],
    [1208, 124],
    [1810, 110],
  ],
  spikes: [
    [950, 40],
    [1740, 38],
  ],
  hearts: [780, 1820],
  signs: [],
}

const ascent: Course = {
  path: [
    [0, 228, 170],
    [230, 182, 92],
    [384, 134, 98],
    [554, 104, 112],
    [732, 156, 86],
    [896, 208, 172],
    [1136, 170, 102],
    [1304, 126, 80],
    [1458, 106, 94],
    [1634, 166, 92],
    [1800, 214, 150],
    [2014, 170, 114],
    [2192, 214, 426],
  ],
  balconies: [
    [238, 122, 70],
    [934, 146, 84],
    [1848, 152, 84],
    [1990, 108, 80],
  ],
  crabs: [282, 776, 1182, 1844],
  pods: [604, 1674, 2072],
  air: [
    [446, 88],
    [1006, 98],
    [1342, 82],
  ],
  spikes: [
    [954, 44],
    [1882, 32],
  ],
  hearts: [1022, 1508],
  signs: [],
}

const crown: Course = {
  path: [
    [0, 214, 176],
    [238, 168, 100],
    [410, 200, 164],
    [634, 156, 84],
    [788, 114, 86],
    [958, 158, 78],
    [1112, 216, 172],
    [1350, 172, 78],
    [1496, 132, 96],
    [1664, 158, 86],
    [1832, 214, 192],
    [2086, 170, 90],
    [2244, 134, 78],
    [2396, 210, 398],
  ],
  balconies: [
    [448, 136, 88],
    [1140, 154, 70],
    [1262, 110, 78],
    [1872, 152, 98],
  ],
  crabs: [288, 672, 1160, 1708],
  pods: [528, 1548, 1976],
  air: [
    [420, 98],
    [1016, 102],
    [1360, 92],
    [2096, 102],
  ],
  spikes: [
    [456, 30],
    [1204, 42],
    [1898, 34],
  ],
  hearts: [828, 1870],
  signs: [],
}

const routes = [coast, breakers, null, furnace, slag, null, ascent, crown, null]

function arena(zone: number): Terrain {
  const ledges: Span[][] = [
    [
      [56, 166, 92],
      [330, 166, 92],
    ],
    [
      [14, 176, 82],
      [194, 156, 90],
      [384, 176, 82],
    ],
    [
      [60, 158, 74],
      [202, 182, 76],
      [346, 158, 74],
    ],
  ]
  const [x, y, w] = ledges[zone][0]
  return {
    width: 480,
    platforms: [{ x: 0, y: 222, w: 480, h: 48 }, ...ledges[zone].map(([x, y, w]) => ({ x, y, w, h: 16 }))],
    pickups: [{ x: x + w / 2, y: y - 16, kind: 'heart' }],
    spikes: [],
    enemies: [],
    signs: [],
  }
}

export function terrain(stage: number, seed: number): Terrain {
  const zone = Math.floor(stage / 3)
  const course = routes[stage]
  if (!course) return arena(zone)

  let state = (seed ^ Math.imul(stage + 1, 0x9e3779b9)) >>> 0
  const roll = (n: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor((state * n) / 4294967296)
  }

  // The authored gaps are the widest possible. A seed can extend a landing
  // towards the next one, never pull it away. Keep the tutorial jumps stable.
  const platforms = course.path.map(([x, top, width], i) => {
    const fixed = i === 0 || i === course.path.length - 1 || (stage === 0 && x < 480)
    const y = fixed ? top : top + roll(7) - 3
    const w = fixed ? width : width + roll(7) * 2
    return { x, y, w, h: y < 176 ? 18 : 270 - y }
  })
  if (stage % 3 === 1) {
    // One uninterrupted climb after the entry platform.
    const tower = platforms[1]
    tower.y = 91 + zone * 4
    tower.h = 270 - tower.y
  }
  const final = platforms[platforms.length - 1]
  const width = final.x + final.w
  const floor = (x: number) => platforms.find((p) => p.x <= x && x < p.x + p.w)!.y
  const enemies: Terrain['enemies'] = []
  const pickups: Terrain['pickups'] = []
  const spikes = course.spikes.map(([x, w]) => ({ x, y: floor(x), w }))

  const patrol = (x: number, kind: 'crab' | 'pod', elite = false) => {
    enemies.push({ x, y: floor(x) - (kind === 'crab' ? 9 : 11), kind, elite })
  }
  for (const x of course.crabs) patrol(x, 'crab')
  for (const x of course.pods) patrol(x, 'pod')
  for (const [x, y] of course.air) {
    enemies.push({ x, y, kind: stage > 0 && roll(3) <= zone ? 'wasp' : 'drone' })
  }
  for (const x of course.hearts) pickups.push({ x, y: floor(x) - 16, kind: 'heart' })

  // Alternating runs of three chips sketch a jump over the water. Leave the
  // second half of a steep drop empty to make the landing readable.
  const coin = (x: number, y: number) => pickups.push({ x, y, kind: 'coin' })
  const alternate = roll(2)
  for (let i = 1; i < platforms.length; i++) {
    const left = platforms[i - 1],
      right = platforms[i]
    if (i > 2 && i % 2 === alternate) continue
    const mid = Math.round((left.x + left.w + right.x) / 2)
    if (left.y - right.y >= 34) {
      coin(mid - 21, left.y - 44)
      coin(mid, right.y - 16)
      coin(mid + 21, right.y - 30)
    } else {
      const top = Math.min(left.y, right.y) - 35
      coin(mid - 21, top + 12)
      coin(mid, top)
      if (right.y - left.y < 48) coin(mid + 21, top + 12)
    }
  }
  for (const x of [70, 90, 110]) coin(x, platforms[0].y - 16)

  // Elevated detours. Every second isolated ledge holds a gem. The other
  // reward shifts between runs without moving the start or the gate.
  const bonus = roll(course.balconies.length)
  course.balconies.forEach(([left, y, w], i) => {
    const x = left + roll(7) * 4 - 12
    platforms.push({ x, y, w, h: 16 })
    const mid = x + w / 2
    if (i % 2 === 0 || i === bonus || course.balconies.length === 2) {
      pickups.push({ x: mid, y: y - 17, kind: 'gem' })
    } else coin(mid, y - 17)
    coin(mid - 22, y - 17)
    coin(mid + 22, y - 17)
  })

  // Keep space for a landing before the sentry. Two shelves let the player
  // change sides above the arena, leaving the entire ground route clear.
  platforms.push(
    { x: final.x + 40, y: final.y - 61, w: 84, h: 16 },
    { x: width - 136, y: final.y - 56, w: 72, h: 16 },
  )
  patrol(final.x + 122, 'crab')
  patrol(width - 152, stage % 2 === 0 ? 'crab' : 'pod', true)
  enemies.push({ x: width - 206, y: 110, kind: zone === 2 ? 'wasp' : 'drone' })

  if (stage > 0) {
    enemies.push({ kind: 'sniper', x: width - 316, y: 79 })
    const unit = enemies.find((e) => e.kind === 'pod' && !e.elite)
    if (unit) unit.kind = 'sentry'
    if (zone > 0) enemies.push({ kind: 'manta', x: zone === 1 ? 620 : 760, y: 59 })
  }
  // The gate's support is always the last entry, even below arena shelves.
  platforms.sort((a, b) => a.x + a.w - (b.x + b.w))
  return { width, platforms, pickups, spikes, enemies, signs: course.signs.map((s) => ({ ...s })) }
}
