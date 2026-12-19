import './controls.css'

export type Input = {
  axis: -1 | 0 | 1
  jump: boolean
  held: boolean
  dash: boolean
  fire: boolean
  drop: boolean
  swap: boolean
}
export type Availability = { fire: boolean; dash: boolean; drop: boolean }
export function oneShot(active: boolean, wasActive: boolean, pending: boolean) {
  return { trigger: pending || (active && !wasActive), active }
}
export function stickState(dx: number, dy: number, radius: number, dropAvailable: boolean) {
  const distance = Math.hypot(dx, dy), dead = radius * 0.26
  return {
    axis: distance > dead && Math.abs(dx) > Math.max(dead, Math.abs(dy) * 0.76) ? (dx > 0 ? 1 : -1) as -1 | 0 | 1 : 0 as -1 | 0 | 1,
    drop: dropAvailable && distance > dead && dy > dead && Math.abs(dy) > Math.abs(dx) * 1.1,
    dead,
    distance,
  }
}

const bindings = {
  swap: ['KeyQ', 'KeyE'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  jump: ['Space', 'ArrowUp', 'KeyW'],
  fire: ['KeyJ', 'KeyC'],
  dash: ['ShiftLeft', 'ShiftRight', 'KeyK', 'KeyX'],
  drop: ['ArrowDown', 'KeyS'],
}
type Action = keyof typeof bindings
const actions = Object.keys(bindings) as Action[]
const keys = new Map(actions.flatMap((a) => bindings[a].map((code) => [code, a] as const)))
const labels: Record<Action, string> = {
  swap: 'Waffe wechseln', left: 'Links', right: 'Rechts', jump: 'Sprung', fire: 'Angriff', dash: 'Dash', drop: 'Absteigen oder Sturzschlag',
}
const labelsEn: Record<Action, string> = {
  swap: 'Switch weapon', left: 'Left', right: 'Right', jump: 'Jump', fire: 'Fire', dash: 'Dash', drop: 'Drop or dive attack',
}
const arrow = 'M7 2h2v2h2v2h2v2h2v2h-5v4H6v-4H1V8h2V6h2V4h2Z'
const symbols: Record<Action, string> = {
  swap: arrow, left: arrow, right: arrow, jump: arrow, drop: arrow,
  fire: 'M9 1h5v2h-2v2h-2v2h4v2h-2v2h-2v2H8v2H4v-2h2v-2h2V9H2V7h2V5h2V3h3Z',
  dash: 'M1 3h3v2h2v2h2v2H6v2H4v2H1v-2h2V9h2V7H3V5H1ZM8 3h3v2h2v2h2v2h-2v2h-2v2H8v-2h2V9h2V7h-2V5H8Z',
}
function button(action: Action, en = false) {
  const text = ['jump', 'fire', 'dash'].includes(action) ? (en ? labelsEn[action] : labels[action]) : ''
  return `<button tabindex="-1" type="button" data-testid="touch-${action}" data-control="${action}" aria-label="${en ? labelsEn[action] : labels[action]}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${symbols[action]}"/></svg>${text}</button>`
}

/** Keyboard, gamepad and touch input with independent, safely released sources. */
export class Controls {
  private overlay = document.createElement('div')
  private events = new AbortController()
  private sources = new Map<string | number, Action>()
  private pending = new Set<Action>()
  private padBlocked = new Set<Action>()
  private startHeld = false
  private padAvailable = typeof navigator.getGamepads === 'function'
  private availability: Availability = { fire: true, dash: true, drop: true }
  private en: boolean
  private stick?: { id: number; x: number; y: number }
  private stickAxis: -1 | 0 | 1 = 0
  private stickDrop = false
  private dropWasActive = false
  private visual = document.createElement('div')
  private knob = document.createElement('i')

  constructor(root: HTMLElement, _en = false) {
    this.en = _en
    this.overlay.className = 'touch-pad'
    this.overlay.innerHTML = `<div class="touch-move-zone" data-testid="touch-move-zone" aria-hidden="true"></div><div class="touch-actions">${button('fire', this.en)}${button('jump', this.en)}${button('dash', this.en)}${button('drop', this.en)}</div>`
    this.visual.className = 'touch-stick-visual'
    this.visual.dataset.testid = 'touch-stick'
    this.visual.setAttribute('aria-hidden', 'true')
    this.visual.append(this.knob)
    this.overlay.append(this.visual)
    root.append(this.overlay)
    const opts = { signal: this.events.signal }
    window.addEventListener('touchstart', () => this.overlay.classList.add('touch-used'), { ...opts, passive: true, once: true })
    window.addEventListener('keydown', (e) => {
      const action = keys.get(e.code)
      if (!action || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable]')) return
      e.preventDefault()
      if (!e.repeat) this.press(e.code, action)
    }, opts)
    window.addEventListener('keyup', (e) => this.sources.delete(e.code), opts)
    window.addEventListener('blur', () => this.reset(), opts)
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.reset() }, opts)
    this.overlay.addEventListener('contextmenu', (e) => e.preventDefault(), opts)
    this.overlay.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return
      const target = (e.target as Element).closest<HTMLElement>('[data-control]')
      if (target) {
        e.preventDefault()
        target.setPointerCapture(e.pointerId)
        this.press(e.pointerId, target.dataset.control as Action)
        this.highlight()
      } else if ((e.target as Element).closest('.touch-move-zone') && !this.stick) {
        e.preventDefault()
        const zone = this.overlay.querySelector<HTMLElement>('.touch-move-zone')!
        const bounds = this.overlay.getBoundingClientRect()
        this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }
        zone.setPointerCapture(e.pointerId)
        this.visual.style.left = `${e.clientX - bounds.left}px`
        this.visual.style.top = `${e.clientY - bounds.top}px`
        this.visual.classList.add('visible')
        this.moveStick(e.clientX, e.clientY)
      }
    }, opts)
    this.overlay.addEventListener('pointermove', (e) => {
      if (this.stick?.id === e.pointerId) { e.preventDefault(); this.moveStick(e.clientX, e.clientY); return }
      if (!this.sources.has(e.pointerId)) return
      const target = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-control]')
      const action = target?.dataset.control as Action | undefined
      if (action && this.sources.get(e.pointerId) !== action) { this.press(e.pointerId, action); this.highlight() }
    }, opts)
    const release = (e: PointerEvent) => {
      if (this.stick?.id === e.pointerId) this.releaseStick()
      if (this.sources.delete(e.pointerId)) this.highlight()
    }
    this.overlay.addEventListener('pointerup', release, opts)
    this.overlay.addEventListener('pointercancel', release, opts)
    this.overlay.addEventListener('lostpointercapture', release, opts)
  }

  setLanguage(en: boolean) {
    this.en = en
    for (const element of this.overlay.querySelectorAll<HTMLElement>('[data-control]')) {
      const action = element.dataset.control as Action
      const text = ['jump', 'fire', 'dash'].includes(action) ? (en ? labelsEn[action] : labels[action]) : ''
      element.setAttribute('aria-label', en ? labelsEn[action] : labels[action])
      const svg = element.querySelector('svg')
      element.replaceChildren(...(svg ? [svg] : []), document.createTextNode(text))
    }
  }

  setAvailability(availability: Availability) {
    this.availability = { ...availability }
    for (const action of ['fire', 'dash', 'drop'] as const) {
      const node = this.overlay.querySelector<HTMLElement>(`[data-control="${action}"]`)
      if (!availability[action]) {
        node?.remove()
        for (const [id, held] of this.sources) if (held === action) this.sources.delete(id)
        this.pending.delete(action)
      } else if (!node) this.overlay.querySelector('.touch-actions')?.insertAdjacentHTML('beforeend', button(action, this.en))
    }
    this.highlight()
  }

  private moveStick(x: number, y: number) {
    if (!this.stick) return
    const dx = x - this.stick.x, dy = y - this.stick.y
    const radius = Math.max(38, Math.min(58, innerWidth * 0.13))
    const state = stickState(dx, dy, radius, this.availability.drop)
    const distance = state.distance, dead = state.dead
    const length = Math.min(radius, distance)
    const knobX = distance ? (dx / distance) * length : 0, knobY = distance ? (dy / distance) * length : 0
    this.knob.style.transform = `translate(${knobX}px, ${knobY}px)`
    this.stickAxis = state.axis
    this.stickDrop = state.drop
  }
  private releaseStick() {
    this.stick = undefined
    this.stickAxis = 0
    this.stickDrop = false
    this.visual.classList.remove('visible')
  }
  private press(id: number | string, action: Action) {
    if (this.sources.get(id) !== action) this.pending.add(action)
    this.sources.set(id, action)
  }
  private highlight() {
    for (const button of this.overlay.querySelectorAll('button')) {
      const active = [...this.sources].some(([id, a]) => typeof id === 'number' && a === button.dataset.control)
      button.classList.toggle('pressed', active)
    }
  }
  private pollPad() {
    if (!this.padAvailable) return
    let pad: Gamepad | undefined
    try { pad = Array.from(navigator.getGamepads()).find((p): p is Gamepad => !!p?.connected) }
    catch { this.padAvailable = false }
    const down = (i: number) => !!pad?.buttons[i]?.pressed
    const x = pad?.axes[0] ?? 0
    const state = { swap: down(3), left: down(14) || x < -0.35, right: down(15) || x > 0.35, jump: down(0), fire: down(2) || down(7), dash: down(1) || down(5), drop: down(13) || (pad?.axes[1] ?? 0) > 0.65 }
    for (const action of actions) {
      const id = 'pad-' + action
      if (!state[action]) { this.padBlocked.delete(action); this.sources.delete(id) }
      else if (!this.padBlocked.has(action)) this.press(id, action)
    }
    const start = down(9)
    if (start && !this.startHeld) document.querySelector<HTMLElement>('[data-act=pause]')?.click()
    this.startHeld = start
  }
  sample(): Input {
    this.pollPad()
    const active = new Set(this.sources.values())
    const axis = this.stickAxis || (active.has('left') === active.has('right') ? 0 : active.has('right') ? 1 : -1)
    const dropActive = this.stickDrop || active.has('drop')
    const drop = oneShot(dropActive, this.dropWasActive, this.pending.has('drop'))
    const input: Input = {
      axis,
      swap: this.pending.has('swap'),
      jump: this.pending.has('jump'),
      held: active.has('jump'),
      fire: active.has('fire') || this.pending.has('fire'),
      dash: this.pending.has('dash'),
      drop: drop.trigger,
    }
    this.dropWasActive = drop.active
    this.pending.clear()
    return input
  }
  reset() {
    for (const action of actions) if (this.sources.has('pad-' + action)) this.padBlocked.add(action)
    this.sources.clear(); this.pending.clear(); this.dropWasActive = false; this.releaseStick(); this.highlight()
  }
  destroy() { this.events.abort(); this.reset(); this.overlay.remove(); this.padAvailable = false }
}
