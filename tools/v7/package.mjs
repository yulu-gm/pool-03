import {build,transformSync} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {compactPhysics} from '../pack-physics.mjs'
import {packText} from '../pack-text.mjs'
import {embed} from './embed.mjs'
import {atlasKey,zoneAudio} from './ownership.mjs'
import {modules} from './import.mjs'
import {lightManifest,verifyLight} from './atlases.mjs'
const read=file=>readFileSync(file,'utf8')
// For the main-building developer, the fallback does not resolve a single
// retail file. The collector and the browser bundle must see the same graph.
const isolated=process.argv.includes('--main-only')
const plugins=isolated?[{
  name:'main-building-with-interface-fixtures',
  setup(b){
    b.onLoad({filter:/[\\/]v7[\\/]app[\\/]retail\.ts$/},()=>({
      loader:'ts',contents:"export {fixtures as retail} from '../stubs/mall'"
    }))
  }
}]:[]
const {providers,measure,charts,probeLayout,incidence}=await modules(`
  export {providers} from './src/v7/app/providers'
  export {measure} from './src/v7/shared/survey'
  export {probeLayout} from './src/v7/shared/probes'
  export {incidence} from './src/v7/shared/incidence'
  export {charts} from './src/v7/shared/charts'`,plugins)
const tasks=[],zones=[],extra=new Set(),paths=new Set()
const fast=process.argv.includes('--dev')
providers((id,p)=>tasks.push(p().then(def=>{
  if(id!==def.id)throw Error('Provider key mismatch '+id)
  for(const name of zoneAudio(id,def))extra.add(name)
  if(def.air&&(!def.directional||!def.probes?.length))throw Error('Scattering requires a directional field')
  if(!def.bake&&def.probes?.length)throw Error('Probes need a bake provider')
  if(!def.bake)return
  const name=def.bake
  const path=atlasKey(id,name)
  if(paths.has(path))throw Error('Repeated bake key '+path)
  paths.add(path)
  const scene=measure(def.build)
  verifyLight(lightManifest(name.split('/').pop(),scene,charts(scene),probeLayout(def.probes,def.directional?incidence(scene):undefined,def.practical,def.air)),'assets/v7/'+path,fast?0:22)
  zones.push(name)
})),()=>{})
await Promise.all(tasks)
const credits=[
  'POOL–03 V7  /  Main building  /  Independent local edition',
  'Environment, models, lighting, shaders and fictional case created for this project.',
  'Location ambience, steps, trolley, water drops and servo effects from POOL–03, created with Sound.',
  'CC0 surface samples from Poly Haven',
  'Painted Plaster Wall — Amal Kumar   https://polyhaven.com/a/painted_plaster_wall',
  'Dirty Carpet — Rohit Seervi   https://polyhaven.com/a/dirty_carpet',
  'Worn Tile Floor — Dimitrios Savva   https://polyhaven.com/a/worn_tile_floor',
  'Walnut Veneer 02 — Jenelle van Heerden   https://polyhaven.com/a/walnut_veneer_02',
  'Metal Plate 02 — Rob Tuytel   https://polyhaven.com/a/metal_plate_02',
  'Three.js and examples',read('node_modules/three/LICENSE'),
  'fflate',read('node_modules/fflate/LICENSE'),
  'Rapier 3D compatibility build, Dimforge',read('node_modules/@dimforge/rapier3d-compat/LICENSE')
].join('\n')
const sound=['pool','office','plant','sea','clock','servo','steps','casters','droplets'].map(k=>k+'.mp3')
const style=transformSync(read('src/v7/app/film.css'),{loader:'css',minify:true,target:['safari15','chrome100','firefox102']}).code
const decoder={cooperative:true}
const result=await build({
  entryPoints:['src/v7/app/main.ts'],platform:'browser',target:'es2022',format:'iife',write:false,bundle:true,
  legalComments:'inline',minify:!fast,plugins:fast?plugins:[...plugins,compactPhysics(decoder)],loader:{'.webp':'dataurl','.mp3':'dataurl'},
})
const raw=result.outputFiles[0].text
const js=(fast?raw:await packText(raw,decoder)).replaceAll(/<\/script/gi,'<\\/script')
const media=embed(zones.sort(),[...sound,...[...extra].sort()])
const html=read('v7.html').replace('<link rel="stylesheet" href="./src/v7/app/film.css">',()=>'<style>'+style+'</style>')
  .replace('<script type="module" src="./src/v7/app/main.ts"></script>',()=>media+'\n<script type="text/plain" id="licenses">'+credits+'</script>\n<script>'+js+'</script>')
const dir=isolated?'dist/main':'dist'
mkdirSync(dir,{recursive:true})
writeFileSync(dir+'/POOL-03-V7.html',html)
writeFileSync(dir+'/THIRD-PARTY-V7.txt',credits)
console.log('V7 local',zones.join(', '),(Buffer.byteLength(html)/1048576).toFixed(2)+' MiB',Buffer.byteLength(js),'script bytes')
