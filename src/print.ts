import * as T from 'three'
import { ballpoint } from './pen'
type Ink = CanvasRenderingContext2D
export type Mark = { key: string; w: number; h: number; draw: (g: Ink, w: number, h: number) => void }
export function graphic(key: string, w: number, h: number, draw: Mark['draw']): Mark {
  return { key, w, h, draw }
}

// One shared sheet for printed ephemera and instrument faces, with a small
// bleed to isolate neighbouring designs when mipmapped. Collect all
// artwork, lay the tallest pieces first, then move just the references
// in the vertex buffers. The same sleeve can be re-used in many bays.
export function printShop() {
  const sheet = document.createElement('canvas')
  sheet.width = 2048
  sheet.height = 4096
  const ctx = sheet.getContext('2d', { alpha: true })!
  const printed = new Map<string, number[]>()
  type R = { x: number; y: number; w: number; h: number }
  const pad = 4
  const bleed: R[] = []
  let available: R[] = [{ x: 0, y: 0, w: sheet.width, h: sheet.height }]
  let rows = 0,
    area = 0
  const map = new T.CanvasTexture(sheet)
  map.anisotropy = 4
  function place({ key, w: width, h: height, draw }: Mark) {
    const found = printed.get(key)
    if (found) return found
    // Split free rectangles at each occupied edge. Narrow spines and long
    // keyboard legends can then share the gaps around large paper forms.
    // The narrowest shelf often fits a vertical spine or a turned
    // room number. Minimise the occupied bottom edge, then take the
    // leftmost gap. Keep the native artwork resolution and four gutters.
    let slot: R | undefined,
      w = 0,
      h = 0,
      spin = 0,
      best = Infinity
    for (const gap of available) {
      for (let quarter = 0; quarter < 2; quarter++) {
        const a = quarter ? height : width,
          b = quarter ? width : height
        if (a + pad * 2 > gap.w || b + pad * 2 > gap.h) continue
        const score = (gap.y + b) * sheet.width + gap.x
        if (score >= best) continue
        best = score
        spin = quarter
        slot = gap
        w = a
        h = b
      }
    }
    const W = w + 2 * pad,
      H = h + 2 * pad
    if (!slot) throw Error('Print sheet full at ' + key + ' (' + printed.size + ' pieces)')
    const x = slot.x + pad,
      y = slot.y + pad
    const left = slot.x,
      top = slot.y,
      right = slot.x + W,
      bottom = slot.y + H
    const list: R[] = []
    for (const r of available) {
      const endX = r.x + r.w,
        endY = r.y + r.h
      if (r.x >= right || r.y >= bottom || endX <= left || endY <= top) {
        list.push(r)
        continue
      }
      if (left - r.x >= 18) list.push({ ...r, w: left - r.x })
      if (top - r.y >= 18) list.push({ ...r, h: top - r.y })
      if (endX - right >= 18) list.push({ ...r, x: right, w: endX - right })
      if (endY - bottom >= 18) list.push({ ...r, y: bottom, h: endY - bottom })
    }
    available = list.filter(
      (r, i) =>
        !list.some(
          (q, j) =>
            i !== j &&
            r.x >= q.x &&
            r.y >= q.y &&
            r.x + r.w <= q.x + q.w &&
            r.y + r.h <= q.y + q.h &&
            (i > j || r.w < q.w || r.h < q.h)
        )
    )
    area += W * H
    rows = Math.max(rows, bottom)
    const uv = [
      (x + 0.67) / sheet.width,
      1 - (y + h - 0.67) / sheet.height,
      (w - 1.34) / sheet.width,
      (h - 1.34) / sheet.height,
      spin,
    ]
    printed.set(key, uv)
    ctx.save()
    ctx.translate(x, y)
    ctx.beginPath()
    ctx.rect(0, 0, w, h)
    ctx.clip()
    if (spin) {
      ctx.translate(w, 0)
      ctx.rotate(Math.PI * 0.5)
    }
    draw(ctx, width, height)
    ctx.restore()
    bleed.push({ x, y, w, h })
    return uv
  }
  type LabelUV = T.BufferAttribute | T.InterleavedBufferAttribute
  type Job = { art: Mark; uv: LabelUV; first: number; end: number }
  const queue: Job[] = []
  function register(art: Mark, uv: LabelUV, first: number, end: number) {
    queue.push({ art, uv, first, end })
  }
  function compose() {
    queue.sort((a, b) => b.art.h - a.art.h || b.art.w - a.art.w)
    for (const { art, uv, first, end } of queue) {
      const [x, y, w, h, spin] = place(art)
      for (let i = first; i < end; i++) {
        const u = uv.getX(i),
          v = uv.getY(i)
        uv.setXY(i, x + w * (spin ? v : u), y + h * (spin ? 1 - u : v))
      }
      uv.needsUpdate = true
    }
    queue.length = 0
    if (!bleed.length) return
    // Do not repeatedly read the draw target while painting into it.
    // Stack the two outer rows of every label on a narrow scratch sheet,
    // extend them, then sample the columns including the four corners.
    // At no point do we need a second full-size atlas.
    const edges = document.createElement('canvas')
    const n = bleed.length * 2
    edges.width = bleed.reduce((a, r) => Math.max(a, r.w), 0)
    edges.height = n
    const copy = edges.getContext('2d')!
    ctx.save()
    ctx.imageSmoothingEnabled = false
    for (const [i, { x, y, w, h }] of bleed.entries()) {
      copy.drawImage(sheet, x, y, w, 1, 0, i * 2, w, 1)
      copy.drawImage(sheet, x, y + h - 1, w, 1, 0, i * 2 + 1, w, 1)
    }
    for (const [i, { x, y, w, h }] of bleed.entries()) {
      ctx.drawImage(edges, 0, i * 2, w, 1, x, y - pad, w, pad)
      ctx.drawImage(edges, 0, i * 2 + 1, w, 1, x, y + h, w, pad)
    }
    edges.width = n
    edges.height = bleed.reduce((a, r) => Math.max(a, r.h), 0) + pad * 2
    for (const [i, { x, y, w, h }] of bleed.entries()) {
      copy.drawImage(sheet, x, y - pad, 1, h + pad * 2, i * 2, 0, 1, h + pad * 2)
      copy.drawImage(sheet, x + w - 1, y - pad, 1, h + pad * 2, i * 2 + 1, 0, 1, h + pad * 2)
    }
    for (const [i, { x, y, w, h }] of bleed.entries()) {
      ctx.drawImage(edges, i * 2, 0, 1, h + pad * 2, x - pad, y - pad, pad, h + pad * 2)
      ctx.drawImage(edges, i * 2 + 1, 0, 1, h + pad * 2, x + w, y - pad, pad, h + pad * 2)
    }
    ctx.restore()
    edges.width = edges.height = 0
    bleed.length = 0
    map.needsUpdate = true
  }
  return {
    map,
    register,
    compose,
    report: () => ({ designs: printed.size, rows, used: area / sheet.width / sheet.height }),
  }
}

export const cream = '#e6d9b9',
  ink = '#252523',
  burgundy = '#9d2f20',
  navy = '#273844',
  gold = '#deae57'
export function fill(g: Ink, color: string, x: number, y: number, w: number, h: number) {
  g.fillStyle = color
  g.fillRect(x, y, w, h)
}
export function border(g: Ink, color: string, x: number, y: number, w: number, h: number, width = 2) {
  g.strokeStyle = color
  g.lineWidth = width
  g.strokeRect(x, y, w, h)
}
export function circle(g: Ink, col: string, x: number, y: number, r: number) {
  g.fillStyle = col
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fill()
}
export function line(g: Ink, col: string, width: number, ...coords: number[]) {
  g.strokeStyle = col
  g.lineWidth = width
  g.beginPath()
  for (let j = 0; j < coords.length; j += 2) g.lineTo(coords[j], coords[j + 1])
  g.stroke()
}
export function type(
  g: Ink,
  s: string,
  x: number,
  y: number,
  px: number,
  col = ink,
  width = 999,
  face = 'bold sans-serif',
  align: CanvasTextAlign = 'center'
) {
  if (face.startsWith('pen:')) return ballpoint(g, s, x, y, px, col, width, face)
  g.font = face.replace(/(\S+)$/, px + 'px $1')
  g.textAlign = align
  g.textBaseline = 'middle'
  g.fillStyle = col
  g.fillText(s, x, y + px * 0.045, width)
}
export function barcode(g: Ink, x: number, y: number, w: number, h: number, seed = 10, col = ink) {
  for (let i = 0; i < 80;) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    const dx = (seed % 3) + 1
    fill(g, col, x + (i * w) / 80, y, (dx * w) / 80, h)
    i += dx + 1 + ((seed >> 9) & 1)
  }
}
export function stain(g: Ink, w: number, h: number, intensity = 0.122) {
  const grad = g.createLinearGradient(0, 0, w * 0.68, h)
  grad.addColorStop(0, '#120800')
  grad.addColorStop(0.56, '#ffedcc')
  grad.addColorStop(1, '#371f12')
  g.save()
  g.globalAlpha = intensity
  g.fillStyle = grad
  g.fillRect(0, 0, w, h)
  let t = w * 507 + h
  const rand = () => (t = (Math.imul(t, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < w * h * 0.032; i++) {
    const a = rand(),
      b = rand()
    g.globalAlpha =
      intensity * (rand() + Math.pow(Math.abs(a - 0.5) * 2, 8) + Math.pow(Math.abs(b - 0.5) * 2, 10))
    fill(g, rand() < 0.61 ? ink : cream, a * w, b * h, 0.75 + rand() * 1.9, 0.28 + rand() * 3.1)
  }
  g.restore()
}
export function plate(key: string, main: string, sub: string, bg = ink, fg = cream, w = 224, h = 76) {
  return graphic('plate' + key, w, h, (g, w, h) => {
    fill(g, bg, 0, 0, w, h)
    border(g, fg, 3, 3, w - 6, h - 6, 1.8)
    type(g, main, w * 0.5, h * (sub ? 0.369 : 0.5), h * (sub ? 0.5 : 0.78), fg, w - 17)
    if (sub) type(g, sub, w * 0.5, h * 0.762, h * 0.23, fg, w - 18, 'bold monospace')
    stain(g, w, h)
  })
}
export function serviceLabel(code: string, model: string, year: string) {
  return graphic('serial' + code, 192, 88, (g, w, h) => {
    fill(g, cream, 0, 0, w, h)
    border(g, ink, 3, 3, w - 6, h - 6, 2)
    type(g, model, 96, 17, 22, ink, 169)
    fill(g, ink, 9, 29, 174, 2)
    const serial = Array.from(code).reduce((n, c) => Math.imul(n, 31) + c.charCodeAt(0), 7)
    barcode(g, 11, 36, 101, 24, serial)
    type(g, year, 149, 47, 19, burgundy, 61, 'bold monospace')
    type(g, 'S/N   ' + code, 96, 72, 17, ink, 160, 'bold monospace')
    stain(g, w, h, 0.18)
  })
}
