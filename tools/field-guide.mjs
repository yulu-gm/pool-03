// Builds a separate, optional public screening room. The game never fetches it.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'

const source = process.argv[2]
assert(source, 'Provide the V4.2 one-minute H.264/AAC fragmented MP4 as the first argument')
const ffmpeg = (...args) =>
  execFileSync(process.env.FFMPEG || 'ffmpeg', ['-v', 'error', '-nostdin', '-i', source, ...args, 'pipe:1'], {
    maxBuffer: 8 << 20,
  })

const film = readFileSync(source)
const chapters = [
  [0, '188 中庭入口', 'threshold'],
  [6.5, '办公区通风口', 'vents'],
  [13.5, '501 门旁壁灯', 'sconce'],
  [20, '七层连桥', 'bridge'],
  [27.5, '509 号房', '509'],
  [36, '南楼梯间', 'stairs'],
  [42, '泵房回水管', 'risers'],
  [50.5, '03 号池', ''],
]

// This export has video first, tfdt v1 and offsets relative to each
// moof. Do not cut into mdat or rebase either track's decode clock.
const fragments = []
const mdhd = film.indexOf('mdhd')
assert(mdhd > 0 && film[mdhd + 4] === 0, 'Expected a version 0 video media header')
const timescale = film.readUInt32BE(mdhd + 16)
for (let p = 0; p < film.length;) {
  const size = film.readUInt32BE(p)
  assert(size >= 8 && p + size <= film.length)
  if (film.toString('ascii', p + 4, p + 8) === 'moof') {
    const moof = film.subarray(p, p + size)
    const dt = moof.indexOf('tfdt'),
      hd = moof.indexOf('tfhd')
    assert(dt > 0 && moof[dt + 4] === 1 && hd > 0 && moof.readUInt32BE(hd + 4) & 0x20000)
    const trun = moof.indexOf('trun')
    assert(
      trun > 0 && (moof.readUInt32BE(trun + 4) & 5) === 5 && !(moof.readUInt32BE(trun + 16) & 0x10000),
      'Expected a sync sample at the start of each fragment'
    )
    fragments.push({ offset: p, time: Number(moof.readBigUInt64BE(dt + 8)) / timescale })
  }
  p += size
}
assert.equal(fragments[0]?.time, 0, 'Expected an fMP4 starting at time zero')
const init = film.subarray(0, fragments[0].offset)
const config = init.indexOf('avcC')
assert.equal(init.toString('ascii', 4, 8), 'ftyp')
assert(config > 0 && init.includes('mvex') && init.includes('mp4a'))
const profile = init.toString('hex', config + 5, config + 8)
const poster = ffmpeg(
  '-ss',
  '3.4',
  '-an',
  '-frames:v',
  '1',
  '-c:v',
  'libwebp',
  '-quality',
  '89',
  '-f',
  'image2pipe'
)
assert.equal(poster.toString('ascii', 8, 12), 'WEBP')

// A quarter second per trace. Read the two channels separately to avoid phase cancellation.
const pcm = ffmpeg('-vn', '-ac', '2', '-ar', '8000', '-f', 's16le')
assert(Math.abs(pcm.length / 32000 - 60) < 0.12)
const levels = Array.from({ length: 240 }, (_, i) => {
  let energy = 0
  for (let j = 8000 * i; j < 8000 * (i + 1) && j + 1 < pcm.length; j += 2) energy += pcm.readInt16LE(j) ** 2
  return Math.sqrt(energy / 4000)
})
const max = Math.max(...levels)
assert(max > 0)
const path = levels
  .map((rms, i) => {
    const h = Math.round(1 + 14 * (rms / max) ** 0.62)
    return 'M' + (i * 3 + 1) + ' ' + (16 - h) + 'v' + h * 2
  })
  .join('')

mkdirSync('dist/v42', { recursive: true })
function save(data, suffix) {
  const name = createHash('sha256').update(data).digest('hex').slice(0, 16) + suffix
  writeFileSync('dist/v42/' + name, data)
  return name
}
// A chapter can begin inside a GOP. Start at its preceding sync frame
// and retain the original chapter time for the player's precise seek.
const cuts = chapters.map(([at]) => fragments.findLast((f) => f.time <= at))
const segments = cuts.map(({ time, offset }, i) => {
  const part = film.subarray(offset, cuts[i + 1]?.offset)
  assert(part.length && chapters[i][0] - time < 1.1)
  return { time, url: save(part, '.mp4'), size: part.length }
})
assert.equal(init.length + segments.reduce((n, s) => n + s.size, 0), film.length)
const doc = readFileSync('tools/field-guide.html', 'utf8')
  .replace('__CHAPTERS__', JSON.stringify(chapters))
  .replace('__SEGMENTS__', JSON.stringify(segments))
  .replace('__INIT__', init.toString('base64'))
  .replaceAll('__POSTER__', save(poster, '.webp'))
  .replace('__BYTES__', String(film.length))
  .replace('__AVC__', profile)
  .replace('__WAVE__', path)
assert(!/__[A-Z]+__/.test(doc))
writeFileSync('dist/v42/index.html', doc)
console.log(
  'V4.2 walk (%d parts), poster, index (bytes)',
  segments.length,
  film.length,
  poster.length,
  Buffer.byteLength(doc)
)
