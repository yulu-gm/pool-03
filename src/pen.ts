// Grease pencil and ballpoint masters. A 12-unit cap height, 8-unit x-height.
// These marks live on the filmable objects, so no system handwriting fonts or
// extra font downloads are needed. Same ink, same strokes after a save/reload.
const marks: Record<string, string> = {
  A: 'M0 12L4 0L9 12M2 8L8 7',
  B: 'M1 12L1 0M0 1C10 -3 10 5 2 6C10 4 11 12 1 12',
  C: 'M8 2C7 -2 0 0 0 7Q0 15 8 10',
  D: 'M1 0L1 12M0 1C12 -4 12 12 0 12',
  E: 'M8 0L1 1L1 12L8 11M1 6L7 6',
  F: 'M1 12L1 0L8 0M0 6L6 6',
  G: 'M8 2C4 -4 -2 4 1 10Q4 15 8 10L8 6L5 6',
  H: 'M1 0L1 12M0 6L8 5M8 0L8 12',
  I: 'M1 0L6 0M4 0L3 12M0 12L6 12',
  J: 'M2 0L8 0M6 0L6 9Q4 15 0 10',
  K: 'M1 0L1 12M8 0L1 7L8 12',
  L: 'M1 0L1 12L8 11',
  M: 'M0 12L1 0L5 9L9 0L10 12',
  N: 'M1 12L0 0L8 12L8 0',
  O: 'M6 1C-1 -2 -2 13 4 12C10 11 10 1 5 0',
  P: 'M1 12L1 0C11 -2 10 7 1 6',
  Q: 'M5 0C-1 0 -2 13 4 12C10 12 10 0 5 0M5 8L9 13',
  R: 'M1 12L1 0C10 -1 10 6 1 6L8 12',
  S: 'M8 2C6 -2 0 0 1 4C2 6 9 6 8 10Q7 14 0 11',
  T: 'M0 1L9 0M5 1L4 12',
  U: 'M0 0L1 9C2 15 8 12 8 7L8 0',
  V: 'M0 0L4 12L9 0',
  W: 'M0 0L3 12L6 4L9 12L12 0',
  X: 'M1 0L9 12M9 0L0 12',
  Y: 'M0 0L4 6L9 0M4 6L4 12',
  Z: 'M0 1L8 0L0 12L8 11',
  a: 'M6 6C5 2 0 5 0 10Q1 15 6 5Q5 13 7 11',
  b: 'M1 0L0 11C5 -2 11 10 2 12L0 11',
  c: 'M6 6C4 1 -1 7 1 11Q2 13 6 10',
  d: 'M6 6C1 1 -2 13 2 12Q5 11 7 0Q5 12 7 12',
  e: 'M0 9C8 9 6 2 2 5C-2 9 1 15 6 10',
  f: 'M1 14Q1 -2 5 1M0 6L5 6',
  g: 'M6 6C3 1 -2 9 1 12Q4 13 6 5C6 14 5 20 0 15',
  h: 'M1 0L0 12C3 3 7 1 6 10L7 12',
  i: 'M1 5L1 11L2 12M1 1L1 1.5',
  j: 'M3 5Q4 19 -1 16M3 1L3 1.4',
  k: 'M1 0L1 12M6 4L1 8L6 12',
  l: 'M1 0Q0 12 2 12',
  m: 'M0 5L0 12Q5 -2 4 12Q10 -3 9 12',
  n: 'M0 5L0 12Q6 -2 6 10L7 12',
  o: 'M4 5C0 3 -1 11 2 12C7 13 8 4 3 4',
  p: 'M1 5L0 17M1 9C7 -3 10 14 1 11',
  q: 'M6 6C1 1 -1 10 1 12Q4 12 6 5L6 17',
  r: 'M0 5L0 12Q1 4 5 5',
  s: 'M5 5C1 3 -1 7 3 8C8 10 4 13 0 11',
  t: 'M2 2Q0 15 5 11M0 6L5 6',
  u: 'M0 5Q-1 19 6 5L6 12',
  v: 'M0 4L3 12L7 5',
  w: 'M0 5L2 12L5 6L7 12L10 4',
  x: 'M0 5L6 12M6 4L0 12',
  y: 'M0 5Q1 18 6 5C6 13 3 19 0 16',
  z: 'M0 5L6 4L0 12L6 11',
  0: 'M5 1C0 -2 -1 11 2 12C7 14 10 0 4 0',
  1: 'M1 3L4 0L3 12',
  2: 'M0 3C3 -4 12 1 0 12L8 11',
  3: 'M0 1Q11 -2 3 5C10 4 8 14 0 11',
  4: 'M5 0L0 8L8 7M6 3L6 12',
  5: 'M8 0L1 0L0 6C8 1 10 13 0 12',
  6: 'M6 0C-1 2 -2 15 5 12C10 9 6 3 1 7',
  7: 'M0 0L8 0L2 12',
  8: 'M4 6C-3 2 3 -2 7 1C10 5 -1 6 0 10C3 16 12 10 4 6',
  9: 'M7 4C5 -3 0 1 0 5Q2 10 7 3L5 12',
  '/': 'M0 14L6 -1',
  '-': 'M0 7L5 7',
  '.': 'M1 10.88L1 12L1.28 12',
  ',': 'M2 11L0 14',
  '’': 'M2 0L1 3',
  ':': 'M1 4L1 5M1 11L1 12',
  '(': 'M4 0Q-1 6 4 14',
  ')': 'M0 0Q4 7 0 14',
}
const cache = new Map<string, Path2D>()
export function ballpoint(
  g: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  size: number,
  c: string,
  width: number,
  style: string
) {
  let rand = (s.charCodeAt(0) * 6147 + s.length * 29 + x + 133 * y) | 0
  const r = () => {
    rand = (Math.imul(rand, 1664525) + 1013904223) | 0
    return (rand >>> 0) / 4294967296 - 0.5
  }
  const dan = style === 'pen:dan',
    guard = style === 'pen:gate'
  const letters = Array.from(guard ? s.toUpperCase() : s)
  const advances = letters.map(
    (ch) =>
      (ch === '1'
        ? 7.52
        : ch === '.' || ch === ':'
          ? 5.117
          : 'lij’,()'.includes(ch)
            ? 4.6
            : ch === ' '
              ? 5.8
              : 'frts-/'.includes(ch)
                ? 7
                : 'mMWw'.includes(ch)
                  ? 12
                  : /[A-Z0-9]/.test(ch)
                    ? 10.9
                    : 8.65) +
      r() * 0.93
  )
  const span = advances.reduce((a, b) => a + b, 0)
  const unit = size * (guard ? 0.059 : 0.067)
  g.save()
  g.translate(x, y)
  g.scale(Math.min(unit, width / span), unit)
  g.translate(-span * 0.5, -6.3)
  g.strokeStyle = c
  g.lineJoin = g.lineCap = 'round'
  const alpha = g.globalAlpha
  const phase = r() * 5
  let along = 0
  for (let j = 0; j < letters.length; j++) {
    let ch = letters[j]
    if (marks[ch]) {
      if (!cache.has(ch)) cache.set(ch, new Path2D(marks[ch]))
      g.save()
      g.translate(along, Math.sin(j * 0.68 + phase) * 0.41 + r() * (dan ? 1.12 : 0.74))
      g.transform(
        1 + r() * 0.057,
        r() * 0.096,
        (dan ? -0.24 : guard ? 0.043 : -0.083) + r() * 0.113,
        1 + r() * 0.103,
        0,
        0
      )
      g.lineWidth = (guard ? 1.19 : 1.09) + 0.27 * r()
      g.globalAlpha = alpha * (0.943 + 0.108 * r())
      g.stroke(cache.get(ch)!)
      g.restore()
    }
    along += advances[j]
  }
  g.restore()
}
