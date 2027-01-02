// The CPU packs four half-precision words into existing attribute storage.
// Reconstruct the GLSL tangent basis and compare it to the source edges of
// every transparent graphic, on both print layouts and both handednesses.
import assert from 'node:assert/strict'
import {modules} from '../import.mjs'
const {T,measure,charts,pack,layout,finishes,mainModules}=await modules(`
  export * as T from 'three'
  export {measure} from './src/v7/shared/survey'
  export {charts} from './src/v7/shared/charts'
  export {pack} from './src/v7/app/pack'
  export {layout} from './src/v7/shared/print-layout'
  export {finishes} from './src/v7/shared/kit'
  export {mainModules} from './src/v7/main'`)
globalThis.requestAnimationFrame=f=>queueMicrotask(f)
const list=[]
mainModules((id,provider)=>list.push([id,provider]))
const idx=finishes.indexOf('trace')
const {fromHalfFloat:decode}=T.DataUtils
const v=()=>new T.Vector3()
let samples=0,skipped=0,negative=0,positive=0
for(const [zone,provider] of list){
  const def=await provider(),s=measure(def.build),a=charts(s)
  const codes=new Map(s.parts.filter(q=>q.mat.mark).map(q=>[q.mat.mark.key,q.mat.mark]))
  for(const low of [false,true]){
    const sheet=layout([...codes.values()],low),{cells,w,h}=sheet
    for(const [k,[l,t,d,b]] of cells)cells.set(k,[(l+.6)/w,1-(t+b-.6)/h,(d-1.2)/w,(b-1.2)/h])
    const model=await pack(zone,s,a,cells,[0,1,2].map(()=>new T.ShaderMaterial()))
    const delta=[],u=v(),b=v(),e=v(),f=v(),n=v(),axis=v(),N=v(),p0=v()
    model.root.traverse(m=>{
      if(!m.isMesh||m.renderOrder!==2)return
      const g=m.geometry,ix=g.index.array,{position,normal,surface,uv,edge}=g.attributes
      for(let j=0;j<ix.length;j+=3){
        const i=ix[j],k=ix[j+1],l=ix[j+2]
        if(surface.getX(i)!==idx||surface.getW(i)!==1)continue
        p0.fromBufferAttribute(position,i)
        e.fromBufferAttribute(position,k).sub(p0)
        f.fromBufferAttribute(position,l).sub(p0)
        if(axis.crossVectors(e,f).lengthSq()<1e-22){skipped++;continue}
        u.set(0,0,0);b.set(0,0,0);n.set(0,0,0)
        for(const t of [i,k,l]){
          assert.equal(surface.getX(t),idx)
          N.fromBufferAttribute(normal,t)
          axis.set(0,1,0)
          if(Math.abs(N.y)>=.784)axis.set(1,0,0)
          N.normalize()
          n.add(N)
          axis.cross(N).normalize()
          const bi=v().crossVectors(N,axis)
          u.addScaledVector(axis,decode(edge.getX(t))).addScaledVector(bi,decode(edge.getY(t)))
          b.addScaledVector(axis,decode(edge.getZ(t))).addScaledVector(bi,decode(edge.getW(t)))
        }
        u.multiplyScalar(1/3);b.multiplyScalar(1/3);n.normalize()
        const across=axis.crossVectors(n,u).dot(b)
        if(across<0)negative++
        else positive++
        const tx=(t,base)=>(uv.getX(t)-uv.getX(base))*w
        const ty=(t,base)=>(uv.getY(t)-uv.getY(base))*h
        // Purely height-driven dyes can be constant on an entire triangle.
        // Compare in texels and bound subtexel segments in absolute units.
        const length=Math.max(1,Math.hypot(tx(k,i),ty(k,i),tx(l,i),ty(l,i)))
        const error=Math.hypot(u.dot(e)*w-tx(k,i),b.dot(e)*h-ty(k,i),
          u.dot(f)*w-tx(l,i),b.dot(f)*h-ty(l,i))/length
        assert(Number.isFinite(error))
        delta.push(error)
        samples++
      }
    })
    model.dispose()
    if(!delta.length)continue
    delta.sort((a,b)=>a-b)
    assert(delta[Math.floor(delta.length/2)]<.01&&delta.at(-1)<.17,zone+' decal basis residual')
    console.log(zone,low?'low':'native',delta.length,'triangles, relative map residual p50, p99, max',
      ...[.5,.99,1].map(p=>+delta[Math.ceil(delta.length*p)-1].toFixed(5)))
  }
}
assert(negative>0&&positive>0&&samples>16000)
assert.equal(skipped,0)
console.log({samples,skipped,negative,positive})
