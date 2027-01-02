import { inflateLocal } from './pack-stream.mjs'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { gzipSync } from 'node:zlib'
import { gunzipSync } from 'fflate'
import assert from 'node:assert/strict'

// Five safe printable characters carry each compressed 32-bit word.
// Exclude quotes, escapes, HTML delimiters and template syntax so the
// standalone HTML and the external script keep the exact same payload.
const alphabet = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.-:+=^!/*?%()[]{}@#_~|,'
function unpack(text, size, chars) {
  const b = new Uint8Array(size)
  const digits = new Uint8Array(128)
  for (let i = 0; i < 85; i++) digits[chars.charCodeAt(i)] = i
  let i = 0
  for (let k = 0; k < size; k += 4) {
    let v = 0
    for (let t = 0; t < 5; t++) v = v * 85 + digits[text.charCodeAt(i++)]
    b[k] = v >>> 24
    if (k + 1 < size) b[k + 1] = v >>> 16
    if (k + 2 < size) b[k + 2] = v >>> 8
    if (k + 3 < size) b[k + 3] = v
  }
  return b
}
function pack(bytes) {
  assert.equal(new Set(alphabet).size, 85)
  const data = Buffer.alloc(Math.ceil(bytes.length / 4) * 4)
  bytes.copy(data)
  const out = Buffer.alloc((data.length / 4) * 5)
  for (let i = 0; i < data.length; i += 4) {
    let value = data.readUInt32BE(i)
    for (let j = 4; j >= 0; j--) {
      out[(i * 5) / 4 + j] = alphabet.charCodeAt(value % 85)
      value = Math.floor(value / 85)
    }
  }
  const encoded = out.toString('ascii')
  assert(bytes.equals(unpack(encoded, bytes.length, alphabet)), 'Packed wasm round trip failed')
  return 'unpackPhysics("' + encoded + '",' + bytes.length + ',"' + alphabet + '")'
}

// The compatibility build ships the wasm as a long base64 string. Rapier
// awaits module_or_path, so V7 can inflate those same bytes during texture
// decode. Both modes stay self-contained and preserve the checked payload.
export function compactPhysics({ cooperative = false } = {}) {
  let packed = false
  return {
    name: 'compress-inline-rapier',
    setup(build) {
      build.onLoad({ filter: /[/\\]rapier3d-compat[/\\]dist[/\\]rapier\.mjs$/ }, ({ path }) => {
        const source = readFileSync(path, 'utf8')
        const original = readFileSync(join(dirname(path), 'rapier_wasm3d_bg.wasm'))
        const code = source.replace(
          /([\w$]+\.toByteArray)\("([A-Za-z0-9+/=]{100000,})"\)\.buffer/g,
          (_, decode, b64) => {
            assert(!packed && Buffer.from(b64, 'base64').equals(original), 'Unexpected Rapier payload')
            const zipped = gzipSync(original, { level: 9 })
            assert(original.equals(gunzipSync(zipped)), 'Physics data did not round trip')
            packed = true
            if (cooperative) return 'inflateLocal(' + pack(zipped) + ',expandPhysics)'
            return 'expandPhysics(' + pack(zipped) + ').buffer'
          }
        )
        assert(packed, 'Rapier packaging changed. Inspect the inline module before shipping.')
        return {
          contents:
            "import { gunzipSync as expandPhysics } from 'fflate'\nconst unpackPhysics=" +
            unpack.toString() +
            ';\n' +
            (cooperative ? inflateLocal.toString() + '\n' : '') +
            code,
          loader: 'js',
        }
      })
      build.onEnd((result) => {
        if (!result.errors.length) assert(packed, 'Missing compressed Rapier payload')
      })
    },
  }
}
