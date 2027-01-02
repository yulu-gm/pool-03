// The view, controls and bake use local metres. This test drives the same
// Rapier motor in the rotated building frame, including the actual H cab.
import assert from 'node:assert/strict'
import {modules} from '../import.mjs'
const {physics,measure,frame,links,moon,lift,charts,jointVisible,interaction,evidenceText,nextNote,clues}=await modules(`
  export {physics} from './src/v7/shared/physics'
  export {measure,jointVisible} from './src/v7/shared/survey'
  export {charts} from './src/v7/shared/charts'
  export {frame,links} from './src/v7/shared/world'
  export {build as moon} from './src/v7/main/moon'
  export {build as lift} from './src/v7/main/lift'
  export {interaction,evidenceText,nextNote,clues} from './src/v7/main/case'
`)

// The cord and the original recording can be collected in either order.
assert.doesNotMatch(evidenceText('badge',{badge:1}),/原带|机位/)
assert.match(evidenceText('badge',{badge:1,master:1}),/撞击/)
assert.doesNotMatch(clues.clock+nextNote('00',{badge:1},'cord'),/红灯|红光|还在录/)
assert.match(clues.camera,/红灯/)
const scene=await physics(),f=frame('00'),s=measure(moon),atlas=charts(s)
const pose=([x,z,y=0])=>f.pose({x,y,z,yaw:0,pitch:0})
const project=([x,y,z])=>{const [u,,v]=f.local(x,y,z);return [u,v]}
let checks=0,length=0,greatest=0
function both(route){
  for(const path of [route,[...route].reverse()]){
    const p=pose(path[0])
    assert(scene.canStand(p))
    for(let i=1;i<path.length;i++){
      const {x,y,z}=pose(path[i])
      const u=p.x,v=p.z,d=Math.hypot(x-u,z-v),n=Math.ceil(d/.036)
      length+=d
      for(let j=1;j<=n;j++){
        const a=u+(x-u)*j/n,b=v+(z-v)*j/n,h=p.y
        const surface=scene.move(p,a-p.x,b-p.z)
        checks++
        greatest=Math.max(greatest,Math.abs(p.y-h))
        assert(surface&&Math.hypot(a-p.x,b-p.z)<.004&&Math.abs(p.y-h)<.152,
          'Blocked at '+f.local(a,p.y,b)+' on '+JSON.stringify(path))
      }
      assert(Math.abs(y-p.y)<.003,'Unexpected level on '+JSON.stringify(path[i]))
    }
  }
}
function reach(room,[x,z],key,yaw=0){
  const p={x,y:0,z,yaw,pitch:0}
  const clear=a=>scene.line(...f.world(x,1.58,z),...f.world(...a))
  const hint=interaction(room,p,1.58,{},clear)
  assert.equal(hint?.id,key,'Cannot use '+key)
  assert.equal(interaction(room,p,1.58,{[key]:1},clear),undefined)
  assert(s.joints.some(j=>j.key===key&&jointVisible(j,0)&&!jointVisible(j,1)),key+' still present')
}
try{
  scene.add('00',s);scene.add('lift',measure(lift))
  const car=links.H.path.slice(-2).map(project)
  scene.sync({liftTravel:1})
  const fromLobby=pose([-14.081,1.2375])
  scene.move(fromLobby,0,-2.812)
  assert(f.pose(fromLobby,true).x> -15.46,'Closed H leaked')
  scene.sync({liftTravel:1,liftBottom:1})
  const entry=[...car,[-8.4,1.2375],[1.065,1.2375]]
  const north=[entry.at(-1),[1.065,-9.7625],[-6.936,-9.7625],[-7.194,-8.47],[-8.4,-8.47]]
  const south=[entry.at(-1),[1.065,5.46],[7.2,5.571],[7.2,10.924],[7.56,12.72]]
  const dry=[entry.at(-1),[1.065,-13.77],[13.34,-13.77],[13.34,5.46],[7.2,5.571]]
  both(entry);both(north);both(south);both(dry)
  const basin=[[1.065,-13.77],[2.61,-13.77],[2.61,-12.73,-.151],[2.61,-12.37,-.302],
    [2.61,-12.01,-.453],[2.61,-11.65,-.604],[2.61,-5.044,-.755],[7.2,-5.044,-.755],
    [7.2,3.12,-.604],[7.2,3.48,-.453],[7.2,3.84,-.302],[7.2,4.2,-.151],[7.2,5.571]]
  both(basin)
  reach('camera',north.at(-1),'master')
  reach('cord',south.at(-1),'badge',Math.PI)
  assert(scene.line(...f.world(1.07,1.61,-9.767),...f.world(-7.61,2.26,-9.558)),
    'Camera not visible through doorway')
  const edge=pose([10,5.3])
  scene.move(edge,2.1,0)
  assert(f.pose(edge,true).z>4.376,'Fell off an unsupervised pool edge')
  const visitor=pose([7.56,12.714])
  scene.move(visitor,-3,0)
  assert(f.pose(visitor,true).z<13.7,'Rail penetration')
  const pool=s.parts.find(p=>p.mat.mat==='water'&&p.mat.scale===1)
  const ocean=s.parts.find(p=>p.mat.mat==='water'&&p.mat.scale===3)
  assert(pool&&ocean)
  const low=s.walks.find(w=>w.id==='moon:bottom')
  assert(Math.abs(pool.matrix.elements[13]-low.y-.7)<.001,'Depth drift')
  assert(Math.abs(ocean.matrix.elements[13]+1.825)<.001)
  const marks=new Map(s.parts.filter(p=>p.mat.mark).map(p=>[p.mat.mark.key,p.mat.mark]))
  const pixels=[...marks.values()].reduce((n,m)=>n+m.w*m.h,0)
  assert(pixels<3000000&&atlas.height<=8192)
  console.log('PASS · 00 · H, 04, walk, both stairs and dry ring ·',checks,'capsule samples ·',length.toFixed(2),'m · greatest rise',greatest.toFixed(3),'m')
  console.log('PASS · H interlock, interaction rays and pickups, rails, 0.700 m water ·',atlas.width+'×'+atlas.height,'bake ·',pixels,'print pixels')
  scene.remove('lift');scene.remove('00')
  assert.equal(scene.count,0)
} finally {scene.dispose()}
