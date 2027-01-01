// Measure the articulated model the renderer actually draws. The moving
// figure must share ground contact with the two shadow uniforms.
import assert from 'node:assert/strict'
import { modules } from '../modules.mjs'
const { Joinery, Group, Mesh, Vector3, BufferGeometry, Float32BufferAttribute, figures, initial } =
  await modules(`
    export { Joinery } from './src/galleria/kit.ts'
    export { Group, Mesh, Vector3, BufferGeometry, Float32BufferAttribute } from 'three'
    export { figures } from './src/v7/mall/effigy/index.ts'
    export { initial } from './src/v7/mall/gameplay/state.ts'
  `)
const root=new Group(), nodes=new Map()
const kit=new Joinery(batch=>{
  const geom=new BufferGeometry()
  geom.setAttribute('position',new Float32BufferAttribute(batch.pos,3))
  geom.computeBoundingSphere()
  assert(batch.light.every(v=>v===0))
  nodes.get(batch.tag).add(new Mesh(geom))
})
kit.dynamic=true
const rig=await figures(root,(name,draw)=>{
  const node=new Group()
  nodes.set(name,node)
  root.add(node)
  kit.group(name)
  draw(kit)
  kit.group('end')
  return node
},async()=>{})
const state=initial()
const who=state.hunter
state.phase='hunt'
who.visible=true
const world=(id,y=0,z=0)=>nodes.get('runner:'+id).localToWorld(new Vector3(0,y,z))
const run=root.getObjectByName('floorwalker')
const local=(...args)=>run.worldToLocal(world(...args))
let contacts=0, swings=0, worst=0, balance=0
for(const [speed,yaw] of [[3.6,0],[2.89,Math.PI/2],[2.55,-2.43]]) {
  const previous=[null,null]
  const dt=1.62/(120*speed)
  for(let i=0;i<480;i++) {
    who.distance=i*speed*dt
    who.speed=speed
    who.yaw=yaw
    who.x=1.3+who.distance*Math.sin(yaw)
    who.z=-5.6+who.distance*Math.cos(yaw)
    rig.update(state,i*dt,dt)
    root.updateMatrixWorld()
    if(i<240)continue
    const footLead=local('sole1').z-local('sole-1').z
    const handLead=local('hand1',-.368,.026).z-local('hand-1',-.368,.026).z
    balance+=footLead*handLead
    for(const s of [-1,1]){
      const j=s>0?1:0
      const pos=world('sole'+s)
      const ref=new Vector3(...rig.soles[j])
      const bottom=world('sole'+s,-.08,.058)
      assert(bottom.y>=-1e-5)
      if(Math.abs(pos.y-.08)<1e-6) {
        assert(bottom.distanceTo(ref)<1e-5,'sole and contact shadow detached')
        if(previous[j])worst=Math.max(worst,pos.distanceTo(previous[j]))
        previous[j]=pos
        contacts++
      } else {
        previous[j]=null
        swings++
      }
      const foot=local('sole'+s), ankle=local('calf'+s,-.49)
      assert(foot.distanceTo(ankle)<1e-5,'foot detached')
      const palm=local('hand'+s,-.368,.026)
      assert(palm.y>.49 && palm.y<1.59)
    }
  }
}
assert(contacts>=720 && swings>690)
assert(worst<.00006,'sliding foot '+worst+' m/frame')
assert(balance<0,'arms must counter-swing against the advancing leg, balance '+balance)
who.visible=false
rig.update(state,12,1/60)
assert(!run.visible)
console.log('M1 stride •',contacts,'stance /',swings,'swing samples • planted drift',worst.toFixed(6),'m • opposed arms • ankle and shadow contact')
