// Only this offline adapter reaches into the reference floor generator.
// Never bundle the whitebox inspector or its mutable THREE.Scene into the game.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
import { floors, rooms } from '../../whitebox/v7h/model.js'
import { datum, routes } from '../../whitebox/v7h/assembly.js'
import { circuits } from '../../whitebox/v7h/circuits.js'
import { retailHides } from '../../whitebox/v7h/retailHides.js'
import { fronts } from '../../whitebox/v7h/shelters.js'
import { anchors, landings, shopTests, upperTests } from '../../whitebox/v7h/mallRoutes.js'
import { upperHides } from '../../whitebox/v7h/upperHides.js'
import { anomalies } from '../../whitebox/v7h/caseflow.js'
import assert from 'node:assert/strict'

function exportData(path, data) {
  const target = fileURLToPath(new URL('../../src/v7/' + path, import.meta.url))
  const raw = JSON.stringify(data, (_, v) => typeof v === 'number' ? +v.toFixed(8) : v) + '\n'
  if (process.argv.includes('--verify')) {
    assert.equal(readFileSync(target, 'utf8').replaceAll('\r\n','\n') === raw, true, path + ' is stale. Run npm run survey:v7')
  } else {
    mkdirSync(dirname(target), {recursive:true})
    writeFileSync(target, raw)
  }
  console.log(path, Buffer.byteLength(raw), 'bytes')
}
const compact = ({id,title,x,z,w,d,h,l,t,right,b,doors}) =>
  ({id,title,x,z,w,d,h,l,t,right,b,doors:doors.map(({key,o,x,z,width,s,up,internal,tag})=>({key,o,x,z,width,s,up,internal,tag}))})
const fromWorld = p=>p.map((v,j)=>v-datum.M1[j])
const origin = Object.fromEntries(Object.entries(datum).map(([key, coords])=>[key,coords.slice(0,3)]))
const seams = ['J','K','L','M','N']
exportData('shared/survey.json', {
  origin,
  mirrorX:['H+2','P−1'], rotateY:{'00':-Math.PI/2},
  J:routes.J.path, dispatch:anomalies.dispatch, redial:anomalies.redial
})
exportData('mall/m1.json', {
  rooms:floors.M1.list.map(compact),
  paths:Object.fromEntries(seams.map(tag=>[tag,routes[tag].path.map(fromWorld)])),
  hides:retailHides.map(h=>({...h,fronts:fronts(h)})),
  circuits:circuits.M1.map(([name,,ids])=>({name,ids})),
  anchors:Object.fromEntries(Object.entries(anchors).filter(([key])=>key==='call'||rooms[key]?.f==='M1')),
  landings:landings.M1, chases:shopTests
})
for(const [name,code] of [['upper','M2'],['basement','M−1']]){
  exportData('mall/'+name+'.json',{
    code, rooms:floors[code].list.map(compact), landings:landings[code],
    anchors:Object.fromEntries(Object.entries(anchors).filter(([key])=>rooms[key]?.f===code)),
    ...code==='M2'?{
      hides:upperHides.map(h=>({...h,fronts:fronts(h)})),
      circuits:circuits.M2.map(([name,,ids])=>({name,ids})),chases:upperTests,
    }:{}
  })
}
exportData('stubs/rooms.json',['ramp','ghost','desk'].map(k=>({...compact(rooms[k]),floor:rooms[k].f})))
