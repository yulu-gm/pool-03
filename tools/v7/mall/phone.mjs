// Physical booth test. Assemble with the production panels and feed real
// receiver transforms through the moving steel cord and the keypad.
import * as T from 'three'
import assert from 'node:assert/strict'
import { Joinery } from '../../../src/galleria/kit.ts'
import { payphone,phone } from '../../../src/v7/mall/concourse/phone.ts'
import { telephone } from '../../../src/v7/mall/concourse/receiver.ts'
import { look,views } from '../../../src/v7/mall/views.ts'
import { initial,smooth } from '../../../src/v7/mall/gameplay/state.ts'
const buffers=new Map(),nodes=new Map()
const g=new Joinery(q=>{
  const buffer=new T.BufferGeometry()
  buffer.setAttribute('position',new T.Float32BufferAttribute(q.pos,3))
  buffer.setAttribute('normal',new T.Float32BufferAttribute(q.normals,3))
  buffers.set(q.tag,buffer)
})
payphone(g,{block:()=>{}})
g.group('end')
g.dynamic=true
const part=(name,draw)=>{
  const node=new T.Group()
  nodes.set(name,node)
  g.group(name)
  draw(g)
  g.group('end')
  node.add(new T.Mesh(buffers.get(name)))
  return node
}
const buttons=buffers.get('phone:keypad')
const move=telephone(part,buttons)
const keys=buttons.getAttribute('position')
const home=keys.array.slice()
const receiver=nodes.get('phone:receiver')
const cable=buffers.get('phone:armour')
const pos=cable.getAttribute('position'),normal=cable.getAttribute('normal')
const state=initial()
const vector=new T.Vector3(),point=new T.Vector3(),last=new T.Vector3(),anchor=new T.Vector3()
let frames=0,peak=0,min=Infinity,error=0
function sweep(p,dt,amount){
  state.receiver=amount
  move(dt,p,state)
  const n=pos.count/32
  let length=0
  for(let i=0;i<=n;i++){
    point.set(0,0,0)
    for(let j=0;j<8;j++){
      const k=Math.min(i,n-1)*32+j*4+(i===n?3:0)
      point.add(vector.fromBufferAttribute(pos,k))
      assert(Math.abs(vector.fromBufferAttribute(normal,k).length()-1)<.001)
    }
    point.multiplyScalar(1/8)
    assert(point.y>.02 && (point.z>.803 || point.y>.906),'Cord in shelf '+point.toArray())
    if(i===0){
      anchor.set(0,-.246,-.022).applyQuaternion(receiver.quaternion).add(receiver.position)
      anchor.x-=phone.x
      anchor.z-=phone.z
      error=Math.max(error,point.distanceTo(anchor))
    }else length+=point.distanceTo(last)
    last.copy(point)
  }
  peak=Math.max(peak,length)
  min=Math.min(min,length)
  assert(point.distanceTo(vector.set(-.082,1.113,.429))<.00001)
  frames++
}
for(const dt of [1/60,1/30,.08]){
  for(const pose of [views.phone,look(-35.91,-4.2,-35.45,-5),look(-34.92,-3.39,-35.45,-5)]){
    for(let i=0;i<4.25/dt;i++){
      const t=dt*i
      sweep(pose,dt,smooth(0,.45,t)*(1-smooth(2.38,2.86,t)))
    }
  }
}
assert(error<.00001,'Free end of cord no longer attached')
assert(peak/min<1.06,'Excessive cord extension '+peak/min)
for(const [i,k] of [10,3,0].entries()){
  state.dial=i*.152+.065
  move(.01,views.phone,state)
  const moved=new Set()
  for(let j=0;j<keys.count;j++){
    const travel=home[j*3+2]-keys.getZ(j)
    if(travel>.0001){
      assert(Math.abs(travel-.009)<.00001)
      const column=Math.round((keys.getX(j)-phone.x-.077)/.052)+1
      const row=Math.round((1.45-keys.getY(j))/.052)
      moved.add(row*3+column)
    }
  }
  assert.deepEqual([...moved],[k])
}
state.dial=-1
move(0,views.phone,state)
assert.deepEqual(keys.array,home)
console.log('West phone',frames,'frames, lead length',min.toFixed(3),'–',peak.toFixed(3),'m, ferrule error',(error*1000).toFixed(4),'mm. Key travel 041, 9 mm each')
