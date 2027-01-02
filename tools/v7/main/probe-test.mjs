import assert from 'node:assert/strict'
import {modules} from '../import.mjs'
const {coatings,measure,mainModules,frame,roomAt,links}=await modules(`
  export {coatings} from './src/v7/main/coatings'
  export {measure} from './src/v7/shared/survey'
  export {mainModules} from './src/v7/main'
  export {frame,roomAt,links} from './src/v7/shared/world'`)
const jobs=[],bad=[]
let total=0
mainModules((id,p)=>jobs.push(p().then(def=>{
  if(!coatings[def.bake])return
  const s=measure(def.build)
  for(const [i,[x,y,z]] of coatings[def.bake].entries()){
    total++
    const j=links.J,a=j.a.world,b=j.b.world
    const [u,h,v]=links.H.path[1]
    const here=id==='J'?x>a[0]&&x<b[0]&&Math.abs(z-a[2])<.95&&y>a[1]&&y<a[1]+2.41:
      id==='lift'?Math.abs(x-u)<1.102&&Math.abs(z-v)<1.71&&y>h&&y<h+2.282:
      id==='flights'?s.walks.some(w=>{
        const c=Math.cos(w.yaw),d=Math.sin(w.yaw),u=x-w.x,v=z-w.z
        return Math.abs(u*c-v*d)<=w.w/2&&Math.abs(u*d+v*c)<=w.d/2&&y>w.y+.01&&y<w.y+2.3
      }):roomAt(id,x,z)
    if(!here)bad.push([id,i,'outside room'])
    for(const b of s.solids){
      if(b.motion&&id!=='lift')continue
      const c=Math.cos(b.yaw),sn=Math.sin(b.yaw),a=x-b.x,v=z-b.z
      const clearance=Math.max(Math.abs(a*c-v*sn)-b.w/2,Math.abs(v*c+a*sn)-b.d/2,Math.abs(y-b.y)-b.h/2)
      if(clearance<.009)bad.push([id,i,here,b.id,b.x,b.z,b.w,b.d,b.h])
    }
  }
})))
await Promise.all(jobs)
console.log(total+' reflection centres, '+bad.length+' intersections')
for(const x of bad)console.log(x.join(' '))
assert.equal(bad.length,0)
