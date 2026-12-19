import type { Terrain } from './terrain'
import type { World } from './game'
import { lasso, seeker, whip, whorl } from './lowArms'
import { arc } from './lowMechanics'
import { tideNova, voltLance } from './lowToys'

export const arms = [
  {
    name: 'Puls',
    color: '#49ffe1',
    detail: 'Zielsicher auf mittlere Distanz.',
    sound: 'shot',
    speed: 400,
    power: 1,
    cool: 0.185,
  },
  {
    name: 'Fächer',
    color: '#ffb555',
    detail: 'Fünf Splitter. Aus der Nähe treffen alle.',
    sound: 'scatter',
    speed: 355,
    power: 0.94,
    cool: 0.53,
  },
  {
    name: 'Lanze',
    color: '#dc9cff',
    detail: 'Durchbohrt Reihen und Schilde. Lange Ladezeit.',
    sound: 'lance',
    speed: 635,
    power: 3.8,
    cool: 0.65,
  },
  {
    name: 'Bumerang',
    color: '#9fdfff',
    detail: 'Trifft auf dem Hin- und Rückweg. Du lenkst den Rückflug.',
    sound: 'boomerang',
    speed: 460,
    power: 2,
    cool: 0.56,
  },
  {
    name: 'Splitter',
    color: '#d6ff62',
    detail: 'Explodiert beim Treffer oder am Ende der Flugbahn.',
    sound: 'burst',
    speed: 390,
    power: 3.4,
    cool: 0.66,
  },
  whorl,
  seeker,
  lasso,
  whip,
  arc,
  voltLance,
  tideNova,
] as const

export const recordings = [
  {
    name: 'Tauchglocke',
    text: '»LUX? Ich bin’s, Iva. Vater hat die Fähre ins Trockendock unter dem Kai gelenkt. Wir sind noch an Bord. Ich klopfe mit dem Löffel gegen die Leitung. Hörst du uns?«',
  },
  {
    name: 'Aschensilo',
    text: '»Ich habe elf Namen in den Ruß geschrieben. Für jeden von uns einen. Die Pumpen laufen noch, aber wenn das Leuchtfeuer zündet, zieht es uns den ganzen Strom weg.«',
  },
  {
    name: 'Horchstation',
    text: '»Die dritte Leitung führt zu dir. Gib uns deinen eigenen Akku, nur bis die Schleuse offen ist. Ich trage dich dann die Treppe rauf. Versprochen.«',
  },
]

export const dispatch = [
  'Der Kai ist seit elf Jahren gesperrt. Heute Nacht klopft jemand von unten. Drei kurze Schläge. Ein langer. LUX kennt dieses Zeichen.',
  'Im Fahrtenbuch steht die Fähre als verschollen. Trotzdem bucht der Hafen bis heute jede Nacht Strom für elf Schlafkapseln ab.',
  'ANKER bewacht den Pumpenschalter. In seiner letzten Meldung steht nur ein Satz. »Niemand darf das Licht einschalten.«',
  'Der Panzer bricht. Auf der Innenseite klebt ein Foto von Iva und ihrem kleinen Wartungsroboter. Er trägt deinen roten Schal.',
  'Die Schmelze hat alle Brücken gefressen. Jemand hat neue Tritte in die Wände geschweißt. Genau in deiner Schrittlänge.',
  'Aus dem Ofen dröhnt PYRAs Stimme. »Jede Lampe oben kostet einen Atemzug unten.«',
  'Die Turmkabel singen. Unter dem Rauschen zählt ein Mädchen leise bis elf. Dann beginnt es von vorn.',
  'Du findest ein Ersatzteil für ein längst ausgemustertes Modell. Auf dem Karton steht in Kinderschrift »Für LUX, wenn er wiederkommt«.',
  'NOX hat den Leuchtturm abgeschaltet, um das Dock zu versorgen. Jetzt zielt die letzte Wache auf dich.',
]

export const fullSignal = 7
export const hasHatch = (g: World) => !g.vault && g.run.stage < 9 && g.run.stage % 3 === 0
export const hatchX = (g: World) => [1492, 1888, 2066][g.zone]
export const hatchY = (g: World) => g.map.platforms.find((f) => f.x <= hatchX(g) && f.x + f.w >= hatchX(g))!.y
export const sealX = (g: World) => g.map.width - 54
export const atHatch = (g: World) =>
  hasHatch(g) && Math.abs(g.player.x - hatchX(g)) < 23 && Math.abs(g.player.y - hatchY(g)) < 5
export const recovered = (g: World) => !!(g.run.echoes & (1 << g.zone))

// The chamber is a two-way detour. Its high piers cannot be cleared by a double jump.
export function chamber(zone: number): Terrain {
  const width = [628, 760, 912][zone]
  const pier = (x: number, y: number, w: number) => ({ x, y, w, h: 270 - y })
  const islands = [
    [pier(138, 103, 98), pier(284, 202, 152)],
    [pier(125, 91, 95), pier(268, 215, 110), pier(416, 107, 130)],
    [pier(128, 108, 86), pier(254, 214, 94), pier(390, 90, 87), pier(535, 182, 112)],
  ][zone]
  const high = islands[islands.length - 1].y < 140
  const end = pier(width - 144, 204, 144)
  const enemies: Terrain['enemies'] = [
    { kind: 'sentry', x: width - 110, y: 193 },
    { kind: 'sniper', x: zone === 0 ? 346 : 300, y: 90 },
  ]
  if (zone > 0) enemies.push({ kind: 'wasp', x: 490, y: 64 })
  if (zone === 2) enemies.push({ kind: 'manta', x: 618, y: 104 })
  return {
    width,
    platforms: [pier(0, 224, 105), ...islands, ...(zone === 2 ? [{ x: 696, y: 136, w: 56, h: 16 }] : []), end],
    pickups: islands.map((f) => ({ x: f.x + 16, y: f.y - 19, kind: 'coin' })),
    enemies,
    spikes: zone === 0 ? [] : [{ x: islands[1].x + 40, y: islands[1].y, w: 24 }],
    signs: [
      { x: 172, y: 53, text: 'Wand halten' },
      { x: width - 70, y: high ? 130 : 121, text: '↓ Sturzschlag' },
    ],
  }
}
