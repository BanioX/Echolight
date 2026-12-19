import './style.css'
import { audio } from './audio'
import { atmosphere, wordmark } from './art/brand'
import { icon } from './art/icons'
import { Scene } from './art/scene'
import { Controls } from './input'
import { arms, dispatch, fullSignal, recordings, recovered, hasHatch } from './depths'
import { begin, changeWeapon, tick, dt, type World } from './game'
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
      <button data-act="hard" class="mode ${save.hard ? 'storm' : ''}">${save.hard ? 'Sturm' : 'Flut'}</button>
      ${square('sound', save.muted ? 'mute' : 'sound', save.muted ? 'Ton einschalten' : 'Ton ausschalten')}
      ${document.fullscreenEnabled ? square('fullscreen', document.fullscreenElement ? 'exit' : 'full', 'Vollbild umschalten') : ''}
    </div>
    <div class="menu">
      <h1><img src="${logo}" alt="Echolight"></h1>
      <p class="sub">THE DROWNED CHOIR</p>
      <nav>
        ${btn('play', 'play', started ? 'Fortsetzen' : save.hard ? 'Sturm starten' : 'Spielen', 'primary big')}
        ${btn('shop', 'spark', 'Werkstatt')}
        ${btn('records', 'gold', 'Bestwerte')}
        ${btn('help', 'hint', 'Steuerung')}
        ${btn('settings', 'gear', 'Einstellungen')}
        ${btn('journal', 'crystal', 'Funkbuch · ' + countEchoes() + ' / 3', 'journal')}
      </nav>
    </div>
    <footer>${save.attempts ? `${icon('gold')} ${save.money} Chips` : 'Version 2.1'}</footer>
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
    <p class="small">A und D zum Laufen und Klettern, Leertaste zum Springen, J zum Feuern, Q zum Wechseln, Shift zum Dash und ↓ zum Sturzschlag. Esc öffnet die Pause.</p>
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
  while (bank >= dt && !g.end && !g.passage) {
    const input = g.freeze > 0 ? idle : controls.sample()
    if (popup.open) return
    tick(g, input)
    bank -= dt
  }
  if (g.passage) {
    travel(g)
    return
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
function countEchoes() {
  return recordings.filter((_, i) => save.echoes & (1 << i)).length
}
function chart(stage: number) {
  return (
    '<div class="chart" aria-label="Abschnitte">' +
    names
      .map(
        (name, i) =>
          '<span class="' +
          (i === stage ? 'now' : i < save.furthest ? 'seen' : '') +
          '">' +
          (i % 3 === 0 ? (save.echoes & (1 << Math.floor(i / 3)) ? '◆' : '◇') : i % 3 === 2 ? '✦' : '·') +
          '<small>' +
          String(i + 1).padStart(2, '0') +
          '</small></span>',
      )
      .join('') +
    '</div>'
  )
}
function journal() {
  const g = game || save.active
  const stage = g?.run.stage ?? Math.max(0, save.furthest - 1)
  const logs = recordings
    .map((rec, i) => {
      const found = !!(save.echoes & (1 << i))
      return (
        '<article><h3>' +
        (found ? '◆ ' : '◇ ') +
        rec.name +
        ' · ' +
        names[i * 3] +
        '</h3>' +
        (found
          ? rec.text
          : 'Besiege den Wächter. Geh zurück zur Bodenluke links vom Tor und drücke ↓. Zerschlage das Siegel im Nebenraum.') +
        '</article>'
      )
    })
    .join('')
  const chapters = dispatch
    .slice(0, Math.max(1, save.furthest))
    .map((text, i) => '<p><b>' + names[i] + '</b> · ' + text + '</p>')
    .join('')
  panel(
    'Funkbuch',
    chart(stage) +
      '<p class="gold">Drei kurze Schläge. Ein langer.</p><p>Schalte das Leuchtfeuer ein. Oder finde heraus, wer unter dem Hafen klopft.</p>' +
      logs +
      (save.rescued ? '<p class="gold">Elf Überlebende · Fähre geborgen</p>' : '') +
      '<h3>Empfangene Funksprüche</h3>' +
      chapters +
      btn('close', 'back', 'Zurück'),
    game ? pause : dismiss,
    'wide',
  )
}
function travel(g: World) {
  const passage = g.passage
  g.passage = ''
  const r = g.run
  if (passage === 'enter') {
    save.surface = g
    audio.play('checkpoint')
    const chamber = save.detour ?? begin(r, true)
    save.detour = null
    chamber.run = r
    chamber.shield = g.shield
    mount(chamber)
    return
  }
  const surface = save.surface
  if (!surface) return
  surface.run = r
  surface.shield = g.shield
  surface.player.inv = 1.45
  save.surface = null
  if (passage === 'relic') {
    const first = !save.echoes && r.stage < 3
    save.echoes |= 1 << g.zone
    r.echoes = save.echoes
    r.coins += 15
    r.hp = Math.min(r.max, r.hp + 2)
    r.score += 900
    if (first) r.weapon = 2
    audio.play('upgrade')
    mount(surface)
    const rec = recordings[g.zone]
    panel(
      rec.name,
      '<p class="gold">IVAS SIGNAL · ' +
        countEchoes() +
        ' / 3</p><p>' +
        rec.text +
        '</p><p class="small">+15 Chips · +2 HP' +
        (first ? ' · Lanze online' : '') +
        '</p>' +
        btn('close', 'play', 'Zurück zum Tor', 'primary'),
      dismiss,
    )
  } else {
    save.detour = g
    mount(surface)
  }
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
 <button data-act="swap" aria-label="Waffe wechseln" class="arm"></button>
 ${g.run.stage === 0 && !g.vault && g.time < 1 ? '<div class="radio"><b>··· ━ &nbsp; IVA</b> &nbsp; LUX? Hörst du mich?</div>' : ''}
 <div class="tip"></div></div>`
  controls = new Controls(screen)
  scene = new Scene(g, el('.viewport'))
  scene.draw(0, save.reduced)
  audio.pause(false)
  save.furthest = Math.max(save.furthest, g.run.stage + 1)
  persist()
  if (g.end === 'clear' && g.run.stage === 8) finalChoice()
  else if (g.end === 'clear') choose(g)
  else {
    if (g.boss) audio.play('boss')
    resume()
  }
}
function start() {
  save.surface = null
  save.detour = null
  save.attempts++
  mount(begin(createRun(Math.floor(Math.random() * 4294967296), save.rank, save.hard, save.echoes)))
}
function pause() {
  if (!game || game.end) return
  persist()
  audio.pause(true)
  const r = game.run
  panel(
    'Pause',
    `<p class="small">${names[r.stage]} · ${clock(r.elapsed)} · ${r.coins} Chips<br>${r.mods.map((i) => upgrades[i][0]).join(' · ')}</p>
 ${chart(r.stage)}
 <div class="stack">
 ${btn('close', 'play', 'Weiterspielen', 'primary')}
 ${btn('journal', 'crystal', 'Funkbuch')}
 ${game.vault ? btn('exit', 'back', 'Kammer verlassen') : ''}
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
    `<p>Besiege den goldmarkierten Wächter vor jedem Tor. In Abschnitt 1, 4 und 7 entriegelt er auch eine Luke hinter dir.</p>
 <div class="keys">
  <b>A D / ← →</b> Laufen
  <b>Leertaste / W</b> Springen
  <b>J / C</b> Feuer halten
  <b>Q / E</b> Waffe wechseln
  <b>Shift / K / X</b> Echodash
  <b>S / ↓</b> Absteigen · in der Luft Sturzschlag
  <b>Esc / P</b> Pause
 </div>
 <p>Halte Richtung Wand zum Klettern. Sprung stößt dich ab. Drücke in der Luft erneut auf Sprung. Längeres Halten erhöht den Sprung. Der Puls zielt automatisch.</p>
 <p>Dashe durch Gegner, um Dash und Luftsprung aufzuladen. Ein Dash wirft feindliche Schüsse zurück. Türkise Kristalle geben dir fünf Sekunden Schnellfeuer.</p>
 <p>Tippe auf den Waffennamen oder drücke Q. ${arms.map((a) => '<b>' + a.name + '</b> · ' + a.detail).join(' ')} Die Lanze wird mit dem ersten Signal oder nach ANKER verfügbar.</p>
 <p>Schilde öffnen sich vor einem Schuss. Ein Dash oder die Lanze dringt sofort durch. Halte Abstand von orangefarbenen Minenrochen.</p>
 <p class="small">Gamepad im Lauf · Stick, A für Sprung, X für Feuer, B für Dash, Y für Waffenwechsel. Auf dem Handy empfehlen wir Querformat.</p>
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
 </div><p>Im Sturm haben Gegner 35 % mehr Energie und greifen schneller an. Gilt für neue Läufe.</p>${btn('hard', 'spark', save.hard ? 'Sturm ausschalten' : 'Sturm einschalten', 'primary')}`,
    dismiss,
  )
}
function bankRun(g: World) {
  const r = g.run
  save.money += r.coins
  save.best = Math.max(save.best, r.score)
  save.chain = Math.max(save.chain, r.chain)
  save.detour = null
  save.active = null
  save.surface = null
  persist()
}
function conclude(g: World) {
  controls?.reset()
  const won = g.end === 'clear'
  const pending = won && g.run.stage === 8 && save.echoes === fullSignal
  if (!won) bankRun(g)
  else if (g.run.stage === 8 && !pending) finish(g)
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
    else if (pending) finalChoice()
    else result(g, won)
  }
  raf = requestAnimationFrame(linger)
}
function finish(g: World) {
  save.wins++
  if (g.run.hard) save.hardWins++
  bankRun(g)
}
function finalChoice() {
  audio.pause(true)
  panel(
    'Der letzte Akku',
    '<p>Iva klopft ein letztes Mal. Mit deinem Akku schaffst du es, das Dock zu öffnen. Danach wird dein Licht ausgehen.</p><div class="stack">' +
      btn('rescue', 'heart', 'Die Fähre retten', 'primary') +
      btn('beacon', 'spark', 'Leuchtfeuer zünden') +
      '</div>',
  )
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
     <p class="transmission">${dispatch[r.stage + 1]}</p>
    <p class="small">${r.stage === 2 ? 'Lanze online · ' : hasHatch(g) && !recovered(g) ? 'Signal verpasst · ' : ''}Wähle ein Modul für diesen Lauf.</p><div class="stack">${list}</div>
 <div class="next">Weiter zu ${names[r.stage + 1]} · +${g.boss ? 2 : 1} HP</div>`,
    undefined,
    'wide',
  )
}
function result(g: World, won: boolean, rescue = false) {
  const r = g.run
  audio.pause(true)
  panel(
    rescue ? 'Elf Namen' : won ? 'Licht zurück' : 'Signal verloren',
    `<p>${rescue ? 'Als LUX aufwacht, sieht er zum ersten Mal Schnee. Iva trägt ihn die Treppe hinauf. Hinter ihr kommen zehn weitere Menschen. Oben am Turm blinken elf Taschenlampen. Drei kurze Blitze. Ein langer.' : won ? 'Das Leuchtfeuer springt an. Am Horizont antworten die Schiffe. Unter dem Kai verstummt das Klopfen. Drei verborgene Signale können das Schicksal der Fähre ändern.' : 'LUX kehrt zum Leuchtturm zurück. Deine Chips kannst du in der Werkstatt ausgeben.'}</p>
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
    save.detour = null
    advance(game.run, Number(a.slice(4)))
    audio.play('upgrade')
    mount(begin(game.run))
    return
  }
  switch (a) {
    case 'swap':
      if (game && !game.end && !popup.open) changeWeapon(game)
      break
    case 'journal':
      journal()
      break
    case 'exit':
      if (game?.vault) {
        game.passage = 'exit'
        travel(game)
      }
      break
    case 'rescue':
    case 'beacon':
      if (game?.end === 'clear' && game.run.stage === 8) {
        if (a === 'rescue') save.rescued = true
        finish(game)
        result(game, true, a === 'rescue')
      }
      break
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
      notify(
        (save.hard ? 'Sturm · Stärkere Gegner und mehr Beschuss' : 'Flut · Normaler Beschuss') +
          (save.active ? ' ab dem nächsten Lauf.' : ''),
      )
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
