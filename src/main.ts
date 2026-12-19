import './style.css'
import { audio } from './audio'
import { atmosphere, wordmark } from './art/brand'
import { icon } from './art/icons'
import { Scene } from './art/scene'
import { Controls } from './input'
import { begin, tick, dt, type World } from './game'
import { createRun, names, clock, upgrades, shop, cost, offers, advance } from './progression'
import { read, write } from './store'

let game: World | undefined, controls: Controls | undefined, scene: Scene | undefined
let now = 0,
  bank = 0,
  raf = 0,
  timeout = 0
function el<T extends HTMLElement = HTMLElement>(selector: string) {
  return document.querySelector<T>(selector)!
}
const screen = el('#screen'),
  popup = el<HTMLDialogElement>('#popup')
const logo = wordmark(),
  save = read()
let warned = false,
  noticeTimer = 0
function notify(text: string) {
  el('#notice').textContent = text
  clearTimeout(noticeTimer)
  noticeTimer = window.setTimeout(() => (el('#notice').textContent = ''), 3600)
}
function persist() {
  if (!write(save) && !warned) {
    warned = true
    notify('Speicher blockiert. Fortschritt gilt nur bis zum Schließen.')
  }
}

let back: (() => void) | undefined
const btn = (action: string, img: string, text: string, cls = '', label = text) =>
  `<button data-act="${action}" class="${cls}" aria-label="${label}" ${text ? '' : 'title="' + label + '"'}>${img ? icon(img) : ''}${text}</button>`
const square = (action: string, img: string, title: string) => btn(action, img, '', 'square', title)

function preferences() {
  document.body.classList.toggle('reduced', save.reduced)
  const v = save.muted ? 0 : 0.01
  audio.volume(save.music * v, save.fx * v)
  soundButton()
}
function dismiss() {
  popup.close()
  back = undefined
  audio.pause(false)
  resume()
}
function panel(title: string, html: string, close?: () => void, cls = '') {
  back = close
  stop()
  popup.className = cls
  popup.innerHTML = `<header><h2>${title}</h2>${close ? square('close', 'close', 'Schließen') : ''}</header>${html}`
  if (!popup.open) popup.showModal()
  popup.scrollTop = 0
  popup.querySelector<HTMLElement>('.primary,[autofocus]')?.focus({ preventScroll: true })
}

function home() {
  stop()
  controls?.destroy()
  controls = undefined
  scene = undefined
  game = undefined
  dismiss()
  audio.mood(0, 0)
  document.body.classList.remove('playing')
  const started = !!save.active
  screen.innerHTML = `<div class="home">
    <div class="utility">
      ${square('sound', save.muted ? 'mute' : 'sound', save.muted ? 'Ton einschalten' : 'Ton ausschalten')}
      ${document.fullscreenEnabled ? square('fullscreen', document.fullscreenElement ? 'exit' : 'full', 'Vollbild umschalten') : ''}
    </div>
    <div class="menu">
      <h1><img src="${logo}" alt="Echolight"></h1>
      <p class="sub">Durch die Flut. Hinauf zum Kern.</p>
      <nav>
        ${btn('play', 'play', started ? 'Fortsetzen' : save.hard ? 'Sturm starten' : 'Spielen', 'primary big')}
        ${btn('shop', 'spark', 'Werkstatt')}
        ${btn('records', 'gold', 'Bestwerte')}
        ${btn('help', 'hint', 'Steuerung')}
        ${btn('settings', 'gear', 'Einstellungen')}
      </nav>
    </div>
    <footer>${save.attempts ? `${icon('gold')} ${save.money} Chips` : 'Version 2.0'}</footer>
  </div>`
}
function options() {
  const volume = (key: 'music' | 'fx', name: string) =>
    `<label>${name}<input data-key="${key}" type="range" min="0" max="100" value="${save[key]}"><output>${save[key]}%</output></label>`
  panel(
    'Einstellungen',
    `
    ${volume('music', 'Musik')}${volume('fx', 'Effekte')}
    <label><input type="checkbox" data-key="muted" ${save.muted ? 'checked' : ''}> Ton aus</label>
    <label><input type="checkbox" data-key="reduced" ${save.reduced ? 'checked' : ''}> Bewegung reduzieren</label>
    <h3>Steuerung</h3>
    <p class="small">A und D zum Laufen, Leertaste zum Springen, J für den Puls und Shift zum Dash. Esc öffnet die Pause.</p>
    ${btn('close', 'check', 'Fertig', 'primary')}`,
    game ? pause : dismiss,
  )
}
function soundButton() {
  const b = el('[data-act="sound"]')
  if (b) {
    b.innerHTML = icon(save.muted ? 'mute' : 'sound')
    b.title = save.muted ? 'Ton einschalten' : 'Ton ausschalten'
    b.ariaLabel = b.title
  }
}
document.addEventListener('fullscreenchange', () => {
  const b = el('[data-act="fullscreen"]')
  if (b) b.innerHTML = icon(document.fullscreenElement ? 'exit' : 'full')
})
popup.oncancel = (e) => {
  e.preventDefault()
  back?.()
}
popup.oninput = (e) => {
  const input = e.target as HTMLInputElement
  const key = input.dataset.key
  if (key === 'fx' || key === 'music') {
    save[key] = input.valueAsNumber
    input.nextElementSibling!.textContent = input.value + '%'
    save.muted = false
    el<HTMLInputElement>('[data-key="muted"]').checked = false
  } else if (key === 'reduced' || key === 'muted') save[key] = input.checked
  preferences()
  persist()
}
popup.onchange = (e) => {
  if ((e.target as HTMLElement).dataset.key === 'fx') audio.play('pickup')
}
function stop() {
  cancelAnimationFrame(raf)
  controls?.reset()
}
function resume() {
  if (!game || game.end || popup.open) return
  now = performance.now()
  bank = 0
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(frame)
}
const idle = { axis: 0, held: false, jump: false, fire: false, dash: false, drop: false }
function frame(stamp: number) {
  const g = game
  if (!g || !scene || !controls || popup.open) return
  const delta = Math.min(0.08, Math.max(0, (stamp - now) * 0.001))
  now = stamp
  bank += delta
  while (bank >= dt && !g.end) {
    const input = g.freeze > 0 ? idle : controls.sample()
    if (popup.open) return
    tick(g, input)
    bank -= dt
  }
  scene.draw(delta, save.reduced)
  audio.mood(
    g.boss ? 4 : g.zone + 1,
    g.boss ? 1 : Math.min(1, 0.3 + g.chain * 0.25 + (g.player.fired > 0 ? 0.35 : 0)),
  )
  if (g.end) {
    conclude(g)
    return
  }
  raf = requestAnimationFrame(frame)
}
function mount(g: World) {
  stop()
  controls?.destroy()
  popup.close()
  back = undefined
  game = save.active = g
  document.body.classList.add('playing')
  screen.innerHTML = `<div class="viewport"><canvas width="480" height="270" aria-label="Echolight"></canvas>
 <div class="hud">
  <section class="health"><div class="hearts"></div><div class="charge"><i></i></div><span class="boost"></span></section>
  <section class="where"><strong></strong><div class="progress"><i></i></div></section>
  <section class="money">${icon('gold')}<b></b></section>
  ${square('pause', 'pause', 'Pause')}
 </div>
 <div class="tip"></div></div>`
  controls = new Controls(screen)
  scene = new Scene(g, el('.viewport'))
  scene.draw(0, save.reduced)
  audio.pause(false)
  save.furthest = Math.max(save.furthest, g.run.stage + 1)
  persist()
  if (g.end === 'clear') choose(g)
  else {
    if (g.boss) audio.play('boss')
    resume()
  }
}
function start() {
  save.attempts++
  mount(begin(createRun(Math.floor(Math.random() * 4294967296), save.rank, save.hard)))
}
function pause() {
  if (!game || game.end) return
  persist()
  audio.pause(true)
  const r = game.run
  panel(
    'Pause',
    `<p class="small">${names[r.stage]} · ${clock(r.elapsed)} · ${r.coins} Chips<br>${r.mods.map((i) => upgrades[i][0]).join(' · ')}</p>
 <div class="stack">
 ${btn('close', 'play', 'Weiterspielen', 'primary')}
 ${btn('help', 'hint', 'Steuerung')}
 ${btn('settings', 'gear', 'Einstellungen')}
 ${btn('abandon', 'restart', 'Lauf neu starten')}
 ${btn('home', 'back', 'Speichern & Menü')}</div>`,
    dismiss,
  )
}
function help() {
  panel(
    'Steuerung',
    `<p>Bring LUX bis zum Kern. Besiege den goldmarkierten Wächter vor jedem Tor.</p>
 <div class="keys">
  <b>A D / ← →</b> Laufen
  <b>Leertaste / W</b> Springen
  <b>J / C</b> Puls halten
  <b>Shift / K / X</b> Echodash
  <b>S / ↓</b> Absteigen
  <b>Esc / P</b> Pause
 </div>
 <p>Drücke in der Luft erneut auf Sprung. Längeres Halten erhöht den Sprung. Der Puls zielt automatisch.</p>
 <p>Dashe durch Gegner, um Dash und Luftsprung aufzuladen. Ein Dash wirft feindliche Schüsse zurück. Türkise Kristalle geben dir fünf Sekunden Schnellfeuer.</p>
 <p class="small">Gamepad im Lauf · Stick, A für Sprung, X für Puls, B für Dash. Auf dem Handy empfehlen wir Querformat.</p>
 ${btn('close', 'check', 'Verstanden', 'primary')}`,
    game ? pause : dismiss,
    'wide',
  )
}
function workshop() {
  const list = shop
    .map(([title, text, img], i) => {
      const level = save.rank[i],
        price = cost(level)
      return `<button class="pick" data-act="buy-${i}" ${level >= 3 || save.money < price ? 'disabled' : ''}>${icon(img)}
    <span><strong>${title} · ${level}/3</strong>${text}</span><b>${level === 3 ? 'MAX' : price + ' ◆'}</b></button>`
    })
    .join('')
  panel(
    'Werkstatt',
    `<p class="gold">${save.money} Chips</p><p class="small">Verbesserungen gelten dauerhaft ab dem nächsten Lauf. Gesammelte Chips werden am Laufende gutgeschrieben.</p><div class="stack">${list}${btn('close', 'back', 'Zurück')}</div>`,
    dismiss,
    'wide',
  )
}
function records() {
  panel(
    'Bestwerte',
    `<div class="keys">
 <b>Rekord</b> ${save.best} Punkte
 <b>Abschnitt</b> ${save.furthest} / 9
 <b>Echokette</b> ×${save.chain}
 <b>Läufe</b> ${save.attempts}
 <b>Siege</b> ${save.wins}
 <b>Sturmsiege</b> ${save.hardWins}
 </div>${save.wins ? `<p>Im Sturm haben Gegner 35 % mehr Energie und greifen schneller an. Gilt für neue Läufe.</p>${btn('hard', 'spark', save.hard ? 'Sturm ausschalten' : 'Sturm einschalten', 'primary')}` : '<p class="small">Besiege den letzten Boss, um den Sturmmodus freizuschalten.</p>'}`,
    dismiss,
  )
}
function bankRun(g: World) {
  const r = g.run
  save.money += r.coins
  save.best = Math.max(save.best, r.score)
  save.chain = Math.max(save.chain, r.chain)
  save.active = null
  persist()
}
function conclude(g: World) {
  controls?.reset()
  const won = g.end === 'clear'
  if (won && g.run.stage === 8) {
    save.wins++
    if (g.run.hard) save.hardWins++
  }
  if (!won || g.run.stage === 8) bankRun(g)
  else persist()
  audio.play(won ? (g.run.stage === 8 ? 'finish' : g.boss ? 'gold' : 'win') : 'lose')
  const start = performance.now()
  function linger(ms: number) {
    if (g !== game) return
    scene?.draw(0.016, save.reduced)
    if (ms - start < (save.reduced ? 180 : 640)) {
      raf = requestAnimationFrame(linger)
      return
    }
    if (won && g.run.stage < 8) choose(g)
    else result(g, won)
  }
  raf = requestAnimationFrame(linger)
}
function choose(g: World) {
  const r = g.run
  audio.pause(true)
  const list = offers(r)
    .map((i) => {
      const [title, hint, img] = upgrades[i]
      return `<button class="pick" data-act="mod-${i}">${icon(img)}<span><strong>${title}</strong>${hint}</span></button>`
    })
    .join('')
  panel(
    'Modul wählen',
    `<p class="small">${names[r.stage]} geschafft · ${r.hp}/${r.max} Herzen · ${r.coins} Chips</p>
 <p>Wähle ein Modul für diesen Lauf.</p><div class="stack">${list}</div>
 <div class="next">Weiter zu ${names[r.stage + 1]} · +${g.boss ? 2 : 1} HP</div>`,
    undefined,
    'wide',
  )
}
function result(g: World, won: boolean) {
  const r = g.run
  audio.pause(true)
  panel(
    won ? 'Licht zurück' : 'Signal verloren',
    `<p>${won ? 'Der Kern erwacht. Zum ersten Mal seit der Flut antworten alle Leuchttürme. Im Menü unter Bestwerte wartet der Sturmmodus.' : 'LUX kehrt zum Leuchtturm zurück. Deine Chips kannst du in der Werkstatt ausgeben.'}</p>
 <div class="keys"><b>Abschnitt</b> ${r.stage + 1} / 9
 <b>Zeit</b> ${clock(r.elapsed)}
 <b>Abschüsse</b> ${r.kills}
 <b>Punkte</b> ${r.score}
 <b>Chips</b> +${r.coins}</div>
 <div class="stack">${btn('new', 'restart', 'Neuer Lauf', 'primary')}${btn('garage', 'spark', 'Werkstatt')}${btn('home', 'back', 'Hauptmenü')}</div>`,
    home,
  )
}
function act(a: string) {
  if (a.startsWith('buy-')) {
    const i = Number(a.slice(4)),
      price = cost(save.rank[i])
    if (price <= save.money) {
      save.money -= price
      save.rank[i]++
      persist()
      audio.play('upgrade')
      workshop()
    }
    return
  }
  if (a.startsWith('mod-') && game?.end === 'clear') {
    advance(game.run, Number(a.slice(4)))
    audio.play('upgrade')
    mount(begin(game.run))
    return
  }
  switch (a) {
    case 'play':
      if (save.active) mount(save.active)
      else start()
      break
    case 'close':
      back?.()
      break
    case 'home':
      home()
      break
    case 'settings':
      options()
      break
    case 'help':
      help()
      break
    case 'pause':
      pause()
      break
    case 'abandon':
      panel(
        'Lauf neu starten?',
        `<p>Deine Chips bleiben erhalten. Die Module dieses Laufs gehen verloren.</p><div class="stack">${btn('new', 'restart', 'Neu starten')}${btn('close', 'back', 'Abbrechen', 'primary')}</div>`,
        pause,
      )
      break
    case 'new':
      if (game && save.active) bankRun(game)
      start()
      break
    case 'shop':
      workshop()
      break
    case 'garage':
      home()
      workshop()
      break
    case 'records':
      records()
      break
    case 'hard':
      save.hard = !save.hard
      persist()
      home()
      break
    case 'sound':
      save.muted = !save.muted
      preferences()
      persist()
      break
    case 'fullscreen': {
      const change = document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()
      change.catch(() => notify('Vollbild ist hier nicht verfügbar.'))
    }
  }
}
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest('button')?.dataset.act
  if (!a) return
  audio.unlock()
  act(a)
  if (!a.includes('-')) audio.play('click')
})
window.addEventListener('pagehide', persist)
window.addEventListener('blur', () => {
  if (game && !popup.open && !game.end) pause()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    persist()
    if (game && !popup.open) pause()
  }
})
document.addEventListener('keydown', (e) => {
  if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
  if (popup.open) return
  if (!game && e.key === 'Enter' && document.activeElement === document.body) el('.big').click()
  if (game && (e.key === 'Escape' || e.code === 'KeyP')) {
    e.preventDefault()
    pause()
  }
})
atmosphere(el('#coast'))
preferences()
home()
