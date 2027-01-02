import {groups} from './cameras.mjs'
import {modules} from './import.mjs'
import assert from 'node:assert/strict'
const {providers,physics,measure,frame,roomAt,rooms}=await modules(`
  export {providers} from './src/v7/app/providers'
  export {measure} from './src/v7/shared/survey'
  export {physics} from './src/v7/shared/physics'
  export * from './src/v7/shared/world'
`)
const defs={}
providers((name,p)=>{defs[name]=p},()=>{})
const visited=new Set(),faults=[]
let photos=0
const scene=await physics()
try{
  for(const [f,poses] of Object.entries(groups)){
    const def=await defs[f]()
    const plan=measure(def.build)
    scene.add(f,plan)
    for(const [id,q] of Object.entries(poses)){
      const [x,y,z,,, ,feet=0,flags={}]=q
      const world=frame(f).world(x,feet,z)
      const pose={x:world[0],y:world[1],z:world[2],yaw:0,pitch:0}
      scene.sync({...flags,copywet:flags.copy||0,fuse:1})
      const support=scene.support(...world)
      const name=roomAt(f,x,z)
      if(!name||!flags.diving&&(!support||Math.abs(support.y-pose.y)>.045)||!scene.canStand(pose)){
        const near=plan.solids.filter(b=>Math.hypot(Math.max(0,Math.abs(x-b.x)-b.w/2),Math.max(0,Math.abs(z-b.z)-b.d/2))<.41&&b.y+b.h*.5>feet&&b.y-b.h/2<y)
        faults.push([id,name,support?.y,scene.canStand(pose),near.map(a=>a.id+' '+a.x.toFixed(2)+','+a.z.toFixed(2))])
      }
      visited.add(name);photos++
    }
    scene.remove(f)
  }
  console.log(photos+' positions, '+visited.size+' rooms, '+faults.length+' intersections')
  assert.deepEqual(faults,[])
  assert.deepEqual(Object.keys(rooms).filter(r=>!visited.has(r)),[])
}finally{scene.dispose()}
