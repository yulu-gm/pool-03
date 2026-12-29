// Re-shoot both releases from the exact same transforms. Only canvases
// returned by the game are encoded, with no external colour processing.
// npm run gallery -- path/to/3.4.1/POOL-03.html
import { chromium } from 'playwright-core'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const old = process.argv[2]
if (!old) throw Error('Supply a local POOL-03.html from release v3.4.1')
const current = 'dist/POOL-03.html'
const hash = (b) => createHash('sha256').update(b).digest('hex')
assert.notEqual(hash(readFileSync(old)), hash(readFileSync(current)))
const work = 'checks/v4'
mkdirSync(work, { recursive: true })
mkdirSync('dist/v4', { recursive: true })
const poses = [
  [
    'entry',
    'hotel',
    '客房连廊',
    '在 501 号房前顺着地毯望去。灯罩下沿的光落在木线脚上，右手边的门通往中庭。',
    [11.21, 1.586, 28.327, -1.503, -0.029, 59],
  ],
  [
    'wall',
    'sconce',
    '501 门边的壁灯',
    '布褶在黄铜圈上收拢。灯光从上下开口透出，弯曲的支臂在壁纸上投下淡淡的影子。',
    [13.351, 1.586, 27.048, 0.78, 0.451, 57],
  ],
  [
    'lock',
    'hotel',
    '黄铜门锁',
    '锁孔边缘被钥匙刮出细弧。转动视角时，窗光会沿着磨亮的球形把手滑过去。',
    [15.716, 1.121, 27.022, -0.232, -0.15, 38],
  ],
  [
    'tea',
    'hotel',
    '505 的托盘',
    '瓷壶、冷茶、折过的糖包和一张送餐单。壶把和杯沿在托盘上各自投下阴影。',
    [14.118, 0.658, 27.514, -0.148, -0.587, 38],
  ],
  [
    'linen',
    'hotel',
    '布草车',
    '毛巾从扶手上垂下来，车边的帆布袋已经坠出了褶。上层夹板里还压着清扫表。',
    [21.26, 1.586, 28.74, 0.22, -0.46, 53],
  ],
  [
    'court',
    '188',
    '188 中庭',
    '天光穿过玻璃顶，越过连桥，照到对面的墙脚。水磨石里映着第二层窗。',
    [15.31, 1.586, 29.014, -3.031, 0.037, 66],
  ],
  [
    'bench',
    '188',
    '东侧长椅',
    '每块木条各有一段纹理。螺钉周围积着深色水痕，常坐的位置漆面更薄。',
    [17.21, 1.106, 34.063, -2.301, -0.212, 58],
  ],
  [
    'room',
    '188',
    '帘后的灯',
    '看向百叶窗下的缝隙。玻璃、窗帘和客房内部有各自的深度，横移时能看见它们错开。',
    [18.832, 1.586, 39.244, -1.512, -0.05, 56],
  ],
  [
    'palm',
    '188',
    '天光下的棕榈',
    '叶柄和叶片沿不同的弧线下垂。日光从叶片的薄边透过，细碎的影子投到花台下。',
    [14.273, 1.586, 36.293, 2.44, 0.21, 63],
  ],
  [
    'well',
    '188',
    '仰望天井',
    '抬头看连桥下方的斜撑，再沿窗台看上去。层层退进的窗洞把阳光截成明暗两半。',
    [16.36, 1.586, 32.34, -3.34, 0.456, 66],
  ],
  [
    'bridge',
    'bridge',
    '七层连桥',
    '天窗的钢肋、栏杆和吊索在防滑钢板上留下深浅不同的影子。接缝处的锈先从边缘洇开。',
    [12.047, 9.746, 35.396, -1.523, -0.074, 64, 2],
  ],
  [
    'sill',
    'bridge',
    '窗台之间',
    '从桥上看对面的窗框、壁管和管箍。每层窗沿都有积灰，水迹顺着砖缝往下走。',
    [19.22, 9.746, 35.44, 2.406, 0.216, 61, 2],
  ],
]
// Carry the label and link destination together in both exports. A
// missing location should fail the build before it can ship an empty label.
const places = {
  hotel: ['05 / GUEST ROOMS', '酒店连廊'],
  sconce: ['05 / ROOM 501', '501 门旁壁灯'],
  188: ['05 / COURT 188', '188 中庭'],
  bridge: ['07 / FOOTBRIDGE', '七层连桥'],
}
const frames = poses.map(([key, scene, title, text, pose]) => {
  const [area, destination] = places[scene] ?? []
  assert.ok(area && destination, 'Missing gallery destination ' + scene)
  return { key, scene, title, text, pose, area, destination }
})
const width = 1440,
  height = 1080
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || 'chrome',
  args: [
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--mute-audio',
    ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
  ],
})
try {
  for (const previous of [true, false]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 370)))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 460))
    })
    await page.goto(pathToFileURL(resolve(previous ? old : current)).href + '?qa', {
      waitUntil: 'domcontentloaded',
    })
    await page.waitForFunction(() => window.info?.().count > 2, null, { timeout: 75000 })
    for (const channel of previous ? ['past'] : ['now', 'model']) {
      for (const row of frames) {
        const layers = await page.evaluate(
          ({ pose, channel, width, height }) => {
            const [x, y, z, a, b, fov, deck = 0] = pose
            walker.moveTo(x, z, a, b, deck)
            engine.setVideoMode(channel === 'model' ? 'clay' : 'clean')
            engine.setQuality(2, 1)
            for (let i = 0; i < 16; i++)
              shotFrame(
                [x, y, z, a, b, 0, fov, walker.position().wet, 0],
                12.221 - (15 - i) / 24,
                i ? 1 / 24 : 6
              )
            const frame = engine.renderer.domElement
            const gl = engine.renderer.getContext()
            if (gl.getError() !== gl.NO_ERROR || frame.width !== width || frame.height !== height)
              throw Error('Invalid frame')
            const out = { [channel]: frame.toDataURL('image/webp', channel === 'now' ? 0.94 : 0.903) }
            if (channel === 'now') {
              const tiny = document.createElement('canvas')
              tiny.width = 224
              tiny.height = 168
              const ctx = tiny.getContext('2d')
              ctx.imageSmoothingQuality = 'high'
              ctx.drawImage(frame, 0, 0, tiny.width, tiny.height)
              out.thumb = tiny.toDataURL('image/webp', 0.853)
            }
            return out
          },
          { pose: row.pose, channel, width, height }
        )
        for (const [kind, url] of Object.entries(layers)) {
          assert(url.startsWith('data:image/webp;base64,'))
          const bytes = Buffer.from(url.split(',')[1], 'base64')
          const file = hash(bytes).slice(0, 16) + '.webp'
          writeFileSync('dist/v4/' + file, bytes)
          row[kind] = file
        }
      }
      console.log(channel, frames.length, 'frames')
    }
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
}
assert.equal(new Set(frames.flatMap((r) => [r.model, r.past, r.now, r.thumb])).size, frames.length * 4)
writeFileSync(work + '/plates.json', JSON.stringify(frames, null, 2) + '\n')
const source = readFileSync('tools/guest-gallery.html', 'utf8')
const render = (entries) => source.replace('/*PLATES*/ []', () => JSON.stringify(entries))
const film = process.argv[3]
let site = render(frames)
if (film) {
  const bytes = readFileSync(film)
  assert.equal(bytes.toString('ascii', 4, 8), 'ftyp')
  const filename = hash(bytes).slice(0, 16) + '.mp4'
  writeFileSync('dist/v4/' + filename, bytes)
  // Prefer a fragmented H.264/AAC master. Regular MP4s still use the Blob path.
  const init = bytes.subarray(0, bytes.indexOf('mdat'))
  const config = init.indexOf('avcC')
  const profile =
    config > 0 && init.includes('mvex') && init.includes('mp4a')
      ? init.toString('hex', config + 5, config + 8)
      : ''
  site = site
    .replace('__WALKTHROUGH__', filename)
    .replace('__FILMSIZE__', String(bytes.length))
    .replace('__AVC__', profile)
}
assert(site.includes(frames[0].now))
writeFileSync('dist/v4/index.html', site)
const inline = structuredClone(frames)
for (const row of inline)
  for (const key of ['past', 'model', 'now', 'thumb']) {
    row[key] = 'data:image/webp;base64,' + readFileSync('dist/v4/' + row[key]).toString('base64')
  }
const offline = render(inline)
writeFileSync('dist/POOL-03-V4-Compare.html', offline)
console.log('Offline comparison', Buffer.byteLength(offline), 'bytes')
