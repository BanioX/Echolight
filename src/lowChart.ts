import { doors, roomName } from './lowWorld'
import type { Run } from './progression'

const rooms = [12, 13, 15, 16, 19, 17, 14, 18, 20, 21, 22, 23]
const route = [[12, 13], [13, 15], [15, 16], [16, 19]]
const branches = [[12, 17], [13, 14], [16, 18], [16, 20], [20, 21], [21, 22], [22, 23], [14, 22]]
export const lowRoomCount = rooms.length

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

  const nodes = rooms.map((stage) => {
    const current = stage === run.stage
    const seen = visited.has(stage)
    const known = seen || adjacent.has(stage)
    const status = current ? 'now' : seen ? 'seen' : known ? 'nearby' : 'unknown'
    const name = known ? roomName(stage, en) : en ? 'Unknown' : 'Unbekannt'
    const mark = current ? '▸' : (stage === 23 && run.low?.echoClear) || (stage === 19 && run.low?.complete) ? '✦' : seen ? '◆' : '◇'
    return `<li data-room="${stage}" style="grid-area:r${stage}" class="${status}"${current ? ' aria-current="location"' : ''}><span aria-hidden="true">${mark}</span><span class="room-label">${name}</span></li>`
  }).join('')
  const lines = (edges: number[][], type: 'route' | 'branch') => edges.map(([a, b]) => {
    const connected = visited.has(a) && visited.has(b)
    const known = connected || knownDoors.has(`${a}-${b}`) || knownDoors.has(`${b}-${a}`)
    const line = connected ? 'seen' : known ? 'nearby' : 'unknown'
    const orient = (a === 20 && b === 21) || (a === 21 && b === 22) || (a === 22 && b === 23) ? 'route' : type
    return `<li data-edge="${a}-${b}" style="grid-area:e${a}${b}" class="${orient} ${line}" aria-hidden="true"></li>`
  }).join('')
  return `<ul class="low-chart" aria-label="${en ? 'Room overview' : 'Raumübersicht'}">${nodes}${lines(route, 'route')}${lines(branches, 'branch')}</ul>`
}
