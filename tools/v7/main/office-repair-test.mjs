// Millimetre checks on the assembled office. Use the installed transforms
// on both sides of the corridor, including the mirrored south returns.
import assert from 'node:assert/strict'
import {Box3,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {modules} from '../import.mjs'
const {build,measure,ghost,jointVisible,castsMesh}=await modules(`
  export {build} from './src/v7/main/office'
  export {ghost} from './src/v7/main/craft/records'
  export {measure,jointVisible} from './src/v7/shared/survey'
  export {castsMesh} from './src/v7/shared/charts'
`)
const bounds=p=>new Box3().setFromArray([-.5,-.5,-.5,.5,.5,.5]).applyMatrix4(p.matrix)
const close=(a,b)=>Math.abs(a-b)<.0001
const near=(a,b)=>assert(close(a,b),a+' vs '+b)
const {parts}=measure(build)
const fronts=parts.filter(p=>p.kind==='box'&&p.matrix.elements[13]<=1.16)
  .map(p=>({m:p.mat.mat,...bounds(p)}))
const turns=[[4.64,0,1],[7.5,0,-1],[7.5+26/6,0,1],[20.5-26/6,0,-1],
  [7.5+.34*26/6,2.4,1],[7.5+26/6,2.4,-1]]
let shoes=0
for(const [x,z,d] of turns){
  const aisle=b=>z?z-b.min.z:b.max.z
  const back=b=>z?z-b.max.z:b.min.z
  const inside=b=>d>0?b.min.x:b.max.x
  const open=b=>d>0?b.max.x:b.min.x
  const rail=fronts.find(b=>b.m==='wood'&&close(b.max.y,.904)&&Math.abs(open(b)-x)<.02)
  const collar=fronts.find(b=>close(b.max.y,.9265)&&Math.abs(open(b)-x)<.01&&close(aisle(b),.124))
  assert(rail&&collar,'Missing end post '+[x,z])
  const crimp=fronts.find(b=>close(b.min.y,.856)&&close(open(b),open(rail))&&close(aisle(b),.12329))
  assert(crimp,'Missing cap '+[x,z])
  near(inside(collar),open(rail))
  near(aisle(rail),back(crimp))
  near(aisle(rail),.121)
  const folds=fronts.filter(b=>b.m==='enamel'&&close(b.min.y,.015)&&close(b.max.y,.129)
    &&b.max.x-b.min.x>.06&&Math.abs(open(b)-x)<.2&&close(back(b),z?.0895:.091))
  if(collar.m==='brass'){
    assert.equal(folds.length,1)
    const base=fronts.find(b=>b.m==='rubber'&&close(aisle(b),back(folds[0]))&&close(open(b),x))
    assert(base&&base.max.y>folds[0].max.y)
    shoes++
  }else assert.equal(folds.length,0)
}
assert.equal(shoes,2)
const end=turns[4][0]
const oak=fronts.filter(b=>b.m==='wood'&&close(b.max.y,1.15)&&b.min.x>=7.5-.0001&&b.max.x<end+.001)
  .sort((a,b)=>a.min.x-b.min.x)
assert.equal(oak.length,2)
near(oak[1].max.x,end)
near(oak[1].min.x-oak[0].max.x,.0013)
const plugs=parts.filter(p=>p.kind==='cyl'&&p.mat.mat==='wood'&&close(p.matrix.elements[13],1.14958))
assert.equal(plugs.length,4)
for(const p of plugs){
  const b=bounds(p)
  assert(oak.some(q=>b.min.x>q.min.x&&b.max.x<q.max.x&&b.min.z>q.min.z&&b.max.z<q.max.z&&b.min.y<q.max.y))
  near(b.max.y,1.15024)
}

// The folded cap must read from above and from both approaches.
const guard=parts.find(p=>p.kind==='mesh'&&p.mat.mat==='brass'&&close(p.original.elements[12],end))
assert(guard)
const cap=new Mesh(guard.geometry,new MeshBasicMaterial())
cap.matrixWorld.copy(guard.original)
function probe(start,dir){
  const hits=new Raycaster(new Vector3(...start),new Vector3(...dir).normalize()).intersectObject(cap,false)
  assert(hits.length,'open folded edge '+start)
  return hits[0].point
}
near(probe([end-.023,1.4,2.38],[0,-1,0]).y,1.1515)
near(probe([end+.2,1.13,2.38],[-1,0,0]).x,end+.0035)
for(const d of [-1,1])near(probe([end-.017,1.131,2.4+d*.21],[0,0,-d]).z,2.4+d*.093)
const arc=probe([end+.101,1.249,2.36],[-1,-1,0])
assert(arc.x>end&&arc.x<end+.0035&&arc.y>1.146&&arc.y<1.1515)

// Check all 36 catches and 36 grips from the same coordinate frame as
// the existing collision planes. A front-facing ray must see real metal
// on each part. Neither replacement rods nor the label can be left in
// the doorway when the NIGHT drawer changes to the dispatch door.
const room=measure(ghost),material=new MeshBasicMaterial()
const night=room.parts.find(p=>p.mat.mark?.key==='filing:tray9')
assert(night&&room.joints[night.moving]?.hide)
const sides=room.parts.filter(p=>p.kind==='mesh'&&p.mat.mat==='steel')
let castings=0,retrofitted=0,casters=0
for(let i=0;i<9;i++)for(let j=0;j<4;j++){
  const x=6.73+1.444*i,y=.116+(j+.5)*.5775
  const drawer=sides.filter(p=>close(p.matrix.elements[12],x)&&Math.abs(p.matrix.elements[13]-y)<.08)
  assert.equal(drawer.length,2)
  for(const p of drawer){
    const b=bounds(p),body=b.max.y<y
    assert(b.max.z<=-9.11&&b.min.z>=-9.1541)
    if(castsMesh(p)){
      const pan=room.parts.find(q=>q.kind==='box'&&close(q.matrix.elements[12],x)&&close(q.matrix.elements[13],y)
        &&close(bounds(q).max.z,-9.153))
      assert(i!==5&&pan&&pan.mat.density>=40)
      casters++
    }
    if(i===5){
      assert.equal(p.moving,night.moving)
      const motion=room.joints[p.moving]
      assert(jointVisible(motion,.499)&&!jointVisible(motion,.5))
    }else assert.equal(p.moving,-1)
    const start=new Vector3(x,y+(body?-.039:.026),-9)
    const mesh=new Mesh(p.geometry,material)
    mesh.matrixWorld.copy(p.original)
    const hit=new Raycaster(start,new Vector3(0,0,-1)).intersectObject(mesh,false)
    assert(hit.length&&hit[0].face.normal.z>.7)
    near(hit[0].point.z,b.max.z)
    if(body){
      const legs=room.parts.filter(q=>Math.abs(Math.abs(q.matrix.elements[12]-x)-.124)<.0001&&close(q.matrix.elements[13],y-.039))
      assert.equal(legs.length,2)
      for(const q of legs){
        const foot=bounds(q)
        if(castsMesh(p))assert(q.mat.density*(foot.max.x-foot.min.x)>3)
        assert(foot.min.z<=-9.153&&foot.max.z>=b.min.z&&q.moving===p.moving)
      }
      retrofitted+=+(b.min.z< -9.14)
    }else near(b.min.z,-9.153)
    castings++
  }
}
assert.equal(retrofitted,4)
assert.equal(casters,8)
console.log('PASS',turns.length,'rail ends,',shoes,'impact shoes,',plugs.length,
  'plugs,',castings,'facing parts,',retrofitted,'replacement grips,',casters,'fixed shadow silhouettes')
