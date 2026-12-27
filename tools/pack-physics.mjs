import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { gzipSync } from 'node:zlib'
import { gunzipSync } from 'fflate'
import assert from 'node:assert/strict'

// The compatibility build ships its own wasm as a long base64 string.
// Keep the wasm bytes unchanged and the single-file version network-free.
export function compactPhysics() {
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
            return 'expandPhysics(' + decode + '("' + zipped.toString('base64') + '")).buffer'
          }
        )
        assert(packed, 'Rapier packaging changed. Inspect the inline module before shipping.')
        return { contents: "import { gunzipSync as expandPhysics } from 'fflate'\n" + code, loader: 'js' }
      })
      build.onEnd((result) => {
        if (!result.errors.length) assert(packed, 'Missing compressed Rapier payload')
      })
    },
  }
}
