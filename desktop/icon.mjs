import { PNG } from 'pngjs'
// LUX as a miniature portrait. Native-size DIBs for the taskbar and installer,
// plus a 256-pixel PNG for large Explorer tiles.
const drawing = [
  '............tt..',
  '............wt..',
  '...........b....',
  '...wwwwwwwwl....',
  '..wcccccccllv...',
  '.wsssssssswllv..',
  'wskkkkkkkswllv..',
  'wskctkctkswlnd..',
  'wskctkctkswlnb..',
  'wskkkkkkkswlnd..',
  '.lssssssslvlv...',
  '..vvvvvvvvvv..pp',
  '...upppuuu..ppu.',
  '...ruuurrruuur..',
  '....bsdnn..rr...',
  '....dnnns.......',
]
const colors = {
  t: '11e9d4',
  w: 'ffffff',
  b: '52a5ff',
  v: '7977af',
  c: 'a6f3ff',
  l: 'c4c4eb',
  s: '212341',
  k: '040718',
  n: '293968',
  d: '334376',
  p: 'ff80b3',
  r: 'bc2254',
  u: 'ff375d',
}
function draw(size) {
  const png = new PNG({ width: size, height: size })
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (x + y * size) * 4
      const u = Math.floor((x * 16) / size),
        v = Math.floor((y * 16) / size)
      const ink = colors[drawing[v][u]]
      const dist = Math.min(u, 15 - u) + Math.min(v, 15 - v)
      const bg = dist < 3 ? null : v > 10 ? '382160' : '191637'
      if (ink || bg) Buffer.from((ink || bg) + 'ff', 'hex').copy(png.data, i)
    }
  if (size === 256) return PNG.sync.write(png)
  const stride = Math.ceil(size / 32) * 4
  const data = Buffer.alloc(40 + 4 * size * size + stride * size)
  data.writeUInt32LE(40)
  data.writeUInt32LE(size, 4)
  data.writeUInt32LE(size * 2, 8)
  data.writeUInt16LE(1, 12)
  data.writeUInt16LE(32, 14)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const offset = 4 * ((size - y - 1) * size + x)
      const [r, g, b, a] = png.data.subarray(offset, offset + 4)
      data.set([b, g, r, a], 40 + 4 * (y * size + x))
      if (!a) data[40 + 4 * size * size + y * stride + (x >> 3)] |= 128 >> (x & 7)
    }
  return data
}
export function icon() {
  const sizes = [16, 32, 48, 256]
  const table = Buffer.alloc(6 + sizes.length * 16)
  table.writeUInt16LE(1, 2)
  table.writeUInt16LE(sizes.length, 4)
  let pos = table.length
  const images = sizes.map((size, i) => {
    const data = draw(size),
      p = 6 + 16 * i
    table[p] = table[p + 1] = size & 255
    table.writeUInt16LE(1, p + 4)
    table.writeUInt16LE(32, p + 6)
    table.writeUInt32LE(data.length, p + 8)
    table.writeUInt32LE(pos, p + 12)
    pos += data.length
    return data
  })
  return Buffer.concat([table, ...images])
}
