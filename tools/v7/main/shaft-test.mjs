// A rejected landing must really be walled on every side. Compare
// the supporting-plane implementation against explicit ray crossings.
import {modules} from '../import.mjs'
import assert from 'node:assert/strict'
const {T,measure,links,frame,build,flightScreens,covers,sections}=await modules(`
  export * as T from 'three'
  export {measure} from './src/v7/shared/survey'
  export {links,frame} from './src/v7/shared/world'
  export {build} from './src/v7/main/flights'
  export {flightScreens,covers} from './src/v7/app/shaft-sight'
  export {sections} from './src/v7/app/sight'`)
const data=measure(build),f=frame('L0')
const base=new T.Matrix4().makeTranslation(f.ox,f.oy,f.oz)
const faces=flightScreens(data.parts,base)
const point=new T.Vector3(),corners=[]
for(const x of [0,1])for(const y of [0,1])for(const z of [0,1])corners.push([x,y,z])
function crosses(w,a,v){
  const d=(w.t-a[w.i])/(v[w.i]-a[w.i])
  if(!(d>0&&d<1))return false
  const u=a[w.u]+d*(v[w.u]-a[w.u]),h=a[w.v]+d*(v[w.v]-a[w.v])
  return u>w.l&&u<w.r&&h>w.b&&h<w.h
}
const bounds=new T.Box3()
let cuts=0,checked=0,rejected=0,stations=0
// Use exact local coordinates on both sides of each portal, including the
// reflected X-axis. No ray may leave a feeder through the ceiling or floor.
for(const key of 'ABCDEF'){
  const link=links[key]
  for(const floor of [link.a.f,link.b.f]){
    const local=frame(floor)
    for(const cut of sections(key,floor,link.path)){
      const {min,max}=cut.local
      const width=cut.acrossX?0:2
      const centre=cut.local.getCenter(point).toArray()
      const eye=local.world(...centre)
      for(const j of [1,width])for(const side of [-1,1]){
        for(let i=1;i<=11;i++){
          const k=j===width?1:width
          const origin=[...centre]
          origin[k]+=(max.getComponent(k)-min.getComponent(k))*(i-6)/12
          const q=local.world(...origin)
          origin[j]=(side<0?min:max).getComponent(j)+side*.147
          const target=local.world(...origin)
          assert(faces.some(w=>crosses(w,q,target)),key+' lacks wall at '+eye.join(' '))
        }
      }
      cuts++
    }
  }
}
assert(cuts>=16)
for(const key of 'ABCDEF'){
  const path=links[key].path
  for(let j=1;j<path.length;j++)for(let k=0;k<5;k++){
    const a=new T.Vector3(...path[j-1]).lerp(new T.Vector3(...path[j]),k/5)
    a.y+=k%2?1.593:.936
    // Admit all screens. Restricting to a camera frustum can only remove
    // candidate blockers. Sample small boxes, long rails and whole rooms.
    const stop=covers(a,faces,{intersectsBox:()=>true})
    const eye=a.toArray()
    stations++
    for(let i=0;i<faces.length;i+=3){
      const w=faces[i],m=(w.r+w.l)*.5,n=(w.h+w.b)*.5
      const side=Math.sign(w.t-eye[w.i])||1
      const t=new T.Vector3().setComponent(w.u,m).setComponent(w.v,n).setComponent(w.i,w.t+side*.91)
      bounds.setFromCenterAndSize(t,new T.Vector3(.026+i%5*.17,.045+i%7*.1,.077+i%11*.098))
      checked++
      if(!stop(bounds))continue
      const ends=corners.map(q=>q.map((u,k)=>(u?bounds.max:bounds.min).getComponent(k)))
      assert(faces.some(w=>ends.every(p=>crosses(w,eye,p))),'No occluder covers the rejected bounds')
      rejected++
    }
  }
}
assert(rejected>checked*.14)
console.log('A–F',cuts,'sealed cross sections in both floor frames,',faces.length,'fixed screens,',stations,'eyes,',rejected,'of',checked,'bounds behind confirmed surfaces')
