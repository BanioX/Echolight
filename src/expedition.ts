import { createRun, type Run } from './progression'
import type { Save } from './store'

export const raceSeconds = 120
export const trials = {
  crossing: { name: 'Überfahrt', detail: 'Erreiche die Flutkammer und besiege SIRENE.', bonus: 25 },
  race: {
    name: 'Springflut',
    detail: `${raceSeconds} Sekunden für alle drei Abschnitte. Die Zeit stoppt im Menü.`,
    bonus: 60,
  },
  depth: {
    name: 'Tiefendruck',
    detail: 'Du erleidest doppelten Schaden. Keine automatische Heilung am Tor.',
    bonus: 90,
  },
}
export type Trial = keyof typeof trials
export const trialIds = Object.keys(trials) as Trial[]
export const tideScript = [
  'Iva hört eine Glocke, obwohl der Turm längst im Meer liegt. Draußen am Deich treibt ein scheinbar leeres Boot auf die Felsen zu.',
  'Die Glocken schlagen rückwärts. Unter der Salzkruste findest du ein Messingschild. »Bei Flut drei Schläge für die Heimkehr.« Seit Jahren hören die Schiffe nur zwei.',
  'SIRENE hält den letzten Schlag in einer Druckkammer fest. Befreie den Ton, bevor die nächste Welle das Boot gegen den Deich wirft.',
  'Die dritte Glocke klingt. Das Boot dreht bei. Unter einer Plane sitzt ein Kind mit einer Blechdose am Ohr. »Drei«, sagt es. Am Kai hört Iva auf zu zählen.',
]
export const isTide = (r: Run) => r.stage >= 9 && r.stage <= 11
export const isLast = (r: Run) => r.stage === 8 || r.stage === 11 || r.stage === 19
export function embark(save: Save, trial: Trial, seed: number) {
  const r = createRun(seed, save.rank, save.hard, save.echoes)
  r.tideWon = save.tideWins > 0
  r.stage = 9
  r.trial = trial
  r.weapon = 3
  return r
}

export function awardTide(save: Save, r: Run) {
  const old = save.times[r.trial]
  if (!old || r.elapsed < old) save.times[r.trial] = r.elapsed
  save.tideWins++
  r.coins += trials[r.trial].bonus
  if (save.active) save.active.run.tideWon = true
}
