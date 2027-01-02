// The hotel and the telephone exchange share the same real Rapier traveller.
// Waypoints are floor-local [x,z,optional elevation] in metres.
import assert from 'node:assert/strict'
import {modules} from '../import.mjs'

export async function walkTest(id,source,paths,stations,barriers){
  const {measure,build,physics,frame,rooms}=await modules(`
    export {physics} from './src/v7/shared/physics'
    export {measure} from './src/v7/shared/survey'
    export {frame,rooms} from './src/v7/shared/world'
    export {build} from './src/v7/main/${source}'
  `)
  const scene=await physics(),data=measure(build),f=frame(id)
  const point=([x,z,y=0])=>f.pose({x,y,z,yaw:0,pitch:0})
  const describe=p=>[...f.local(p.x,p.y,p.z)].map(t=>t.toFixed(3)).join(', ')
  try{
    scene.add(id,data);scene.sync({})
    let checks=0,distance=0,rise=0
    for(const [key,points]of Object.entries(paths)){
      for(const route of [points,points.slice().reverse()]){
        const p=point(route[0])
        assert(scene.canStand(p),key+' blocked start '+describe(p))
        let before=p
        for(const pt of route.slice(1)){
          const end=point(pt),X=before.x,Z=before.z,D=Math.hypot(end.x-X,end.z-Z),N=Math.ceil(D/.044)
          distance+=D
          for(let i=1;i<=N;i++){
            const x=X+(end.x-X)*i/N,z=Z+(end.z-Z)*i/N,y=p.y
            const ground=scene.move(p,x-p.x,z-p.z)
            assert(ground&&Math.hypot(p.x-x,p.z-z)<.003&&Math.abs(y-p.y)<=.221,
              key+' blocked at '+describe(p)+' on way to '+pt)
            rise=Math.max(rise,Math.abs(y-p.y));checks++
          }
          assert(Math.abs(p.y-end.y)<.004,key+' wrong elevation '+describe(p)+' target '+pt)
          before=end
        }
      }
    }
    for(const [name,[at,target]] of Object.entries(stations)){
      const p=point(at)
      assert(scene.canStand(p),name+' working clearance')
      assert(scene.line(p.x,p.y+1.59,p.z,...f.world(...target),.038),name+' line of sight')
    }
    for(const [name,a,b]of barriers){
      const p=point(a),q=point(b)
      assert(scene.canStand(p),name+' blocked test start')
      scene.move(p,q.x-p.x,q.z-p.z)
      assert(Math.hypot(p.x-q.x,p.z-q.z)>.14,name+' barrier did not stop movement')
    }
    for(const r of Object.values(rooms).filter(q=>q.f===id)){
      for(const d of r.doors)assert(scene.canStand(point([d.x,d.z,d.up])),r.title+' doorway '+d.key)
    }
    console.log(id,data.parts.length,'parts,',data.solids.length,'colliders,',data.walks.length,
      'walk surfaces,',data.lights.length,'sources,',checks,'samples,',distance.toFixed(2),'m,',
      rise.toFixed(3),'m max step,',Object.keys(stations).length,'interaction stations')
    scene.remove(id)
    assert.equal(scene.count,0)
  }finally{scene.dispose()}
}
