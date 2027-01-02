// Real capsule sweeps from the last C landing through the V7H sight break,
// electrical aisle and rolling curtain, all the way to the mall end of J.
import assert from 'node:assert/strict'
import {modules} from '../import.mjs'

const {physics,measure,frame,links,plant,connector,flights,jointShape,charts}=await modules(`
  export {physics} from './src/v7/shared/physics'
  export {measure,jointShape} from './src/v7/shared/survey'
  export {charts} from './src/v7/shared/charts'
  export {frame,links} from './src/v7/shared/world'
  export {build as plant} from './src/v7/main/plant'
  export {build as connector} from './src/v7/main/bridge'
  export {build as flights} from './src/v7/main/flights'
`)
const scene=await physics(),floor=frame('B−2')
const s=measure(plant),map=charts(s)
const start=([x,z])=>floor.pose({x,y:0,z,yaw:0,pitch:0})
const pose=([x,y,z])=>{const [u,,v]=floor.local(x,y,z);return [u,v]}
const ray=(a,b)=>scene.line(...floor.world(...a),...floor.world(...b))
let checks=0,metres=0
function both(path){
  for(const path0 of [path,[...path].reverse()]){
    const p=start(path0[0])
    assert(scene.canStand(p))
    for(let i=1;i<path0.length;i++){
      const {x,y,z}=start(path0[i])
      const a=p.x,t=p.z,leg=Math.hypot(x-a,z-t),n=Math.ceil(leg/.044)
      metres+=leg
      for(let j=1;j<=n;j++){
        const u=a+(x-a)*j/n,v=t+(z-t)*j/n
        const surf=scene.move(p,u-p.x,v-p.z)
        assert(surf&&Math.hypot(p.x-u,p.z-v,p.y-y)<.004,
          'Blocked at '+floor.local(u,y,v)+' in '+JSON.stringify(path0))
        checks++
      }
    }
  }
}
try{
  scene.add('B−2',s)
  scene.add('J',measure(connector))
  scene.add('flights',measure(flights))
  scene.sync({C:1})
  const entry=[...links.C.path.slice(-2).map(pose),[3,.35],[-1.12,.35],[-1.12,4.412],[-5.234,4.412]]
  const cable=[entry.at(-1),[-5.22,.431],[-12.921,.431],[-12.921,-6.031],[-10.326,-6.031],[-10.326,-9.735],[-7.9,-10.52]]
  const video=[cable.at(-1),[-2.55,-10.85],[1,-10.85],[13.668,-10.85],[16.42,-9.22],[18.15,-9.22]]
  assert(!ray([23.315,1.61,.35],[-5.3,1.61,.35]),'Lost the C sight break')
  assert(ray([23.315,1.61,.35],[-2.24,1.61,.35]))
  both(entry);both(cable);both(video)
  assert(ray([-7.9,1.61,-10.52],[-7.9,1.55,-11.67]),'Blocked lever')
  assert(ray([18.15,1.61,-9.22],[18.15,1.05,-10.45]),'Blocked VCR')
  for(const x of [-1.511,1.511]){
    const player=start([x,11.2])
    scene.move(player,-2*x,0)
    assert(floor.pose(player,true).x*x>.4,'Unpowered shutter leaks')
  }
  const blades=s.solids.filter(p=>p.id.startsWith('roller:lath')||p.id==='roller:seal')
  assert.equal(blades.length,22)
  for(let i=0;i<=72;i++){
    const power=i/72
    const boxes=blades.map(p=>jointShape(p,s.joints,{power})).sort((a,b)=>a.y-b.y)
    const edge=boxes[0]
    assert(Math.abs(edge.y-edge.h*.5-power*3.028)<.000001)
    assert(Math.max(...boxes.map(p=>p.y+p.h*.5))<3.399,'Slat outside take-up')
    for(let j=1;j<boxes.length;j++)
      assert(boxes[j-1].y+boxes[j-1].h*.5>=boxes[j].y-boxes[j].h*.5-.00001,'Gap in curtain')
  }
  scene.sync({C:1,power:1})
  both([entry.at(-1),[-5.25,11.2],...links.J.path.map(pose)])
  assert.equal(s.solids.filter(p=>p.id.startsWith('pier:')).length,24)
  assert.equal(s.solids.filter(p=>p.id.startsWith('cabinet:')).length,60)
  const marks=new Map(s.parts.filter(p=>p.mat.mark).map(p=>[p.mat.mark.key,p.mat.mark]))
  const pixels=[...marks.values()].reduce((a,m)=>a+m.w*m.h,0)
  assert(pixels<3000000&&map.height<=8192)
  console.log('PASS · B−2 · C landing, equipment, archive, ramp, J both ways ·',checks,'real capsule samples ·',metres.toFixed(2),'m')
  console.log('PASS · obstruction, action rays, power lock, 73 shutter states ·',map.width+'×'+map.height,'bake ·',pixels,'print pixels')
  scene.remove('flights');scene.remove('B−2');scene.remove('J')
  assert.equal(scene.count,0)
} finally {scene.dispose()}
