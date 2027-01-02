import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

// Never compete for a GPU context or for the keyboard with another run.
// This suite exercises the packed file, including the non-QA start screen.
process.chdir(fileURLToPath(new URL('../../',import.meta.url)))
const images=process.argv.includes('--images')
const env={...process.env,POOL03_V7_URL:'dist/POOL-03-V7-M2.html', FINAL:'1'}
for(const script of ['session','mall/stream-ui','mall/gameplay-ui','mall/night-ui',
  'mall/upper-ui','mall/proof-ui','mall/upper-sound','mall/upper-sightlines','mall/shop-motion-ui','mall/takes','mall/water-ui','mall/glazing-ui']){
  const extra=script==='session'?['--autosave']:images?['--images']:[]
  console.log('\n--- '+script+' ---')
  const options=script==='mall/stream-ui'?{...env,OUT:process.env.STREAM_OUT}:env
  execFileSync(process.execPath,['tools/v7/'+script+'.mjs',...extra],{env:options,stdio:'inherit'})
}
