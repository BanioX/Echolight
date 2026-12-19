import type { Terrain } from './terrain'

type ChapterDoor = {
  x: number
  y: number
  to: number
  needs?: number
  guardian?: boolean
  dashSeal?: boolean
  relays?: number
  ability?: 'air' | 'dash'
  arrival?: { x: number; y: number }
}

export function chapterTerrain(stage: number): Terrain {
  const t: Terrain = {
    width: 1480,
    platforms: [{ x: 0, y: 222, w: 1480, h: 48 }],
    spikes: [],
    pickups: [],
    enemies: [],
    signs: [],
  }
  const shelf = (x: number, y: number, w: number) => t.platforms.push({ x, y, w, h: 16 })
  const foe = (x: number, y: number, kind: Terrain['enemies'][number]['kind'], elite = false) =>
    t.enemies.push({ x, y, kind, ...(elite ? { elite: true } : {}) })

  if (stage === 24) {
    // Hull Yard: spring pads, moving ferry, pull-plug, and Tape 0.
    t.width = 1520
    t.platforms[0] = { x: 0, y: 222, w: 610, h: 48 }
    t.platforms.push({ x: 850, y: 222, w: 670, h: 48 })
    shelf(120, 186, 108)
    shelf(300, 146, 118)
    shelf(480, 186, 104)
    shelf(920, 178, 120)
    shelf(1110, 134, 128)
    shelf(1300, 178, 130)
    t.pads = [{ x: 256, y: 222 }, { x: 1054, y: 222 }]
    t.movers = [{ x: 690, y: 184, w: 82, dx: 64, dy: 0, period: 4.2 }]
    t.plugs = [{ x: 526, y: 186, reward: 'shell' }]
    t.hooks = [{ x: 730, y: 112 }]
    t.tapes = [{ x: 1174, y: 114, id: 0 }]
    foe(350, 210, 'beetle')
    foe(600, 116, 'urchin')
    foe(980, 166, 'beetle')
    foe(1260, 116, 'urchin', true)
    t.pickups.push({ x: 359, y: 128, kind: 'heart' })
  } else if (stage === 25) {
    // Drydock Spires: vertical spring climb, grapple hooks, breakable wall hiding Tape 1.
    t.width = 1600
    shelf(110, 184, 104)
    shelf(290, 122, 114)
    shelf(470, 166, 112)
    shelf(660, 106, 124)
    shelf(860, 160, 118)
    shelf(1060, 114, 126)
    shelf(1280, 164, 122)
    shelf(1410, 114, 120)
    t.spikes.push({ x: 540, y: 222, w: 48 }, { x: 980, y: 222, w: 48 })
    t.pads = [{ x: 248, y: 222, power: -395 }, { x: 616, y: 222, power: -395 }, { x: 1230, y: 222, power: -380 }]
    t.hooks = [{ x: 428, y: 88 }, { x: 822, y: 86 }, { x: 1242, y: 82 }]
    t.barriers = [{ x: 1380, y: 182, w: 18, h: 40 }]
    t.relays = [{ x: 722, y: 76 }, { x: 1470, y: 84 }]
    t.tapes = [{ x: 1455, y: 202, id: 1 }]
    foe(346, 104, 'barnacle')
    foe(720, 146, 'owl')
    foe(1122, 96, 'barnacle')
    foe(1340, 146, 'owl', true)
    t.pickups.push({ x: 919, y: 142, kind: 'heart' }, { x: 1470, y: 96, kind: 'gem' })
  } else if (stage === 26) {
    // Rivet Armory: unlocks Volt Lance (10), storm coils, shortcut to 15 Upper Walk and 34 Cryo Cistern.
    t.width = 1440
    shelf(116, 184, 108)
    shelf(300, 144, 124)
    shelf(500, 184, 118)
    shelf(700, 134, 130)
    shelf(900, 178, 126)
    shelf(1100, 140, 120)
    t.coils = [{ x: 362, y: 222 }, { x: 960, y: 222 }]
    t.plugs = [{ x: 558, y: 184, reward: 'heart' }, { x: 1160, y: 140, reward: 'shell' }]
    t.hooks = [{ x: 644, y: 92 }]
    t.movers = [{ x: 820, y: 168, w: 72, dx: 0, dy: 34, period: 3.6 }]
    foe(400, 120, 'urchin')
    foe(765, 210, 'beetle')
    foe(1040, 110, 'owl')
    foe(1290, 198, 'beetle', true)
    t.pickups.push({ x: 765, y: 116, kind: 'gem' }, { x: 1350, y: 202, kind: 'heart' })
  } else if (stage === 27) {
    // Wreck Basin: Boss Arena — DREDGER (4 phases) + pads, hooks, coil!
    t.width = 480
    shelf(42, 172, 92)
    shelf(346, 172, 92)
    t.pads = [{ x: 88, y: 222, power: -365 }, { x: 392, y: 222, power: -365 }]
    t.hooks = [{ x: 152, y: 110 }, { x: 328, y: 110 }]
    t.coils = [{ x: 240, y: 222 }]
    foe(326, 118, 'dredger', true)
  } else if (stage === 28) {
    // Lantern Reef: floating jellies, spring pads, grapple chains, Tape 3.
    t.width = 1560
    t.platforms[0] = { x: 0, y: 222, w: 540, h: 48 }
    t.platforms.push({ x: 960, y: 222, w: 600, h: 48 })
    shelf(128, 184, 110)
    shelf(310, 146, 118)
    shelf(560, 192, 92)
    shelf(720, 152, 108)
    shelf(880, 190, 82)
    shelf(1060, 148, 126)
    shelf(1260, 112, 120)
    shelf(1420, 166, 110)
    t.pads = [{ x: 492, y: 222, power: -380 }, { x: 1018, y: 222, power: -395 }]
    t.hooks = [{ x: 642, y: 102 }, { x: 842, y: 98 }, { x: 1208, y: 84 }]
    t.movers = [{ x: 774, y: 196, w: 72, dx: 54, dy: 0, period: 3.8 }]
    t.plugs = [{ x: 368, y: 146, reward: 'shell' }]
    t.tapes = [{ x: 1320, y: 92, id: 3 }]
    foe(368, 106, 'jelly')
    foe(774, 108, 'jelly')
    foe(1122, 126, 'barnacle')
    foe(1460, 148, 'jelly', true)
    t.pickups.push({ x: 606, y: 174, kind: 'heart' })
  } else if (stage === 29) {
    // Coral Arch: high/low split route, breakable wall hiding vital Heart Core #2.
    t.width = 1640
    shelf(110, 188, 104)
    shelf(290, 144, 128)
    shelf(490, 108, 122)
    shelf(680, 152, 130)
    shelf(890, 112, 130)
    shelf(1100, 160, 120)
    shelf(1290, 120, 136)
    shelf(1470, 168, 114)
    t.vents = [{ x: 428, y: 98, w: 44, h: 124, period: 3.6, active: 2.5, phase: 0 }]
    t.barriers = [{ x: 1262, y: 182, w: 18, h: 40 }]
    t.plugs = [{ x: 745, y: 152, reward: 'heart' }, { x: 1160, y: 160, reward: 'gem' }]
    t.hooks = [{ x: 842, y: 84 }]
    t.coils = [{ x: 960, y: 222 }]
    foe(354, 122, 'barnacle')
    foe(550, 88, 'owl')
    foe(955, 92, 'jelly')
    foe(1358, 102, 'barnacle', true)
    t.pickups.push({ x: 1360, y: 202, kind: 'vital' }, { x: 551, y: 90, kind: 'shell' })
  } else if (stage === 30) {
    // Choir Basin: 3-bell resonance puzzle + moving ferries + Tape 4.
    t.width = 1500
    t.platforms[0] = { x: 0, y: 222, w: 520, h: 48 }
    t.platforms.push({ x: 980, y: 222, w: 520, h: 48 })
    shelf(120, 180, 112)
    shelf(300, 134, 118)
    shelf(660, 134, 122)
    shelf(1060, 174, 126)
    shelf(1260, 126, 126)
    t.movers = [
      { x: 556, y: 186, w: 78, dx: 48, dy: 0, period: 3.6, phase: 0 },
      { x: 860, y: 182, w: 78, dx: 48, dy: 0, period: 3.6, phase: Math.PI },
    ]
    t.relays = [{ x: 360, y: 102 }, { x: 721, y: 98 }, { x: 1323, y: 94 }]
    t.hooks = [{ x: 721, y: 74 }]
    t.pads = [{ x: 1123, y: 174, power: -340 }]
    t.tapes = [{ x: 721, y: 114, id: 4 }]
    foe(260, 116, 'owl')
    foe(780, 168, 'urchin')
    foe(1180, 108, 'jelly')
    foe(1390, 198, 'owl', true)
    t.pickups.push({ x: 1123, y: 156, kind: 'heart' })
  } else if (stage === 31) {
    // Mirror Gate: calm hub with shortcut back to 16 Bell Gallery + passage to Biome 5.
    t.width = 1120
    shelf(150, 184, 118)
    shelf(360, 146, 134)
    shelf(600, 146, 134)
    shelf(830, 184, 124)
    t.vents = [{ x: 516, y: 106, w: 44, h: 116, period: 4.0, active: 4.0, phase: 0 }]
    t.plugs = [{ x: 426, y: 146, reward: 'shell' }]
    t.relays = [{ x: 667, y: 116 }]
    t.pickups.push({ x: 892, y: 166, kind: 'heart' })
  } else if (stage === 32) {
    // Glacial Relay: unlocks Tide Nova (11), breakable barriers, Tape 5.
    t.width = 1480
    shelf(110, 186, 108)
    shelf(290, 148, 118)
    shelf(480, 186, 114)
    shelf(680, 126, 132)
    shelf(890, 174, 120)
    shelf(1090, 132, 126)
    shelf(1280, 174, 128)
    t.barriers = [{ x: 618, y: 182, w: 18, h: 40 }, { x: 1020, y: 182, w: 18, h: 40 }]
    t.vents = [{ x: 426, y: 104, w: 44, h: 118, period: 3.4, active: 2.3, phase: 0 }]
    t.pads = [{ x: 840, y: 222, power: -380 }]
    t.coils = [{ x: 538, y: 186 }]
    t.tapes = [{ x: 1152, y: 112, id: 5 }]
    foe(350, 210, 'beetle')
    foe(746, 106, 'urchin')
    foe(950, 152, 'beetle')
    foe(1344, 154, 'urchin', true)
    t.pickups.push({ x: 746, y: 108, kind: 'heart' }, { x: 1344, y: 156, kind: 'shell' })
  } else if (stage === 33) {
    // Frost Gallery: moving ferry gauntlet + spring pads + hooks.
    t.width = 1620
    t.platforms[0] = { x: 0, y: 222, w: 420, h: 48 }
    t.platforms.push({ x: 1180, y: 222, w: 440, h: 48 })
    shelf(120, 182, 110)
    shelf(560, 148, 108)
    shelf(880, 142, 114)
    shelf(1260, 178, 126)
    shelf(1420, 134, 128)
    t.movers = [
      { x: 456, y: 192, w: 80, dx: 44, dy: 0, period: 3.4, phase: 0 },
      { x: 720, y: 170, w: 82, dx: 0, dy: 42, period: 3.6, phase: 0.7 },
      { x: 1044, y: 188, w: 80, dx: 48, dy: 0, period: 3.4, phase: 1.4 },
    ]
    t.pads = [{ x: 614, y: 148, power: -350 }, { x: 937, y: 142, power: -350 }]
    t.hooks = [{ x: 540, y: 92 }, { x: 820, y: 84 }, { x: 1140, y: 92 }]
    t.plugs = [{ x: 1322, y: 178, reward: 'gem' }]
    foe(330, 116, 'jelly')
    foe(614, 108, 'owl')
    foe(937, 102, 'jelly')
    foe(1484, 112, 'owl', true)
    t.pickups.push({ x: 1484, y: 116, kind: 'heart' })
  } else if (stage === 34) {
    // Cryo Cistern: 2-coil storm puzzle, vital Heart Core #3, shortcut back to 26 Rivet Armory.
    t.width = 1360
    shelf(110, 184, 118)
    shelf(320, 138, 132)
    shelf(560, 112, 140)
    shelf(800, 148, 130)
    shelf(1020, 184, 128)
    t.coils = [{ x: 386, y: 138 }, { x: 864, y: 148 }]
    t.relays = [{ x: 630, y: 84 }, { x: 1180, y: 132 }]
    t.vents = [{ x: 256, y: 102, w: 44, h: 120, period: 3.6, active: 2.5, phase: 0 }]
    t.plugs = [{ x: 1084, y: 184, reward: 'shell' }]
    t.barriers = [{ x: 520, y: 182, w: 18, h: 40 }]
    foe(470, 210, 'beetle')
    foe(690, 198, 'urchin')
    foe(960, 116, 'jelly', true)
    t.pickups.push({ x: 630, y: 202, kind: 'vital' }, { x: 386, y: 120, kind: 'heart' })
  } else if (stage === 35) {
    // Cryo Vault: Boss Arena — LEVIATHAN (4 phases) + 2 bells, 2 movers, 2 hooks.
    t.width = 480
    shelf(38, 174, 86)
    shelf(356, 174, 86)
    t.movers = [
      { x: 138, y: 188, w: 58, dx: 0, dy: 24, period: 3.6, phase: 0 },
      { x: 284, y: 188, w: 58, dx: 0, dy: 24, period: 3.6, phase: Math.PI },
    ]
    t.relays = [{ x: 81, y: 140 }, { x: 399, y: 140 }]
    t.hooks = [{ x: 158, y: 108 }, { x: 322, y: 108 }]
    foe(320, 116, 'leviathan', true)
  } else if (stage === 36) {
    // Abyssal Descent: all toys combined + Tape 6.
    t.width = 1580
    t.platforms[0] = { x: 0, y: 222, w: 560, h: 48 }
    t.platforms.push({ x: 1040, y: 222, w: 540, h: 48 })
    shelf(120, 182, 112)
    shelf(320, 134, 122)
    shelf(640, 166, 118)
    shelf(830, 124, 118)
    shelf(1140, 172, 124)
    shelf(1330, 130, 126)
    t.vents = [{ x: 258, y: 98, w: 44, h: 124, period: 3.4, active: 2.3, phase: 0 }]
    t.pads = [{ x: 512, y: 222, power: -390 }, { x: 992, y: 222, power: -390 }]
    t.movers = [{ x: 760, y: 196, w: 72, dx: 52, dy: 0, period: 3.4 }]
    t.hooks = [{ x: 590, y: 94 }, { x: 1044, y: 90 }]
    t.coils = [{ x: 1200, y: 172 }]
    t.plugs = [{ x: 380, y: 134, reward: 'heart' }]
    t.tapes = [{ x: 1392, y: 110, id: 6 }]
    foe(380, 96, 'owl')
    foe(700, 146, 'jelly')
    foe(900, 104, 'angler')
    foe(1420, 198, 'angler', true)
    t.pickups.push({ x: 889, y: 106, kind: 'shell' })
  } else if (stage === 37) {
    // Silent Trench: multi-tool gauntlet, breakable barrier -> Tape 7 (8/8!).
    t.width = 1660
    shelf(110, 186, 112)
    shelf(300, 142, 124)
    shelf(510, 106, 128)
    shelf(720, 152, 130)
    shelf(940, 114, 128)
    shelf(1160, 158, 126)
    shelf(1380, 120, 130)
    t.spikes.push({ x: 640, y: 222, w: 48 }, { x: 1090, y: 222, w: 48 })
    t.barriers = [{ x: 1310, y: 182, w: 18, h: 40 }]
    t.relays = [{ x: 574, y: 76 }, { x: 1004, y: 84 }, { x: 1445, y: 90 }]
    t.pads = [{ x: 460, y: 222, power: -395 }, { x: 892, y: 222, power: -395 }]
    t.hooks = [{ x: 676, y: 82 }, { x: 1120, y: 84 }]
    t.coils = [{ x: 785, y: 152 }]
    t.plugs = [{ x: 362, y: 142, reward: 'shell' }]
    t.tapes = [{ x: 1460, y: 202, id: 7 }]
    foe(362, 210, 'beetle')
    foe(574, 178, 'urchin')
    foe(785, 112, 'owl')
    foe(1223, 136, 'angler', true)
    t.pickups.push({ x: 785, y: 134, kind: 'heart' })
  } else if (stage === 38) {
    // Lighthouse Root: serene sanctuary before the final showdown.
    t.width = 1040
    shelf(160, 184, 120)
    shelf(380, 146, 132)
    shelf(620, 146, 132)
    shelf(830, 184, 122)
    t.vents = [{ x: 534, y: 102, w: 44, h: 120, period: 4.0, active: 4.0, phase: 0 }]
    t.hooks = [{ x: 556, y: 86 }]
    t.plugs = [{ x: 446, y: 146, reward: 'shell' }]
    t.relays = [{ x: 890, y: 152 }]
    t.pickups.push({ x: 686, y: 128, kind: 'heart' }, { x: 890, y: 166, kind: 'gem' })
  } else if (stage === 39) {
    // Abyssal Core: Grand Finale Boss Arena — MONOLITH (5 phases) + ALL toys!
    t.width = 480
    shelf(38, 172, 90)
    shelf(352, 172, 90)
    t.vents = [{ x: 218, y: 92, w: 44, h: 130, period: 4.6, active: 2.9, phase: 0.4 }]
    t.pads = [{ x: 72, y: 222, power: -365 }, { x: 408, y: 222, power: -365 }]
    t.hooks = [{ x: 144, y: 108 }, { x: 336, y: 108 }]
    t.relays = [{ x: 83, y: 138 }, { x: 397, y: 138 }]
    t.coils = [{ x: 186, y: 222 }]
    foe(324, 114, 'monolith', true)
  }
  if (![24, 28, 30, 33, 36].includes(stage)) t.platforms[0].w = t.width
  return t
}

export function chapterDoors(stage: number): ChapterDoor[] {
  const door = (x: number, y: number, to: number, extra: Partial<ChapterDoor> = {}): ChapterDoor => ({ x, y, to, ...extra })
  switch (stage) {
    case 24:
      return [
        door(8, 222, 20, { arrival: { x: 1244, y: 124 } }),
        door(1480, 222, 25, { arrival: { x: 48, y: 222 } }),
      ]
    case 25:
      return [
        door(8, 222, 24, { arrival: { x: 1480, y: 222 } }),
        door(1560, 222, 26, { relays: 2, arrival: { x: 48, y: 222 } }),
      ]
    case 26:
      return [
        door(8, 222, 25, { arrival: { x: 1560, y: 222 } }),
        door(1180, 222, 15, { arrival: { x: 306, y: 156 } }),
        door(720, 222, 34, { needs: 34, arrival: { x: 1120, y: 222 } }),
        door(1400, 222, 27, { guardian: true, arrival: { x: 56, y: 222 } }),
      ]
    case 27:
      return []
    case 28:
      return [
        door(8, 222, 21, { arrival: { x: 766, y: 112 } }),
        door(1520, 222, 29, { arrival: { x: 48, y: 222 } }),
      ]
    case 29:
      return [
        door(8, 222, 28, { arrival: { x: 1520, y: 222 } }),
        door(1600, 222, 30, { arrival: { x: 48, y: 222 } }),
      ]
    case 30:
      return [
        door(8, 222, 29, { arrival: { x: 1600, y: 222 } }),
        door(1460, 222, 31, { relays: 3, arrival: { x: 48, y: 222 } }),
      ]
    case 31:
      return [
        door(8, 222, 30, { arrival: { x: 1460, y: 222 } }),
        door(960, 222, 16, { arrival: { x: 680, y: 222 } }),
        door(1080, 222, 32, { relays: 1, arrival: { x: 48, y: 222 } }),
      ]
    case 32:
      return [
        door(8, 222, 31, { arrival: { x: 1080, y: 222 } }),
        door(1440, 222, 33, { arrival: { x: 48, y: 222 } }),
      ]
    case 33:
      return [
        door(8, 222, 32, { arrival: { x: 1440, y: 222 } }),
        door(1580, 222, 34, { arrival: { x: 48, y: 222 } }),
      ]
    case 34:
      return [
        door(8, 222, 33, { arrival: { x: 1580, y: 222 } }),
        door(1120, 222, 26, { arrival: { x: 720, y: 222 } }),
        door(1320, 222, 35, { relays: 2, arrival: { x: 56, y: 222 } }),
        door(1220, 222, 36, { needs: 35, arrival: { x: 48, y: 222 } }),
      ]
    case 35:
      return []
    case 36:
      return [
        door(8, 222, 34, { arrival: { x: 1220, y: 222 } }),
        door(1540, 222, 37, { arrival: { x: 48, y: 222 } }),
      ]
    case 37:
      return [
        door(8, 222, 36, { arrival: { x: 1540, y: 222 } }),
        door(1620, 222, 38, { relays: 3, arrival: { x: 48, y: 222 } }),
      ]
    case 38:
      return [
        door(8, 222, 37, { arrival: { x: 1620, y: 222 } }),
        door(992, 222, 39, { relays: 1, arrival: { x: 56, y: 222 } }),
      ]
    case 39:
      return []
    default:
      return []
  }
}

export const chapterNames: Record<number, [string, string]> = {
  24: ['Kielhof', 'Hull Yard'],
  25: ['Trockendock', 'Drydock Spires'],
  26: ['Nietwerk', 'Rivet Armory'],
  27: ['Wrackdock', 'Wreck Basin'],
  28: ['Laternenriff', 'Lantern Reef'],
  29: ['Korallenbogen', 'Coral Arch'],
  30: ['Chorbecken', 'Choir Basin'],
  31: ['Spiegeltor', 'Mirror Gate'],
  32: ['Eisrelais', 'Glacial Relay'],
  33: ['Frostgalerie', 'Frost Gallery'],
  34: ['Eiszisterne', 'Cryo Cistern'],
  35: ['Eiskaverne', 'Cryo Vault'],
  36: ['Abgrundschacht', 'Abyssal Descent'],
  37: ['Stiller Graben', 'Silent Trench'],
  38: ['Turmfundament', 'Lighthouse Root'],
  39: ['Tiefster Grund', 'Abyssal Core'],
}

export const chapterStories: Record<number, [string, string]> = {
  24: [
    '„In der versunkenen Werft federn alte Pontons noch immer. Probier die Sprungpolster aus.“',
    '“Old pontoons still bounce down in the shipyard. Test the spring pads across the bay.”',
  ],
  25: [
    '„Die Risswände halten kaum noch. Ein Dash oder die Peitsche legt den alten Gang frei.“',
    '“The cracked bulkheads barely hold. A dash or the whip breaks open the old passage.”',
  ],
  26: [
    '„Hier bauten wir die Blitzlanze. Sie lädt Stromspulen aus der Ferne und führt zum Gang hoch.“',
    '“We built the volt lance here. It charges coils from afar and links back up to the walk.”',
  ],
  27: [
    '„Der Bagger bewacht das Dock. Nutze Sprungpolster, Zuganker und die Spule in der Mitte.“',
    '“The dredger guards the basin. Use the spring pads, grapple hooks, and center storm coil.”',
  ],
  28: [
    '„Unter dem Riff leuchten Quallen den Weg. Mit dem Lasso fliegst du über die Strömung.“',
    '“Jellies light the way under the reef. Ride the grapple rings across the current.”',
  ],
  29: [
    '„Hinter dem brüchigen Schott liegt noch ein Resonanzherz. Schau dich genau unten um.“',
    '“Behind the brittle bulkhead waits another resonance heart. Check the lower ledge.”',
  ],
  30: [
    '„Drei Glocken über dem Becken. Schlag alle an, damit sich das Spiegeltor öffnet.“',
    '“Three bells hang across the basin. Ring every one to open the mirror gate.”',
  ],
  31: [
    '„Ein ruhiger Knotenpunkt zurück zur Galerie – und der Einstieg ins tiefe Eisrelais.“',
    '“A quiet junction back to the gallery—and the entrance down to the glacial relay.”',
  ],
  32: [
    '„Nimm den Gezeitenstoß mit. Er räumt Schüsse rund um dich weg und sprengt Eisschotten.“',
    '“Take the tide nova. It clears shots around you and shatters frozen bulkheads.”',
  ],
  33: [
    '„Fähren, Polster und Anker arbeiten im Takt. Bleib in Bewegung und vertraue dem Rhythmus.“',
    '“Ferries, pads, and anchors move on one beat. Keep flowing and trust the rhythm.”',
  ],
  34: [
    '„Beide Stromspulen verbinden die Zisterne mit dem Nietwerk. Der Weg zum Vault ist nah.“',
    '“Both coils link the cistern back to the armory. The vault guardian waits just ahead.”',
  ],
  35: [
    '„Der Leviathan singt aus Eis. Die Fähren und Seitenglocken geben dir Luft zum Ausweichen.“',
    '“The leviathan sings through ice. Use the moving ferries and side bells for breathing room.”',
  ],
  36: [
    '„Jetzt geht es ganz hinunter. Alle Werkzeuge greifen hier ineinander.“',
    '“Now all the way down. Every tool you found comes together in this shaft.”',
  ],
  37: [
    '„Der stille Graben birgt unser letztes Band. Hör genau hin, bevor du weitergehst.“',
    '“The silent trench hides our final tape. Listen carefully before moving on.”',
  ],
  38: [
    '„Das Fundament des Leuchtturms. Atme durch – darunter schlägt das Herz der Station.“',
    '“The root of the lighthouse. Catch your breath—the heart of the station beats below.”',
  ],
  39: [
    '„Drei kurze Schläge, einer lang. Zünde den Monolith – und bring das Licht ganz nach Hause.“',
    '“Three short knocks, one long. Wake the monolith—and carry the light all the way home.”',
  ],
}

export const chapterObjectives: Record<number, [string, string]> = {
  24: ['Nutze Sprungpolster und Fähre ins Trockendock.', 'Use spring pads and the ferry to reach Drydock Spires.'],
  25: ['Schlag beide Glocken an und öffne das Nietwerk.', 'Ring both bells to unlock the Rivet Armory.'],
  26: ['Erkunde das Nietwerk. Der Bagger wartet im Wrackdock.', 'Explore the armory. The dredger waits in Wreck Basin.'],
  27: ['Besiege den Bagger mit Polstern, Ankern und Spule.', 'Defeat the dredger using pads, hooks, and the coil.'],
  28: ['Schwinge über das Laternenriff zum Korallenbogen.', 'Swing across Lantern Reef to the Coral Arch.'],
  29: ['Brich die Risswand für das zweite Resonanzherz.', 'Break the cracked wall for the second resonance heart.'],
  30: ['Schlag alle drei Beckenglocken für das Spiegeltor.', 'Ring all three basin bells to open the Mirror Gate.'],
  31: ['Öffne die Rückroute zur Galerie oder geh ins Eisrelais.', 'Unlock the gallery shortcut or enter Glacial Relay.'],
  32: ['Teste den Gezeitenstoß an Risswänden und Spulen.', 'Test Tide Nova against cracked walls and storm coils.'],
  33: ['Überquere die Fähren der Frostgalerie.', 'Cross the moving ferries of the Frost Gallery.'],
  34: ['Lade beide Spulen, schlag beide Glocken an.', 'Charge both coils and ring both cistern bells.'],
  35: ['Besiege den Leviathan, um den Abgrund zu öffnen.', 'Defeat the leviathan to open Abyssal Descent.'],
  36: ['Kombiniere Aufwinde, Fähren und Anker im Schacht.', 'Combine updrafts, ferries, and hooks down the shaft.'],
  37: ['Schlag drei Grabenglocken an und finde Band 08.', 'Ring three trench bells and find Tape 08.'],
  38: ['Erhole dich und öffne den Tiefsten Grund.', 'Recover here and unlock the Abyssal Core.'],
  39: ['Besiege den Monolith mit allen deinen Werkzeugen.', 'Defeat the monolith using every tool in your kit.'],
}
