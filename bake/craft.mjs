// Build the four authored, periodic finish tiles without image inputs.
// Each tile has a 32 texel wrapped guard band for anisotropic sampling.
import { chromium } from 'playwright-core'
import { writeFileSync } from 'node:fs'
import { textiles, silk } from './textiles.mjs'

function makeTiles(textiles, silk, dim) {
  let seed = 16589166
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const n = dim - 64,
    pad = 32,
    pi = Math.PI
  const lattice = Float32Array.from({ length: 512 * 512 }, () => 2 * rand() - 1)
  const pick = (x, y) => lattice[((y & 511) << 9) + (x & 511)]
  const lerp = (a, b, s) => a + (b - a) * s
  function noise(x, y, nx, ny = nx) {
    x *= nx
    y *= ny
    let a = Math.floor(x),
      c = Math.floor(y)
    x -= a
    y -= c
    x *= x * (3 - 2 * x)
    y *= y * (3 - 2 * y)
    a = ((a % nx) + nx) % nx
    c = ((c % ny) + ny) % ny
    const b = (a + 1) % nx,
      d = (c + 1) % ny
    return lerp(lerp(pick(a, c), pick(b, c), x), lerp(pick(a, d), pick(b, d), x), y)
  }
  const tile = document.createElement('canvas'),
    sheet = document.createElement('canvas')
  sheet.width = sheet.height = dim * 2
  tile.width = tile.height = n
  const C = tile.getContext('2d', { willReadFrequently: true }),
    out = sheet.getContext('2d')
  function finish(ox, oy) {
    out.save()
    out.translate(ox * dim, oy * dim)
    out.beginPath()
    out.rect(0, 0, dim, dim)
    out.clip()
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) out.drawImage(tile, pad + n * x, pad + n * y)
    out.restore()
  }
  const clamp = (x) => Math.max(0, Math.min(1, x))
  function process(fn) {
    const im = C.getImageData(0, 0, n, n),
      c = im.data
    for (let j = 0, i = 0; j < n; j++) for (let k = 0; k < n; k++, i += 4) fn(k / n, j / n, c, i, k, j)
    C.putImageData(im, 0, 0)
  }
  // The wool yarn has alternating rows of loops. Light and dark filaments
  // run together for a few mm at a time. Each course advances half a stitch.
  textiles(C, n)
  const flat = C.getImageData(0, 0, n, n).data
  process((x, y, c, i, k, j) => {
    let u =
        (n + k + Math.round(1.26 * noise(x, y, 134) + 0.92 * noise(x, y, 317) + 0.63 * (rand() - 0.5))) % n,
      v =
        (n +
          j +
          Math.round(1.28 * noise(x + 0.46, y, 143) + 0.63 * noise(x, y, 487) + 0.71 * (rand() - 0.5))) %
        n
    const stitch = 4 * (u + n * v)
    const curl = 0.16 * noise(x, y, 326, 426) + 0.132 * noise(x, y, 384, 128)
    const row = Math.cos(2 * pi * 448 * y + 0.52 * noise(x, y, 70))
    const w =
      0.938 +
      0.082 * row +
      0.061 * Math.sin(2 * pi * 354 * x + 0.91 * row) +
      curl +
      0.081 * noise(x, y, 15) +
      0.063 * noise(x, y, 41) +
      0.15 * (rand() - 0.5)
    for (let z = 0; z < 3; z++)
      c[i + z] = (c[i + z] * 0.43 + flat[stitch + z] * 0.57) * w + (z === 0 ? 0 : 3.6)
  })
  finish(0, 0)
  silk(C, n)
  process((x, y, c, i, k, j) => {
    const fibre = Math.cos((k % 3) * pi + 0.12 * Math.cos(pi * j))
    const striation = noise(x, y, 487, 3) + 0.41 * noise(x, y, 326, 35)
    const v =
      4.1 * striation +
      5.7 * fibre +
      3.7 * noise(x, y, 71, 23) +
      7 * noise(x, y, 434, 486) +
      (rand() - 0.5) * 10.2
    for (let z = 0; z < 3; z++) c[i + z] += v
  })
  finish(0, 1)

  // Virtual flat sawn walnut. A rip along the trunk intersects a family of
  // elliptical growth shells. Bend the pith *before* intersecting the cut
  // so the fine capillaries follow every cathedral and knot.
  process((x, y, c, i) => {
    const r = 2 * pi * x,
      s = 2 * pi * y
    const growth =
      0.031 * noise(x, y, 4, 3) +
      0.005 * noise(x, y, 6, 13) +
      0.0026 * noise(x, y, 14, 37) +
      0.00096 * noise(x, y, 29, 55)
    const pith =
      y +
      growth +
      0.039 * Math.sin(r) +
      0.019 * Math.cos(r * 2 + 0.52) +
      0.027 * Math.cos(s * 3) * Math.sin(r)
    const height =
      0.219 + 0.096 * Math.cos(r + 0.5) + 0.037 * Math.cos(r * 3 + 0.41) + 0.051 * noise(x, y, 5, 3)
    const radial = Math.hypot(Math.sin((pith - 0.28) * pi), height)
    const bowl = noise(x, y, 4, 26)
    const v = radial + 0.017 * noise(x, y, 4, 7) + 0.006 * noise(x, pith, 6, 36) + 0.002 * bowl
    const ring = v * 49
    const late = Math.pow((1 + Math.cos(2 * pi * ring)) * 0.5, 4)
    const ray = noise(x * 1.0, pith, 24, 473)
    const cavity = clamp((noise(x, pith, 151, 384) + 0.27 * ray - 0.51) * 3.9)
    const flame = noise(x, v, 6, 91) + 0.43 * noise(x, pith, 9, 151)
    const pore = ray + noise(x, pith, 9, 201) + 0.56 * noise(x, pith, 59, 314)
    const fiddle = Math.sin(15 * r + 0.36 * Math.cos(s * 9) + pith * 39)
    const l =
      138 +
      17.1 * bowl +
      22 * flame +
      19 * noise(x, y, 5, 9) +
      15.3 * pore +
      6.5 * fiddle -
      29 * late -
      55 * cavity +
      14 * (rand() - 0.5)
    c[i] = l
    c[i + 1] = l + 9 * late - 12 * cavity
    c[i + 2] = l + 23 * ray - 25 * cavity
    c[i + 3] = 255
  })
  finish(1, 0)
  // Portland cement and broken limestone, serpentine and quartz chips.
  // Lay aggregate in decreasing grades, then grind the surface flat.
  C.fillStyle = '#898980'
  C.fillRect(0, 0, n, n)
  const stone = [
    '#b0aaa1',
    '#636559',
    '#54554f',
    '#c3b9a7',
    '#929a90',
    '#98a097',
    '#5a6661',
    '#c9c7b9',
    '#dfdaca',
    '#696962',
    '#464d4c',
    '#a99e8c',
    '#c8b594',
    '#b6a89b',
  ]
  for (let i = 0; i < 81066; i++) {
    const x = rand() * n,
      y = rand() * n,
      rot = rand() * pi * 2
    const f = rand(),
      r = ((i < 3200 ? 4.6 + f * 9.3 : i < 17600 ? 1.9 + f * 3.9 : 0.49 + f * 1.83) * n) / 1216
    const count = 4 + Math.floor(rand() * 5),
      ratio = 0.27 + 0.71 * rand()
    const pigment = stone[(rand() * stone.length) | 0]
    const path = new Path2D()
    for (let j = 0; j < count; j++) {
      const angle = ((j + 0.37 * rand()) * 2 * pi) / count
      const length = r * (0.62 + 0.39 * rand())
      path.lineTo(Math.cos(angle) * length, ratio * Math.sin(angle) * length)
    }
    path.closePath()
    C.fillStyle = pigment
    if (i < 15500) {
      C.strokeStyle = 'rgba(70,62,54,.32)'
      C.lineWidth = 0.78
    }
    for (let u = x + r > n ? -n : 0; u <= (x < r ? n : 0); u += n)
      for (let v = y + r > n ? -n : 0; v <= (y < r ? n : 0); v += n) {
        C.setTransform(Math.cos(rot), Math.sin(rot), -Math.sin(rot), Math.cos(rot), x + u, y + v)
        if (i < 15500) C.stroke(path)
        C.fill(path)
      }
  }
  C.resetTransform()
  process((x, y, c, i) => {
    const v = 7.3 * noise(x, y, 270) + 3.9 * noise(x, y, 59) + 11.1 * noise(x, y, 16) + 10.3 * (rand() - 0.5)
    const hole = clamp(7 * (noise(x, y, 452) - 0.8))
    for (let j = 0; j < 3; j++) c[i + j] = c[i + j] * (1 - 0.52 * hole) + v
  })
  finish(1, 1)
  return sheet.toDataURL('image/webp', 0.88).split(',')[1]
}
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage()
  await page.addScriptTag({ content: [textiles, silk, makeTiles].map((f) => f.toString()).join('\n') })
  const baked = await page.evaluate(() => makeTiles(textiles, silk, 1280))
  const bytes = Buffer.from(baked, 'base64')
  writeFileSync('assets/craft.webp', bytes)
  console.log('4 finishes, 2560 × 2560 • ' + bytes.length + ' bytes')
} finally {
  await browser.close()
}
