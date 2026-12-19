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
const labels = {
  swap: 'Waffe wechseln',
  left: 'Links',
  right: 'Rechts',
  jump: 'Sprung',
  fire: 'Angriff',
  dash: 'Dash',
  drop: 'Absteigen oder Sturzschlag',
}

// Original 16-pixel symbols. The direction keys rotate the same arrow.
const arrow = 'M7 2h2v2h2v2h2v2h2v2h-5v4H6v-4H1V8h2V6h2V4h2Z'
const symbols: Record<Action, string> = {
  swap: arrow,
  left: arrow,
  right: arrow,
  jump: arrow,
  drop: arrow,
  fire: 'M9 1h5v2h-2v2h-2v2h4v2h-2v2h-2v2H8v2H4v-2h2v-2h2V9H2V7h2V5h2V3h3Z',
  dash: 'M1 3h3v2h2v2h2v2H6v2H4v2H1v-2h2V9h2V7H3V5H1ZM8 3h3v2h2v2h2v2h-2v2h-2v2H8v-2h2V9h2V7h-2V5H8Z',
}

function button(action: Action) {
  const text = ['jump', 'fire', 'dash'].includes(action) ? labels[action] : ''
  return (
    '<button tabindex="-1" type="button" data-control="' +
    action +
    '" aria-label="' +
    labels[action] +
    '"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="' +
    symbols[action] +
    '"/></svg>' +
    text +
    '</button>'
  )
}

export class Controls {
  private overlay = document.createElement('div')
  private events = new AbortController()
  // Track independent fingers, physical keys and controller buttons. A release
  // should never cancel the same action still being held on another device.
  private sources = new Map<string | number, Action>()
  private pending = new Set<Action>()
  private padBlocked = new Set<Action>()
  private startHeld = false
  private padAvailable = typeof navigator.getGamepads === 'function'

  constructor(root: HTMLElement) {
    const { overlay } = this
    overlay.className = 'touch-pad'
    overlay.innerHTML =
      '<div>' +
      button('left') +
      button('right') +
      button('drop') +
      '</div>' +
      '<div>' +
      button('fire') +
      button('jump') +
      button('dash') +
      '</div>'
    root.append(overlay)
    const options = { signal: this.events.signal }
    window.addEventListener('touchstart', () => overlay.classList.add('touch-used'), {
      ...options,
      passive: true,
      once: true,
    })
    window.addEventListener(
      'keydown',
      (e) => {
        const action = keys.get(e.code)
        if (!action || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return
        if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable]'))
          return
        e.preventDefault()
        if (!e.repeat) this.press(e.code, action)
      },
      options,
    )
    window.addEventListener('keyup', (e) => this.sources.delete(e.code), options)
    window.addEventListener('blur', () => this.reset(), options)
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) this.reset()
      },
      options,
    )

    overlay.addEventListener('contextmenu', (e) => e.preventDefault(), options)
    overlay.addEventListener(
      'pointerdown',
      (e) => {
        const target = (e.target as Element).closest<HTMLElement>('[data-control]')
        if (!target || e.button !== 0) return
        e.preventDefault()
        target.setPointerCapture(e.pointerId)
        this.press(e.pointerId, target.dataset.control as Action)
        this.highlight()
      },
      options,
    )
    overlay.addEventListener(
      'pointermove',
      (e) => {
        if (!this.sources.has(e.pointerId)) return
        // Sliding across the directional keys changes direction without lifting.
        const target = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-control]')
        const action = target?.dataset.control as Action | undefined
        if (!action || this.sources.get(e.pointerId) === action) return
        this.press(e.pointerId, action)
        this.highlight()
      },
      options,
    )
    const release = (e: PointerEvent) => {
      if (this.sources.delete(e.pointerId)) this.highlight()
    }
    overlay.addEventListener('pointerup', release, options)
    overlay.addEventListener('pointercancel', release, options)
    overlay.addEventListener('lostpointercapture', release, options)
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
    try {
      pad = Array.from(navigator.getGamepads()).find((p): p is Gamepad => !!p?.connected)
    } catch {
      // Some embedded browsers disable the Gamepad API.
      this.padAvailable = false
    }
    const down = (i: number) => !!pad?.buttons[i]?.pressed
    const x = pad?.axes[0] ?? 0
    const state = {
      swap: down(3),
      left: down(14) || x < -0.35,
      right: down(15) || x > 0.35,
      jump: down(0),
      fire: down(2) || down(7),
      dash: down(1) || down(5),
      drop: down(13) || (pad?.axes[1] ?? 0) > 0.65,
    }
    for (const action of actions) {
      const id = 'pad-' + action
      if (!state[action]) {
        this.padBlocked.delete(action)
        this.sources.delete(id)
      } else if (!this.padBlocked.has(action)) this.press(id, action)
    }
    const start = down(9)
    if (start && !this.startHeld) document.querySelector<HTMLElement>('[data-act=pause]')?.click()
    this.startHeld = start
  }

  sample(): Input {
    this.pollPad()
    const active = new Set(this.sources.values())
    const input: Input = {
      axis: active.has('left') === active.has('right') ? 0 : active.has('right') ? 1 : -1,
      swap: this.pending.has('swap'),
      jump: this.pending.has('jump'),
      held: active.has('jump'),
      fire: active.has('fire') || this.pending.has('fire'),
      dash: this.pending.has('dash'),
      drop: this.pending.has('drop'),
    }
    this.pending.clear()
    return input
  }

  reset() {
    for (const action of actions) {
      if (this.sources.has('pad-' + action)) this.padBlocked.add(action)
    }
    this.sources.clear()
    this.pending.clear()
    this.highlight()
  }

  destroy() {
    this.events.abort()
    this.reset()
    this.overlay.remove()
    this.padAvailable = false
  }
}
