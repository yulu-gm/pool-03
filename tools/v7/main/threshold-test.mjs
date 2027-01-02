// Check sightlines independently of render culling. For prefabricated
// wall panels, take exact local box intervals along each oblique ray.
// Never depend on opaque geometry from an unrelated streamed floor.
import assert from 'node:assert/strict'
import {modules} from '../import.mjs'
const {T,measure,physics,north,bridge,build,car,rooms,links}=await modules(`
  export * as T from 'three'
  export {measure} from './src/v7/shared/survey'
  export {physics} from './src/v7/shared/physics'
  export {build as north} from './src/v7/main/north'
  export {build as bridge} from './src/v7/main/bridge'
  export {build,car} from './src/v7/main/lift'
  export {rooms,links} from './src/v7/shared/world'`)
const rig=await physics()
let n=0
try{
  rig.add('lift',measure(build))
  for(const top of [true,false])for(const open of [0,1]){
    const z=top?car.north:car.south,h=top?car.top:car.bottom,sign=top?1:-1
    rig.sync({liftTop:top?open:0,liftBottom:top?0:open,liftTravel:+!top})
    for(const y of [.078,.662,1.205,1.784,2.19])for(const d of [0,.00023,.00046,.001,.053,.428,1.02]){
      for(const side of [-1,1]){
        const x=car.x+side*d
        const clear=rig.line(x,h+y,z-sign*.386,x,h+y,z+sign*.165,.001,true)
        if(!!open!==clear)n++
      }
    }
  }
}finally{rig.dispose()}
console.log('H meeting strip,',n,'errors in 280 open + closed sightlines')
assert.equal(n,0)
const p=new T.Vector3(),d=new T.Vector3()
const unit=new T.Box3(new T.Vector3(-.5,-.5,-.5),new T.Vector3(.5,.5,.5))
const ray=new T.Ray(),hit=new T.Vector3()
function faces(plan,test){
  const inverse=plan.parts.filter(p=>p.kind==='box'&&p.moving<0&&!p.mat.bakeOnly&&
    !['glass','trace','water'].includes(p.mat.mat)&&test(...p.matrix.elements.slice(12,15),p))
    .map(p=>p.matrix.clone().invert())
  return (x,y,z,u,v,w)=>{
    for(const m of inverse){
      ray.origin.copy(p.set(x,y,z)).applyMatrix4(m)
      ray.direction.copy(d.set(u,v,w)).transformDirection(m)
      if(ray.intersectBox(unit,hit))return true
    }
    return false
  }
}
const plan=measure(north)
let rays=0,leaks=0
for(const [key,sill] of [['med',1.434],['post',2.351],['claim',1.123]]){
  const r=rooms[key],opaque=faces(plan,(x,y,z)=>Math.abs(z-r.t)<.123&&Math.abs(x-r.x)<r.w/2)
  for(let i=0;i<=1000;i++)for(let k=-7;k<=7;k++){
    const y=sill+.342,x=r.x+(i*.001-.5)*(r.w-.441)
    const slope=k*.565
    if(!opaque(x-.32*slope,y,r.t+.214,slope,0,-1))leaks++
    rays++
  }
}
console.log('N+1 clerestory,',leaks,'leaks in',rays,'glancing rays')
assert.equal(leaks,0)
const [x,y,z]=links.J.b.world
const sealed=faces(measure(bridge),(a,b,c,p)=>a+.5*Math.abs(p.matrix.elements[0])>x-.245)
rays=leaks=0
for(const side of [-1,1])for(let i=0;i<=32;i++)for(let j=0;j<=36;j++)for(const slope of [-2,-1,0,1,2]){
  const u=(.963+i*.005)*side,h=.041+j*.0651
  if(!sealed(x+.123,y+h,z+u-.123*slope,-1,0,slope))leaks++
  rays++
}
console.log('J outer door reveal,',leaks,'leaks in',rays,'oblique rays')
assert.equal(leaks,0)
