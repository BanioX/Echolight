import { type World, type Effect, gateOpen, dashTime, clamp } from '../game'
import { gallery, drawRoutes } from './vault'
import { arms, recordings, atHatch, hasHatch, hatchX, recovered } from '../depths'
import { drawCoil, drawHook, drawLow, drawPlug, drawRelay, drawVent, lowDoor } from './low'
import { drawBarrier, drawMover, drawPad, drawTape } from './lowChapters'
import { barrierBroken, moverRect, tapeCollected } from '../lowToys'
import { drawTide } from './tide'
import { raceSeconds } from '../expedition'
import { doorAt, isLow, lowAbilities, lowDoorOpen } from '../low'
import { doors, roomName } from '../lowWorld'
import { lassoAction } from '../lowArms'
import { coilCharged, plugPulled, relayLit, ventCycle } from '../lowMechanics'
import { clock } from '../progression'
import { hero, foe, enemyWarning } from './actors'
import { drawLassoTarget, drawTool } from './tools'
import { gate, loot, platform, spikes } from './tiles'
import atlas from './worlds.webp'
import { audio } from '../audio'
import { names, bosses } from '../progression'

const back = new Image()
back.src = atlas
const mint = '#45ffe1',
  gold = '#ffdf61',
  pink = '#ff556a'
const englishArms: Partial<Record<number, string>> = {
  0: 'Pulse',
  5: 'Whorl',
  6: 'Seeker',
  7: 'Lasso',
  8: 'Whip',
  9: 'Arc',
  10: 'Volt Lance',
  11: 'Tide Nova',
}
type Ctx = CanvasRenderingContext2D
function glow(c: Ctx, x: number, y: number, r: number, color: string) {
  const fill = c.createRadialGradient(x, y, 0, x, y, r)
  fill.addColorStop(0, color + 'bc')
  fill.addColorStop(1, color + '00')
  c.fillStyle = fill
  c.fillRect(x - r, y - r, r * 2, r * 2)
}
function circle(c: Ctx, x: number, y: number, r: number, color: string) {
  c.beginPath()
  c.strokeStyle = color
  c.arc(x, y, r, 0, Math.PI * 2)
  c.stroke()
}
function label(c: Ctx, text: string, x: number, y: number, color: string) {
  c.font = 'bold 8px monospace'
  c.textAlign = 'center'
  c.fillStyle = '#0b0c21de'
  const w = Math.ceil(c.measureText(text).width / 2) + 4
  c.fillRect(x - w, y - 9, w * 2, 12)
  c.fillStyle = color
  c.fillText(text, x, y)
}

export class Scene {
  private c: Ctx
  private floor = document.createElement('canvas')
  private fx: (Effect & { age: number })[] = []
  private ghosts: { x: number; y: number; age: number; face: number }[] = []
  private shake = 0
  private red = 0
  private hud: HTMLElement
  private hearts: HTMLElement
  private charge: HTMLElement
  private bar: HTMLElement
  private coins: HTMLElement | null
  private tip: HTMLElement
  private weapon: HTMLButtonElement
  private boost: HTMLElement
  private low: boolean
  private tutorial: boolean
  private learned = 0
  private toolTip = 0
  private lastHp = -1
  private prevTip = ''
  constructor(
    private g: World,
    root: HTMLElement,
    private en = false,
  ) {
    const canvas = root.querySelector('canvas')!
    this.c = canvas.getContext('2d', { alpha: false })!
    this.c.imageSmoothingEnabled = false
    this.low = isLow(g.run)
    this.tutorial = root.dataset.tutorial !== 'off'
    this.floor.width = g.map.width
    this.floor.height = 270
    const f = this.floor.getContext('2d')!
    const zone = this.low && [12, 17].includes(g.run.stage) ? 0 : g.zone
    const lowStage = this.low ? g.run.stage : undefined
    g.map.platforms.forEach((p) => platform(f, p.x, p.y, p.w, p.h, zone, g.run.seed + p.x, lowStage))
    g.map.spikes.forEach((s) => spikes(f, s.x, s.y, s.w))
    this.weapon = root.querySelector<HTMLButtonElement>('.arm')!
    this.hud = root.querySelector('.hud')!
    this.hearts = root.querySelector('.hearts')!
    this.charge = root.querySelector('.charge i')!
    this.bar = root.querySelector('.progress i')!
    this.coins = root.querySelector('.money b')
    this.tip = root.querySelector('.tip')!
    this.boost = root.querySelector('.boost')!
    this.setLanguage(en)
    this.hud.classList.toggle('boss', g.boss)
    if (this.low && !g.boss) this.bar.parentElement!.hidden = true
  }
  setLanguage(en: boolean) {
    const { g } = this
    this.en = en
    this.lastHp = -1
    const title = this.hud.querySelector('strong')!
    if (this.low) {
      const name = roomName(g.run.stage, en)
      const bossLabel = g.run.stage === 23
        ? (en ? ' · Herald' : ' · Herold')
        : g.run.stage === 27
          ? (en ? ' · Dredger' : ' · Bagger')
          : g.run.stage === 35
            ? ' · Leviathan'
            : g.run.stage === 39
              ? ' · Monolith'
              : (en ? ' · Clapper' : ' · Klöppel')
      title.textContent = g.boss ? name + bossLabel : name
      return
    }
    title.textContent = g.vault
      ? recordings[g.zone].name
      : g.boss
        ? bosses[g.run.stage === 11 ? 3 : g.zone]
        : g.run.stage >= 9
          ? 'B' + (g.run.stage - 8) + ' · ' + names[g.run.stage]
          : String(g.run.stage + 1).padStart(2, '0') + ' · ' + names[g.run.stage]
  }
  private lowTip(touch: boolean) {
    const { g } = this
    const { run: r, player: p } = g
    const text = (de: string, en: string) => this.en ? en : de
    if (g.end) return ''
    const abilities = lowAbilities(r)
    if (this.toolTip > 0 && this.tutorial) {
      const isLasso = r.stage === 13
      const isArc = r.stage === 21
      const isVolt = r.stage === 26
      const isNova = r.stage === 32
      const name = isLasso
        ? 'Lasso'
        : isArc
          ? text('Schallbogen', 'Arc')
          : isVolt
            ? text('Blitzlanze', 'Volt Lance')
            : isNova
              ? text('Gezeitenstoß', 'Tide Nova')
              : text('Peitsche', 'Whip')
      if (this.toolTip > 4) return name + (isLasso
        ? text(' · Zieht Funde, Stecker, Glocken & Gegner', ' · Pulls pickups, plugs, bells & foes')
        : isArc
          ? text(' · Durchdringt Gegner und schlägt Glocken an', ' · Pierces foes and rings signal bells')
          : isVolt
            ? text(' · Durchbohrt, bricht Risswände & lädt Spulen', ' · Pierces, breaks bulkheads & charges coils')
            : isNova
              ? text(' · Rundum-Impuls gegen Schüsse, Glocken & Wände', ' · Radial pulse clears shots, bells & walls')
              : text(' · Kettenfunken, Schüsse & Stromspulen', ' · Chain sparks, shots & storm coils'))
      return name + (touch
        ? text(' · Waffe antippen · Angriff halten', ' · Tap weapon · Hold attack')
        : text(' · Q wechselt · J angreifen', ' · Q switches · J attacks'))
    }
    const here = doorAt(g)
    if (here && (!here.dashSeal || abilities.dash)) {
      if (here.dashSeal && !r.low?.seal) return text('Im Sprung durch das Siegel dashen', 'Air dash to break the seal')
      if (lowDoorOpen(g, here)) return '↓  ' + roomName(here.to, this.en)
      if (here.to === 19 && r.low?.complete) return text('Dritte Glocke befreit', 'Third bell freed')
      if (here.to === 23 && r.low?.echoClear) return text('Resonanzkern beruhigt', 'Resonance core calmed')
      if (here.to === 27 && r.low?.dredgerClear) return text('Wrackbagger gestoppt', 'Wreck dredger halted')
      if (here.to === 35 && r.low?.leviathanClear) return text('Frostleviathan beruhigt', 'Frost leviathan calmed')
      if (here.to === 39 && r.low?.abyssClear) return text('Monolith erweckt', 'Monolith awakened')
      if (here.ability === 'air' && !abilities.air) return text('Finde den Luftsprung oben', 'Find the air jump above')
      if (here.relays) {
        const lit = r.low?.rooms[r.stage]?.relays?.length ?? 0
        return text(`Schlag ${lit}/${here.relays} Signalglocken an`, `Ring ${lit}/${here.relays} signal bells`)
      }
      if (here.guardian) return text('Verriegelt · Besiege den Hüter', 'Locked · Defeat the keeper')
      return text('Verriegelt', 'Locked')
    }
    if (g.map.plugs?.some((plug, id) => !plugPulled(g, id) && Math.hypot(plug.x - p.x, plug.y - p.y) < 72)) {
      return text('Magnetlasso · Zugstecker herausziehen', 'Lasso · Pull the floor plug')
    }
    if (g.map.coils?.some((coil, id) => !coilCharged(g, id) && Math.hypot(coil.x - p.x, coil.y - p.y) < 72)) {
      return text('Peitsche oder Blitzlanze · Spule entladen', 'Whip or Volt Lance · Charge the coil')
    }
    if (g.map.barriers?.some((b, id) => !barrierBroken(g, id) && Math.hypot(b.x + b.w / 2 - p.x, b.y + b.h / 2 - p.y) < 68)) {
      return text('Dash, Peitsche, Blitzlanze oder Stoß bricht Risswände', 'Dash, Whip, Volt Lance or Nova breaks bulkheads')
    }
    if (g.map.tapes?.some((tape) => !tapeCollected(r, tape.id) && Math.hypot(tape.x - p.x, tape.y - p.y) < 66)) {
      return text('Echoband · Einsammeln für das Funklog', 'Echo-Tape · Collect for the archive log')
    }
    if (r.stage === 19 && g.time < 6) return text('Lies die Schussbahnen · Dash wirft zurück', 'Read the shot paths · Dash reflects')
    if (r.stage === 23 && g.time < 6) return text('Zuganker für Lasso · Glocken räumen Schüsse', 'Lasso hooks overhead · Bells clear shots')
    if (r.stage === 27 && g.time < 6) return text('Wrackbagger · Sprungpads & Zuganker nutzen', 'Wreck Dredger · Use spring pads & hooks')
    if (r.stage === 35 && g.time < 6) return text('Frostleviathan · Fähren, Anker & Glocken nutzen', 'Frost Leviathan · Use ferries, hooks & bells')
    if (r.stage === 39 && g.time < 6) return text('Monolith · Fünf Phasen · Glocken räumen Schüsse', 'Monolith · Five phases · Bells clear shots')
    if (this.learned > 0 && r.stage === 14) return text('Luftsprung · Springe ein zweites Mal', 'Air jump · Jump a second time')
    if (!this.tutorial) return ''
    if (r.stage === 12 && p.x < 320) {
      return touch ? text('Links ziehen · rechts springen', 'Drag on the left · jump on the right')
        : text('A D  Laufen  ·  Leertaste  Springen', 'A D  Move  ·  Space  Jump')
    }
    if (r.stage === 13 && g.time < 6) return touch ? text('Puls · Angriff halten', 'Pulse · Hold attack')
      : text('Puls · J zum Feuern halten', 'Pulse · Hold J to fire')
    if (r.stage === 14 && !abilities.air && g.time < 6) return text('Folge den Stegen zum Luftsprung', 'Follow the ledges to the air jump')
    if (r.stage === 15 && (g.time < 5 || p.x >= 1176)) return touch ? text('Dash · Überbrückt weite Lücken', 'Dash · Cross wide gaps')
      : text('Umschalt · Dash über weite Lücken', 'Shift · Dash across wide gaps')
    if (r.stage === 16 && g.time < 7) return text('Wirbel · Fängt einen roten Schuss ab', 'Whorl · Catches one hostile shot')
    if (r.stage === 17 && g.time < 7) return text('Sucher · Lenkt zu nahen Gegnern', 'Seeker · Homes in on nearby foes')
    if (r.stage === 20 && g.time < 7) return text('Lasso zieht Stecker & schwingt zu Zugankern', 'Lasso pulls plugs & zips to hooks')
    if (r.stage === 21 && g.time < 7) return text('Aufwinde tragen dich nach oben', 'Updraft vents lift you upward')
    if (r.stage === 22 && g.time < 6) return text('Der Lift öffnet den Rückweg zum Pumpenraum', 'The lift opens a shortcut back to the Pump Room')
    if (r.stage === 24 && g.time < 6) return text('Sprungpads katapultieren dich nach oben', 'Spring pads launch you upward')
    if (r.stage === 26 && g.time < 7) return text('Blitzlanze · Durchbohrt Wände & lädt Spulen', 'Volt Lance · Breaks walls & charges coils')
    if (r.stage === 32 && g.time < 7) return text('Gezeitenstoß · Rundum-Impuls um LUX', 'Tide Nova · Radial pulse around LUX')
    return ''
  }
  private status() {
    const { run: r, player: p, map, boss, enemies, chainTime, chain } = this.g
    if (this.lastHp !== r.hp) {
      this.lastHp = r.hp
      this.hearts.innerHTML = Array.from(
        { length: r.max },
        (_, i) => '<i class="' + (i < r.hp ? 'alive' : '') + '"></i>',
      ).join('')
      this.hearts.ariaLabel = this.en && this.low ? r.hp + ' of ' + r.max + ' hearts' : r.hp + ' von ' + r.max + ' Herzen'
    }
    this.charge.style.transform = 'scaleX(' + clamp(1 - p.ready / dashTime(this.g), 0, 1) + ')'
    const e = enemies.find((e) => e.boss)
    this.bar.style.transform =
      'scaleX(' + (boss ? (e ? Math.max(0, e.hp / e.max) : 0) : Math.min(1, p.x / (map.width - 42))) + ')'
    if (this.coins && this.coins.textContent !== String(r.coins)) this.coins.textContent = String(r.coins)
    const power =
      r.trial === 'race'
        ? clock(Math.max(0, Math.ceil(raceSeconds - r.elapsed)))
        : chainTime > 0
          ? '×' + chain + ' ECHO'
          : this.g.fury > 0
            ? 'BOOST ' + Math.ceil(this.g.fury)
            : this.g.shield
              ? (this.en && this.low ? 'SHIELD' : 'SCHILD')
              : ''
    if (this.boost.textContent !== power) this.boost.textContent = power
    const touch = matchMedia('(any-pointer:coarse)').matches
    const gun = arms[r.weapon]
    const lowArm = this.en
      ? englishArms[r.weapon]
      : r.weapon === 7
        ? 'Lasso'
        : r.weapon === 8
          ? 'Peitsche'
          : r.weapon === 9
            ? 'Schallbogen'
            : r.weapon === 10
              ? 'Blitzlanze'
              : r.weapon === 11
                ? 'Gezeitenstoß'
                : undefined
    const gunName = (this.low ? lowArm : undefined) ?? gun.name
    if (this.weapon.textContent !== gunName) {
      this.weapon.textContent = gunName
      this.weapon.style.color = gun.color
      this.weapon.ariaLabel = gunName + (this.en && this.low ? ' · Switch weapon' : ' · Waffe wechseln')
    }
    let tip = ''
    const g = this.g
    if (this.low) {
      const abilities = lowAbilities(r)
      this.charge.parentElement!.hidden = !abilities.dash
      this.weapon.hidden = !abilities.pulse
      this.weapon.disabled =
        !abilities.lasso &&
        !abilities.whip &&
        !abilities.whorl &&
        !abilities.seeker &&
        !abilities.arc &&
        !abilities.volt &&
        !abilities.nova
      this.weapon.dataset.tool = r.weapon === 7 ? 'lasso' : r.weapon === 8 ? 'whip' : ''
      tip = this.lowTip(touch)
    } else if (g.vault)
      tip =
        p.x < 66
          ? '↓ Zurück  ·  Halte Richtung Wand zum Klettern'
          : p.x > map.width - 195
            ? 'Über dem Siegel springen, dann ↓'
            : 'Finde das Bodensiegel rechts'
    else if (atHatch(g) && !recovered(g))
      tip = gateOpen(g) ? '↓ Kammer betreten' : 'Luke gesperrt · Wächter rechts'
    else if (hasHatch(g) && !recovered(g) && gateOpen(g) && p.x > hatchX(g)) tip = '← Luke offen    ·    Tor →'
    else if (!boss && map.width - p.x < 390)
      tip = gateOpen(this.g) ? 'Tor offen  →' : 'Besiege den markierten Wächter'
    else if (r.stage === 0) {
      if (p.x < 160) tip = touch ? 'Laufen  ·  2× Sprung' : 'A D  Laufen    ·    2× Leertaste  Springen'
      else if (p.x < 490) tip = touch ? 'Angriff halten  ·  Zielautomatik' : 'J halten  ·  Puls mit Zielautomatik'
      else if (p.x < 840)
        tip = touch ? 'Dash durch Gegner lädt ihn neu' : 'Shift  ·  Dash durch Gegner lädt ihn neu'
      else if (p.x < 1120) tip = touch ? 'Waffenname antippen · Wechsel' : 'Q · Waffe wechseln'
      else if (p.x < 1380) tip = 'Im Sprung ↓ für Sturzschlag'
    } else if (r.stage === 9 && p.x < 220)
      tip = touch ? 'Waffenname antippen · Wechsel' : 'J halten · Q wechselt die Waffe'
    else if (r.stage === 10 && p.x < 225) tip = 'Prismen · Warte aufs Zielkreuz, dann spring'
    else if (r.stage === 11 && g.time < 2.5) tip = 'Dash wirft Geschosse zurück'
    else if (r.stage < 9 && r.stage % 3 === 1 && p.x < 290) tip = 'Richtung Wand halten · Sprung stößt ab'
    else if (enemies.some((e) => e.kind === 'sentry' && Math.abs(p.x - e.x) < 150))
      tip = 'Gegen Schilde · Dash oder Lanze'
    else if (enemies.some((e) => e.kind === 'manta' && Math.abs(p.x - e.x) < 150))
      tip = 'Minenrochen · Abstand halten'
    if (tip !== this.prevTip) {
      this.tip.textContent = tip
      this.prevTip = tip
    }
  }
  draw(delta: number, reduced: boolean) {
    const g = this.g,
      c = this.c,
      p = g.player,
      m = g.map,
      t = g.time
    const artTime = reduced && this.low ? 0 : t
    this.learned = Math.max(0, this.learned - delta)
    this.toolTip = Math.max(0, this.toolTip - delta)
    for (const event of g.events) {
      if (event.sound !== 'spark' && !(event.sound === 'jump' && event.dy === 1)) audio.play(event.sound)
      this.fx.push({ ...event, age: 0 })
      if (this.low && event.sound === 'upgrade') {
        if ([7, 8, 9, 10, 11].includes(event.dx)) this.toolTip = 7
        else this.learned = 4
      }
      if (event.sound === 'hurt' || event.sound === 'fall') {
        this.shake = 3
        this.red = 0.34
      }
      if (event.sound === 'kill') this.shake = event.dx * 1.4
    }
    g.events.length = 0
    this.shake = Math.max(0, this.shake - delta * 19)
    this.red = Math.max(0, this.red - delta * 1.6)
    const cam = Math.round(g.cam)
    if (this.low) drawLow(c, g.run.stage, cam, m.width, t, reduced, back)
    else if (g.run.stage >= 9) drawTide(c, g.run.stage, cam, t, reduced)
    else {
      c.fillStyle = '#100f2b'
      c.fillRect(0, 0, 480, 270)
      const shift = cam / Math.max(1, m.width - 480)
      if (back.naturalWidth)
        c.drawImage(back, 0, 2 + g.zone * 540, 971, 536, -Math.round(58 * shift), -16, 538, 302)
      c.fillStyle = g.boss ? '#08042572' : '#07062238'
      c.fillRect(0, 0, 480, 270)
      const fog = c.createLinearGradient(0, 95, 0, 270)
      fog.addColorStop(0, '#08062700')
      fog.addColorStop(1, '#07051eac')
      c.fillStyle = fog
      c.fillRect(0, 95, 480, 175)
      if (g.vault) gallery(c, g, cam, reduced ? 0 : t)
      if (!reduced && !g.vault) {
        c.fillStyle = ['#a2e4ff', '#ffac59', '#f2abff'][g.zone]
        for (let i = 0; i < 65; i++) {
          c.globalAlpha = 0.46 + 0.36 * Math.sin(t * 1.8 + i)
          const x = (i * 79 + 4800 + Math.sin(t + i) * 5 - cam * 0.44) % 480
          c.fillRect(Math.floor(x), Math.floor(270 - ((i * 47 + t * (4 + (i % 9))) % 270)), i % 4 ? 1 : 2, 1)
        }
        c.globalAlpha = 1
      }
    }
    c.save()
    const jitter = () => (reduced ? 0 : Math.round((Math.random() * 2 - 1) * this.shake))
    c.translate(-cam + jitter(), jitter())
    c.drawImage(this.floor, cam, 0, 480, 270, cam, 0, 480, 270)
    if (this.low) {
      if (m.movers) {
        for (const mover of m.movers) {
          const rect = moverRect(mover, artTime)
          if (rect.x + rect.w < cam - 16 || rect.x > cam + 496) continue
          drawMover(c, rect.x, rect.y, rect.w, artTime, reduced)
        }
      }
      if (m.vents) {
        for (const v of m.vents) {
          if (v.x + v.w < cam - 8 || v.x > cam + 488) continue
          const state = ventCycle(v, g.time)
          drawVent(c, v.x, v.y, v.w, v.h, state.active, state.charge, artTime, reduced)
        }
      }
      if (m.pads) {
        for (const pad of m.pads) {
          if (pad.x < cam - 24 || pad.x > cam + 504) continue
          drawPad(c, pad.x, pad.y, pad.w ?? 26, artTime, reduced)
        }
      }
      if (m.barriers) {
        m.barriers.forEach((b, id) => {
          if (barrierBroken(g, id) || b.x + b.w < cam - 8 || b.x > cam + 488) return
          drawBarrier(c, b.x, b.y, b.w, b.h, artTime, reduced)
        })
      }
      this.drawLowDoors(cam)
      if (m.relays) {
        m.relays.forEach((relay, id) => {
          if (relay.x < cam - 24 || relay.x > cam + 504) return
          drawRelay(c, relay.x, relay.y, relayLit(g, id), artTime, reduced)
        })
      }
      if (m.coils) {
        m.coils.forEach((coil, id) => {
          if (coil.x < cam - 24 || coil.x > cam + 504) return
          drawCoil(c, coil.x, coil.y, coilCharged(g, id), artTime, reduced)
        })
      }
      if (m.plugs) {
        m.plugs.forEach((plug, id) => {
          if (plug.x < cam - 24 || plug.x > cam + 504) return
          drawPlug(c, plug.x, plug.y, plugPulled(g, id), artTime, reduced)
        })
      }
      if (m.hooks) {
        for (const hook of m.hooks) {
          if (hook.x < cam - 24 || hook.x > cam + 504) continue
          drawHook(c, hook.x, hook.y, artTime, reduced)
        }
      }
      if (m.tapes) {
        for (const tape of m.tapes) {
          if (tapeCollected(g.run, tape.id) || tape.x < cam - 24 || tape.x > cam + 504) continue
          drawTape(c, tape.x, tape.y, artTime, reduced)
        }
      }
    } else {
      drawRoutes(c, g, reduced ? 0 : t)
      if (!g.boss && !g.vault) gate(c, m.width - 42, m.platforms[m.platforms.length - 1].y, gateOpen(g), t)
    }
    for (const o of m.pickups)
      if (o.x >= cam - 13 && o.x < cam + 494) loot(c, o.kind, o.x, o.y, artTime + o.x * 0.02)
    if (this.low && g.run.weapon === 7 && !g.tool && !g.end) {
      const target = lassoAction(g)
      if (target) drawLassoTarget(c, target, target.kind === 'enemy' ? 12 : 9, target.color)
    }
    for (const s of m.signs)
      if (s.x > cam + 30 && s.x < cam + 450 && Math.abs(p.x - s.x) > 44) label(c, s.text, s.x, s.y, mint)
    for (const e of g.enemies) {
      if (e.x < cam - 44 || e.x > cam + 524 || e.hp <= 0) continue
      if (e.charge > 0 && !enemyWarning(c, e, g.run.hard, reduced)) {
        c.globalAlpha = 0.4 + e.charge * 0.5
        c.strokeStyle = '#ff746f'
        c.setLineDash([3, 4])
        c.beginPath()
        c.moveTo(e.x, e.y)
        c.lineTo(e.tx, e.ty)
        c.stroke()
        c.setLineDash([])
        circle(c, e.tx, e.ty, 13 - e.charge * 9, pink)
        if (e.boss && e.phase % 3 === 2) {
          c.fillStyle = '#ff486040'
          c.fillRect(e.tx - 22, 0, 44, 270)
          c.fillStyle = pink
          c.fillRect(e.tx - 22, 0, 1, 270)
          c.fillRect(e.tx + 22, 0, 1, 270)
        }
        c.globalAlpha = 1
      }
      const elite = e.elite && !e.boss
      c.save()
      c.translate(Math.round(e.x), Math.round(e.y))
      if (elite) {
        glow(c, 0, 0, 28, '#ff405e')
        c.scale(1.4, 1.4)
      }
      foe(c, e.kind, 0, 0, e.face, artTime, e.flash > 0 && !(reduced && this.low), e.charge)
      c.restore()
      if (!e.boss && (elite || e.hp < e.max)) {
        const y = Math.round(e.y) - (elite ? 25 : 18)
        c.fillStyle = '#09051a'
        c.fillRect(Math.round(e.x) - 11, y, 22, 4)
        c.fillStyle = elite ? gold : pink
        c.fillRect(Math.round(e.x) - 10, y + 1, Math.ceil((20 * e.hp) / e.max), 2)
        if (elite) label(c, this.en && this.low ? 'KEEPER' : 'WÄCHTER', Math.round(e.x), y - 5, gold)
      }
    }
    for (const s of g.shots) {
      const x = Math.round(s.x),
        y = Math.round(s.y)
      const col = s.gun === 5 && s.echo ? '#c7fff5' : s.gun ? arms[s.gun].color : s.hostile ? '#ff3556' : s.echo ? '#dd87ff' : mint
      glow(c, x, y, 11, col)
      if (s.hostile) {
        c.fillStyle = '#490d37'
        c.fillRect(x - 4, y - 4, 9, 9)
        c.fillStyle = col
        c.fillRect(x - 3, y - 3, 7, 7)
        c.fillStyle = '#fffcbf'
        c.fillRect(x - 1, y - 1, 3, 3)
      } else {
        c.save()
        c.translate(x, y)
        c.rotate(Math.atan2(s.vy, s.vx))
        c.fillStyle = col
        if (s.gun === 3) {
          if (!reduced) c.rotate(t * 18)
          for (let i = -6; i <= 6; i += 2) {
            const x = 2 - Math.abs(i)
            c.fillRect(x - 2, i, 5, 2)
            c.fillStyle = '#fffbd0'
            c.fillRect(x + 1, i, 2, 2)
            c.fillStyle = col
          }
        } else if (s.gun === 4) {
          c.fillRect(-13, -1, 12, 2)
          c.rotate(Math.PI / 4)
          c.fillRect(-4, -4, 8, 8)
          c.fillStyle = 'white'
          c.fillRect(-2, -2, 4, 4)
        } else if (s.gun === 5) {
          if (!reduced) c.rotate(t * 13)
          for (let i = 0; i < 4; i++) {
            c.rotate(Math.PI / 2)
            c.fillStyle = '#283436'
            c.fillRect(1, -3, 8, 5)
            c.fillStyle = col
            c.fillRect(1, -2, 7, 3)
            c.fillRect(5, -4, 3, 2)
            c.fillStyle = '#fffde7'
            c.fillRect(6, -4, 2, 1)
          }
          c.fillStyle = '#fffdde'
          c.fillRect(-2, -2, 4, 4)
        } else if (s.gun === 6) {
          c.fillRect(-13, -3, 5, 1)
          c.fillRect(-13, 2, 5, 1)
          c.fillRect(-9, -2, 14, 4)
          c.fillStyle = '#dee7ff'
          c.fillRect(-5, -1, 12, 2)
          c.fillStyle = '#fff8fd'
          c.fillRect(0, -2, 4, 4)
        } else if (s.gun === 9) {
          c.fillStyle = '#183f52'
          c.fillRect(-4, -10, 4, 20)
          c.fillRect(0, -7, 4, 14)
          c.fillStyle = col
          c.fillRect(-3, -9, 3, 18)
          c.fillRect(0, -6, 3, 12)
          c.fillStyle = '#f2ffff'
          c.fillRect(-1, -7, 2, 14)
          c.fillRect(1, -4, 2, 8)
        } else if (s.gun === 10) {
          c.fillStyle = '#2d1e52'
          c.fillRect(-20, -4, 34, 8)
          c.fillStyle = col
          c.fillRect(-19, -3, 31, 6)
          c.fillStyle = '#8ef8ff'
          c.fillRect(-16, -2, 26, 4)
          c.fillStyle = '#fffef8'
          c.fillRect(-10, -1, 18, 2)
        } else {
          c.fillRect(s.gun === 2 ? -19 : -8, -2, s.gun === 2 ? 24 : 12, 4)
          c.fillStyle = 'white'
          c.fillRect(-5, -1, 9, 2)
        }
        c.restore()
      }
    }
    if (p.dash > 0 && !reduced) this.ghosts.push({ x: p.x, y: p.y, age: 0, face: p.face })
    this.ghosts = this.ghosts.filter((o) => (o.age += delta) < 0.13)
    for (const q of this.ghosts) {
      c.globalAlpha = 0.48 * (1 - q.age / 0.13)
      hero(c, q.x, q.y, q.face, 'dash', t, true)
    }
    c.globalAlpha = 1
    if (p.wall) {
      for (let i = 0; i < 4; i++) {
        c.fillStyle = mint
        c.fillRect(Math.round(p.x + p.wall * 6), Math.floor(p.y - 14 + ((i * 6 + t * 40) % 25)), 2, 3)
      }
    }
    if (p.diving) {
      glow(c, p.x, p.y, 27, gold)
      c.fillStyle = gold
      for (let i = -1; i <= 1; i++) c.fillRect(Math.round(p.x + i * 7), Math.round(p.y - 36), 2, 30)
    }
    if (g.shield) circle(c, p.x, p.y - 12, 19, mint)
    if (g.fury > 0) glow(c, p.x, p.y - 12, 22, mint)
    const tool = this.low && g.tool
    if (tool) drawTool(c, p, tool, reduced)
    if (p.inv > 0 && p.dash <= 0 && !reduced && !(this.low && g.run.stage === 12 && t < 1))
      c.globalAlpha = 0.56 + 0.3 * Math.cos(t * 33)
    const pose = tool
      ? 'fire'
      : p.wall
        ? 'climb'
        : p.dash > 0
          ? 'dash'
          : p.ground < 0
            ? p.vy < 0
              ? 'up'
              : 'fall'
            : Math.abs(p.vx) > 5
              ? 'run'
              : p.fired > 0
                ? 'fire'
                : 'idle'
    hero(c, Math.round(p.x), Math.round(p.y), p.face, pose, artTime, p.inv > 1.32 && !(reduced && this.low))
    c.globalAlpha = 1
    this.fx = this.fx.filter((f) => {
      const a = (f.age += delta),
        k = f.sound
      if (a > 0.46) return false
      const col = k === 'kill' || k === 'hurt' ? '#ff725c' : k === 'gold' || k === 'hit' ? gold : mint
      c.globalAlpha = 1 - a / 0.46
      if (k === 'spark' && a < 0.16) {
        c.strokeStyle = mint
        c.beginPath()
        c.moveTo(f.x, f.y)
        c.lineTo((f.x + f.dx) / 2 + 6, (f.y + f.dy) / 2 - 5)
        c.lineTo(f.dx, f.dy)
        c.stroke()
      }
      if (k === 'echo' || k === 'kill' || k === 'double') {
        const size = k === 'echo' ? f.dx : k === 'kill' ? 18 * f.dx : 12
        circle(c, f.x, f.y, Math.min(1, a * 4) * size, col)
      }
      if (k === 'heal') label(c, '+ HP', Math.round(f.x), Math.round(f.y - 13 * a), mint)
      if (k === 'impact' && a < 0.23) {
        c.fillStyle = gold
        c.fillRect(f.x - 210 * a, f.y - 4, 420 * a, 3)
      }
      if (!reduced && !['scatter', 'shot', 'lance', 'enemy'].includes(k)) {
        c.fillStyle = col
        for (let i = 0; i < (k === 'kill' ? 28 : 7); i++) {
          const angle = i * 2.4,
            d = (1 - Math.exp(-a * 5)) * ((i % 5) + 1) * (k === 'kill' ? 10 : 4)
          c.fillRect(
            Math.round(f.x + Math.cos(angle) * d),
            Math.round(f.y + Math.sin(angle) * d + a * a * 48),
            2,
            2,
          )
        }
      }
      c.globalAlpha = 1
      return true
    })
    c.restore()
    if (!reduced && this.red > 0) {
      c.fillStyle = 'rgba(255,40,96,' + this.red + ')'
      c.fillRect(0, 0, 480, 270)
    }
    this.status()
  }
  private drawLowDoors(cam: number) {
    const { g, c } = this
    const at = doorAt(g)
    const canDash = lowAbilities(g.run).dash
    for (const door of doors(g.run.stage)) {
      const { x, y, to } = door
      if (x < cam - 20 || x > cam + 500) continue
      const open = lowDoorOpen(g, door)
      const near = at?.to === to
      const sealed = !!door.dashSeal && !g.run.low?.seal
      const finished =
        (to === 19 && !!g.run.low?.complete) ||
        (to === 23 && !!g.run.low?.echoClear) ||
        (to === 27 && !!g.run.low?.dredgerClear) ||
        (to === 35 && !!g.run.low?.leviathanClear) ||
        (to === 39 && !!g.run.low?.abyssClear)
      lowDoor(c, x, y, open, !!door.dashSeal, sealed, near && (!sealed || canDash), finished)
      if (!sealed && !near && Math.abs(g.player.x - x) < 123) {
        label(c, roomName(to, this.en), clamp(x, cam + 46, cam + 434), y - 43, open || finished ? mint : gold)
      }
    }
  }
}
