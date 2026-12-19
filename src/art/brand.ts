// Each outline occupies one native pixel. Offsets add a second, darker face.
const glyphs: Record<string, string[]> = {
  E: ['1111111', '1100000', '1100000', '1111110', '1100000', '1100000', '1111111'],
  C: ['0111111', '1100000', '1100000', '1100000', '1100000', '1100000', '0111111'],
  G: ['0111111', '1100000', '1100000', '1101111', '1100011', '1100011', '0111110'],
  H: ['1100011', '1100011', '1100011', '1111111', '1100011', '1100011', '1100011'],
  O: ['0111110', '1100011', '1100011', '1100011', '1100011', '1100011', '0111110'],
  L: ['110000', '110000', '110000', '110000', '110000', '110000', '111111'],
  I: ['11', '11', '11', '11', '11', '11', '11'],
  T: ['11111111', '11111111', '00011000', '00011000', '00011000', '00011000', '00011000'],
}
const grad = [
  '#ffffff',
  '#ccfaff',
  '#92faff',
  '#61fff2',
  '#30ffe3',
  '#13edcf',
  '#07d6cc',
  '#19aada',
  '#419afe',
  '#6985ff',
  '#976bfb',
  '#ab66ff',
  '#9453e7',
  '#6934b7',
]

export function wordmark() {
  const c = document.createElement('canvas')
  c.width = 207
  c.height = 38
  const ctx = c.getContext('2d')!
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  const ink = '#07051a'
  const blocks: number[][] = []
  let left = 4
  for (const ch of 'ECHOLIGHT') {
    glyphs[ch].forEach((row, j) =>
      [...row].forEach((v, i) => {
        if (v === '1') blocks.push([left + i * 3, 6 + j * 2])
      }),
    )
    left += glyphs[ch][0].length * 3 + 3
  }
  const mid = Math.floor(left / 2)
  for (const [x, y] of blocks) rect(x - 1, y - 1, 6, 7, ink)
  for (const [x, y] of blocks) rect(x + 1, y + 2, 3, 3, '#381965')
  for (const [x, y] of blocks) {
    rect(x, y, 3, 1, grad[y - 6])
    rect(x, y + 1, 3, 1, grad[y - 5])
  }
  for (const [x, y, color] of [
    [22, 4, '#77fff6'],
    [132, 3, '#ff82df'],
    [177, 9, '#ffffff'],
    [77, 19, '#ff7ffa'],
  ] as const) {
    rect(x - 2, y, 5, 1, color)
    rect(x, y - 2, 1, 5, color)
    rect(x, y, 1, 1, 'white')
  }
  // Two traces carry a short pulse in the middle.
  for (const sign of [-1, 1]) {
    const px = (d: number, y: number, col: string) => rect(mid + sign * d, y, 1, 1, col)
    for (let i = 15; i <= mid - 9; i++) {
      const y = i < 25 ? 31 : i < 28 ? 56 - i : 28
      px(i, y + 1, '#301e75')
      px(i, y, i < 30 ? '#8684ff' : '#36bdda')
    }
    for (const d of [mid - 9, 33]) {
      rect(mid + sign * d - 2, 26, 5, 5, ink)
      rect(mid + sign * d - 1, 27, 3, 3, '#2683c9')
      px(d, 28, '#91ffff')
    }
  }
  const bars = [1, 2, 4, 2, 3, 7, 4, 2, 5, 3, 1, 2, 1]
  bars.forEach((h, i) => rect(mid - 12 + 2 * i, 31 - h, 1, 2 * h - 1, i < 4 || i > 8 ? '#55eaf5' : '#ee81ff'))
  return c.toDataURL()
}

// Native, low-resolution signal lights in the sky and on the water.
export function atmosphere(container: HTMLElement) {
  let seed = 24
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 100; i++) {
    const s = document.createElement('i')
    s.className = i < 65 ? 'star' : 'glimmer'
    s.style.cssText =
      'left:' +
      (i < 65 ? rand() * 99 : rand() * 69) +
      '%;top:' +
      (i < 65 ? rand() * 53 : 79 + rand() * 20) +
      '%;animation-delay:-' +
      rand() * 6 +
      's;animation-duration:' +
      (2 + rand() * 4) +
      's'
    container.append(s)
  }
  for (const [x, y] of [
    [72.8, 19.1],
    [72.9, 3.5],
    [88.8, 67.3],
  ]) {
    const halo = document.createElement('span')
    halo.style.cssText = 'left:' + x + '%;top:' + y + '%'
    container.append(halo)
  }
}
