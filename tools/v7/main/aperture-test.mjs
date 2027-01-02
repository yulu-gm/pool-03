// Test the actual frames consumed by the CPU transport and GPU light table.
import assert from 'node:assert/strict'
import {modules} from '../import.mjs'
const {measure,emitterFrame,mainModules,lightTable}=await modules(`
export {measure,emitterFrame} from './src/v7/shared/survey'
export {mainModules} from './src/v7/main'
export {lightTable} from './src/v7/app/pack'`)
const jobs=[]
let n=0,windows=0,transfers=0
function close(a,b){assert(Math.abs(a-b)<.00001, a+' ≠ '+b)}
function check(l){
  const {u,v,n}=emitterFrame(l)
  assert.notEqual(u,v)
  assert.notEqual(n,u)
  close(u.length(),1);close(v.length(),1);close(n.length(),1)
  close(u.dot(n),0);close(v.dot(n),0);close(v.dot(u),0)
  close(u.clone().cross(v).dot(n),1)
  const x=u.multiplyScalar(l.w*.5),y=v.multiplyScalar(l.d*.5)
  close(x.clone().cross(y).length()*4,l.w*l.d)
  // The aperture clips both the short and long side of a projected ray.
  const inside=p=>Math.abs(p.dot(x))<=x.lengthSq()&&Math.abs(p.dot(y))<=y.lengthSq()
  assert(inside(x.clone().add(y).multiplyScalar(.999)))
  for(const a of [x,y])for(const s of [-1,1])assert(!inside(a.clone().multiplyScalar(1.001*s)))
  return [x,y]
}
mainModules((id,p)=>jobs.push(p().then(def=>{
  const s=measure(def.build)
  const table=lightTable(s,def.probes)
  const {width,data}=table.image
  s.lights.forEach((l,i)=>{
    n++;if(l.sun)windows++;if(l.transfer)transfers++
    check(l).forEach((v,j)=>{
      const off=4*(i+1+(j+2)*width)
      v.toArray().forEach((k,component)=>close(data[off+component]*data[off+3],k))
    })
  })
  table.dispose()
})))
await Promise.all(jobs)
for(const normal of [[0,-1,0],[0,0,1],[1,0,0],[1,-.9,.4],[.04,-.998,0]])check({w:5,d:3,normal})
assert.throws(()=>check({w:5,d:3,normal:[0,0,0]}))
assert(n>300&&windows&&transfers>=12)
console.log('PASS · '+n+' rectangular emitters, '+windows+' sun apertures, '+transfers+' transfer panels · orthonormal and same CPU/GPU coverage')
