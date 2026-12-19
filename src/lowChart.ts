import { doors, roomName } from './lowWorld'
import type { Run } from './progression'

const mainRooms = [12, 13, 15, 16, 19, 17, 14, 18, 20, 21, 22, 23]
const chapters: Array<{ title: [string, string]; stages: number[] }> = [
  { title: ['Werft · Akt III', 'Shipyard · Act III'], stages: [24, 25, 26, 27] },
  { title: ['Glasriff · Akt IV', 'Glass Reef · Act IV'], stages: [28, 29, 30, 31] },
  { title: ['Eiskammer · Akt V', 'Cryo Vault · Act V'], stages: [32, 33, 34, 35] },
  { title: ['Tiefster Grund · Finale', 'Abyssal Core · Finale'], stages: [36, 37, 38, 39] },
]
const route = [[12, 13], [13, 15], [15, 16], [16, 19]]
const branches = [[12, 17], [13, 14], [16, 18], [16, 20], [20, 21], [21, 22], [22, 23], [14, 22]]
export const lowRoomCount = mainRooms.length + chapters.reduce((sum, ch) => sum + ch.stages.length, 0)

function isBossCleared(run: Run, stage: number) {
  return (
    (stage === 19 && !!run.low?.complete) ||
    (stage === 23 && !!run.low?.echoClear) ||
    (stage === 27 && !!run.low?.dredgerClear) ||
    (stage === 35 && !!run.low?.leviathanClear) ||
    (stage === 39 && !!run.low?.abyssClear)
  )
}

export function lowChart(run: Run, en: boolean) {
  const visited = new Set(run.visited)
  const adjacent = new Set<number>()
  const knownDoors = new Set<string>()
  for (const stage of visited) {
    for (const door of doors(stage)) {
      if (door.dashSeal && !run.low?.seal) continue
      adjacent.add(door.to)
      knownDoors.add(`${stage}-${door.to}`)
    }
  }

  const renderNode = (stage: number, area?: string) => {
    const current = stage === run.stage
    const seen = visited.has(stage)
    const known = seen || adjacent.has(stage)
    const status = current ? 'now' : seen ? 'seen' : known ? 'nearby' : 'unknown'
    const name = known ? roomName(stage, en) : en ? 'Unknown' : 'Unbekannt'
    const mark = current ? '▸' : isBossCleared(run, stage) ? '✦' : seen ? '◆' : '◇'
    const style = area ? ` style="grid-area:${area}"` : ''
    return `<li data-room="${stage}"${style} class="${status}"${current ? ' aria-current="location"' : ''}><span aria-hidden="true">${mark}</span><span class="room-label">${name}</span></li>`
  }

  const nodes = mainRooms.map((stage) => renderNode(stage, `r${stage}`)).join('')
  const lines = (edges: number[][], type: 'route' | 'branch') => edges.map(([a, b]) => {
    const connected = visited.has(a) && visited.has(b)
    const known = connected || knownDoors.has(`${a}-${b}`) || knownDoors.has(`${b}-${a}`)
    const line = connected ? 'seen' : known ? 'nearby' : 'unknown'
    const orient = (a === 20 && b === 21) || (a === 21 && b === 22) || (a === 22 && b === 23) ? 'route' : type
    return `<li data-edge="${a}-${b}" style="grid-area:e${a}${b}" class="${orient} ${line}" aria-hidden="true"></li>`
  }).join('')

  const tracks = chapters.map((ch) => {
    const items = ch.stages.map((stage) => renderNode(stage)).join('')
    return `<section class="low-chapter"><h3>${en ? ch.title[1] : ch.title[0]}</h3><ul class="low-track">${items}</ul></section>`
  }).join('')

  return `<div class="low-map" aria-label="${en ? 'Room overview' : 'Raumübersicht'}"><ul class="low-chart">${nodes}${lines(route, 'route')}${lines(branches, 'branch')}</ul><div class="low-chapters">${tracks}</div></div>`
}
