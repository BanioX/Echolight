import type { Terrain } from './terrain'
import { chapterDoors, chapterNames, chapterObjectives, chapterStories, chapterTerrain } from './lowChapters'

type Door = {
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

// Low Signal is a connected set of scrolling landmarks. Safe ground remains
// available for recovery while upper routes ask for the newly learned moves.
export function lowTerrain(stage: number, seed: number): Terrain {
  if (stage >= 24 && stage <= 39) return chapterTerrain(stage)
  let state = (seed ^ Math.imul(stage + 1, 0x9e3779b9)) >>> 0
  const roll = (n: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor((state * n) / 4294967296)
  }
  const t: Terrain = {
    width: 1000,
    platforms: [{ x: 0, y: 222, w: 1000, h: 48 }],
    spikes: [],
    pickups: [],
    enemies: [],
    signs: [],
  }
  const shelf = (x: number, y: number, w: number) => t.platforms.push({ x, y, w, h: 16 })
  const enemy = (x: number, y: number, kind: Terrain['enemies'][number]['kind'], elite = false) =>
    t.enemies.push({ x, y, kind, ...(elite ? { elite: true } : {}) })

  // The first room keeps its safe shoreline. A low step makes the first jump
  // useful and the hidden dash seal sits beyond the familiar pier.
  if (stage === 12) {
    t.width = 1000
    shelf(280, 198, 98)
    shelf(648, 198, 84)
    shelf(778, 184, 64)
    shelf(900, 198, 78)
    t.pickups.push({ x: 690, y: 178, kind: 'heart' })
  } else if (stage === 13) {
    t.width = 1400
    shelf(124, 190, 96)
    shelf(286, 158, 110)
    shelf(476, 128, 100)
    shelf(690, 154, 124)
    shelf(866, 124, 98)
    shelf(1032, 92, 108)
    shelf(1274, 148, 90)
    // Two small steps above the main ledges lead to a drop back onto the route.
    shelf(606, 97, 54)
    shelf(684, 68, 62)
    enemy(1100, 80, 'pod', true)
    t.pickups.push({ x: 1086, y: 74, kind: 'heart' }, { x: 715, y: 50, kind: 'gem' }, { x: 210, y: 104, kind: 'shell' })
    t.plugs = [{ x: 260, y: 222, reward: 'gem' }]
    t.hooks = [{ x: 430, y: 120 }]
  } else if (stage === 14) {
    t.width = 1500
    shelf(112, 190, 104)
    shelf(264, 158, 96)
    shelf(448, 128, 108)
    shelf(654, 150, 106)
    shelf(850, 120, 96)
    shelf(1060, 188, 90)
    shelf(1170, 154, 60)
    shelf(1262, 124, 112)
    t.enemies.push({ x: 165, y: 172, kind: 'eel' }, { x: 480, y: 82, kind: 'chime' }, { x: 884, y: 105, kind: 'eel' })
    t.pickups.push({ x: 1308, y: 108, kind: 'air' }, { x: 1400, y: 206, kind: 'heart' })
    t.coils = [{ x: 340, y: 222 }]
  } else if (stage === 15) {
    t.width = 1400
    shelf(88, 186, 96)
    shelf(256, 156, 94)
    shelf(444, 126, 104)
    shelf(640, 156, 90)
    shelf(830, 126, 92)
    shelf(1000, 156, 96)
    // Dash gap: a lower safe shelf catches a missed attempt; the upper exit
    // can only be approached from the far landing across the broken span.
    shelf(1250, 126, 56)
    shelf(1340, 126, 52)
    enemy(1270, 108, 'chime', true)
    t.enemies.push({ x: 470, y: 87, kind: 'eel' }, { x: 866, y: 103, kind: 'chime' })
    t.pickups.push({ x: 1050, y: 136, kind: 'heart' }, { x: 760, y: 130, kind: 'gem' })
    t.hooks = [{ x: 754, y: 142 }]
    t.plugs = [{ x: 1050, y: 156, reward: 'heart' }]
  } else if (stage === 16) {
    t.width = 1600
    shelf(96, 184, 100)
    shelf(250, 154, 110)
    shelf(448, 124, 100)
    shelf(644, 152, 120)
    shelf(866, 124, 96)
    shelf(1060, 162, 114)
    shelf(1270, 126, 108)
    shelf(1460, 158, 100)
    // A broad dash over the lower gallery ends on a narrow landing.
    shelf(582, 87, 54)
    shelf(776, 88, 62)
    enemy(1530, 211, 'sentry', true)
    t.enemies.push({ x: 292, y: 125, kind: 'chime' }, { x: 686, y: 141, kind: 'eel' }, { x: 1098, y: 151, kind: 'chime' })
    t.pickups.push({ x: 1508, y: 140, kind: 'heart' }, { x: 807, y: 70, kind: 'shell' })
    t.hooks = [{ x: 704, y: 94 }]
    t.coils = [{ x: 1220, y: 222 }]
  } else if (stage === 17) {
    t.width = 620
    shelf(132, 190, 104)
    shelf(300, 156, 112)
    shelf(474, 190, 92)
    // Climb back toward the entrance and drop to the door from above.
    shelf(238, 124, 58)
    shelf(134, 95, 66)
    t.pickups.push({ x: 356, y: 138, kind: 'gem' }, { x: 167, y: 77, kind: 'shell' })
  } else if (stage === 18) {
    t.width = 1100
    shelf(84, 184, 96)
    shelf(238, 144, 100)
    shelf(424, 102, 100)
    shelf(610, 144, 100)
    shelf(808, 184, 100)
    shelf(964, 144, 92)
    t.spikes.push({ x: 190, y: 222, w: 76 }, { x: 348, y: 222, w: 76 }, { x: 540, y: 222, w: 76 }, { x: 732, y: 222, w: 76 }, { x: 914, y: 222, w: 48 })
    enemy(986, 123, 'prism', true)
    t.enemies.push({ x: 130, y: 172, kind: 'eel' }, { x: 468, y: 83, kind: 'chime' }, { x: 848, y: 172, kind: 'eel' })
    t.pickups.push({ x: 520, y: 202, kind: 'heart' })
  } else if (stage === 19) {
    t.width = 480
    shelf(42, 172, 92)
    shelf(346, 172, 92)
    enemy(350, 155, 'clapper', true)
  } else if (stage === 20) {
    t.width = 1380
    shelf(128, 190, 96)
    shelf(290, 158, 112)
    shelf(476, 128, 108)
    shelf(640, 158, 80)
    shelf(890, 188, 104)
    shelf(1060, 154, 112)
    shelf(1224, 124, 116)
    t.relays = [{ x: 240, y: 196 }, { x: 1120, y: 122 }]
    t.plugs = [{ x: 170, y: 190, reward: 'heart' }, { x: 960, y: 188, reward: 'shell' }]
    t.hooks = [{ x: 786, y: 118 }]
    t.coils = [{ x: 1090, y: 222 }]
    t.enemies.push({ x: 530, y: 96, kind: 'buoy' }, { x: 940, y: 146, kind: 'eel' })
    enemy(1180, 188, 'buoy', true)
    t.pickups.push({ x: 786, y: 142, kind: 'heart' }, { x: 1282, y: 106, kind: 'shell' })
  } else if (stage === 21) {
    t.width = 1500
    shelf(100, 188, 86)
    shelf(274, 128, 122)
    shelf(450, 162, 114)
    shelf(704, 112, 126)
    shelf(872, 154, 112)
    shelf(1156, 118, 118)
    shelf(1332, 158, 110)
    shelf(728, 66, 78)
    t.spikes.push({ x: 472, y: 222, w: 48 }, { x: 896, y: 222, w: 48 })
    t.vents = [
      { x: 210, y: 112, w: 44, h: 110, period: 3.6, active: 2.6, phase: 0 },
      { x: 640, y: 92, w: 44, h: 130, period: 3.4, active: 2.2, phase: 1.0 },
      { x: 1090, y: 96, w: 44, h: 126, period: 3.2, active: 2.1, phase: 0.4 },
    ]
    t.relays = [{ x: 335, y: 98 }, { x: 1215, y: 88 }]
    t.plugs = [{ x: 510, y: 162, reward: 'gem' }]
    t.hooks = [{ x: 506, y: 94 }, { x: 928, y: 94 }]
    t.coils = [{ x: 760, y: 222 }]
    t.enemies.push(
      { x: 330, y: 182, kind: 'angler' },
      { x: 560, y: 116, kind: 'buoy' },
      { x: 930, y: 108, kind: 'angler' },
    )
    enemy(1386, 146, 'chime', true)
    t.pickups.push({ x: 767, y: 48, kind: 'gem' }, { x: 928, y: 134, kind: 'heart' }, { x: 1387, y: 140, kind: 'shell' })
  } else if (stage === 22) {
    t.width = 960
    shelf(190, 188, 110)
    shelf(370, 148, 130)
    shelf(570, 188, 110)
    shelf(740, 152, 120)
    t.vents = [{ x: 413, y: 108, w: 44, h: 114, period: 4.0, active: 4.0, phase: 0 }]
    t.relays = [{ x: 800, y: 122 }]
    t.plugs = [{ x: 600, y: 222, reward: 'shell' }]
    t.hooks = [{ x: 435, y: 96 }]
    t.pickups.push({ x: 435, y: 130, kind: 'vital' }, { x: 625, y: 170, kind: 'heart' })
  } else if (stage === 23) {
    t.width = 480
    shelf(40, 172, 92)
    shelf(348, 172, 92)
    t.vents = [{ x: 218, y: 92, w: 44, h: 130, period: 4.5, active: 2.8, phase: 0.5 }]
    t.relays = [{ x: 86, y: 140 }, { x: 394, y: 140 }]
    t.hooks = [{ x: 146, y: 118 }, { x: 334, y: 118 }]
    t.coils = [{ x: 186, y: 222 }]
    enemy(320, 118, 'herald', true)
  } else {
    t.width = 1000
  }

  // The default floor is extended to the authored room length. Gaps in the
  // upper route remain recoverable from safe shore segments below.
  const floor = t.platforms[0]
  floor.w = t.width
  if (stage === 15) {
    // Broken lower gallery: a 140px water gap has broad landings on both sides.
    t.platforms[0] = { x: 0, y: 222, w: 690, h: 48 }
    t.platforms.push({ x: 830, y: 222, w: 570, h: 48 })
    shelf(732, 204, 44)
  } else if (stage === 18) {
    // The floor remains continuous: the spike rhythm asks for timed jumps,
    // while the upper ledges offer a slower route with room to reset.
    t.platforms[0] = { x: 0, y: 222, w: t.width, h: 48 }
  } else if (stage === 19 || stage === 23) {
    t.platforms[0] = { x: 0, y: 222, w: 480, h: 48 }
  } else if (stage === 20) {
    // Flooded gap with a low catch shelf below the Lasso heart pickup.
    t.platforms[0] = { x: 0, y: 222, w: 720, h: 48 }
    t.platforms.push({ x: 850, y: 222, w: 530, h: 48 })
    shelf(755, 206, 62)
  }
  return t
}

// Door coordinates are foot points. 'needs' refers to an already visited
// room. The air core in room 14 must be collected to unlock the air jump.
export function doors(stage: number): Door[] {
  const door = (x: number, y: number, to: number, extra: Partial<Door> = {}): Door => ({ x, y, to, ...extra })
  switch (stage) {
    case 12:
      return [door(940, 198, 13, { arrival: { x: 40, y: 222 } }), door(820, 184, 17, { needs: 15, dashSeal: true })]
    case 13:
      return [
        door(8, 222, 12, { arrival: { x: 940, y: 198 } }),
        door(1360, 222, 14, { arrival: { x: 40, y: 222 } }),
        door(1086, 92, 15, { needs: 14, ability: 'air', guardian: true }),
      ]
    case 14:
      return [
        door(1460, 222, 13, { ability: 'air', arrival: { x: 1320, y: 222 } }),
        door(760, 222, 22, { needs: 22, arrival: { x: 300, y: 222 } }),
      ]
    case 15:
      return [
        door(8, 222, 13),
        door(1360, 126, 16, { ability: 'dash', guardian: true }),
        door(306, 156, 26, { needs: 26, arrival: { x: 1180, y: 222 } }),
      ]
    case 16:
      return [
        door(8, 222, 15),
        door(1110, 162, 18, { needs: 16 }),
        door(1560, 222, 19, { needs: 16, guardian: true }),
        door(914, 124, 20, { needs: 16, ability: 'dash', arrival: { x: 40, y: 222 } }),
        door(680, 222, 31, { needs: 31, arrival: { x: 960, y: 222 } }),
      ]
    case 17:
      return [door(8, 222, 12)]
    case 18:
      return [door(8, 222, 16), door(1074, 222, 16, { guardian: true })]
    case 19:
      return []
    case 20:
      return [
        door(8, 222, 16, { arrival: { x: 914, y: 124 } }),
        door(1340, 222, 21, { relays: 2, arrival: { x: 40, y: 222 } }),
        door(1244, 124, 24, { needs: 20, ability: 'dash', arrival: { x: 48, y: 222 } }),
      ]
    case 21:
      return [
        door(8, 222, 20, { arrival: { x: 1340, y: 222 } }),
        door(1460, 222, 22, { relays: 2, guardian: true, arrival: { x: 40, y: 222 } }),
        door(766, 112, 28, { needs: 21, ability: 'air', arrival: { x: 48, y: 222 } }),
      ]
    case 22:
      return [
        door(8, 222, 21, { arrival: { x: 1460, y: 222 } }),
        door(300, 222, 14, { arrival: { x: 760, y: 222 } }),
        door(912, 222, 23, { relays: 1, arrival: { x: 56, y: 222 } }),
      ]
    case 23:
      return []
    default:
      return stage >= 24 && stage <= 39 ? chapterDoors(stage) : []
  }
}

const names: Record<number, [string, string]> = {
  12: ['Mondkai', 'Moon Pier'],
  13: ['Turmfuß', 'Tower Foot'],
  14: ['Pumpenraum', 'Pump Room'],
  15: ['Oberer Gang', 'Upper Walk'],
  16: ['Glockengalerie', 'Bell Gallery'],
  17: ['Stilles Versteck', 'Quiet Hideaway'],
  18: ['Prüfung der Echos', 'Echo Trial'],
  19: ['Die dritte Glocke', 'The Third Bell'],
  20: ['Flutgang', 'Flooded Conduit'],
  21: ['Turbinenkammer', 'Turbine Vault'],
  22: ['Schleusenlift', 'Sunken Lift'],
  23: ['Resonanzkern', 'Resonance Core'],
  ...chapterNames,
}

const stories: Record<number, [string, string]> = {
  12: [
    '„Drei kurze Schläge, einer lang. LUX? Bist du da?“',
    '“Three short knocks, one long. LUX? Are you there?”',
  ],
  13: [
    '„Folge meinem Puls. Ich bin am Turmfuß.“',
    '“Follow my pulse. I’m at the tower foot.”',
  ],
  14: [
    '„Ich bin unten im Maschinenraum. Die Pumpen geben meine Stimme frei.“',
    '“I’m in the machine room below. The pumps are letting my voice through.”',
  ],
  15: [
    '„Du bist wieder da. Ich dachte, das Rauschen hätte dich verschluckt.“',
    '“You made it back. I thought the static had swallowed you.”',
  ],
  16: [
    '„Ich stellte den Hüter auf Sturmsperre. Jetzt blockiert er auch meinen Notaufzug.“',
    '“I set the keeper to storm lock. Now it blocks my emergency lift too.”',
  ],
  17: [
    '„Unsere erste Aufnahme. Du hast damals dreimal geklopft, bevor du Hallo gesagt hast.“',
    '“Our first recording. You knocked three times before you said hello.”',
  ],
  18: [
    '„Der Schutzkern ist da. Nimm dir Zeit; ich halte die Leitung offen.“',
    '“The shield core is there. Take your time; I’ll keep the line open.”',
  ],
  19: [
    '„Drei kurze, einer lang. Die dritte Glocke löst den Notaufzug aus. Bring mich hoch.“',
    '“Three short, one long. The third bell calls the lift. Bring me back up.”',
  ],
  20: [
    '„Unter der Galerie rauschen alte Schleusen. Schlag die Signalglocken an.“',
    '“Old sluices roar beneath the gallery. Ring the signal bells to pass.”',
  ],
  21: [
    '„Die Turbinen atmen noch. Reite den Aufwind und hol dir den Schallbogen.“',
    '“The turbines still breathe. Ride the updraft and claim the wave arc.”',
  ],
  22: [
    '„Ein Lift zurück zu den Pumpen. Tiefer unten singt der letzte Herold.“',
    '“A lift back to the pumps. Deeper down, the last herald is singing.”',
  ],
  23: [
    '„Drei kurze, einer lang. Der Resonanzkern antwortet. Zeig ihm den Takt.“',
    '“Three short, one long. The resonance core answers. Keep the rhythm.”',
  ],
  ...chapterStories,
}

export function roomName(stage: number, en: boolean): string {
  return names[stage]?.[en ? 1 : 0] ?? (en ? 'Low Signal' : 'Leises Signal')
}

export function story(stage: number, en: boolean): string {
  return stories[stage]?.[en ? 1 : 0] ?? ''
}

export function objective(stage: number, visited: number[], en: boolean): string {
  if (stage >= 24 && stage <= 39) return chapterObjectives[stage]?.[en ? 1 : 0] ?? (en ? 'Follow the quiet signal.' : 'Folge dem leisen Signal.')
  const has = (id: number) => visited.includes(id)
  const lines: Record<number, [string, string]> = {
    12: has(13)
      ? ['Kehre zum Turmfuß zurück und folge Ivas Puls.', 'Return to the tower foot and follow Iva’s pulse.']
      : ['Erreiche den Turm am Ende des Kais.', 'Reach the tower at the end of the pier.'],
    13: has(14)
      ? ['Nimm den hohen Weg. Der Mondkai birgt noch ein leises Echo.', 'Take the high route. Moon Pier still hides a faint echo.']
      : ['Folge dem Puls zu den Pumpen.', 'Follow the pulse to the pumps.'],
    14: has(22)
      ? ['Die Schleuse nach unten ist offen. Kehre zum Turm oder zum Lift zurück.', 'The lower sluice is open. Return to the tower or the lift.']
      : ['Finde den Luftweg zurück zum Turmfuß.', 'Find the air route back to the tower foot.'],
    15: ['Öffne den Weg zur Galerie und kehre bei Bedarf zum Turm zurück.', 'Open the way to the gallery; return to the tower if needed.'],
    16: has(20)
      ? ['Finde die dritte Glocke oder erkunde den Flutgang weiter.', 'Find the third bell or keep exploring the flooded conduit.']
      : ['Finde die dritte Glocke. Flutgang und Echo-Prüfung sind optional.', 'Find the third bell. The conduit and echo trial are optional.'],
    17: ['Kehre mit dem Sucher zum Mondkai zurück.', 'Return to Moon Pier with the seeker.'],
    18: ['Besiege den Elite-Hüter, um den Schutzkern zu bergen.', 'Defeat the elite keeper to recover the shield core.'],
    19: ['Lies die Hüter-Angriffe und befreie die dritte Glocke.', 'Read the keeper’s attacks and free the third bell.'],
    20: ['Schlag beide Signalglocken an, um den Weg zur Turbine zu öffnen.', 'Ring both signal bells to open the way to the turbine vault.'],
    21: ['Nutze die Aufwinde, schlag beide Glocken an und öffne den Lift.', 'Ride the updrafts, ring both bells and unlock the lift.'],
    22: ['Der Lift führt zum Pumpenraum. Schlag die Glocke vor dem Resonanzkern an.', 'The lift connects to the pump room. Ring the bell before the core.'],
    23: ['Lies die Salven des Herolds. Die Seitenglocken räumen Schüsse weg.', 'Read the herald’s volleys. Side bells clear nearby shots.'],
  }
  return lines[stage]?.[en ? 1 : 0] ?? (en ? 'Follow the quiet signal.' : 'Folge dem leisen Signal.')
}
