import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
mkdirSync('checks', { recursive: true })
const url = process.env.TARGET || pathToFileURL(resolve('dist/POOL-03.html')).href + '?qa'
const width = Number(process.env.W || 1440),
  height = Number(process.env.H || 900)
const b = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
    '--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling',
  ],
})
try {
  const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
  p.on('console', m => {
    if (m.type() !== 'debug') console.log(m.type(), m.text().slice(0, 2500))
  })
  p.on('pageerror', e => console.log('PAGEERROR', e.message, e.stack?.slice(0, 2600)))
  await p.goto(url, { waitUntil: 'networkidle' })
  console.log(
    await p.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl2')
      return gl
        ? gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
        : 'none'
    })
  )
  await p.waitForFunction(() => typeof window.info === 'function' && window.info().count > 3, null, {
    timeout: 25000,
  })
  const shots = {
    nave: [-3.5, 1.04, -32.74, 0.01, 0.21, 0, 65, 1],
    loft: [-3.47, 4.28, -51.6, 3.07, -0.28, 0, 69, 1],
    side: [0.5, 1.08, -42.21, 1.03, 0.217, 0, 68, 1],
    flood: [16.14, 1.04, -31.15, 0.34, -0.081, 0, 66, 0.7],
    east: [17.05, 1.04, -42.16, 0.91, 0.13, 0, 68, 0.7],
    back: [-3.48, 1.58, -28.08, 0, 0.09, 0, 65, 1],
    h1: [-2.04, 1.58, 9.63, -0.212, -0.127, -0.009, 67],
    h2: [-1.66, 1.59, 9.13, -0.102, -0.125, 0.003, 64],
    h3: [-2.67, 1.59, 9.63, -0.284, -0.161, -0.014, 67],
    h4: [-1.84, 1.59, 9.53, -0.073, -0.174, 0.005, 69],
    h5: [-4.39, 1.59, 8.44, -0.34, -0.11, -0.008, 64],
    p1: [-6.8, 1.59, 16.9, -2.83, -0.075, 0, 65],
    p2: [26.92, 1.59, 11.74, -0.06, -0.06, 0, 65, 0],
    dark: [27.6, 1.59, 18.2, 1.69, -0.04, 0, 65, 0],
    lookback: [-4, 1.59, -13.4, -3.06, -0.06, 0, 65, 1],
    locker: [-0.5, 1.62, 15.19, 0, -0.12, 0.004, 63, 1],
    doorway: [6.9, 1.6, -7.36, 0.086, -0.1, 0, 68],
    shower: [5.84, 1.6, 20.6, 3.07, -0.06, 0, 65],
    pier: [1.6, 1.58, 7.43, -1.365, -0.16, 0, 66],
    rev2: [8.55, 1.59, -6.29, 2.17, -0.056, 0, 68],
    close: [-6.9, 1.62, -5.35, 1.61, -0.18, 0, 65],
    main: [-3.85, 1.58, 8.69, -0.298, -0.123, 0, 68],
    a: [-1, 1.62, 10, -0.054, -0.12, 0, 68],
    b: [-7.6, 1.58, 5.1, -0.754, -0.134, 0, 69],
    c: [2, 1.58, -7.64, 2.6, -0.06, 0, 68],
    arch: [6.3, 1.56, 1.62, 1.2, -0.126, 0, 66],
    pool: [-2, 0.73, 1.76, -0.46, 0.015, 0, 67],
    hall: [-0.65, 1.59, -7.3, 0.43, 0.01, 0, 65],
    office: [6.51, 1.55, -10.6, 0.08, -0.01, 0, 66, 0.35],
    o2: [11.53, 1.56, 8.31, -1.2, -0.066, 0, 66, 0.55],
    o3: [27.25, 1.59, 11.7, 0.038, -0.08, 0, 68, 0],
    o4: [19.2, 1.59, -15.8, 1.15, -0.04, 0, 68, 0],
    second: [-4.8, 1.61, -13.44, -0.104, -0.15, 0, 69],
    south: [-5.18, 1.56, 16.85, -2.99, -0.08, 0, 72],
    rev: [1.56, 1.55, 4.64, 1.73, -0.075, 0, 66],
  }
  let todo = process.argv.slice(2)
  if (!todo.length) todo = ['main']
  for (const name of todo) {
    const target = shots[name] || JSON.parse(process.env.POINT)
    await p.evaluate(pt => {
      window.point(pt)
      window.engine.resize()
    }, target)
    await p.waitForTimeout(220)
    await p.screenshot({ path: 'checks/' + (process.env.PREFIX || '') + name + '.png', timeout: 20000 })
    console.log(name, await p.evaluate(() => window.info()))
  }
  const measure = await p.evaluate(async () => {
    let a = performance.now(),
      i = window.info().count
    await new Promise(resolve => setTimeout(resolve, 1100))
    return {
      fps: Math.round((1000 * (window.info().count - i)) / (performance.now() - a)),
      tris: window.engine.renderer.info.render.triangles,
    }
  })
  console.log(measure)
} finally {
  await b.close()
}
