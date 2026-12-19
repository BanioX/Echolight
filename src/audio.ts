/** Echolight · Kühlmeer. Eigene Partitur, Synthese und Effekte ohne Audiodateien. */
export type Sound =
  | 'jump'
  | 'double'
  | 'dash'
  | 'shot'
  | 'hit'
  | 'kill'
  | 'hurt'
  | 'pickup'
  | 'enemy'
  | 'boss'
  | 'fall'
  | 'click'
  | 'win'
  | 'gold'
  | 'finish'
  | 'lose'
  | 'upgrade'
  | 'checkpoint'
  | 'echo'
  | 'heal'
  | 'impact'
  | 'scatter'
  | 'lance'
  | 'guard'
  | 'switch'
  | 'boomerang'
  | 'burst'
  | 'bell'
  | 'siren'

// Mindestabstand in Sekunden, vor dem Erzeugen von Audio-Knoten geprüft.
const gaps: Partial<Record<Sound, number>> = {
  shot: 0.095,
  hit: 0.085,
  kill: 0.09,
  pickup: 0.08,
  gold: 0.1,
  enemy: 0.22,
  boss: 0.8,
  hurt: 0.18,
  fall: 0.36,
  echo: 0.25,
  checkpoint: 0.6,
  boomerang: 0.16,
  burst: 0.14,
  bell: 0.16,
  siren: 0.95,
}

// Bass und drei eng geführte Stimmen in MIDI-Notennummern. Gemeinsame Töne
// verbinden die Küste, die Raffinerie, den Turm und den Bosskampf.
const dm = [38, 57, 60, 65]
const c = [36, 55, 62, 64]
const g = [43, 59, 62, 69]
const f = [41, 57, 60, 64]
const bb = [34, 57, 62, 65]
const am = [45, 55, 60, 64]
const gm = [43, 58, 62, 69]
const eb = [39, 55, 62, 67]
const a7 = [33, 55, 61, 64]

const storm = 5
const reef = 6
const chamber = 7

// Das Antwortmuster wählt Akkordstimmen in Achteln, 0 lässt Luft.
// Kick und Bass in Sechzehnteln. O hebt den Bass um eine Oktave an.
const scores = [
  {
    bpm: 78,
    bars: [dm, f, c, g, dm, f, am, g],
    answer: [0, 1, 3, 0, 2, 0, 3, 2],
    kick: '',
    bass: '',
  },
  {
    bpm: 114,
    bars: [dm, dm, g, c, f, c, g, am],
    answer: [1, 0, 2, 0, 3, 0, 2, 1],
    kick: 'x...x...x...x...',
    bass: 'x.x.O.x.x.x.O..x',
  },
  {
    bpm: 126,
    bars: [dm, bb, dm, c, bb, c, am, am],
    answer: [1, 3, 0, 1, 2, 0, 3, 0],
    kick: 'x.....x.x.x....x',
    bass: 'x..x..O.x..x.Ox.',
  },
  {
    bpm: 136,
    bars: [f, g, c, am, f, dm, g, c],
    answer: [1, 2, 3, 2, 1, 3, 2, 3],
    kick: 'x...x..xx...x...',
    bass: 'x.O.x.O.x..xO.x.',
  },
  {
    bpm: 148,
    bars: [dm, dm, bb, am, dm, f, bb, am],
    answer: [3, 1, 0, 2, 1, 0, 3, 2],
    kick: 'x..xx...x..xx.x.',
    bass: 'x.xxO.xxO.xxO.x.',
  },
  // Sturmdeich · Drei kurze Schläge und ein langer gegen die Brandung.
  {
    bpm: 132,
    bars: [dm, gm, bb, a7, dm, c, gm, a7],
    answer: [0, 3, 2, 0, 1, 0, 2, 0],
    kick: 'x.....x.....x.x.',
    bass: 'x..O..x..O..x..O',
    lead: [
      [
        [0, 74, 1],
        [1, 77, 1],
        [2, 81, 1],
        [3, 79, 6],
        [12, 77, 2],
        [15, 74, 4],
        [22, 70, 2],
        [24, 73, 4],
      ],
      [
        [0, 74, 1],
        [1, 77, 1],
        [2, 81, 1],
        [3, 84, 6],
        [11, 79, 3],
        [16, 82, 3],
        [20, 79, 3],
        [24, 76, 5],
      ],
    ],
  },
  // Glockenriff · Im halben Tempo antwortet die tiefere Glocke.
  {
    bpm: 96,
    bars: [gm, dm, eb, bb, gm, f, eb, dm],
    answer: [0, 0, 1, 0, 0, 3, 0, 2],
    kick: 'x..x........x...',
    bass: 'x.....O...x.....',
    lead: [
      [
        [0, 79, 5],
        [6, 74, 2],
        [9, 69, 5],
        [16, 75, 3],
        [20, 79, 3],
        [23, 74, 6],
      ],
      [
        [0, 67, 3],
        [3, 70, 3],
        [6, 74, 2],
        [9, 77, 5],
        [16, 79, 4],
        [21, 75, 3],
        [24, 74, 6],
      ],
    ],
  },
  // Flutkammer · Die Maschine kehrt das Klopfzeichen um.
  {
    bpm: 156,
    bars: [dm, eb, dm, a7, bb, gm, eb, a7],
    answer: [1, 3, 0, 1, 2, 0, 3, 2],
    kick: 'x..x..x.x..x..x.',
    bass: 'x.Ox..Oxx.Ox..Ox',
    lead: [
      [
        [0, 74, 5],
        [5, 72, 1],
        [6, 69, 1],
        [7, 65, 1],
        [8, 75, 5],
        [16, 74, 3],
        [20, 69, 3],
        [24, 73, 6],
      ],
      [
        [0, 77, 5],
        [5, 74, 1],
        [6, 70, 1],
        [7, 69, 1],
        [8, 67, 5],
        [14, 70, 2],
        [16, 75, 5],
        [22, 79, 2],
        [24, 81, 6],
      ],
    ],
  },
]

// Das Leuchtfeuer ruft in vier Varianten über je vier Takte.
// Jeder Eintrag ist ein Schlag in Achteln mit Tonhöhe und Länge.
const calls = [
  [
    [0, 74, 2],
    [3, 81, 1],
    [4, 79, 2],
    [7, 77, 3],
    [14, 74, 2],
    [17, 72, 4],
  ],
  [
    [1, 74, 1],
    [3, 81, 2],
    [6, 84, 3],
    [11, 81, 2],
    [14, 79, 3],
    [22, 76, 3],
  ],
  [
    [2, 69, 3],
    [6, 72, 2],
    [9, 74, 2],
    [12, 77, 4],
    [19, 74, 2],
    [22, 72, 4],
  ],
  [
    [0, 74, 2],
    [3, 81, 1],
    [4, 79, 2],
    [7, 77, 4],
    [14, 76, 1],
    [16, 74, 6],
  ],
]

const unit = (v: number) => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0)
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)
let area = 0,
  intensity = 0,
  musicVolume = 0.7,
  fxVolume = 0.8,
  paused = false

function synth(ctx: AudioContext) {
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -11
  limiter.ratio.value = 5
  limiter.knee.value = 8
  limiter.connect(ctx.destination)

  function bus(out: AudioNode, volume = 1) {
    const gain = ctx.createGain()
    gain.gain.value = volume
    gain.connect(out)
    return gain
  }

  const music = bus(limiter, 0)
  const fx = bus(limiter, 0)
  function pan(out: AudioNode, position: number) {
    const panner = ctx.createStereoPanner()
    panner.pan.value = position
    panner.connect(out)
    return panner
  }
  const beacon = pan(music, -0.22)
  const reflection = bus(pan(music, 0.33), 0)
  const drums = bus(music)
  const bass = bus(music)
  const left = pan(fx, -0.62)
  const right = pan(fx, 0.62)
  const delay = ctx.createDelay(1)
  delay.delayTime.value = 45 / scores[area].bpm
  const low = ctx.createBiquadFilter()
  low.frequency.value = 1800
  beacon.connect(delay)
  reflection.connect(delay)
  delay.connect(low)
  low.connect(bus(delay, 0.32))
  low.connect(bus(pan(music, 0.44), 0.32))

  // Sanfte Pulswelle mit wenigen Obertönen für die kleinen Lautsprecher.
  const pulse = ctx.createPeriodicWave(
    new Float32Array(8),
    new Float32Array([0, 1, 0.64, 0.28, 0, 0.1, 0.08, 0.03]),
  )

  function mix() {
    const now = ctx.currentTime
    music.gain.setTargetAtTime(musicVolume ** 1.5 * (paused ? 0.27 : 1), now, 0.07)
    fx.gain.setTargetAtTime(fxVolume ** 1.5, now, 0.015)
  }

  let step = 0
  let next = ctx.currentTime + 0.03
  let current = area
  function arrange() {
    const now = ctx.currentTime
    reflection.gain.setTargetAtTime(area === 0 ? 0.36 : 0.3 + 0.7 * intensity, now, 0.16)
    drums.gain.setTargetAtTime(0.8 + 0.2 * intensity, now, 0.16)
    bass.gain.setTargetAtTime(0.85 + 0.15 * intensity, now, 0.16)
    if (current === area) return
    current = area
    delay.delayTime.setTargetAtTime(45 / scores[area].bpm, now, 0.75)
    step = 0
    next = now + 0.02
  }

  // Kurzes Anschwingen, dann wahlweise ein gehaltener Klang vor dem Ausklang.
  function tone(
    out: AudioNode,
    wave: 'sine' | 'triangle' | 'pulse',
    time: number,
    note: number,
    duration: number,
    volume: number,
    attack = 0.004,
    hold = 0,
    endNote = note,
  ) {
    const osc = ctx.createOscillator()
    if (wave === 'pulse') osc.setPeriodicWave(pulse)
    else osc.type = wave
    osc.frequency.setValueAtTime(hz(note), time)
    if (endNote !== note) osc.frequency.exponentialRampToValueAtTime(hz(endNote), time + duration)
    const level = bus(out, 0)
    level.gain.setValueAtTime(0, time)
    level.gain.linearRampToValueAtTime(volume, time + attack)
    if (hold) level.gain.linearRampToValueAtTime(volume * 0.74, time + attack + hold)
    level.gain.exponentialRampToValueAtTime(0.0001, time + duration)
    osc.connect(level)
    osc.start(time)
    osc.stop(time + duration + 0.01)
    osc.onended = () => {
      osc.disconnect()
      level.disconnect()
    }
  }

  // Leicht unharmonische Teiltöne klingen schneller aus als der Glockenton.
  function chime(out: AudioNode, t: number, note: number, length: number, volume: number) {
    tone(out, 'sine', t, note, length, volume)
    tone(out, 'sine', t, note + 15.1, length * 0.57, volume * 0.25)
    tone(out, 'sine', t, note + 24.6, length * 0.23, volume * 0.14)
  }

  // Ein Puffer liefert das Material für Hi-Hats, Snare und Effekte.
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  function burst(
    out: AudioNode,
    t: number,
    length: number,
    volume: number,
    from: number,
    to = from,
    attack = 0.002,
  ) {
    const source = ctx.createBufferSource()
    source.buffer = noise
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 0.85
    filter.frequency.setValueAtTime(from, t)
    filter.frequency.exponentialRampToValueAtTime(to, t + length)
    const level = bus(out, 0)
    level.gain.setValueAtTime(0, t)
    level.gain.linearRampToValueAtTime(volume, t + attack)
    level.gain.exponentialRampToValueAtTime(0.0001, t + length)
    source.connect(filter).connect(level)
    source.start(t, Math.random() * 0.3, length)
    source.onended = () => {
      source.disconnect()
      filter.disconnect()
      level.disconnect()
    }
  }

  function rhythm(t: number, tick: number, bar: number, root: number, length: number) {
    const score = scores[area]
    if (score.kick[tick] === 'x') {
      tone(drums, 'sine', t, 48, 0.21, 0.32, 0.002, 0.032, 27)
      burst(drums, t, 0.024, 0.12, 3000, 700)
    }
    if (area === storm && tick === 12) {
      burst(drums, t, 0.69, 0.12, 360, 3800, length * 4)
    }
    if (area === chamber && (tick === 3 || tick === 11)) {
      chime(drums, t, tick === 3 ? 62 : 61, 0.13, 0.07)
      burst(drums, t, 0.15, 0.13, 4800, 850)
    }
    const fill = bar % 4 === 3 && tick >= 14 && (intensity > 0.5 || area === 4)
    if (area === reef ? tick === 8 : tick === 4 || tick === 12 || fill) {
      tone(drums, 'triangle', t, 59, 0.11, 0.11, 0.002, 0, 48)
      burst(drums, t, 0.19, fill ? 0.13 : 0.24, 2800, 1000)
    }
    if (area === reef ? tick % 4 === 2 : tick % 2 === 0 || (intensity > 0.72 && tick % 4 === 3)) {
      const offbeat = tick % 4 === 2
      burst(drums, t, offbeat ? 0.108 : 0.051, offbeat ? 0.096 : 0.052, 8200, 6500)
    }
    const note = score.bass[tick]
    if (note !== '.') {
      const pitch = note === 'O' ? root + 12 : root
      const duration = length * (score.bass[(tick + 1) % 16] === '.' ? 1.96 : 0.94)
      tone(bass, 'pulse', t, pitch, duration, 0.12, 0.008, duration * 0.44)
      tone(bass, 'triangle', t, pitch - 0.08, duration, 0.082, 0.006, duration * 0.53)
    }
  }

  function melody(t: number, eighth: number, index: number, chord: number[]) {
    const beat = index % 8
    if (beat === 0) {
      if (!area) tone(music, 'triangle', t, chord[0], eighth * 7, 0.14, 0.05, eighth * 2)
      for (let i = 1; i <= 3; i++) {
        tone(music, 'triangle', t, chord[i], eighth * 10, 0.046, area ? 0.09 : 0.34, eighth * 5)
      }
    }
    const phrases = scores[area].lead ?? calls
    const phrase = phrases[Math.floor(index / 32) % phrases.length]
    for (const [start, note, length] of phrase) {
      if (start !== index % 32) continue
      const duration = length * eighth
      if (area === reef) {
        chime(beacon, t, note, duration + 0.8, 0.12)
        tone(beacon, 'triangle', t, note - 12, duration, 0.068, 0.08)
        continue
      }
      tone(
        beacon,
        'pulse',
        t,
        note,
        duration,
        area ? 0.083 : 0.057,
        area ? 0.009 : 0.022,
        area ? duration * 0.5 : 0.07,
      )
      if (area === chamber) {
        tone(beacon, 'pulse', t, note - 12, duration, 0.072, 0.012, duration * 0.6, note - 13)
      } else if (area >= 2) {
        tone(beacon, 'triangle', t, note - 12.1, duration, 0.06, 0.01, duration * 0.5)
      }
    }
    const voice = scores[area].answer[beat]
    if (voice) {
      if (area === reef) chime(reflection, t, chord[voice], eighth * 4, 0.083)
      else if (area) tone(reflection, 'pulse', t, chord[voice] + 12, eighth * 1.4, 0.062)
      else tone(reflection, 'sine', t, chord[voice] + 12, 0.72, 0.073)
    }
    if (!area && beat === 4) tone(reflection, 'triangle', t, chord[0] + 12, 0.65, 0.084)
  }

  function schedule() {
    if (ctx.state !== 'running') return
    if (!musicVolume) {
      step = 0
      next = ctx.currentTime + 0.01
      return
    }
    const now = ctx.currentTime
    // Nach längerer Inaktivität keine verpassten Noten nachholen.
    if (next < now) next = now + 0.01
    while (next < now + 0.15) {
      const { bars, bpm } = scores[area]
      const sixteenth = 15 / bpm
      const bar = Math.floor(step / 16)
      const chord = bars[bar % bars.length]
      if (area) rhythm(next, step % 16, bar, chord[0], sixteenth)
      if (step % 2 === 0) melody(next, sixteenth * 2, step / 2, chord)
      next += sixteenth
      step = (step + 1) % 256
    }
  }

  const last = new Map<Sound, number>()
  function play(sound: Sound) {
    const t = ctx.currentTime + 0.004
    if (document.hidden || !fxVolume || t - (last.get(sound) ?? -1) < (gaps[sound] ?? 0.05)) return
    last.set(sound, t)
    function rings(notes: number[], spacing: number, length: number, offset = 0, out: AudioNode = fx) {
      notes.forEach((note, i) => {
        const time = t + offset + i * spacing
        tone(out, 'sine', time, note, length, 0.135)
        tone(out, 'sine', time, note + 19, length * 0.32, 0.032)
      })
    }
    switch (sound) {
      case 'boomerang':
        tone(left, 'triangle', t, 65, 0.19, 0.11, 0.008, 0.09, 88)
        tone(right, 'triangle', t + 0.16, 88, 0.23, 0.088, 0.03, 0.07, 57)
        burst(fx, t, 0.34, 0.1, 3200, 680, 0.14)
        break
      case 'burst':
        burst(fx, t, 0.16, 0.16, 3600, 540)
        for (const [i, note] of [72, 76, 79].entries()) {
          tone(fx, 'pulse', t + i * 0.047, note, 0.125, 0.09, 0.002, 0.014, note - 28)
        }
        break
      case 'bell':
        chime(fx, t, 74, 1.2, 0.14)
        chime(right, t + 0.105, 81, 1.5, 0.095)
        break
      case 'siren':
        burst(fx, t, 0.55, 0.16, 240, 2600, 0.18)
        for (const pitch of [50, 57.15]) {
          tone(fx, 'pulse', t, pitch, 0.42, 0.096, 0.08, 0.22, pitch + 7)
          tone(fx, 'pulse', t + 0.37, pitch + 7, 0.55, 0.104, 0.035, 0.2, pitch - 4)
        }
        break
      case 'impact':
        burst(fx, t, 0.26, 0.25, 1600, 85)
        tone(fx, 'triangle', t, 54, 0.32, 0.24, 0.003, 0.04, 26)
        break
      case 'guard':
        tone(fx, 'sine', t, 97, 0.12, 0.13, 0.002, 0.01, 89)
        break
      case 'scatter':
        burst(fx, t, 0.19, 0.14, 5400, 690)
        tone(fx, 'pulse', t, 58, 0.16, 0.085, 0.002, 0, 25)
        break
      case 'lance':
        tone(fx, 'triangle', t, 99, 0.32, 0.16, 0.004, 0.05, 48)
        rings([78, 85], 0.042, 0.14)
        break
      case 'switch':
        rings([74, 81], 0.045, 0.12)
        break
      case 'click':
        tone(fx, 'pulse', t, 76, 0.072, 0.105, 0.002, 0, 71)
        break
      case 'jump':
        tone(fx, 'triangle', t, 56, 0.165, 0.14, 0.003, 0.055, 73)
        burst(fx, t, 0.066, 0.067, 1100, 3500)
        break
      case 'double':
        tone(fx, 'pulse', t, 64, 0.17, 0.076, 0.006, 0.046, 84)
        tone(fx, 'sine', t + 0.05, 76, 0.25, 0.084, 0.004, 0, 88)
        break
      case 'dash':
        burst(fx, t, 0.23, 0.2, 5400, 360)
        tone(fx, 'triangle', t, 57, 0.24, 0.13, 0.012, 0.035, 31)
        break
      case 'shot':
        tone(fx, 'pulse', t, 73 + Math.random() * 1.6, 0.093, 0.068, 0.001, 0.008, 40)
        break
      case 'hit':
        burst(fx, t, 0.052, 0.12, 1900 + Math.random() * 600, 1200)
        tone(fx, 'triangle', t, 60, 0.073, 0.085, 0.001, 0, 44)
        break
      case 'kill':
        burst(fx, t, 0.28, 0.16, 3600, 280)
        tone(fx, 'pulse', t, 61, 0.2, 0.093, 0.002, 0.02, 26)
        break
      case 'hurt':
        tone(fx, 'pulse', t, 53, 0.32, 0.17, 0.003, 0.071, 33)
        tone(fx, 'pulse', t + 0.035, 59, 0.24, 0.096, 0.004, 0.056, 38)
        burst(fx, t, 0.11, 0.19, 2500)
        break
      case 'pickup':
        tone(fx, 'triangle', t, 77, 0.13, 0.118, 0.002, 0.025, 90)
        break
      case 'enemy':
        tone(fx, 'pulse', t, 58, 0.19, 0.083, 0.015, 0.023, 65)
        break
      case 'boss':
        for (const offset of [0, 0.32, 0.64]) {
          tone(fx, 'pulse', t + offset, 38, 0.5, 0.19, 0.029, 0.092, 31)
          tone(fx, 'pulse', t + offset, 45, 0.5, 0.091, 0.035, 0.096, 38)
        }
        burst(fx, t, 0.66, 0.21, 3600, 380)
        break
      case 'fall':
        tone(fx, 'triangle', t, 76, 0.62, 0.16, 0.006, 0.19, 31)
        tone(fx, 'sine', t + 0.08, 76, 0.62, 0.094, 0.012, 0.14, 31)
        break
      case 'echo':
        rings([69, 76], 0.055, 0.35, 0, left)
        rings([76, 81], 0.055, 0.35, 0.11, right)
        break
      case 'heal':
        rings([69, 72, 76], 0.09, 0.63)
        tone(fx, 'triangle', t, 57, 0.49, 0.08, 0.18, 0, 69)
        break
      case 'upgrade':
        rings([62, 69, 74, 77, 81, 86], 0.052, 0.8)
        tone(fx, 'pulse', t + 0.26, 62, 0.5, 0.11)
        break
      case 'checkpoint':
        rings([74, 81, 79, 77], 0.118, 0.75)
        break
      case 'gold':
        tone(fx, 'pulse', t, 81, 0.082, 0.085)
        tone(fx, 'sine', t + 0.047, 88, 0.24, 0.093)
        break
      case 'lose':
        for (const [i, pitch] of [62, 60, 57, 50].entries()) {
          tone(fx, 'triangle', t + i * 0.22, pitch, 1.15, 0.17, 0.021, 0.11)
        }
        tone(fx, 'sine', t + 0.66, 38, 1.5, 0.19, 0.042)
        break
      case 'win':
        rings([62, 69, 74, 77, 81], 0.093, 1.2)
        tone(fx, 'triangle', t + 0.37, 50, 1.4, 0.16, 0.04)
        break
      case 'finish':
        rings([74, 81, 79, 77], 0.22, 1.65)
        rings([62, 69, 72, 76, 81, 86], 0.115, 2.3, 1.03)
        tone(fx, 'triangle', t + 1.03, 38, 2.8, 0.2, 0.2, 0.66)
    }
  }

  function wake() {
    if (document.hidden) void ctx.suspend().catch(() => {})
    else if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  }
  mix()
  arrange()
  document.addEventListener('visibilitychange', wake)
  window.setInterval(schedule, 45)
  return { play, mix, wake, arrange }
}

let engine: ReturnType<typeof synth> | undefined
export const audio = {
  unlock() {
    if (!engine) {
      try {
        engine = synth(new AudioContext({ latencyHint: 'interactive' }))
      } catch {
        return
      } // Ohne Audioausgabe bleibt das Spiel bedienbar.
    }
    engine.wake()
  },
  volume(music: number, sfx: number) {
    musicVolume = unit(music)
    fxVolume = unit(sfx)
    engine?.mix()
  },
  mood(chapter: number, fraction: number) {
    // 32 Intensitätsstufen genügen für die weichen Übergänge.
    const level = Math.round(unit(fraction) * 32) / 32
    if (area === chapter && intensity === level) return
    area = scores[chapter] ? chapter : 0
    intensity = level
    engine?.arrange()
  },
  play(sound: Sound) {
    engine?.play(sound)
  },
  pause(value: boolean) {
    if (paused === value) return
    paused = value
    engine?.mix()
  },
}
