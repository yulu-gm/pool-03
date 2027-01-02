import { build,transformSync } from 'esbuild'
import { execFileSync } from 'node:child_process'
import { readFileSync,writeFileSync,mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
import { packText } from '../pack-text.mjs'

process.chdir(fileURLToPath(new URL('../../',import.meta.url)))
for(const args of [[],['--upper']])
  execFileSync(process.execPath,['bake/v7/mall/bake.mjs','--verify',...args],{stdio:'inherit'})
const read=path=>readFileSync(path,'utf8')
const css=transformSync(read('src/v7/style.css'),{loader:'css',minify:true,target:['safari15','chrome100','firefox102']}).code
const result=await build({
  entryPoints:['src/v7/entry.ts'],platform:'browser',target:'es2022',format:'iife',
  bundle:true,minify:true,legalComments:'inline',write:false,metafile:true,
  loader:{'.webp':'dataurl','.mp3':'dataurl'},
})
const inputs=Object.keys(result.metafile.inputs)
assert(!inputs.some(s=>s.includes('whitebox/')||s.includes('src/main.ts')),'Unexpected scene in mall bundle')
assert.equal(result.outputFiles.length,1)
const js=(await packText(result.outputFiles[0].text)).replaceAll(/<\/script/gi,'<\\/script')
const licenses=[
  'POOL-03   /   TideLine Galleria   /   M1 + M2 development build',
  'Original procedural environment, figures, lettering and baked lighting for POOL-03.',
  'Environmental sound and Foley from the POOL-03 sound library, created with Sound.',
  'No camera or microphone input is used. This is a fictional place.',
  'CC0 material maps from Poly Haven',
  'Painted Plaster Wall — Amal Kumar   https://polyhaven.com/a/painted_plaster_wall',
  'Dirty Carpet — Rohit Seervi   https://polyhaven.com/a/dirty_carpet',
  'Worn Tile Floor — Dimitrios Savva   https://polyhaven.com/a/worn_tile_floor',
  'Walnut Veneer 02 — Jenelle van Heerden   https://polyhaven.com/a/walnut_veneer_02',
  'Metal Plate 02 — Rob Tuytel   https://polyhaven.com/a/metal_plate_02',
  'Three.js',read('node_modules/three/LICENSE'),
  'fflate',read('node_modules/fflate/LICENSE'),
].join('\n')
// The gallery and film refer to this file by digest. Windows checkouts
// with core.autocrlf must package the same bytes as the working template.
const html=read('v7.html').replaceAll('\r\n','\n')
  .replace('<link rel="stylesheet" href="./src/v7/style.css">',()=>'<style>'+css+'</style>')
  .replace('<script type="module" src="./src/v7/entry.ts"></script>',()=>
    '<script type="text/plain" id="licenses">'+licenses+'</script>\n<script>'+js+'</script>')
assert(!html.includes('./src/v7/'),'Unresolved entry point')
assert.match(html,/data:image\/webp;base64,/)
assert.match(html,/data:audio\/mpeg;base64,/)
mkdirSync('dist',{recursive:true})
writeFileSync('dist/POOL-03-V7-M2.html',html)
writeFileSync('dist/POOL-03-V7-LICENSES.txt',licenses)
const size=n=>(n/1048576).toFixed(2)+' MiB'
console.log('V7 offline HTML',size(Buffer.byteLength(html)),'gzip',size(gzipSync(html).length))
for(const ext of ['webp','mp3']){
  const files=inputs.filter(p=>p.includes('.'+ext+'?'))
  console.log(ext,files.length,size(files.reduce((n,s)=>n+result.metafile.inputs[s].bytes,0)))
}
