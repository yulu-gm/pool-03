import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

// Atlas values are shader inputs. Chroma subsampling or simply exporting
// JPEG data would leak the colour of adjacent rooms across the chart edges.
export function dataMap(source, channels, width, height, name) {
  const input = Buffer.from(source.buffer, source.byteOffset, source.byteLength)
  if (input.length !== width * height * channels) throw Error('Incorrect light buffer size')
  const format = channels === 1 ? 'gray' : 'rgb24'
  const ffmpeg = process.env.FFMPEG || 'ffmpeg'
  const target = 'assets/' + name + '.webp'
  const run = (args, input, maxBuffer) => execFileSync(ffmpeg, ['-v', 'error', ...args], { input, maxBuffer })
  const compressed = run(
    [
      '-f',
      'rawvideo',
      '-pixel_format',
      format,
      '-video_size',
      width + 'x' + height,
      '-i',
      'pipe:0',
      '-pix_fmt',
      'bgra',
      '-c:v',
      'libwebp',
      '-lossless',
      '1',
      '-compression_level',
      '6',
      '-quality',
      '100',
      '-frames:v',
      '1',
      '-f',
      'webp',
      'pipe:1',
    ],
    input,
    2 * input.length
  )
  const decoded = run(
    ['-i', 'pipe:0', '-f', 'rawvideo', '-pix_fmt', format, 'pipe:1'],
    compressed,
    input.length + 8192
  )
  if (!input.equals(decoded)) throw Error(name + ' failed lossless light transport check')
  writeFileSync(target, compressed)
  console.log(name, width + ' x ' + height, compressed.length + ' bytes, lossless')
}
