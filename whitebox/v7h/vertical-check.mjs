// Survey the assembled floor plates, not the exploded view or a hand-built
// stand-in. Run with node vertical-check.mjs [A K ...]. Lift H has its own swept-volume check.
import { build } from 'esbuild'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const cwd=fileURLToPath(new URL('.',import.meta.url))
const source=`
  export {construct,floors} from './model.js'
  export {routes,connect,place,threshold} from './assembly.js'
  export {Scene,Matrix4,Vector3,Box3} from 'three'
`
const bundle=await build({
  stdin:{contents:source,resolveDir:cwd},bundle:true,format:'esm',platform:'node',
  write:false,nodePaths:[resolve(cwd,'../../node_modules')]
})
const T=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const scene=new T.Scene()
T.construct(scene)
for(const f of Object.values(T.floors))T.place(f,0)
T.connect(scene)(true,0)
scene.updateMatrixWorld(true)

const solids=[]
const V=T.Vector3
const shape=new T.Box3(new V(-.5,-.5,-.5),new V(.5,.5,.5))
// Expand each bbox by 0.01 mm to absorb Float32 roundoff at flush seams.
// An oriented box encloses each cylinder as well, deliberately erring on the
// conservative side for slim rails and pipes. Retain the transform of ramps.
scene.traverseVisible(o=>{
  if(!o.isInstancedMesh)return
  const names=[]
  for(let node=o.parent;node!==scene;node=node.parent)if(node.name)names.unshift(node.name)
  const g=o.geometry
  g.computeBoundingBox()
  const size=g.boundingBox.getSize(new V()),mid=g.boundingBox.getCenter(new V())
  const local=new T.Matrix4().makeScale(size.x+.00002,size.y+.00002,size.z+.00002).setPosition(mid)
  for(let i=0;i<o.count;i++){
    const m=new T.Matrix4()
    o.getMatrixAt(i,m)
    m.premultiply(o.matrixWorld).multiply(local)
    assert(m.elements.every(Number.isFinite),'Non-finite matrix '+names.join('/')+' #'+i)
    if(!m.determinant())continue
    solids.push({
      bounds:shape.clone().applyMatrix4(m).expandByScalar(.00001),
      inv:m.invert().elements,
      id:names.join('/')+' '+g.type+' #'+i
    })
  }
})
// At each horizontal sample, intersect a vertical line with each local
// half-space. The inverse transform takes world [x,y,z] into [-.5,.5]^3.
function section(x,z,solid){
  const {min,max}=solid.bounds
  if(x<min.x||x>max.x||z<min.z||z>max.z)return null
  const e=solid.inv
  let lo=-Infinity,hi=Infinity
  for(let i=0;i<3;i++){
    const origin=e[i]*x+e[i+8]*z+e[i+12],dy=e[i+4]
    if(Math.abs(dy)<1e-9){
      if(Math.abs(origin)>.50001)return null
      continue
    }
    const a=(-.5-origin)/dy,b=(.5-origin)/dy
    lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))
    if(lo>hi)return null
  }
  return [lo,hi]
}

const fmt=p=>'('+p.toArray().map(n=>n.toFixed(3)).join(', ')+')'
const radius=.31,minimum=2.10,stride=.04
const offsets=[[0,0]]
for(const count of [12,24]){
  const r=radius*count/24
  for(let i=0;i<count;i++)offsets.push([r*Math.cos(i*2*Math.PI/count),r*Math.sin(i*2*Math.PI/count)])
}
const options=process.argv.slice(2)
const paths=Object.values(T.routes).filter(r=>r.tag!=='H').sort((a,b)=>a.tag.localeCompare(b.tag))
assert.equal(paths.length,11)
for(const key of options)assert(paths.some(r=>r.tag===key),'Unknown walking route '+key)
let total=0,failed=0,minHeight=Infinity
for(const {tag,path,a,b} of paths){
  if(options.length&&!options.includes(tag))continue
  const issues=new Map()
  let height=Infinity,walk=0,count=0,maxStep=0,previous
  function issue(text,p,o){
    const key=text+' '+(o?.id||'')
    if(!issues.has(key))issues.set(key,fmt(p)+(o?' bounds '+fmt(o.bounds.min)+' to '+fmt(o.bounds.max):''))
  }
  // K/N begin at the actual lower escalator comb. Their portal in the plan
  // describes a gallery or a wall cut, not the bottom of the flight.
  const points=path.map(p=>new V(...p))
  if(!['K','N'].includes(tag)&&T.threshold(a).distanceTo(points[0])>.015)
    issue('start differs from '+fmt(T.threshold(a)),points[0])
  if(T.threshold(b).distanceTo(points.at(-1))>.015)
    issue('finish differs from '+fmt(T.threshold(b)),points.at(-1))
  // Include the approach and exit floor inside each room. Escalators
  // already start behind the comb plate, N ends just past the handrails.
  const inside=(p,q,d=1.23)=>p.clone().addScaledVector(p.clone().sub(q).normalize(),d)
  if(!['K','N'].includes(tag))points.unshift(inside(points[0],points[1]))
  if(tag!=='N')points.push(inside(points.at(-1),points.at(-2)))
  for(let j=1;j<points.length;j++){
    const start=points[j-1],end=points[j],distance=start.distanceTo(end)
    walk+=distance
    const n=Math.max(1,Math.ceil(distance/stride))
    const box=new T.Box3().setFromPoints([start,end]).expandByVector(new V(radius,4,radius))
    const candidates=solids.filter(o=>box.intersectsBox(o.bounds))
    for(let k=0;k<=n;k++){
      const p=start.clone().lerp(end,k/n)
      const near=candidates.filter(({bounds:{min,max}})=>p.x>=min.x-radius&&p.x<=max.x+radius&&p.z>=min.z-radius&&p.z<=max.z+radius)
      count++
      let floor=-Infinity,support
      for(const o of near){
        const bounds=section(p.x,p.z,o)
        if(bounds&&bounds[1]<=p.y+.24&&bounds[1]>floor){floor=bounds[1];support=o}
      }
      if(!Number.isFinite(floor)||floor<p.y-.12){
        issue('missing support',p,support)
        previous=undefined
        continue
      }
      if(previous!==undefined){
        const step=Math.abs(floor-previous)
        maxStep=Math.max(maxStep,step)
        if(step>.221)issue('riser > 221 mm',p,support)
      }
      previous=floor
      // Over the body width a rising escalator can be up to two treads
      // higher. Ignore those fronts, but never omit the centreline.
      for(const [dx,dz] of offsets){
        const x=p.x+dx,z=p.z+dz
        for(const o of near){
          const bounds=section(x,z,o)
          if(!bounds||bounds[1]<=p.y+((dx||dz) ? .42 : .24))continue
          const clearance=Math.max(0,bounds[0]-floor)
          height=Math.min(height,clearance)
          if(clearance<minimum)issue('blocked clearance',new V(x,floor,z),o)
        }
      }
    }
  }
  total+=count
  minHeight=Math.min(minHeight,height)
  console.log(tag,walk.toFixed(2)+' m',count+' samples','clearance '+height.toFixed(3)+' m','max step '+maxStep.toFixed(3)+' m')
  for(const [key,value] of issues)console.error('  '+key+' at '+value)
  if(issues.size)failed++
}
console.log(solids.length+' solids · '+total+' stations · body radius '+radius+' m · minimum headroom '+minHeight.toFixed(3)+' m · '+failed+' failed')
if(failed)process.exitCode=1
