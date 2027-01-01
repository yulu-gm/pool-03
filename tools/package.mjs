import { build, transformSync } from 'esbuild'
import { gzipSync } from 'node:zlib'
import { gunzipSync } from 'fflate'
import assert from 'node:assert/strict'
import { packText } from './pack-text.mjs'
import { compactPhysics } from './pack-physics.mjs'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

const read = (name) => readFileSync(name, 'utf8')
// The per-face coordinates repeat thousands of chart sizes. Reuse the
// physics inflater and restore the exact JSON before building the meshes.
const lightCharts = {
  name: 'inline-light-charts',
  setup(b) {
    b.onLoad({ filter: /[/\\]assets[/\\]atlas\.json$/ }, ({ path }) => {
      const raw = readFileSync(path)
      const bytes = gzipSync(raw, { level: 9 })
      assert(raw.equals(gunzipSync(bytes)), 'Light chart round trip failed')
      const data = JSON.stringify(bytes.toString('base64'))
      return {
        loader: 'js',
        contents:
          "import {gunzipSync} from 'fflate'; export default JSON.parse(new TextDecoder().decode(gunzipSync(Uint8Array.from(atob(" +
          data +
          '),c=>c.charCodeAt(0)))))',
      }
    })
  },
}
const style = transformSync(read('src/style.css'), {
  loader: 'css',
  minify: true,
  target: ['safari15', 'chrome100', 'firefox102'],
}).code
const result = await build({
  entryPoints: ['src/main.ts'],
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: ['es2022'],
  minify: true,
  splitting: false,
  legalComments: 'inline',
  write: false,
  plugins: [compactPhysics(), lightCharts],
  loader: { '.webp': 'dataurl', '.mp3': 'dataurl' },
})
const js = (await packText(result.outputFiles[0].text)).replaceAll(/<\/script/gi, '<\\/script')
const credits = [
  '03 号池   /   POOL 03',
  'Environment, light transport solver and shaders created for this project.',
  'The Rolling Giant is a procedural adaptation of the puppet seen in Kane Pixels’ The Oldest View.',
  'No frames, models or audio from the films are included.',
  'Location sound effects, ambience and the fictional investigator’s synthetic voice created with Sound.',
  'The inspector, city, facility and incident are fictional. No camera or microphone input is used.',
  'CC0 material maps supplied by Poly Haven',
  'Painted Plaster Wall — Amal Kumar   https://polyhaven.com/a/painted_plaster_wall',
  'Dirty Carpet — Rohit Seervi   https://polyhaven.com/a/dirty_carpet',
  'Worn Tile Floor — Dimitrios Savva   https://polyhaven.com/a/worn_tile_floor',
  'Interior Tiles — Charlotte Baglioni   https://polyhaven.com/a/interior_tiles',
  'Walnut Veneer 02 — Jenelle van Heerden   https://polyhaven.com/a/walnut_veneer_02',
  'Metal Plate 02 — Rob Tuytel   https://polyhaven.com/a/metal_plate_02',
  'Three.js and examples',
  read('node_modules/three/LICENSE'),
  'fflate (compressed physics loader)',
  read('node_modules/fflate/LICENSE'),
  'Rapier 3D compatibility build, Dimforge',
  read('node_modules/@dimforge/rapier3d-compat/LICENSE'),
].join('\n')
const html = read('index.html')
  .replace(
    './assets/leader.webp',
    () => 'data:image/webp;base64,' + readFileSync('assets/leader.webp').toString('base64')
  )
  .replace('<link rel="stylesheet" href="./src/style.css">', () => '<style>' + style + '</style>')
  .replace(
    '<script type="module" src="./src/main.ts"></script>',
    () => '<script type="text/plain" id="licenses">' + credits + '</script>\n<script>' + js + '</script>'
  )
mkdirSync('dist', { recursive: true })
writeFileSync('dist/POOL-03.html', html)
writeFileSync('dist/THIRD-PARTY.txt', credits)
console.log('Offline build • ' + (Buffer.byteLength(html) / 1024 / 1024).toFixed(2) + ' MiB')
