import assert from 'node:assert/strict'
import {modules} from '../import.mjs'
const {physics,measure,flights,office,frame,links,rooms,circuits}=await modules(`
  export {physics} from './src/v7/shared/physics'
  export {measure} from './src/v7/shared/survey'
  export * from './src/v7/shared/world'
  export {build as office} from './src/v7/main/office'
  export {build as flights} from './src/v7/main/flights'
`)
const scene=await physics()
const floor=frame('L0')
const start=([x,y,z])=>({x,y,z,yaw:0,pitch:0})
try{
  scene.add('L0',measure(office));scene.add('flights',measure(flights))
  scene.sync({})
  const p=start(floor.world(29,0,1.2))
  scene.move(p,2.6,0)
  assert(p.x< -12.34,'C door leaks while latched')
  scene.sync({C:1,D:1,E:1})
  let checks=0,greatest=0
  for(const t of ['A','B','C','D','E','F']){
    let len=0
    for(const reverse of [false,true]){
      const path=links[t].path.slice()
      if(reverse)path.reverse()
      const visitor=start(path[0])
      for(let j=1;j<path.length;j++){
        const a=path[j-1],b=path[j],d=Math.hypot(a[0]-b[0],a[2]-b[2]),n=Math.ceil(d/.04)
        len+=d
        for(let k=1;k<=n;k++){
          const x=a[0]+(b[0]-a[0])*k/n,z=a[2]+(b[2]-a[2])*k/n,y=visitor.y
          const ground=scene.move(visitor,x-visitor.x,z-visitor.z)
          checks++
          greatest=Math.max(greatest,Math.abs(visitor.y-y))
          assert(ground&&Math.hypot(visitor.x-x,visitor.z-z)<.005&&Math.abs(visitor.y-y)<=.221,
            t+' '+reverse+' segment '+j+' '+[x,z]+' blocked at '+JSON.stringify(visitor))
        }
        assert(Math.abs(visitor.y-b[1])<.221,t+' grade mismatch')
      }
      assert(Math.abs(visitor.y-path.at(-1)[1])<.01,t+' threshold mismatch')
    }
    console.log(t,(len/2).toFixed(2),'m each way')
  }
  const a=start(floor.world(-12.3,0,1.2))
  scene.move(a,0,9.6)
  assert(Math.abs(a.z-10.8)<.005,'Failed a physical L0 doorway')
  scene.move(a,0,9)
  assert(a.z<15.2&&a.z>14,'Wall tunnelling')
  console.log('Rapier A–F both ways',checks,'positions, highest rise',greatest.toFixed(4),'m, solids',scene.count)
  scene.remove('flights');scene.remove('L0')
  assert.equal(scene.count,0)
}finally{scene.dispose()}
