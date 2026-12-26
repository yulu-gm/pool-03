import * as T from 'three'

// Tileable height fields. Only the resulting normal vectors and focal density are uploaded.
function stream(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
const byte = (x: number) => Math.min(255, Math.max(0, Math.round(x)))
function tex(data: Uint8Array, n: number) {
  const t = new T.DataTexture(data, n, n)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.magFilter = T.LinearFilter
  t.generateMipmaps = true
  t.minFilter = T.LinearMipmapLinearFilter
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}
export function gypsum() {
  const rand = stream(43309),
    n = 512,
    dim = n * n
  const result = new Uint8Array(4 * dim)
  const cloudy = new Float32Array(dim),
    granules = cloudy.slice(),
    pore = cloudy.slice()
  const fade = (x: number) => x * x * (3 - 2 * x)
  for (let k = 1; k <= 9; k++) {
    const w = 1 << k,
      mask = w - 1
    const r = Float32Array.from({ length: w * w }, () => rand() - 0.5)
    for (let j = 0; j < n; j++) {
      const y = (j * w) / n,
        y0 = y | 0,
        y1 = (y0 + 1) & mask,
        t = fade(y - y0)
      for (let i = 0; i < n; i++) {
        const x = (i * w) / n,
          x0 = x | 0,
          x1 = (x0 + 1) & mask,
          s = fade(x - x0)
        const a = (1 - s) * r[y0 * w + x0] + s * r[y0 * w + x1]
        const b = (1 - s) * r[y1 * w + x0] + s * r[y1 * w + x1]
        const v = a * (1 - t) + b * t,
          idx = i + j * n
        cloudy[idx] += v * [0, 0.3, 0.68, 0.59, 0.32, 0.29, 0.22, 0.15, 0.084, 0.06][k]
        granules[idx] += v * [0, 0, 0, 0, 0.12, 0.16, 0.37, 0.52, 0.58, 0.83][k]
        pore[idx] += Math.abs(v) * [0, 0, 0.06, 0.17, 0.18, 0.19, 0.22, 0.23, 0.3, 0.41][k]
      }
    }
  }
  for (let i = 0; i < dim; i++) {
    result[4 * i] = byte(128 + cloudy[i] * 181)
    result[4 * i + 1] = byte(128 + granules[i] * 148)
    result[4 * i + 2] = byte(49 + pore[i] * 285)
    result[4 * i + 3] = byte(255 * rand())
  }
  return tex(result, n)
}
// Periodic wave spectrum, with a forward splat to estimate the area of a refracted ray bundle.
export function waveField() {
  const rand = stream(77201),
    n = 512,
    mask = n - 1,
    count = n * n
  const sx = new Float32Array(count),
    sy = sx.slice(),
    focus = sx.slice(),
    height = sx.slice()
  const row = new Float32Array(n),
    cos = row.slice()
  let power = 0
  for (let i = 0; i < 135; i++) {
    let angle = 6.283185 * rand(),
      freq = 2 + Math.pow(i / 135, 1.27) * 26
    let a = Math.round(freq * Math.cos(angle)),
      b = Math.round(freq * Math.sin(angle))
    let A = (0.36 + rand() * 0.69) * Math.pow(6 / freq, 0.47),
      phase = rand() * 6.283185
    const xAmp = (A * a) / freq,
      yAmp = (A * b) / freq
    power += A * A * 0.25
    for (let u = 0; u < n; u++) {
      row[u] = Math.sin((a * u * 6.2831853) / n + phase)
      cos[u] = Math.cos((a * u * 6.2831853) / n + phase)
    }
    for (let v = 0; v < n; v++) {
      const st = Math.sin((b * v * 6.2831853) / n),
        ct = Math.cos((b * v * 6.2831853) / n)
      for (let u = 0; u < n; u++) {
        const idx = v * n + u,
          d = ct * cos[u] - st * row[u]
        sx[idx] += d * xAmp
        sy[idx] += d * yAmp
        height[idx] += ((ct * row[u] + st * cos[u]) * A) / freq
      }
    }
  }
  const norm = 1 / Math.sqrt(power)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = i + n * j,
        u = i - sx[k] * norm * 8.8,
        v = j - sy[k] * norm * 8.8
      const x = Math.floor(u),
        y = Math.floor(v),
        a = u - x,
        b = v - y
      focus[(x & mask) + n * (y & mask)] += (1 - a) * (1 - b)
      focus[((x + 1) & mask) + n * (y & mask)] += a * (1 - b)
      focus[(x & mask) + n * ((y + 1) & mask)] += (1 - a) * b
      focus[((x + 1) & mask) + n * ((y + 1) & mask)] += a * b
    }
  const w = new Uint8Array(count * 4)
  const weights = [0.08, 0.24, 0.36, 0.24, 0.08]
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = i + n * j
      let d = 0
      for (let y = -2; y <= 2; y++)
        for (let x = -2; x <= 2; x++)
          d += weights[x + 2] * weights[y + 2] * focus[((i + x) & mask) + n * ((j + y) & mask)]
      w[k * 4] = byte(128 + sx[k] * norm * 37)
      w[k * 4 + 1] = byte(128 + sy[k] * norm * 37)
      w[k * 4 + 2] = byte(64 * Math.sqrt(d))
      w[k * 4 + 3] = byte(128 + height[k] * norm * 147)
    }
  return tex(w, n)
}
