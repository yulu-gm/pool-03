// Reproduce the eight real-engine takes and the optional streaming page.
// All working frames are private to this invocation and removed on exit.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { pipeline } from 'node:stream/promises'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir, devNull } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { shots } from './reel/route.mjs'
import { camera } from './reel/camera.mjs'
import { prepare, bounce, readPCM } from './reel/room-tone.mjs'

const full = !process.argv.includes('--preview')
const fps = full ? 30 : 12
const width = full ? 1920 : 960
const height = (width * 3) / 4
const ffmpeg = process.env.FFMPEG || 'ffmpeg'
const source = resolve('dist/POOL-03.html')
assert(existsSync(source), 'Build the offline game first with npm run build.')
execFileSync(ffmpeg, ['-version'])
let count = 0
for (const shot of shots) {
  shot.frame = count
  count += shot.duration * fps
  assert.ok(Number.isInteger(count) && Number.isFinite(shot.drive))
}
const duration = count / fps
assert.equal(duration, 60)
const samples = duration * 48000
const temp = mkdtempSync(join(tmpdir(), 'pool03-reel-'))
const discard = () => rmSync(temp, { recursive: true, force: true })
for (const sig of ['SIGTERM', 'SIGINT'])
  process.once(sig, () => {
    discard()
    process.exit(sig === 'SIGINT' ? 130 : 143)
  })
const picture = join(temp, 'raw.mov')
const sound = join(temp, 'stereo.f32')
const mp4 = join(temp, 'walk.mp4')
const fragments = join(temp, 'stream.mp4')
const filename = full ? 'dist/POOL-03-V5.mp4' : 'checks/film/preview.mp4'
const errors = []
const flags = ['-hide_banner', '-nostats', '-loglevel', 'error', '-y']
async function open(browser, audio) {
  const page = await browser.newPage({
    viewport: audio ? { width: 640, height: 480 } : { width, height },
    offline: true,
    deviceScaleFactor: 1,
  })
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 230)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(-204))
    if (m.type() === 'log') console.log(m.text().slice(0, 161))
  })
  if (audio) await page.addInitScript(prepare, samples)
  await page.goto(pathToFileURL(source).href + '?qa', { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.info?.().count > 2, null, { timeout: 90000 })
  return page
}
async function expose(browser) {
  const page = await open(browser, false)
  await page.evaluate(camera, { width, height, shots, duration, fps, full })
  const mux = spawn(
    ffmpeg,
    [
      ...flags,
      '-framerate',
      String(fps),
      '-f',
      'image2pipe',
      '-vcodec',
      'mjpeg',
      '-i',
      'pipe:0',
      '-an',
      '-c:v',
      'copy',
      '-f',
      'mov',
      picture,
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] }
  )
  const finished = once(mux, 'close')
  async function* frames() {
    for (let i = 0; i < count; i++) {
      const jpeg = Buffer.from(await page.evaluate((n) => window.renderMovieFrame(n), i), 'base64')
      assert.deepEqual(errors, [])
      yield jpeg
    }
  }
  // Backpressure bounds the number of JPEGs in memory. A failed render
  // closes stdin too, so the encoder can release the temporary file.
  try {
    await pipeline(frames(), mux.stdin)
  } finally {
    const [code] = await finished
    if (code !== 0) throw Error('FFmpeg could not store the working frames')
  }
  const data = await page.evaluate(() => window.movieData())
  assert.equal(data.trace.length, count)
  assert.ok(data.events.length > 40 && data.clip.recorded, 'Camera route missed the cabinet')
  assert.equal(data.cues.filter((e) => e.args[0] === 'switch').length, 2)
  await page.close()
  return data
}
async function record(browser, trace) {
  const page = await open(browser, true)
  const report = await page.evaluate(bounce, trace)
  console.log('Room sound', report)
  assert.equal(report.length, samples)
  assert.equal(report.unavailable, 0)
  assert.ok(report.peak > 0 && report.peak < 0.997 && report.stereo > 0.002)
  const blocks = []
  for (let n = 0; n < samples * 8; n += 1024 * 1024)
    blocks.push(Buffer.from(await page.evaluate(readPCM, n), 'base64'))
  const track = Buffer.concat(blocks)
  assert.equal(track.length, samples * 8)
  writeFileSync(sound, track)
  await page.close()
}
function encode() {
  const run = (...args) => execFileSync(ffmpeg, [...flags, ...args], { stdio: 'inherit' })
  const base = ['-i', picture]
  const pcm = [
    '-f',
    'f32le',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-i',
    sound,
    '-map',
    '0:v:0',
    '-map',
    '1:a:0',
    '-af',
    'volume=4.4dB,alimiter=limit=0.874:attack=4:release=145:level=0:latency=1',
    '-c:a',
    'aac',
    '-b:a',
    '180k',
  ]
  const video = [
    '-pix_fmt',
    'yuv420p',
    '-color_range',
    'tv',
    '-colorspace',
    'bt709',
    '-color_primaries',
    'bt709',
    '-color_trc',
    'bt709',
    '-metadata',
    'title=03 号池 · 停泵之后',
    '-c:v',
    'libx264',
    '-threads',
    '6',
    '-profile:v',
    'high',
  ]
  const filter =
    'in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=lanczos,setsar=1'
  run(
    ...base,
    ...pcm,
    ...video,
    '-vf',
    'scale=' + filter,
    '-preset',
    full ? 'medium' : 'veryfast',
    '-crf',
    full ? '16.2' : '20',
    '-maxrate',
    '14M',
    '-bufsize',
    '16M',
    '-g',
    String(fps * 2),
    '-keyint_min',
    String(fps / 2),
    '-movflags',
    '+faststart',
    mp4
  )
  run('-xerror', '-i', mp4, '-f', 'null', devNull)
  if (full) {
    const small = [
      ...video,
      '-vf',
      'scale=960:720:' + filter,
      '-preset',
      'slow',
      '-b:v',
      '2470k',
      '-maxrate',
      '4350k',
      '-bufsize',
      '5800k',
      '-g',
      '30',
      '-keyint_min',
      '15',
      '-passlogfile',
      join(temp, 'first-pass'),
    ]
    run(...base, '-an', ...small, '-pass', '1', '-f', 'null', devNull)
    run(
      ...base,
      ...pcm,
      ...small,
      '-pass',
      '2',
      '-movflags',
      '+frag_keyframe+empty_moov+default_base_moof+negative_cts_offsets',
      fragments
    )
    run('-xerror', '-i', fragments, '-f', 'null', devNull)
    execFileSync(process.execPath, ['tools/field-guide.mjs', fragments, '--v5'], { stdio: 'inherit' })
  } else mkdirSync('checks/film', { recursive: true })
  copyFileSync(mp4, filename)
  console.log('Saved', filename)
}
try {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: [
      '--mute-audio',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--disable-background-timer-throttling',
      ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
    ],
  })
  try {
    await record(browser, await expose(browser))
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
  encode()
} finally {
  discard()
}
