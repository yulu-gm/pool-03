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
const init = film.subarray(0, film.indexOf('mdat'))
const config = init.indexOf('avcC')
assert.equal(init.toString('ascii', 4, 8), 'ftyp')
assert(config > 0 && init.includes('mvex') && init.includes('mp4a') && init.includes('moof'))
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
const doc = readFileSync('tools/field-guide.html', 'utf8')
  .replace('__CLIP__', save(film, '.mp4'))
  .replaceAll('__POSTER__', save(poster, '.webp'))
  .replace('__BYTES__', String(film.length))
  .replace('__AVC__', profile)
  .replace('__WAVE__', path)
assert(!/__[A-Z]+__/.test(doc))
writeFileSync('dist/v42/index.html', doc)
console.log('V4.2 walk, poster, index (bytes)', film.length, poster.length, Buffer.byteLength(doc))
