// Exercise both directions of rotation independently of WebGL. Measure
// the painter's actual canvas transform at asymmetric points, then locate
// those same points using the UVs handed to the renderer.
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { mkdirSync } from 'node:fs'
import { BufferAttribute } from 'three'
mkdirSync('bake/tmp', { recursive: true })
await build({
  entryPoints: ['src/print.ts'],
  outfile: 'bake/tmp/prints.mjs',
  format: 'esm',
  bundle: true,
  platform: 'node',
  packages: 'external',
})
const { printShop, graphic } = await import('../bake/tmp/prints.mjs')
const noop = () => {}
const canvas = { width: 0, height: 0, getContext: () => ctx }
const spans = []
const sheet = new Uint32Array(2048 * 4096)
let scratch = new Uint32Array(0)
let fresh = true
const strip = { width: 0, height: 0, getContext: () => copy }
// Emulate nearest-neighbour blits using unique pixel addresses. Detect
// reversed edges, neighbouring artwork, and unfilled corners, including
// the outside three rows which a centre-only UV check cannot see.
function blit(from, src, to, dest, sx, sy, sw, sh, x, y, w, h) {
  assert.ok(from !== to, 'Read-back from the current draw surface stalls the GPU')
  assert.ok(sx >= 0 && sy >= 0 && sx + sw <= from.width && sy + sh <= from.height)
  assert.ok(x >= 0 && y >= 0 && x + w <= to.width && y + h <= to.height)
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      dest[(y + j) * to.width + x + i] =
        src[(sy + Math.floor((j * sh) / h)) * from.width + sx + Math.floor((i * sw) / w)]
    }
}
const copy = {
  drawImage(from, ...args) {
    assert.equal(from, canvas)
    if (scratch.length !== strip.width * strip.height) scratch = new Uint32Array(strip.width * strip.height)
    blit(from, sheet, strip, scratch, ...args)
  },
}
const stack = []
let matrix = [1, 0, 0, 1, 0, 0],
  rotations = 0,
  gutters = 0
const project = (x, y) => {
  const [a, b, c, d, u, v] = matrix
  return [a * x + c * y + u, b * x + d * y + v]
}
const ctx = {
  save() {
    stack.push(matrix)
  },
  restore() {
    matrix = stack.pop()
  },
  translate(x, y) {
    matrix = [...matrix.slice(0, 4), ...project(x, y)]
  },
  rotate(angle) {
    assert.equal(angle, Math.PI / 2)
    const [a, b, c, d, x, y] = matrix
    matrix = [c, d, -a, -b, x, y]
    rotations++
  },
  beginPath: noop,
  rect(a, b, w, h) {
    const [x, y] = project(a, b)
    spans.push({ x, y, w, h })
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const address = (y + j) * canvas.width + x + i
        sheet[address] = address + 1
      }
  },
  clip: noop,
  drawImage(from, ...args) {
    assert.equal(from, strip)
    assert.equal(this.imageSmoothingEnabled, false)
    blit(from, scratch, canvas, sheet, ...args)
    gutters++
  },
}
globalThis.document = {
  createElement: (tag) => {
    assert.equal(tag, 'canvas')
    if (fresh) {
      fresh = false
      return canvas
    }
    return strip
  },
}
const shop = printShop(),
  points = [0, 0, 1, 0, 0, 1, 1, 1, 0.19, 0.83, 0.773, 0.13],
  marks = []
for (const [name, w, h] of [
  ['door', 168, 52],
  ['badge', 73, 163],
  ['square', 51, 51],
]) {
  const expected = []
  const art = graphic(name, w, h, (ink, width, height) => {
    assert.equal(ink, ctx)
    assert.equal(width, w)
    assert.equal(height, h)
    for (let i = 0; i < points.length; i += 2)
      expected.push(project(0.67 + (w - 1.34) * points[i], 0.67 + (h - 1.34) * (1 - points[i + 1])))
  })
  for (let i = 0; i < 2; i++) {
    const uv = new BufferAttribute(new Float32Array(points), 2)
    shop.register(art, uv, 0, uv.count)
    marks.push({ expected, uv })
  }
}
shop.compose()
assert.equal(rotations, 1)
assert.equal(gutters, 12)
assert.equal(spans.length, 3)
for (const { x, y, w, h } of spans) {
  for (let i = -4; i < w + 4; i++)
    for (let j = -4; j < h + 4; j++) {
      const sourceX = x + Math.max(0, Math.min(i, w - 1))
      const sourceY = y + Math.max(0, Math.min(j, h - 1))
      assert.equal(sheet[(j + y) * canvas.width + x + i], 1 + sourceY * canvas.width + sourceX)
    }
}
assert.equal(strip.width * strip.height, 0)
assert.equal(stack.length, 0)
for (const { expected, uv } of marks) {
  assert.equal(expected.length, uv.count)
  for (let i = 0; i < uv.count; i++) {
    const [x, y] = expected[i],
      a = canvas.width * uv.getX(i),
      b = canvas.height * (1 - uv.getY(i))
    assert.ok(Math.hypot(x - a, y - b) < 0.001)
  }
}
assert.equal(shop.report().designs, 3)
assert.ok(shop.report().rows <= 4096 && shop.report().used > 0)
console.log('All 36 UV samples matched the actual paint transform within 0.001 px. Gutters intact.')
