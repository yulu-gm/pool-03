// Survey both vestibules and the whole vertical void in the assembled model.
// The whitebox draws the cars at the top. Verify the parked rear door against
// its actual animation, and the lower sill separately from the parked floor.
import {build} from 'esbuild'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const cwd=fileURLToPath(new URL('.',import.meta.url))
const bundle=await build({
  stdin:{contents:`
    export {construct,motion,floors} from './model.js'
    export {routes,threshold,connect,place} from './assembly.js'
    export {Scene,Matrix4,Box3,Vector3} from 'three'
  `, resolveDir:cwd}, bundle:true,format:'esm',platform:'node',write:false,
  nodePaths:[resolve(cwd,'../../node_modules')]
})
const T=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const V=T.Vector3, scene=new T.Scene()
T.construct(scene)
for(const f of Object.values(T.floors))T.place(f,0)
const structure=T.connect(scene)
structure(true,0)
function instances(){
  scene.updateMatrixWorld(true)
  const solids=[]
  scene.traverseVisible(o=>{
    if(!o.isInstancedMesh)return
    const names=[]
    for(let p=o.parent;p!==scene;p=p.parent)if(p.name)names.unshift(p.name)
    o.geometry.computeBoundingBox()
    const m=new T.Matrix4()
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,m);m.premultiply(o.matrixWorld)
      const box=o.geometry.boundingBox.clone().applyMatrix4(m)
      solids.push({box,id:names.join('/')+' '+o.geometry.type+' #'+i})
    }
  })
  return solids
}
const closed=instances()
T.motion('rear',1)
const open=instances()
const overlapping=(solids,box)=>solids.filter(o=>o.box.intersectsBox(box))
const at=(p,r,y0,y1)=>new T.Box3(new V(p.x-r,p.y+y0,p.z-r),new V(p.x+r,p.y+y1,p.z+r))
const report=items=>items.slice(0,4).map(o=>o.id+' '+o.box.min.toArray()+' .. '+o.box.max.toArray()).join('\n')
for(const tag of ['H']){
  const route=T.routes[tag],path=route.path.map(p=>new V(...p))
  assert(T.threshold(route.a).distanceTo(path[0])<.001,tag+' entry threshold')
  assert(T.threshold(route.b).distanceTo(path.at(-1))<.001,tag+' exit threshold')
  const drop=path.findIndex((p,i)=>i>0&&p.y<path[i-1].y)
  const top=path[drop-1],bottom=path[drop]
  assert.equal(top.x,bottom.x);assert.equal(top.z,bottom.z)
  // Recover the actual parked floor by its overlap with the top landing.
  // Side dimensions and floor thickness come from the model, not the plan.
  const parked=open.filter(({id,box})=>
    id.startsWith('H+2/front BoxGeometry')&&
    box.containsPoint(new V(top.x,top.y-.08,top.z))&&
    Math.abs(box.max.y-top.y)<.001&&box.min.y>top.y-.43)
  assert.equal(parked.length,1,tag+' missing parked floor')
  const deck=parked[0].box, size=deck.getSize(new V())
  assert(size.x>2.3&&size.z>2.3,tag+' undersized cabin')
  const stroke=bottom.clone().sub(top)
  const cabin=deck.clone()
  cabin.max.y+=2.53
  const travel=cabin.clone().union(cabin.clone().translate(stroke)).expandByScalar(-.0001)
  const moving=open.filter(({box,id})=>id.startsWith('H+2/front ')&&
    cabin.clone().expandByScalar(.0001).containsBox(box))
  const intruders=overlapping(open,travel).filter(o=>!moving.includes(o))
  assert(!intruders.length,tag+' obstructed shaft\n'+report(intruders))
  // Compare the projected clearance volume with the animated production models.
  for(const t of [.2,.5,.8,1]){
    const center=top.clone().lerp(bottom,t)
    structure.cabin(tag,center.y)
    const model=instances()
    const berthed=model.filter(({box})=>box.containsPoint(new V(center.x,center.y-.08,center.z))&&Math.abs(box.max.y-center.y)<.001)
    assert.equal(berthed.length,1,tag+' missing moving car deck '+t)
    assert(berthed[0].box.getSize(new V()).distanceTo(size)<1e-4,tag+' deck size mismatch')
    assert.equal(overlapping(model,at(center,.60,.15,2.1)).length,0,tag+' blocked cab interior')
  }
  const lowered=instances()
  structure.cabin(tag,top.y)
  // Extend each end into the room by 1.25 m so an opening covered by a
  // cabinet or a wall on the inside fails, even with perfect endpoints.
  const outward=(p,q)=>p.clone().add(p.clone().sub(q).normalize().multiplyScalar(1.25))
  path.unshift(outward(path[0],path[1]))
  path.push(outward(path.at(-1),path.at(-2)))
  let samples=0,minHead=Infinity
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i]
    if(a.y!==b.y)continue
    const axis=new V().subVectors(b,a).normalize()
    const vicinity=overlapping(a.y===top.y?open:lowered,new T.Box3().setFromPoints([a,b]).expandByVector(new V(.64,4,.64)))
    const n=Math.ceil(a.distanceTo(b)/.025)
    for(let j=0;j<=n;j++){
      const p=a.clone().lerp(b,j/n)
      const body=at(p,.6,.15,2.10)
      const collision=overlapping(vicinity,body)
      assert(!collision.length,tag+' blocked at '+p.toArray()+'\n'+report(collision))
      for(const side of [-.6,0,.6]){
        const u=p.x+axis.z*side,v=p.z-axis.x*side
        let floor=false
        for(const {box:{min,max}} of vicinity){
          if(u<min.x-1e-5||u>max.x+1e-5||v<min.z-1e-5||v>max.z+1e-5)continue
          if(min.y>p.y+.15)minHead=Math.min(minHead,min.y-p.y)
          if(Math.abs(max.y-p.y)<.1)floor=true
        }
        assert(floor,tag+' unsupported at '+[u,p.y,v])
      }
      samples++
    }
  }
  if(tag==='H'){
    const rear=at(new V(top.x,top.y,deck.max.z-.26),.6,.17,2.1)
    assert(overlapping(closed,rear).length>0,'H rear door is already open')
    const blocked=overlapping(open,rear)
    assert(!blocked.length,'H rear door blocks exit\n'+report(blocked))
  }
  console.log(tag, samples+' stations, 1.20 m wide, '+minHead.toFixed(3)+' m headroom; clear vertical void '+
    size.x.toFixed(2)+' × '+size.z.toFixed(2)+' m, '+(top.y-bottom.y).toFixed(2)+' m travel'+(tag==='H'?'; rear door opens':''))
}
