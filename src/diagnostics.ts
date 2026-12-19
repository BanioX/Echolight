import './diagnostics.css'

export type Telemetry = {
  dt?: number
  room?: string | number
  actors?: number | { enemies?: number; shots?: number; effects?: number }
  position?: { x: number; y: number }
  hp?: number
  boss?: boolean
}
type Preferences = { fps: boolean; debug: boolean; en?: boolean }
export function executeLocalCommand(raw: string, telemetry: Telemetry, fps: number, en = false): string | 'clear' | undefined {
  const command = raw.trim().toLowerCase()
  switch (command) {
    case 'help': return en ? 'Commands: help, status, position, actors, room, fps, clear. Local read-only queries only.' : 'Befehle: help, status, position, actors, room, fps, clear. Nur lokale, lesende Abfragen.'
    case 'status': return `dt=${fmt(telemetry.dt)}s · ${en ? 'Room' : 'Raum'}=${telemetry.room ?? '—'} · HP=${telemetry.hp ?? '—'} · Boss=${telemetry.boss ? (en ? 'yes' : 'ja') : (en ? 'no' : 'nein')}`
    case 'position': return telemetry.position ? `LUX x=${fmt(telemetry.position.x)} y=${fmt(telemetry.position.y)}` : en ? 'Position data unavailable.' : 'Keine Positionsdaten verfügbar.'
    case 'actors': {
      const a = telemetry.actors
      return typeof a === 'number' ? `${en ? 'Actors' : 'Akteure'}=${a}` : a ? `${en ? 'Enemies' : 'Gegner'}=${a.enemies ?? '—'} · ${en ? 'Shots' : 'Schüsse'}=${a.shots ?? '—'} · ${en ? 'Effects' : 'Effekte'}=${a.effects ?? '—'}` : en ? 'Actor data unavailable.' : 'Keine Akteurdaten verfügbar.'
    }
    case 'room': return `${en ? 'Room' : 'Raum'}=${telemetry.room ?? '—'}`
    case 'fps': return `FPS=${fps || (en ? 'measuring' : 'wird gemessen')}`
    case 'clear': return 'clear'
    case '': return undefined
    default: return en ? `Unknown command: ${raw.trim().slice(0, 80)}. Use help.` : `Unbekannter Befehl: ${raw.trim().slice(0, 80)}. Nutze help.`
  }
}

/** Local-only diagnostics. Commands are exact matches; no code execution or networking. */
class Diagnostics {
  private prefs: Preferences = { fps: false, debug: false, en: false }
  private fpsNode?: HTMLElement
  private launcher?: HTMLButtonElement
  private panel?: HTMLElement
  private output?: HTMLElement
  private command?: HTMLInputElement
  private telemetry: Telemetry = {}
  private history: string[] = []
  private lastStamp = 0
  private intervalStart = 0
  private frames = 0
  private fpsValue = 0

  configure(prefs: Preferences) {
    this.prefs = { ...prefs }
    this.ensureNodes()
    this.fpsNode!.hidden = !this.prefs.fps
    this.launcher!.hidden = !this.prefs.debug
    this.launcher!.textContent = this.prefs.en ? 'Debug' : 'Diagnose'
    this.launcher!.setAttribute('aria-label', this.prefs.en ? 'Open debug console' : 'Diagnosekonsole öffnen')
    this.panel!.setAttribute('aria-label', this.prefs.en ? 'Local debug console' : 'Lokale Diagnosekonsole')
    this.panel!.querySelector('header strong')!.textContent = this.prefs.en ? 'Echolight · Debug' : 'Echolight · Diagnose'
    this.panel!.querySelector('header button')!.textContent = this.prefs.en ? 'Close' : 'Schließen'
    this.panel!.querySelector('header button')!.setAttribute('aria-label', this.prefs.en ? 'Close' : 'Schließen')
    this.command!.placeholder = this.prefs.en ? 'help' : 'help'
    this.command!.setAttribute('aria-label', this.prefs.en ? 'Local debug command' : 'Lokaler Diagnosebefehl')
    this.panel!.querySelector('form button')!.textContent = this.prefs.en ? 'Run' : 'Ausführen'
    if (!this.prefs.debug) this.closeConsole()
  }
  updateTelemetry(snapshot: Telemetry) { this.telemetry = { ...snapshot } }
  log(message: string) { this.write(`LOG ${message}`) }
  frame(stamp: number) {
    if (!this.prefs.fps) return
    if (this.lastStamp) {
      const delta = stamp - this.lastStamp
      if (delta > 0 && delta < 250) {
        this.frames++
        if (!this.intervalStart) this.intervalStart = this.lastStamp
      }
      if (this.intervalStart && stamp - this.intervalStart >= 500) {
        this.fpsValue = Math.round((this.frames * 1000) / (stamp - this.intervalStart))
        this.frames = 0
        this.intervalStart = stamp
      }
    }
    this.lastStamp = stamp
    this.ensureNodes()
    this.fpsNode!.textContent = `${this.fpsValue || '…'} FPS`
  }
  showConsole() {
    if (!this.prefs.debug) return
    this.ensureNodes()
    this.panel!.hidden = false
    this.write('Echolight lokale Diagnose. `help` zeigt Befehle.')
    this.command!.focus()
  }
  hideConsole() { this.closeConsole() }

  private closeConsole() { if (this.panel) this.panel.hidden = true }
  private ensureNodes() {
    if (this.fpsNode?.isConnected) return
    this.fpsNode = document.createElement('output')
    this.fpsNode.className = 'diagnostics-fps'
    this.fpsNode.dataset.testid = 'fps-display'
    this.fpsNode.setAttribute('aria-live', 'off')
    this.fpsNode.hidden = true
    this.launcher = document.createElement('button')
    this.launcher.type = 'button'
    this.launcher.className = 'diagnostics-launcher'
    this.launcher.dataset.testid = 'debug-display'
    this.launcher.textContent = this.prefs.en ? 'Debug' : 'Diagnose'
    this.launcher.setAttribute('aria-label', this.prefs.en ? 'Open debug console' : 'Diagnosekonsole öffnen')
    this.launcher.hidden = true
    this.launcher.addEventListener('click', () => this.panel?.hidden ? this.showConsole() : this.closeConsole())
    this.panel = document.createElement('section')
    this.panel.className = 'diagnostics-console'
    this.panel.dataset.testid = 'debug-console'
    this.panel.setAttribute('aria-label', 'Lokale Diagnosekonsole')
    this.panel.hidden = true
    const header = document.createElement('header')
    const title = document.createElement('strong')
    title.textContent = this.prefs.en ? 'Echolight · Debug' : 'Echolight · Diagnose'
    const close = document.createElement('button')
    close.type = 'button'; close.textContent = this.prefs.en ? 'Close' : 'Schließen'; close.setAttribute('aria-label', this.prefs.en ? 'Close' : 'Schließen')
    close.addEventListener('click', () => this.closeConsole())
    header.append(title, close)
    this.output = document.createElement('pre')
    this.output.setAttribute('aria-live', 'polite')
    const form = document.createElement('form')
    this.command = document.createElement('input')
    this.command.type = 'text'; this.command.autocomplete = 'off'; this.command.spellcheck = false
    this.command.setAttribute('aria-label', this.prefs.en ? 'Local debug command' : 'Lokaler Diagnosebefehl')
    this.command.placeholder = 'help'
    const submit = document.createElement('button')
    submit.type = 'submit'; submit.textContent = this.prefs.en ? 'Run' : 'Ausführen'
    form.append(this.command, submit)
    form.addEventListener('submit', (e) => { e.preventDefault(); this.runCommand(this.command!.value); this.command!.value = '' })
    this.panel.append(header, this.output, form)
    document.body.append(this.fpsNode, this.launcher, this.panel)
  }
  private runCommand(raw: string) {
    const result = executeLocalCommand(raw, this.telemetry, this.fpsValue, !!this.prefs.en)
    if (result === 'clear') { this.history = []; this.renderHistory() }
    else if (result) this.write(result)
  }
  private write(message: string) {
    this.history.push(message.slice(0, 240))
    this.history = this.history.slice(-40)
    this.renderHistory()
  }
  private renderHistory() { if (this.output) this.output.textContent = this.history.join('\n') }
}
function fmt(value: number | undefined) { return value === undefined || !Number.isFinite(value) ? '—' : value.toFixed(2) }

export const diagnostics = new Diagnostics()
