import { drawTide } from './art/tide'
import {
  trials,
  trialIds,
  tideScript,
  embark,
  isTide,
  isLast,
  awardTide,
  raceSeconds,
  type Trial,
} from './expedition'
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
import { exploreLow, isLow, lowAbilities, retryLow, startLow, travelLow } from './low'
import { objective, roomName, story } from './lowWorld'
import { lowChart, lowRoomCount } from './lowChart'
import { echoTapes, lowBossCount, totalTapes } from './lowToys'
import { diagnostics } from './diagnostics'

let game: World | undefined, controls: Controls | undefined, scene: Scene | undefined
let now = 0,
  bank = 0,
  raf = 0
function el<T extends HTMLElement = HTMLElement>(selector: string) {
  return document.querySelector<T>(selector)!
}
const screen = el('#screen'),
  popup = el<HTMLDialogElement>('#popup')
const logo = wordmark(),
  save = read()
const english = () => save.language === 'en'
const tr = (de: string, en: string) => (english() ? en : de)
const tutorialBit = (stage: number) => 1 << (stage - 12)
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
    notify(tr('Speicher blockiert. Fortschritt gilt nur bis zum Schließen.', 'Storage blocked. Progress lasts until you close the game.'))
  }
}

let back: (() => void) | undefined
const btn = (action: string, img: string, text: string, cls = '', label = text) =>
  `<button data-act="${action}" class="${cls}" aria-label="${label}" ${text ? '' : 'title="' + label + '"'}>${img ? icon(img) : ''}${text}</button>`
const square = (action: string, img: string, title: string) => btn(action, img, '', 'square', title)

function preferences() {
  document.documentElement.lang = save.language
  document.body.classList.toggle('reduced', save.reduced)
  const v = save.muted ? 0 : 0.01
  audio.volume(save.music * v, save.fx * v)
  diagnostics.configure({ fps: save.fps, debug: save.debug, en: english() })
  soundButton()
}
function dismiss() {
  popup.close()
  back = undefined
  audio.pause(false)
  resume()
}
function panel(title: string, html: string, close?: () => void, cls = '', localized = false) {
  back = close
  stop()
  popup.className = cls
  popup.lang = localized ? save.language : 'de'
  popup.setAttribute('aria-labelledby', 'popup-title')
  popup.innerHTML = `<header><h2 id="popup-title">${title}</h2>${close ? square('close', 'close', localized ? tr('Schließen', 'Close') : 'Schließen') : ''}</header>${html}`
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
  const active = save.lowActive
  const newGame = tr('Neues Spiel', 'New game')
  const continueGame = tr('Fortsetzen', 'Continue')
  const completed = active?.run.low?.abyssClear
    ? tr(' · Vollendet', ' · Completed')
    : active?.run.low?.complete
      ? tr(' · Glocke frei', ' · Bell freed')
      : ''
  const language = tr('Sprache wechseln · English', 'Change language · Deutsch')
  screen.innerHTML = `<div class="home">
    <div class="utility">
      <button data-act="language" class="locale mode" aria-label="${language}" title="${language}"><span class="${english() ? '' : 'current'}">DE</span><span class="${english() ? 'current' : ''}">EN</span></button>
      ${square('sound', save.muted ? 'mute' : 'sound', soundLabel())}
      ${document.fullscreenEnabled ? square('fullscreen', document.fullscreenElement ? 'exit' : 'full', tr('Vollbild umschalten', 'Toggle fullscreen')) : ''}
    </div>
    <div class="menu">
      <h1><img src="${logo}" alt="Echolight"></h1>
      <p class="sub">Low Signal</p>
      <nav aria-label="${tr('Hauptmenü', 'Main menu')}">
        ${active ? `<button data-act="low-continue" class="primary big" aria-label="${continueGame}">${icon('play')}<span>${continueGame}<small>${roomName(active.run.stage, english())}${completed}</small></span></button>` : ''}
        ${btn('low-new', active ? 'restart' : 'play', newGame, active ? 'start-over' : 'primary big')}
        ${btn('settings', 'gear', tr('Einstellungen', 'Settings'))}
      ${btn('archive', 'archive', tr('Archiv', 'Archive'), 'archive-link')}
      </nav>
    </div>
    <footer>Version 3.2</footer>
  </div>`
}
function archive() {
  if (game) home()
  panel(
    tr('Archiv', 'Archive'),
    `<p class="small">${tr('Kampagne und Black Tide aus Version 2.2 · Deutsch', 'Campaign and Black Tide from version 2.2 · German')}</p>
    <div class="stack" lang="de">
      ${btn('play', 'play', save.active ? 'Kampagne fortsetzen' : 'Kampagne', 'primary')}
      ${btn('tide', 'wave', 'Black Tide', 'expedition')}
      ${btn('journal', 'crystal', 'Funkbuch')}
      ${btn('shop', 'spark', 'Werkstatt')}
      ${btn('records', 'gold', 'Bestwerte')}
      ${btn('help', 'hint', 'Steuerung')}
      ${btn('hard', 'spark', save.hard ? 'Sturm' : 'Flut', `mode ${save.hard ? 'storm' : ''}`)}
    </div>`,
    dismiss,
    'archive',
    true,
  )
}
function tideMenu() {
  const active = save.tideActive?.run
  const options = trialIds
    .map((id, i) => {
      const trial = trials[id]
      const best = save.times[id]
      return `<button class="pick" data-act="trial-${id}">${icon(['wave', 'daily', 'heart'][i])}<span><strong>${trial.name}${best ? ' · ' + clock(best) : ''}</strong>${trial.detail}</span><b>+${trial.bonus} ◆</b></button>`
    })
    .join('')
  panel(
    'Black Tide',
    `<canvas class="tide-banner" width="480" height="270" aria-hidden="true"></canvas>
    <p class="transmission">${tideScript[0]}</p>
    <div class="stack">
    ${active ? btn('continue-tide', 'play', 'Fortsetzen · ' + names[active.stage], 'primary') + `<div class="small">${trials[active.trial].name} · ${active.hard ? 'Sturm' : 'Flut'} · ${clock(active.elapsed)}</div>` : ''}
    <div class="small">${active ? 'Neue' : 'Wähle eine'} Expedition · ${save.hard ? 'Sturm' : 'Flut'} · eigener Spielstand</div>
    ${options}</div><p class="tide-note small">${save.tideWins ? 'Bumerang und Splitter in der Kampagne verfügbar.' : 'Dein erster Sieg schaltet Bumerang und Splitter in der Kampagne frei.'}</p>`,
    archive,
    'wide tide',
  )
  drawTide(el<HTMLCanvasElement>('.tide-banner').getContext('2d')!, 9, 0, 0, true)
}
function startTide(id: Trial) {
  if (save.tideActive) bankRun(save.tideActive)
  save.tideAttempts++
  mount(begin(embark(save, id, Math.floor(Math.random() * 4294967296))))
}
function options() {
  const volume = (key: 'music' | 'fx', name: string) =>
    `<label>${name}<input data-key="${key}" type="range" min="0" max="100" value="${save[key]}"><output>${save[key]}%</output></label>`
  const check = (key: 'muted' | 'reduced' | 'fps' | 'debug', name: string) =>
    `<label><input type="checkbox" data-key="${key}" ${save[key] ? 'checked' : ''}>${name}</label>`
  panel(
    tr('Einstellungen', 'Settings'),
    `<label>${tr('Sprache', 'Language')}<select data-key="language"><option value="de" lang="de">Deutsch</option><option value="en" lang="en" ${english() ? 'selected' : ''}>English</option></select></label>
    ${volume('music', tr('Musik', 'Music'))}${volume('fx', tr('Effekte', 'Effects'))}
    ${check('muted', tr('Ton aus', 'Mute audio'))}${check('reduced', tr('Bewegung reduzieren', 'Reduce motion'))}
    ${check('fps', tr('FPS anzeigen', 'Show FPS'))}${check('debug', tr('Debug-Konsole', 'Debug console'))}
    ${btn('close', 'check', tr('Fertig', 'Done'), 'primary')}`,
    game ? pause : dismiss,
    'settings-dialog',
    true,
  )
}
function soundLabel() {
  return save.muted ? tr('Ton einschalten', 'Unmute audio') : tr('Ton ausschalten', 'Mute audio')
}
function soundButton() {
  const b = el('[data-act="sound"]')
  if (b) {
    b.innerHTML = icon(save.muted ? 'mute' : 'sound')
    b.title = soundLabel()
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
  } else if (key === 'reduced' || key === 'muted' || key === 'fps' || key === 'debug') save[key] = input.checked
  else return
  preferences()
  persist()
}
popup.onchange = (e) => {
  const input = e.target as HTMLInputElement | HTMLSelectElement
  if (input.dataset.key === 'fx') audio.play('pickup')
  if (input.dataset.key === 'language') {
    changeLanguage(input.value === 'en' ? 'en' : 'de')
    options()
    popup.querySelector<HTMLElement>('[data-key="language"]')?.focus()
  }
}
function changeLanguage(language: 'de' | 'en') {
  save.language = language
  preferences()
  persist()
  if (!game) home()
  else if (isLow(game.run)) {
    controls?.setLanguage(english())
    scene?.setLanguage(english())
    const viewport = el('.viewport')
    viewport.lang = save.language
    const pauseButton = el('[data-act="pause"]')
    pauseButton.ariaLabel = pauseButton.title = tr('Pause', 'Pause')
    const radio = viewport.querySelector('.low-radio')
    if (radio) radio.innerHTML = lowRadioText(game.run.stage)
  }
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
const lowMusic = [
  0, 1, 6, 3, 2, 0, 5, 7, 6, 2, 1, 4,
  // Shipyard (24-27)
  6, 1, 3, 4,
  // Glass Reef (28-30) & Mirror Gate (31)
  2, 0, 5, 1,
  // Cryo Vault (32-35)
  6, 2, 3, 4,
  // Abyssal Core (36-39)
  5, 0, 1, 7,
]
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
  if (save.fps || save.debug) {
    diagnostics.frame(stamp)
    if (save.debug)
      diagnostics.updateTelemetry({
        dt: delta,
        room: isLow(g.run) ? roomName(g.run.stage, english()) : names[g.run.stage],
        actors: { enemies: g.enemies.length, shots: g.shots.length },
        position: { x: g.player.x, y: g.player.y },
        hp: g.run.hp,
        boss: g.boss,
      })
  }
  const low = isLow(g.run)
  if (low && g.time >= 7) screen.querySelector('.low-radio')?.remove()
  audio.mood(
    low ? lowMusic[g.run.stage - 12] : isTide(g.run) ? g.run.stage - 4 : g.boss ? 4 : g.zone + 1,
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
  if (stage >= 9 && stage <= 11)
    return (
      '<div class="chart tide-chart">' +
      names
        .slice(9, 12)
        .map(
          (name, i) =>
            `<span class="${stage === 9 + i ? 'now' : stage > 9 + i ? 'seen' : ''}">${i === 2 ? '✦' : '◆'}<small>${name}</small></span>`,
        )
        .join('') +
      '</div>'
    )
  return (
    '<div class="chart" aria-label="Abschnitte">' +
    names
      .slice(0, 9)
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
  if (game && isTide(game.run)) {
    const r = game.run
    const story = tideScript
      .slice(0, r.stage - 8)
      .map((t, i) => `<article><h3>${names[i + 9]}</h3>${t}</article>`)
      .join('')
    return panel(
      'Black Tide',
      chart(r.stage) +
        `<p class="gold">${trials[r.trial].name} · ${trials[r.trial].detail}</p>` +
        story +
        btn('close', 'back', 'Zurück'),
      pause,
      'wide',
    )
  }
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
    game ? pause : archive,
    'wide',
  )
}
function travel(g: World) {
  const passage = g.passage
  if (passage === 'low') {
    const { stage, visited } = g.run
    const previousRooms = [...visited]
    const next = travelLow(g)
    if (next === g) return resume()
    save.lowTutorials |= tutorialBit(stage)
    audio.play('checkpoint')
    mount(next, !previousRooms.includes(next.run.stage))
    return
  }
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
function lowRadioText(stage: number) {
  return `<b>IVA</b> ${story(stage, english())}`
}
function mount(g: World, radio = true) {
  stop()
  controls?.destroy()
  popup.close()
  back = undefined
  game = g
  const low = isLow(g.run)
  if (low) save.lowActive = g
  else if (isTide(g.run)) save.tideActive = g
  else save.active = g
  const first = low && !(save.lowTutorials & tutorialBit(g.run.stage))
  document.body.classList.add('playing')
  screen.innerHTML = `<div class="viewport${low ? ' low-viewport' : ''}" data-tutorial="${first ? 'on' : 'off'}" lang="${low ? save.language : 'de'}"><canvas width="480" height="270" aria-label="Echolight"></canvas>
 <div class="hud">
  <section class="health"><div class="hearts"></div><div class="charge"><i></i></div><span class="boost"></span></section>
  <section class="where"><strong></strong><div class="progress"><i></i></div></section>
  ${low ? '' : `<section class="money">${icon('gold')}<b></b></section>`}
  ${square('pause', 'pause', 'Pause')}
 </div>
 <button data-act="swap" aria-label="${low ? tr('Waffe wechseln', 'Switch weapon') : 'Waffe wechseln'}" class="arm"></button>
 ${first && radio && !g.end && g.time < 1 ? `<div class="low-radio" role="status">${lowRadioText(g.run.stage)}</div>` : ''}
 ${g.run.stage === 0 && !g.vault && g.time < 1 ? '<div class="radio"><b>··· ━ &nbsp; IVA</b> &nbsp; LUX? Hörst du mich?</div>' : ''}
 <div class="tip"></div></div>`
  controls = new Controls(screen, low && english())
  if (low) {
    const ability = lowAbilities(g.run)
    controls.setAvailability({ fire: ability.pulse, dash: ability.dash, drop: true })
  }
  scene = new Scene(g, el('.viewport'), low && english())
  scene.draw(0, save.reduced)
  audio.pause(false)
  if (!low && !isTide(g.run)) save.furthest = Math.max(save.furthest, g.run.stage + 1)
  persist()
  diagnostics.log(`${low ? 'Low Signal' : isTide(g.run) ? 'Black Tide' : tr('Kampagne', 'Campaign')} · ${low ? roomName(g.run.stage, english()) : names[g.run.stage]}`)
  if (low && g.end) lowResult(g)
  else if (g.end === 'clear' && g.run.stage === 8) finalChoice()
  else if (g.end === 'clear') choose(g)
  else {
    if (g.boss) audio.play('boss')
    else if (isTide(g.run) && !g.time) audio.play('bell')
    resume()
  }
}
function newLow() {
  mount(startLow(Math.floor(Math.random() * 4294967296)))
}
function lowConfirm() {
  const active = save.lowActive
  if (!active) return newLow()
  panel(
    tr('Neues Spiel beginnen?', 'Start a new game?'),
    `<p>${tr('Dein Spielstand in Low Signal wird überschrieben.', 'Your Low Signal save will be overwritten.')}</p>
    <div class="stack">${btn('low-replace', 'restart', tr('Spielstand überschreiben', 'Overwrite save'))}${btn('close', 'back', tr('Abbrechen', 'Cancel'), 'primary')}</div>`,
    dismiss,
    'low-confirm',
    true,
  )
}
function start() {
  save.surface = null
  save.detour = null
  save.attempts++
  const r = createRun(Math.floor(Math.random() * 4294967296), save.rank, save.hard, save.echoes)
  r.tideWon = save.tideWins > 0
  mount(begin(r))
}
function lowPause(g: World) {
  const r = g.run
  const goal = r.low?.abyssClear && r.stage === 38
    ? tr('Der Monolith leuchtet wieder. Alle 28 Räume bleiben offen.', 'The monolith shines again. All 28 rooms remain open.')
    : r.low?.echoClear && r.stage === 22
      ? tr('Der Resonanzkern ist ruhig. Alle Wege bleiben offen.', 'The resonance core is calm. Every path remains open.')
      : r.low?.complete && r.stage === 16
        ? tr('Die Glocke klingt. Jetzt kannst du die ungeöffneten Wege erkunden.', 'The bell is ringing. You can explore the routes you missed.')
        : objective(r.stage, r.visited, english())
  const relays = g.map.relays?.length
    ? ` <span aria-hidden="true">·</span> ${tr('Glocken', 'Bells')} ${r.low?.rooms[r.stage]?.relays?.length ?? 0}/${g.map.relays.length}`
    : ''
  const tapes = r.low?.tapes?.length ?? 0
  const bosses = lowBossCount(r)
  panel(
    tr('Pause', 'Pause'),
    `<p class="low-objective">${goal}</p>
    <p class="small low-progress">${tr('Räume', 'Rooms')} ${r.visited.length}/${lowRoomCount} <span aria-hidden="true">·</span> ${tr('Bänder', 'Tapes')} ${tapes}/${totalTapes} <span aria-hidden="true">·</span> ${tr('Bosse', 'Bosses')} ${bosses}/5${relays} <span aria-hidden="true">·</span> ${clock(r.elapsed)}</p>
    ${lowChart(r, english())}
    <div class="low-pause-actions">
      ${btn('close', 'play', tr('Weiterspielen', 'Resume'), 'primary')}
      ${btn('home', 'back', tr('Speichern & Menü', 'Save & quit'))}
      ${btn('low-log', 'crystal', tr('Funkbuch', 'Radio log'))}
      ${btn('low-help', 'hint', tr('Steuerung', 'Controls'))}
      ${btn('settings', 'gear', tr('Einstellungen', 'Settings'))}
    </div>`,
    dismiss,
    'wide low-pause',
    true,
  )
}
function lowLog(g: World) {
  const foundTapes = g.run.low?.tapes ?? []
  const tapesHtml = echoTapes.map((tape, id) => {
    const owned = foundTapes.includes(id)
    const idx = english() ? 1 : 0
    return `<article><h3>${owned ? '◆ ' : '◇ '}${tape.title[idx]}</h3><p>${owned ? tape.text[idx] : tr('Versteckt im tiefen Hafen.', 'Hidden inside the deep harbor.')}</p></article>`
  }).join('')
  const entries = [...g.run.visited].reverse().map((stage) =>
    `<article><h3>${roomName(stage, english())}</h3><p>${story(stage, english())}</p></article>`,
  ).join('')
  panel(
    tr('Funkbuch', 'Radio log'),
    `<h3>${tr('Echobänder', 'Echo-Tapes')} · ${foundTapes.length}/${totalTapes}</h3>${tapesHtml}<h3>${tr('Raumprotokoll', 'Room log')}</h3>${entries}${btn('close', 'back', tr('Zurück', 'Back'), 'primary')}`,
    pause,
    'wide',
    true,
  )
}
function lowHelp() {
  panel(
    tr('Steuerung', 'Controls'),
    `<div class="keys">
     <b>A D / ← →</b> ${tr('Laufen', 'Move')}
     <b>${tr('Leertaste', 'Space')} / W</b> ${tr('Springen · länger halten für Höhe', 'Jump · hold to jump higher')}
     <b>J / C</b> ${tr('Feuer halten', 'Hold to fire')}
     <b>Q / E</b> ${tr('Waffe wechseln', 'Switch weapon')}
     <b>Shift / K / X</b> Dash
     <b>S / ↓</b> ${tr('Tür betreten · durch Stege fallen', 'Enter door · drop through platforms')}
     <b>Esc / P</b> Pause
   </div>
   <p>${tr('Drücke in der Luft erneut auf Sprung, sobald der Luftsprung verfügbar ist. Dash reflektiert feindliche Schüsse und bricht Risswände auf.', 'Press jump again in midair once the air jump is available. Dash reflects enemy shots and shatters cracked bulkheads.')}</p>
   <p>${tr('Tippe auf den Waffennamen, um zur nächsten freigeschalteten Waffe zu wechseln. Am Turmfuß zieht das Magnetlasso Funde, Zugstecker, Signalglocken und Gegner heran oder schwingt dich zu Zugankern. Im Pumpenraum trifft die Elektropeitsche mehrere Gegner mit Kettenfunken, löscht rote Schüsse, bricht Risswände und lädt Stromspulen auf. In der Turbinenkammer durchdringt der Schallbogen Gegner und schlägt Signalglocken an. Im Nietwerk bricht die Blitzlanze Risswände und lädt Spulen aus der Ferne. Im Eisrelais räumt der Gezeitenstoß rundum Schüsse weg, schlägt Glocken und sprengt Schotten.', 'Tap the weapon name to cycle through unlocked weapons. At the Tower Foot, the Lasso pulls pickups, plugs, signal bells and foes, or zips you to grapple hooks. In the Pump Room, the Whip hits several foes with chain sparks, clears red shots, breaks bulkheads and charges storm coils. In the Turbine Vault, the Arc pierces foes and rings signal bells. In the Rivet Armory, the Volt Lance breaks bulkheads and charges coils from afar. At the Glacial Relay, the Tide Nova clears shots around you, rings bells and shatters bulkheads.')}</p>
   <p class="small">${tr('Sprungpads katapultieren dich nach oben und laden Luftsprung sowie Dash neu. Sammle alle acht Echobänder für das vollständige Archiv.', 'Spring pads launch you upward and refresh air jump and dash. Collect all eight Echo-Tapes for the full archive.')}</p>
   <p class="small">${tr('Gamepad · Stick zum Laufen, A für Sprung, X für Feuer, B für Dash, Y für Waffenwechsel.', 'Gamepad · stick to move, A to jump, X to fire, B to dash, Y to switch weapons.')}</p>
   ${btn('close', 'check', tr('Verstanden', 'Got it'), 'primary')}`,
    pause,
    'wide',
    true,
  )
}
function pause() {
  if (!game || game.end) return
  persist()
  audio.pause(true)
  const r = game.run
  if (isLow(r)) return lowPause(game)
  panel(
    'Pause',
    `<p class="small">${isTide(r) ? trials[r.trial].name + ' · ' : ''}${names[r.stage]} · ${clock(r.elapsed)} · ${r.coins} Chips<br>${r.mods.map((i) => upgrades[i][0]).join(' · ')}</p>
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
 <p>Tippe auf den Waffennamen oder drücke Q. ${arms.slice(0, 5).map((a) => '<b>' + a.name + '</b> · ' + a.detail).join(' ')} Die Lanze wird mit dem ersten Signal oder nach ANKER verfügbar.</p>
 <p>In Black Tide sind alle fünf Waffen verfügbar. Die Muschel blockt einen Treffer. Die Batterie löscht feindliche Geschosse und trifft Gegner in der Nähe. Spring über die Wellen der Gleiter und weiche dem Kreuzfeuer der Prismen aus.</p>
 <p>Schilde öffnen sich vor einem Schuss. Ein Dash oder die Lanze dringt sofort durch. Halte Abstand von orangefarbenen Minenrochen.</p>
 <p class="small">Gamepad im Lauf · Stick, A für Sprung, X für Feuer, B für Dash, Y für Waffenwechsel. Auf dem Handy empfehlen wir Querformat.</p>
 ${btn('close', 'check', 'Verstanden', 'primary')}`,
    game ? pause : archive,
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
    game ? dismiss : archive,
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
 </div><h3>Black Tide</h3><div class="keys"><b>Siege</b> ${save.tideWins} / ${save.tideAttempts} Läufe
 <b>Rekord</b> ${save.tideBest} Punkte
 ${trialIds.map((id) => '<b>' + trials[id].name + '</b> ' + (save.times[id] ? clock(save.times[id]) : '—')).join(' ')}</div><p>Im Sturm haben Gegner 35 % mehr Energie und greifen schneller an. Gilt für neue Läufe.</p>${btn('hard', 'spark', save.hard ? 'Sturm ausschalten' : 'Sturm einschalten', 'primary')}`,
    archive,
  )
}
function bankRun(g: World) {
  const r = g.run
  save.money += r.coins
  if (isTide(r)) {
    save.tideActive = null
    save.tideBest = Math.max(save.tideBest, r.score)
    persist()
    return
  }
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
  const low = isLow(g.run)
  const pending = won && g.run.stage === 8 && save.echoes === fullSignal
  if (low) {
    if (won) {
      if (g.run.stage === 19 || g.run.stage === 39) save.lowCompleted = true
      save.lowTutorials |= tutorialBit(g.run.stage)
    }
    persist()
    diagnostics.log(
      won
        ? g.run.stage === 39
          ? tr('Der Monolith leuchtet.', 'The monolith shines.')
          : g.run.stage === 35
            ? tr('Der Frostleviathan schweigt.', 'The frost leviathan rests.')
            : g.run.stage === 27
              ? tr('Der Wrackbagger ruht.', 'The wreck dredger rests.')
              : g.run.stage === 23
                ? tr('Der Resonanzkern antwortet.', 'The resonance core answers.')
                : tr('Die dritte Glocke klingt.', 'The third bell rings.')
        : tr('Signal verloren.', 'Signal lost.'),
    )
  } else if (!won) bankRun(g)
  else if (isLast(g.run) && !pending) finish(g)
  else persist()
  if (low && won) audio.play('bell')
  audio.play(won ? (low || isLast(g.run) ? 'finish' : g.boss ? 'gold' : 'win') : 'lose')
  const start = performance.now()
  function linger(ms: number) {
    if (g !== game) return
    scene?.draw(0.016, save.reduced)
    if (ms - start < (save.reduced ? 180 : 640)) {
      raf = requestAnimationFrame(linger)
      return
    }
    if (low) lowResult(g)
    else if (won && !isLast(g.run)) choose(g)
    else if (pending) finalChoice()
    else result(g, won)
  }
  raf = requestAnimationFrame(linger)
}
function lowResult(g: World) {
  const won = g.end === 'clear'
  const stage = g.run.stage
  const core = won && stage === 23
  const dredger = won && stage === 27
  const leviathan = won && stage === 35
  const monolith = won && stage === 39
  const tapes = g.run.low?.tapes?.length ?? 0
  const allTapes = monolith && tapes >= totalTapes
  audio.pause(true)
  const text = monolith
    ? allTapes
      ? tr('Drei kurze Schläge, ein langer. Der Monolith trägt euer Licht bis an den Horizont. Alle acht Echobänder spielen im Einklang: Niemand bleibt je allein unter dem Hafen zurück. Dein maximales Leben steigt dauerhaft um ein Herz.', 'Three short knocks, one long. The monolith carries your light to the horizon. All eight Echo-Tapes play in harmony: nobody gets left beneath the harbor alone. Your maximum health increases by one heart.')
      : tr('Der Monolith erwacht und sendet einen warmen, goldenen Impuls hinauf zum Leuchtturm. Alle 28 Räume des tiefen Hafens bleiben offen – auch die fehlenden Echobänder warten noch. Dein maximales Leben steigt dauerhaft um ein Herz.', 'The monolith awakens and sends a warm golden pulse up to the lighthouse. All 28 rooms of the deep harbor remain open—any missing Echo-Tapes still wait below. Your maximum health increases by one heart.')
    : leviathan
      ? tr('Die Eiskaverne wird still, und die Schleuse zum Abgrundschacht entriegelt sich. Dein maximales Leben steigt dauerhaft um ein Herz.', 'The cryo vault falls silent, and the lock to the abyssal descent opens. Your maximum health increases by one heart.')
      : dredger
        ? tr('Der Wrackbagger verstummt. Im Steuerkasten liegt Band 03 – und die alten Werftschleusen geben das Glasriff frei. Dein maximales Leben steigt dauerhaft um ein Herz.', 'The wreck dredger falls quiet. Inside its console rests Tape 03—and the old drydock locks open the glass reef. Your maximum health increases by one heart.')
        : core
          ? tr('Der Herold verstummt, und ein ruhiger Ton trägt durch den Flutgang. Ivas Leitung bleibt glasklar. Dein maximales Leben steigt dauerhaft um ein Herz.', 'The herald falls quiet, and a steady tone carries through the conduit. Iva’s line turns crystal clear. Your maximum health increases by one heart.')
          : won
            ? tr('Die dritte Glocke klingt. Der Notaufzug bringt Iva nach oben. Sie kniet sich neben LUX und klopft auf seinen Helm. Drei kurze Schläge und ein langer.', 'The third bell rings. The emergency lift carries Iva to the surface. She kneels beside LUX and taps his helmet. Three short knocks and one long.')
            : tr('Iva hält die Funkverbindung. LUX kann am Eingang dieses Raums neu beginnen.', 'Iva holds the channel open. LUX can retry from the entrance to this room.')
  const heading = monolith
    ? allTapes
      ? tr('Alle acht Bänder', 'All eight tapes')
      : tr('Das tiefe Licht', 'The deep light')
    : leviathan
      ? tr('Stille unter Eis', 'Silence under ice')
      : dredger
        ? tr('Werft befreit', 'Shipyard freed')
        : core
          ? tr('Resonanz geweckt', 'Resonance awakened')
          : won
            ? tr('Der dritte Schlag', 'The third strike')
            : tr('Signal verloren', 'Signal lost')
  panel(
    heading,
    `<p class="transmission">${text}</p>
    <p class="small">${roomName(stage, english())} · ${tr('Bänder', 'Tapes')} ${tapes}/${totalTapes} · ${tr('Bosse', 'Bosses')} ${lowBossCount(g.run)}/5 · ${clock(g.run.elapsed)}</p>
    <div class="stack">${won ? btn('low-explore', 'map', tr('Weiter erkunden', 'Keep exploring'), 'primary') : btn('low-retry', 'restart', tr('Raum erneut versuchen', 'Retry room'), 'primary')}
    ${btn(won ? 'low-finish' : 'home', 'back', tr('Hauptmenü', 'Main menu'))}</div>`,
    home,
    'low-result',
    true,
  )
}
function finish(g: World) {
  if (isTide(g.run)) {
    awardTide(save, g.run)
    bankRun(g)
    return
  }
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
     <p class="transmission">${isTide(r) ? tideScript[r.stage - 8] : dispatch[r.stage + 1]}</p>
    <p class="small">${r.stage === 2 ? 'Lanze online · ' : hasHatch(g) && !recovered(g) ? 'Signal verpasst · ' : ''}Wähle ein Modul für diesen Lauf.</p><div class="stack">${list}</div>
 <div class="next">Weiter zu ${names[r.stage + 1]} · ${r.trial === 'depth' ? 'Keine Torheilung' : '+' + (g.boss ? 2 : 1) + ' HP'}</div>`,
    undefined,
    'wide',
  )
}
function result(g: World, won: boolean, rescue = false) {
  const r = g.run
  audio.pause(true)
  if (isTide(r)) {
    const expired = r.trial === 'race' && r.elapsed >= raceSeconds
    return panel(
      won ? 'Der dritte Schlag' : expired ? 'Zeit abgelaufen' : 'Untergegangen',
      `<p class="transmission">${won ? tideScript[3] : expired ? 'Die Springflut hat den Deich erreicht. Versuche, über die oberen Stege an den Gleitern vorbeizukommen.' : 'Iva zieht LUX aus der Brandung. »Versuch’s nochmal. Wirf ihre Geschosse mit dem Dash zurück.«'}</p>
      ${won ? '<p class="gold">+' + trials[r.trial].bonus + ' Bonus-Chips' + (save.tideWins === 1 ? ' · Bumerang und Splitter für die Kampagne freigeschaltet' : '') + '</p>' : ''}
      <div class="keys"><b>${trials[r.trial].name}</b> ${r.stage - 8} / 3
      <b>Zeit</b> ${clock(r.elapsed)}
      <b>Abschüsse</b> ${r.kills}
      <b>Punkte</b> ${r.score}
      <b>Chips gesamt</b> +${r.coins}</div>
      <div class="stack">${btn('new', 'restart', 'Nochmal', 'primary')}${btn('tide', 'wave', 'Prüfung wechseln')}${btn('home', 'back', 'Hauptmenü')}</div>`,
      home,
    )
  }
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
  for (const id of trialIds) {
    if (a === 'trial-' + id && save.tideActive)
      return panel(
        'Expedition ersetzen?',
        `<p>Dein Lauf in ${names[save.tideActive.run.stage]} endet hier. Die Chips bleiben dir. Deine Kampagne bleibt gespeichert.</p>
      <div class="stack">${btn('begin-' + id, 'wave', trials[id].name + ' starten')}${btn('close', 'back', 'Abbrechen', 'primary')}</div>`,
        tideMenu,
      )
    if (a === 'trial-' + id || a === 'begin-' + id) return startTide(id)
  }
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
  if (a.startsWith('mod-') && game?.end === 'clear' && !isLow(game.run)) {
    if (!isTide(game.run)) save.detour = null
    advance(game.run, Number(a.slice(4)))
    audio.play('upgrade')
    mount(begin(game.run))
    return
  }
  switch (a) {
    case 'low-new':
      lowConfirm()
      break
    case 'low-continue':
      if (save.lowActive) mount(save.lowActive)
      break
    case 'low-replace':
      if (popup.open && popup.classList.contains('low-confirm')) newLow()
      break
    case 'low-retry':
      if (game && isLow(game.run) && game.end === 'dead') mount(retryLow(game), false)
      break
    case 'low-explore':
      if (game && isLow(game.run) && game.end === 'clear') mount(exploreLow(game), false)
      break
    case 'low-finish':
      if (game && isLow(game.run) && game.end === 'clear') home()
      break
    case 'low-help':
      if (game && isLow(game.run)) lowHelp()
      break
    case 'low-log':
      if (game && isLow(game.run)) lowLog(game)
      break
    case 'archive':
      archive()
      break
    case 'language':
      changeLanguage(english() ? 'de' : 'en')
      screen.querySelector<HTMLElement>('[data-act="language"]')?.focus()
      break
    case 'tide':
      if (game) home()
      tideMenu()
      break
    case 'continue-tide':
      if (save.tideActive) mount(save.tideActive)
      break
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
      if (game && isTide(game.run)) return startTide(game.run.trial)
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
          (save.active || save.tideActive ? ' ab dem nächsten Lauf.' : ''),
      )
      persist()
      archive()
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
      change.catch(() => notify(tr('Vollbild ist hier nicht verfügbar.', 'Fullscreen is unavailable here.')))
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
  if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable], .diagnostics-console')) return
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
