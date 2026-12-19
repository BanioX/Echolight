import type { World } from './game'
import { lowRoom } from './low'
import type { Run } from './progression'
import type { Barrier, Mover, Pad } from './terrain'

export const voltLance = {
  name: 'Blitzlanze',
  color: '#b9a8ff',
  detail: 'Durchbohrt Gegner, bricht Risswände und lädt Stromspulen aus der Ferne.',
  sound: 'lance',
  speed: 620,
  power: 3.4,
  cool: 0.64,
  life: 0.65,
} as const

export const tideNova = {
  name: 'Gezeitenstoß',
  color: '#7cffd6',
  detail: 'Rundum-Impuls: räumt Schüsse weg, schlägt Glocken und bricht Risswände.',
  sound: 'burst',
  speed: 0,
  power: 4.5,
  cool: 0.72,
  radius: 76,
} as const

export const echoTapes: ReadonlyArray<{ title: [string, string]; text: [string, string] }> = [
  {
    title: ['Band 01 · Kielnummer', 'Tape 01 · Keel Number'],
    text: [
      '„Die alte Fähre hat noch immer Licht in den unteren Decks. Jemand hält die Pumpen nachts auf Reserve.“',
      '“The old ferry still keeps lights glowing on its lower decks. Someone leaves the pumps on reserve at night.”',
    ],
  },
  {
    title: ['Band 02 · Krangasse', 'Tape 02 · Crane Alley'],
    text: [
      '„Drei Zuganker über dem Dock. LUX wollte nie schwimmen, also haben wir ihm Seile über jede Lücke gespannt.“',
      '“Three grapple rings above the dock. LUX never liked water, so we strung anchors over every gap.”',
    ],
  },
  {
    title: ['Band 03 · Werftschleuse', 'Tape 03 · Shipyard Lock'],
    text: [
      '„Der Bagger läuft noch im Notprogramm. Erst wenn sein Kern schweigt, geben die alten Schleusen das Riff frei.“',
      '“The dredger still runs on emergency logic. Only once its core rests do the old locks open the reef.”',
    ],
  },
  {
    title: ['Band 04 · Laternenriff', 'Tape 04 · Lantern Reef'],
    text: [
      '„Zwischen den Korallenbögen klingen die Rohre wie ein Chor. Elf Stimmen, die sich im Takt abwechseln.“',
      '“Between the coral arches the pipes hum like a choir. Eleven voices taking turns keeping the beat.”',
    ],
  },
  {
    title: ['Band 05 · Chorbecken', 'Tape 05 · Choir Basin'],
    text: [
      '„Wer drei Glocken hintereinander trifft, hört ein altes Hafenlied. Vater sagte, es zeigt immer den Weg heim.“',
      '“Strike three bells in a row and you hear an old harbor song. Dad swore it always points the way home.”',
    ],
  },
  {
    title: ['Band 06 · Kalte Relais', 'Tape 06 · Cold Relays'],
    text: [
      '„Unter dem Eis bleiben die Signalkabel verlustfrei. Der Gezeitenstoß löst selbst festgefrorene Schotten.“',
      '“Beneath the ice the signal cables lose zero charge. The tide nova even frees frozen bulkheads.”',
    ],
  },
  {
    title: ['Band 07 · Tiefer Graben', 'Tape 07 · Silent Trench'],
    text: [
      '„Nimm deinen roten Schal mit, LUX. Wenn die große Lampe ganz unten wieder zündet, sieht dich der ganze Kai.“',
      '“Keep your red scarf, LUX. When the great lamp below sparks back up, the whole pier will see you.”',
    ],
  },
  {
    title: ['Band 08 · Letztes Band', 'Tape 08 · Final Tape'],
    text: [
      '„Drei kurze Schläge, einer lang. Nicht als Hilferuf – sondern als Versprechen, dass niemand allein unten bleibt.“',
      '“Three short knocks, one long. Not a distress call—a promise that nobody gets left down here alone.”',
    ],
  },
]

export const totalTapes = echoTapes.length

export function moverOffset(m: Mover, time: number) {
  const period = Math.max(0.4, m.period)
  const wave = Math.sin((time / period) * Math.PI * 2 + (m.phase ?? 0))
  return { dx: m.dx * wave, dy: m.dy * wave }
}

export function moverRect(m: Mover, time: number) {
  const { dx, dy } = moverOffset(m, time)
  return { x: m.x + dx, y: m.y + dy, w: m.w, h: 12 }
}

export function padHit(pad: Pad, x: number, y: number, oldY: number) {
  const half = (pad.w ?? 26) / 2
  return Math.abs(x - pad.x) <= half + 5 && oldY <= pad.y + 4 && y >= pad.y - 3 && y <= pad.y + 10
}

export function barrierBroken(g: World, id: number) {
  return !!g.run.low?.rooms[g.run.stage]?.barriers?.includes(id)
}

export function breakBarrier(g: World, id: number) {
  if (!g.run.low) return false
  const barrier = g.map.barriers?.[id]
  if (!barrier) return false
  const room = lowRoom(g.run)
  const list = (room.barriers ??= [])
  if (list.includes(id)) return false
  list.push(id)
  g.freeze = Math.max(g.freeze, 0.04)
  g.events.push({ sound: 'impact', x: barrier.x + barrier.w / 2, y: barrier.y + barrier.h / 2, dx: 0, dy: 0 })
  g.events.push({ sound: 'echo', x: barrier.x + barrier.w / 2, y: barrier.y + barrier.h / 2, dx: 34, dy: 0 })
  return true
}

export function hitsBarrier(barrier: Barrier, x: number, y: number, pad = 0) {
  return x >= barrier.x - pad && x <= barrier.x + barrier.w + pad && y >= barrier.y - pad && y <= barrier.y + barrier.h + pad
}

export function tapeCollected(run: Run, id: number) {
  return !!run.low?.tapes?.includes(id)
}

export function collectTape(g: World, id: number) {
  if (!g.run.low) return false
  const list = (g.run.low.tapes ??= [])
  if (list.includes(id)) return false
  list.push(id)
  g.run.score += 400
  g.run.hp = Math.min(g.run.max, g.run.hp + 1)
  g.events.push({ sound: 'checkpoint', x: g.player.x, y: g.player.y - 16, dx: 0, dy: 0 })
  g.events.push({ sound: 'echo', x: g.player.x, y: g.player.y - 14, dx: 36, dy: 0 })
  return true
}

export function lowBossCount(run: Run) {
  const low = run.low
  if (!low) return 0
  return (
    Number(!!low.complete) +
    Number(!!low.echoClear) +
    Number(!!low.dredgerClear) +
    Number(!!low.leviathanClear) +
    Number(!!low.abyssClear)
  )
}
