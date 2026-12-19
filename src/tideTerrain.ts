import type { Terrain } from './terrain'

type Pickup = Terrain['pickups'][number]['kind']

// Flutkammer. The two low steps are within a single jump of the deck.
// Cross the upper pair by dash or drop between them to change sides.
function chamber(): Terrain {
  return {
    width: 480,
    platforms: [
      { x: 0, y: 222, w: 480, h: 48 },
      { x: 42, y: 186, w: 68, h: 16 },
      { x: 148, y: 134, w: 62, h: 16 },
      { x: 270, y: 134, w: 62, h: 16 },
      { x: 370, y: 186, w: 68, h: 16 },
    ],
    pickups: [
      { x: 178, y: 117, kind: 'shell' },
      { x: 404, y: 169, kind: 'heart' },
    ],
    enemies: [],
    spikes: [],
    signs: [],
  }
}

export function tideTerrain(stage: number, seed: number): Terrain {
  if (stage === 11) return chamber()
  const map: Terrain = { width: 0, platforms: [], spikes: [], enemies: [], pickups: [], signs: [] }
  let state = seed ^ Math.imul(stage, 0x9e3779b9)
  // Extend the downstream end only. The authored gaps are the worst case.
  function pier(x: number, y: number, w: number, fixed = false) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    if (!fixed) w += (state >>> 29) * 2
    map.platforms.push({ x, y, w, h: 270 - y })
    map.width = x + w
  }
  function loot(x: number, y: number, kind: Pickup = 'coin') {
    map.pickups.push({ x, y, kind })
  }
  function shelf(x: number, y: number, w: number, reward?: Pickup) {
    map.platforms.push({ x, y, w, h: 16 })
    if (reward) {
      const mid = x + w / 2
      loot(mid - 22, y - 17)
      loot(mid, y - 17, reward)
      loot(mid + 22, y - 17)
    }
  }
  function floor(x: number) {
    return map.platforms.find((p) => p.y + p.h === 270 && p.x <= x && x < p.x + p.w)!.y
  }
  function teeth(x: number, w: number) {
    map.spikes.push({ x, y: floor(x), w })
  }
  function guard(x: number, kind: 'skater' | 'sentry' | 'pod' | 'crab', elite = false) {
    const offset = kind === 'skater' ? 10 : kind === 'crab' ? 9 : 11
    map.enemies.push({ x, y: floor(x) - offset, kind, elite })
  }
  function flyer(x: number, y: number, kind: 'prism' | 'sniper' | 'wasp' | 'manta', elite = false) {
    map.enemies.push({ x, y, kind, elite })
  }
  // Coin runs trace either a jump apex or the face of a climb.
  function arc(x: number, y: number) {
    loot(x - 22, y + 11)
    loot(x, y)
    loot(x + 22, y + 11)
  }
  function climb(x: number, y: number) {
    for (const offset of [6, 29, 52]) loot(x - 17, y + offset)
  }

  if (stage === 9) {
    // Sturmdeich. The broken upper walkway clears the first spike bed.
    pier(0, 214, 172, true)
    pier(244, 176, 154)
    pier(472, 222, 296)
    shelf(500, 162, 72, 'gem')
    shelf(646, 114, 76, 'shell')
    arc(208, 144)
    teeth(576, 48)
    guard(342, 'skater')
    guard(692, 'sentry')
    flyer(608, 75, 'prism')

    // Drop through the broken deck to discharge the battery under the guns.
    pier(838, 104, 116)
    climb(838, 104)
    shelf(1018, 154, 72)
    shelf(1000, 222, 94, 'battery')
    pier(1158, 210, 276)
    teeth(1250, 44)
    shelf(1234, 148, 86, 'gem')
    flyer(970, 64, 'wasp')
    guard(1210, 'pod')
    flyer(1328, 78, 'sniper')
    guard(1374, 'skater')
    loot(1418, 194, 'heart')

    pier(1508, 168, 98)
    pier(1682, 126, 118)
    shelf(1870, 178, 90)
    arc(1470, 136)
    arc(1644, 94)
    guard(1740, 'crab')
    flyer(1850, 78, 'manta')

    // Two short hurdles with a safe pocket in between, or take the high road.
    pier(2040, 222, 290)
    teeth(2114, 40)
    teeth(2228, 36)
    shelf(2072, 162, 78)
    shelf(2208, 112, 74, 'gem')
    loot(2190, 206, 'heart')
    guard(2298, 'skater')
    flyer(2174, 76, 'prism')
    pier(2400, 104, 100)
    climb(2400, 104)
    shelf(2568, 152, 84)
    flyer(2550, 72, 'wasp')

    shelf(2810, 154, 84)
    shelf(2936, 104, 72, 'gem')
    shelf(3090, 156, 70)
    pier(2724, 214, 486, true)
    guard(2856, 'pod')
    flyer(3020, 70, 'prism')
    guard(3050, 'skater', true)
    map.signs.push({ x: 1054, y: 120, text: '↓ Unter Deck' })
  } else {
    // Glockenriff. The narrow towers interrupt three long descents.
    pier(0, 222, 154, true)
    pier(220, 96, 86)
    climb(220, 96)
    shelf(384, 146, 82)
    shelf(370, 216, 94, 'shell')
    pier(544, 210, 220)
    teeth(634, 48)
    guard(586, 'skater')
    guard(724, 'sentry')
    flyer(418, 84, 'prism')
    shelf(620, 148, 76, 'gem')

    shelf(832, 166, 76)
    pier(984, 222, 78)
    loot(1020, 206, 'heart')
    flyer(924, 76, 'sniper')
    pier(1134, 100, 90)
    climb(1134, 100)
    guard(1192, 'pod')
    shelf(1294, 138, 86)
    shelf(1290, 208, 86, 'battery')

    // The central bell has three tiers. A dive from the crown lands
    // on the skater in the narrow channel between the two spike beds.
    pier(1458, 218, 378)
    teeth(1524, 62)
    teeth(1708, 62)
    shelf(1506, 158, 82)
    shelf(1614, 98, 72, 'gem')
    shelf(1700, 158, 82)
    guard(1492, 'crab')
    guard(1648, 'skater')
    guard(1802, 'pod')
    flyer(1470, 74, 'manta')
    flyer(1814, 78, 'prism')

    shelf(1910, 174, 84)
    pier(2072, 128, 74)
    arc(1874, 132)
    arc(2034, 94)
    guard(2110, 'sentry')
    shelf(2220, 192, 74, 'heart')
    flyer(2250, 84, 'wasp')
    pier(2370, 230, 236)
    teeth(2454, 64)
    guard(2412, 'skater')
    guard(2566, 'skater')
    shelf(2446, 168, 82, 'gem')
    flyer(2600, 84, 'sniper')
    pier(2678, 96, 68)
    climb(2678, 96)
    shelf(2824, 166, 86)
    shelf(2834, 228, 82, 'gem')

    // The prism moves over an open central lane between the firing steps.
    shelf(3040, 162, 82)
    shelf(3146, 110, 64)
    shelf(3350, 162, 64)
    pier(2986, 222, 452, true)
    guard(3090, 'skater')
    guard(3322, 'pod')
    flyer(3276, 110, 'prism', true)
  }
  for (const x of [68, 88, 108]) loot(x, map.platforms[0].y - 16)
  return map
}
