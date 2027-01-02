// Replay real pursuit, then traverse every ascending and descending aisle.
// Inspect the built shoe geometry, transforms and shadow inputs, not only
// the support at the actor's centre or at the centre of the shoe.
import assert from 'node:assert/strict'
import { modules } from '../modules.mjs'
import { Joinery } from '../../../src/galleria/kit.ts'
import { upperGeometry } from '../../../src/v7/mall/upper/geometry.ts'
import { upperSite } from '../../../src/v7/mall/upper/solids.ts'
import { upperGame } from '../../../src/v7/mall/upper/game.ts'
import { upperViews } from '../../../src/v7/mall/upper/views.ts'
import { staticSurvey } from '../../../src/v7/mall/solids.ts'
import { fresh } from '../../../src/v7/shared/save.ts'
import { Ground } from '../../../src/v7/shared/body.ts'
import { contains } from '../../../src/v7/shared/space.ts'
import { initial } from '../../../src/v7/mall/gameplay/state.ts'

const { Group, Mesh, Vector3, BufferGeometry, Float32BufferAttribute, floorwalker, glints, roomAt, origin } =
  await modules(`
    export { Group, Mesh, Vector3, BufferGeometry, Float32BufferAttribute } from 'three'
    export { floorwalker } from './src/v7/mall/effigy/index.ts'
    export { glints } from './src/v7/mall/lighting/glints.ts'
    export { roomAt } from './src/v7/mall/upper/plan.ts'
    export { origin } from './src/v7/shared/world.ts'
  `)
const data=staticSurvey()
// Include nosings and the projecting hoods of riser lamps which are
// intentionally outside the simpler body collision model.
const surfaces=[]
const rake=new Joinery(({tag,pos,normals})=>{
  if(tag!=='film:rake')return
  for(let i=0;i<pos.length;i+=12){
    if(normals[i+1]<.9999)continue
    const x=[pos[i],pos[i+3],pos[i+6],pos[i+9]]
    const z=[pos[i+2],pos[i+5],pos[i+8],pos[i+11]]
    surfaces.push({x0:Math.min(...x),x1:Math.max(...x),z0:Math.min(...z),z1:Math.max(...z),y:pos[i+1]})
  }
})
for(const _ of upperGeometry(rake,data.survey)){}
assert(surfaces.length>500)
const planes=new Ground({blocks:[],supports:surfaces}).supports
function top(x,z){
  let y=0
  for(const p of planes.at(x,z))if(p.y>y&&contains(p,x,z))y=p.y
  return y
}
const map=upperSite(data), root=new Group(),nodes=new Map()
const kit=new Joinery(batch=>{
  for(let i=1;i<batch.uv.length;i+=2)
    assert.equal(batch.uv[i]<-1.5,batch.tag.startsWith('runner:sole'),batch.tag)
  const geom=new BufferGeometry()
  geom.setAttribute('position',new Float32BufferAttribute(batch.pos,3))
  geom.computeBoundingSphere()
  nodes.get(batch.tag).add(new Mesh(geom))
})
kit.dynamic=true
const rig=await floorwalker(root,(name,draw)=>{
  const group=new Group()
  nodes.set(name,group)
  kit.group(name)
  draw(kit)
  kit.group('end')
  return group
},async()=>{},map.height)
const feet=[-1,1].map(side=>nodes.get('runner:sole'+side))
const shape=feet[0].children[0].geometry.getAttribute('position')
const samples=new Map()
for(let i=0;i<shape.count;i++) {
  const v=new Vector3().fromBufferAttribute(shape,i)
  if(v.y<=0)samples.set(v.toArray().join(','),v)
}
assert(Math.min(...Array.from(samples.values(),p=>p.z))<-.09)
assert(Math.max(...Array.from(samples.values(),p=>p.z))>.20)
const actor=root.getObjectByName('floorwalker'),coat=nodes.get('runner:coat')
const v=new Vector3()
const trace=process.argv.includes('--trace')
const round=n=>Math.round(n*10000)/10000

function run(name,dt){
  let samplesN=0,contact=0,failed=0,deepest=0,shadow=0,lifted=0,slip=0,up=0,down=0
  let previous, previousCoat, bob=0, trim=0, air=0, longest=0, peak=0
  const hem=nodes.get('runner:tunic').children[0].geometry.getAttribute('position')
  const last=[null,null]
  const witness={}
  function update(state,time) {
    rig.update(state,time,dt)
    const h=state.hunter
    if(!h.visible)return
    root.updateMatrixWorld()
    const elevation=map.height(h.x,h.z)
    assert.equal(actor.position.y,elevation)
    if(previous!==undefined) {
      if(elevation>previous)up++
      if(elevation<previous)down++
    }
    previous=elevation
    if(h.z> -7.5 || h.z< -19 || Math.abs(h.x)>8.2)return
    samplesN++
    const hip=coat.getWorldPosition(v).y
    if(previousCoat!==undefined&&name!=='still')bob=Math.max(bob,Math.abs(previousCoat-hip)/dt)
    for(let i=0;i<hem.count;i++)peak=Math.max(peak,Math.abs(hem.getZ(i)))
    previousCoat=hip
    let onGround=0
    for(const [index,foot] of feet.entries()){
      const s=index?1:-1, ankle=nodes.get('runner:calf'+s)
      assert(foot.getWorldPosition(new Vector3()).distanceTo(ankle.localToWorld(v.set(0,-.49,0)))<.00001)
      assert(ankle.scale.y<=1.00001&&nodes.get('runner:hip'+s).scale.y<=1.00001)
      const mark=new Vector3(...rig.soles[index])
      const position=foot.localToWorld(v.set(0,-.08,.058))
      shadow=Math.max(shadow,mark.distanceTo(position))
      let low=Infinity,hi=-Infinity
      for(const point of samples.values()){
        v.copy(point).applyMatrix4(foot.matrixWorld)
        const y=map.height(v.x,v.z),gap=v.y-y
        if(gap<deepest){
          deepest=gap
          witness.clip=[time,h.x,h.z,h.yaw,s,v.x,v.y,v.z,y].map(round)
        }
        trim=Math.max(trim,top(v.x,v.z)-v.y)
        low=Math.min(low,gap)
        if(point.y<-.079)hi=Math.max(hi,gap)
      }
      if(low<-.0001)failed++
      if(low<.005 && hi<.005){
        onGround++
        contact++
        // Ignore the acceleration out of rest and the rolling toe.
        const planted=name==='aisle'&&time>.65&&Math.abs(foot.rotation.x)<1e-7
        if(planted&&last[index])slip=Math.max(slip,Math.hypot(mark.x-last[index].x,mark.z-last[index].z))
        last[index]=planted?mark:null
      }else last[index]=null
    }
    if(!onGround){lifted++;air+=dt;longest=Math.max(longest,air)}else air=0
    if(name==='still'){
      assert.equal(onGround,2,'Floating while stationary at '+[h.x,h.z,h.yaw])
      assert(feet[1].position.x-feet[0].position.x>.146,'Boots crossed')
    }
  }
  function finish() {
    const info={name,rate:round(1/dt),samplesN,up,down,contact,failed,deepest:round(deepest),shadow:round(shadow),
      trim:round(trim),lifted,longest:round(longest),slip:round(slip),bob:round(bob),peak:round(peak)}
    if(trace)console.log(info,witness)
    const message=JSON.stringify(info)
    assert.equal(failed,0,message)
    assert(shadow<.00001&&slip<.00006,message)
    // The 12 mm rubber outsole compresses against a metal anti-slip
    // insert or marker lens by at most its 6 mm proud thickness.
    assert(trim<=.00601,message)
    assert(bob<3&&peak<.37,message)
    assert(longest<.11+dt,message)
    if(name!=='still')assert(up+down>=11)
    return info
  }
  return {update,finish}
}
const results=[]
let heels=0,paused=0
for(const dt of [1/120,1/60,1/30,1/16,.08]){
  let strike=false,n=0
  const save=fresh(upperViews.cinema,{film:1}),game=upperGame({save,emit(cue){
    if(cue.sound==='heavy' && game.state.hunter.visible)strike=true
  },message(){}},map,map.set)
  const test=run('chase',dt)
  for(let time=0;time<23;time+=dt) {
    game.update({pose:save.pose,dt,time,eye:1.586,active:true,flash:0,clay:false,speed:time===0?1:0})
    test.update(game.state,time)
    if(game.state.hunter.visible && game.state.hunter.speed===0){
      const planted=feet.map(foot=>[foot.position.clone(),foot.quaternion.clone()])
      rig.update(game.state,time,0)
      for(const [i,foot] of feet.entries()){
        assert(foot.position.distanceTo(planted[i][0])<1e-5,'Paused shoe translated')
        assert(foot.quaternion.angleTo(planted[i][1])<1e-5,'Paused shoe tilted')
      }
      paused++
    }
    if(strike){
      // Ignore off-screen warning effects. A moving footfall must land
      // on the matching boot of the built rig, not just the root probe.
      n++
      const foot=feet[n%2?0:1]
      let lowest=Infinity
      for(const point of samples.values()){
        v.copy(point).applyMatrix4(foot.matrixWorld)
        lowest=Math.min(lowest,v.y-map.height(v.x,v.z))
      }
      assert(Math.abs(lowest)<.005,'Sound over an airborne heel at '+[dt,time,n,lowest])
      strike=false
    }
    if(game.state.phase==='caught')break
  }
  assert.equal(n,Math.floor((game.state.hunter.distance-.09)/.81))
  heels+=n
  assert.equal(game.state.phase,'caught')
  results.push(test.finish())
}
function aisle(x,sign,speed,dt,phase){
  const state=initial(),hunter=state.hunter
  state.phase='hunt'
  const test=run('aisle',dt)
  test.update(state,0)
  for(let t=0;t<10/speed;t+=dt){
    const d=t*speed
    Object.assign(hunter,{visible:true,x,z:(sign>0?-19.2:-9.2)+d*sign,yaw:sign>0?0:Math.PI,
      speed,distance:d+phase})
    test.update(state,t)
  }
  results.push(test.finish())
}
const lanes=[-7.19,0,7.19]
for(const x of lanes)for(const sign of [-1,1])for(const speed of [2.55,3.6])
  aisle(x,sign,speed,1/120,speed>3?.719:.23)
if(process.argv.includes('--stress'))for(let i=0;i<128;i++){
  // Vary arrival phase, off-centre gait and the four real pursuit speeds.
  aisle(lanes[i%3]+.067*Math.sin(i),i%2?1:-1,[2.55,2.89,3.4,3.6][(i>>1)%4],
    [1/120,1/60,1/30,.08][(i>>3)%4],.0131*i)
}
// A search can end facing across a step, especially at the cross-aisle.
const still=run('still',1/60), state=initial()
for(const x of lanes)for(let i=0;i<178;i++)for(let j=0;j<16;j++){
  state.hunter.visible=false
  still.update(state,0)
  Object.assign(state.hunter,{visible:true,x,z:-17.9+i*.04,yaw:j*Math.PI/8,distance:25+i*.04})
  still.update(state,1)
}
const stopped=still.finish()
// A spectator can stand still while the runner turns towards an exit.
// Sample the actual 33 lights, including the outer limit reached by a
// toe rather than just the point underneath the heel.
const highlights=glints(rake.lampData,origin.M2,roomAt), camera=new Vector3(...origin.M2)
const lamps=highlights.uniforms.risers.value
let checked=0
for(let i=0;i<rake.lampData.length;i+=8){
  const [x,y,z,r,red,green,blue,profile]=rake.lampData.slice(i,i+8)
  if(profile!==-3||roomAt(x,z)?.id!=='film')continue
  assert.deepEqual([red,green,blue],highlights.uniforms.riserPower.value.toArray())
  for(const side of [-1,1]){
    const sole=[x+side*.677,y-.072,z-.09]
    highlights.update(camera,[sole,[sole[0]+side*.20,sole[1],sole[2]]])
    assert(lamps.some(p=>p.x===x&&p.y===y&&p.z===z&&p.w===r),'Lost tread lamp at '+sole)
    highlights.update(camera)
    assert(lamps.every(p=>p.w===0))
  }
  checked++
}
assert.equal(checked,33)
assert(paused>0)
console.log('M2 articulated chase and aisle stride',results.length,'runs •',results.reduce((n,r)=>n+r.samplesN,0),
  'frames •',stopped.samplesN,'stops •',paused,'paused turns •',samples.size,'points per boot •',surfaces.length,'rake faces •',heels,'heel cues •',checked,'lamps')
