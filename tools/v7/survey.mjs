import { build } from 'esbuild'
import { writeFileSync,readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const {outputFiles}=await build({stdin:{contents:`
  export { rooms,floors } from './model.js'
  export { datum,place,threshold,routes } from './assembly.js'
  export { hides,fronts } from './shelters.js'
  export { circuits } from './circuits.js'
  export { anomalies } from './caseflow.js'
  export { Vector3 } from 'three'
`,resolveDir:resolve('whitebox/v7h')},platform:'node',format:'esm',bundle:true,write:false})
const m=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const tidy=x=>JSON.stringify(x,(_k,v)=>typeof v==='number'?+v.toFixed(5):v)
const floors={},rooms={},links={}
for(const f of Object.values(m.floors)){
  m.place(f,0)
  const matrix=f.group.matrix
  const world=(x,y,z)=>new m.Vector3(x,y,z).applyMatrix4(matrix).toArray()
  floors[f.id]={name:f.name,origin:world(0,0,0),axisX:world(1,0,0).map((v,i)=>v-world(0,0,0)[i]),
    axisZ:world(0,0,1).map((v,i)=>v-world(0,0,0)[i]),h:f.h,rooms:f.list.map(r=>r.id)}
  if(f.id.startsWith('M'))continue // the mall owns its own interior
  for(const {id,title,x,z,w,d,h,l,t,right,b,doors} of f.list)rooms[id]={id,title,f:f.id,x,z,w,d,h,l,t,right,b,
    doors:doors.map(({o,s,x,z,width,tag,key,up})=>({o,s,x,z,width,tag:tag||'',key,up:up||0}))}
}
for(const [tag,{a,b,path}] of Object.entries(m.routes)){
  const point=d=>({room:d.id,f:d.f,local:[d.x,d.up||0,d.z],world:m.threshold(d).toArray(),side:d.s})
  if(!['K','L','M','N'].includes(tag))links[tag]={a:point(a),b:point(b),path}
}
const data={floors,rooms,links,anomalies:m.anomalies,hides:m.hides.L0.map(h=>({...h,fronts:m.fronts(h)})),circuits:m.circuits.L0.map(c=>c[2])}
const out='src/v7/shared/plan.json'
const content=tidy(data)+'\n'
if(process.argv.includes('--write'))writeFileSync(out,content)
else assert.equal(readFileSync(out,'utf8'),content,'V7H survey differs. Review then regenerate with --write')
assert.equal(Object.keys(rooms).length,42)
console.log('V7H at gap 0 · 42 main rooms · 8 links · 3 anomalies · 4 hides · 4 office circuits')
