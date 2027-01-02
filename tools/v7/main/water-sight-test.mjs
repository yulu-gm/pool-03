// A pool seen through a doorway belongs to the reflected pass only if a
// portion of *that opening* and a portion of visible water share a ray.
// Compare the cheap polygon test against a dense set of real Rapier rays.
import {modules} from '../import.mjs'
import {groups} from '../cameras.mjs'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Frustum,Vector3,Matrix4,Box3,Ray} from 'three'
const {measure,frame,roomAt,physics,build,planeFor,waters}=await modules(`
  export {physics} from './src/v7/shared/physics'
  export {measure} from './src/v7/shared/survey'
  export * from './src/v7/shared/world'
  export {planeFor} from './src/v7/app/surfaces'
  export {waters} from './src/v7/main/pools/data'
  export {build} from './src/v7/main/pools'`)
const f=frame('P−1'),rig=await physics(),cam=new PerspectiveCamera(66,4/3,.032,126)
const survey=measure(build)
rig.add('P−1',survey)
// The walk controller has 224 mm of step clearance at the top of the
// training tank risers. An optical ray still hits the rendered concrete.
// Select those large horizontal boxes from the measured survey.
const slabBounds=survey.parts.flatMap(p=>{
  if(p.kind!=='box'||p.moving>=0||p.mat.bakeOnly||p.mat.shadow===false)return []
  const box=new Box3(new Vector3(-.5,-.5,-.5),new Vector3(.5,.5,.5)).applyMatrix4(p.matrix)
  const dim=box.getSize(new Vector3())
  return dim.x>1&&dim.z>1&&dim.y>1&&Math.abs(box.max.y)<.01?[box]:[]
})
assert(slabBounds.length)
const ray=new Ray(),pt=new Vector3(),hit=new Vector3()
function screened(x,y,z,u,v,w){
  if(Math.min(y,v)>=0)return false
  const d=ray.origin.set(x,y,z).distanceTo(pt.set(u,v,w))
  ray.direction.copy(pt).sub(ray.origin).normalize()
  return slabBounds.some(box=>ray.intersectBox(box,hit)&&ray.origin.distanceTo(hit)<d-.01)
}
const shots=groups['P−1']
const angles=process.argv.includes('--dense')?24:8
let tests=0,bad=0,passes=0,over=0,frames=0,total=0
const plane=new Frustum(),pv=new Matrix4()
const extras={
  throughA:[14.161,1.59,11.51,21.14,.4,9.14],
  abut:[10.01,1.59,11.51,17.74,.088,9.15],
  atGate:[15.106,1.59,1.401,3.4,0,0],
  near:[10,1.59,-6.58,4.4,.11,-5.4],
  poolDeck:[-21.53,1.61,-5.38,-20,.12,-16],
  south:[-19.973,1.57,-17.69,-20,-.4,-30],
}
try{
  for(const [name,q] of Object.entries({...shots,...extras})){
    const [x,y,z,tx,ty,tz, ,flags={}]=q
    const motion={drain:flags.drain||0}
    const room=roomAt('P−1',x,z),g={floor:'P−1',room,local:{x,z},motion,rig}
    rig.sync(motion)
    cam.position.set(...f.world(x,y,z))
    const points=[]
    for(const [id,w] of Object.entries(waters)){
      let h=w.level-(id==='well'?1.914*motion.drain:0)
      const range=Math.hypot(x-Math.max(w.l,Math.min(w.r,x)),z-Math.max(w.t,Math.min(w.b,z)))
      if(range>=20.998)continue
      const n=31
      for(let a=0;a<n;a++)for(let b=0;b<n;b++){
        const px=w.l+(.24+a)*(w.r-w.l)/n,pz=w.t+(.42+b)*(w.b-w.t)/n
        const [ax,,az]=f.world(px,h,pz)
        tests++
        if(screened(x,y,z,px,h+.025,pz))continue
        if(rig.line(cam.position.x,cam.position.y,cam.position.z,ax,f.oy+h+.025,az,.055,true))
          points.push(new Vector3(ax,f.oy+h,az))
      }
    }
    for(let k=-1;k<angles;k++){
      if(k<0)cam.lookAt(...f.world(tx,ty,tz))
      else cam.lookAt(...f.world(x+Math.sin(k*2*Math.PI/angles)*6,y-1,z+Math.cos(k*2*Math.PI/angles)*6))
      cam.updateMatrixWorld()
      const picked=planeFor(g,cam)
      plane.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
      const seen=points.filter(p=>plane.containsPoint(p)).length
      total+=seen
      if(k===-1&&['gauge04','tap','opening','sunlight','drained'].includes(name)){
        console.log(name,seen,picked?.h??'no water pass')
        assert.equal(!!picked,!['gauge04','tap'].includes(name))
      }
      if(seen>4&&!picked){bad++;console.log('Missed',name,k,seen,points.filter(p=>plane.containsPoint(p)).slice(0,2).map(p=>f.local(...p.toArray())))}
      if(picked&&!seen)over++
      passes+=+!!picked
      frames++
    }
  }
  console.log({tests,frames,passes,visible:total,bad,conservative:over})
  assert.equal(bad,0)
}finally{rig.dispose()}
