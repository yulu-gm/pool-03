import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { Ray, Triangle, Vector3 } from 'three'
import { Joinery, k, PAPER } from '../../../src/galleria/kit.ts'
import { Ground } from '../../../src/v7/shared/body.ts'
import { WALKER } from '../../../src/v7/shared/space.ts'
import { navigation } from '../../../src/v7/shared/navigation.ts'
import { byId, hides, anchors } from '../../../src/v7/mall/upper/plan.ts'
import { shell } from '../../../src/v7/mall/upper/shell/index.ts'
import { tenants, paintTenants } from '../../../src/v7/mall/upper/tenants/index.ts'
import { shelters } from '../../../src/v7/mall/concourse/hides.ts'
import { upperHides } from '../../../whitebox/v7h/upperHides.js'
import { fronts } from '../../../whitebox/v7h/shelters.js'

function checkStudio(batches,blocks,lamps) {
  const dais=blocks.find(b=>b.id==='shop:bride:dais')
  const x=(dais.x0+dais.x1)/2,z=(dais.z0+dais.z1)/2
  // The skirt has a longer train than front. Measure the actual hem
  // against the vertex samples, including the floor behind the form.
  const hem=[],top=[]
  for(const {pos,normals,material,light} of batches)for(let i=0;i<pos.length/3;i++){
    const u=pos[3*i]-x,h=pos[3*i+1]-dais.top,v=pos[3*i+2]-z
    if(h>.02||Math.hypot(u,v)>dais.radius)continue
    if(material[4*i+3]===k.garment)hem.push([u,v,h])
    if(material[4*i+3]===k.cloth&&Math.abs(h)<1e-5&&normals[3*i+1]>.9&&light[2*i]<0)top.push([u,v])
  }
  assert(hem.length&&hem.every(([u,v,h])=>h>=0&&top.some(([a,b])=>
    (u-a)**2+(v-b)**2<.08**2)), 'unseated or undersampled hem')

  const a=new Vector3(),b=new Vector3(),c=new Vector3(),hit=new Vector3()
  // The lower returns on the wings can point the light sample into
  // the cloth even when both triangles have the right winding.
  const edge=blocks.find(b=>b.id.startsWith('shop:bride:tie:')).z0
  const face=new Vector3()
  let folds=0
  for(const {pos,normals,ix,material} of batches)for(let i=0;i<ix.length;i+=3){
    if(material[4*ix[i]+3]!==k.garment||pos[3*ix[i]+2]<edge)continue
    a.fromArray(pos,3*ix[i]);b.fromArray(pos,3*ix[i+1]);c.fromArray(pos,3*ix[i+2])
    Triangle.getNormal(a,b,c,face)
    assert(face.z<0,'folded or collapsed studio curtain')
    for(let j=i;j<i+3;j++)assert(face.dot(hit.fromArray(normals,3*ix[j]))>0,'inverted pleat normal')
    folds++
  }
  assert.equal(folds,4032+336+2016+2380,'curtain, hem, valance and wings')

  // The flags and stands must leave both modelling lights a clear
  // line to the bodice and petticoat, independent of the ceiling bank.
  const heads=blocks.filter(b=>b.id.startsWith('shop:bride:flash-head:'))
  const sides=new Set()
  for(let j=0;j<lamps.length;j+=8) {
    const eye=new Vector3().fromArray(lamps,j)
    if(!heads.some(q=>eye.x>=q.x0&&eye.x<=q.x1&&eye.z>=q.z0&&eye.z<=q.z1&&
      eye.y>=q.bottom&&eye.y<=q.top))continue
    sides.add(Math.sign(eye.x-x))
    for(const h of [.4,1.35]) {
      const d=new Vector3(x,dais.top+h,z).sub(eye)
      let nearest=d.length(),kind=-1
      const ray=new Ray(eye,d.normalize())
      for(const {pos,ix,material} of batches)for(let i=0;i<ix.length;i+=3) {
        a.fromArray(pos,3*ix[i]);b.fromArray(pos,3*ix[i+1]);c.fromArray(pos,3*ix[i+2])
        if(!ray.intersectTriangle(a,b,c,false,hit)||eye.distanceTo(hit)>=nearest)continue
        nearest=eye.distanceTo(hit)
        kind=material[4*ix[i]+3]
      }
      assert.equal(kind,k.garment,'blocked softbox at '+eye.x+' height '+h)
    }
  }
  assert.deepEqual(sides,new Set([-1,1]))
}

function checkCounters(batches,blocks){
  const hood=blocks.find(b=>b.id.startsWith('shop:food:case-hood:'))
  const centre=(hood.x0+hood.x1)/2,front=hood.z1-.0005,tol=1e-6
  const charts=new Set()
  let area=0,panes=0,previous
  for(const {pos,material,normals,uv,light} of batches)for(let i=0;i<pos.length/3;i+=4){
    const m=material[4*i+3]
    // The rolled pane shares both edges, and the shader maps 795 mm of
    // glass at constant scale, including the two straight runs.
    if(m===k.glass&&uv[2*i]===-3){
      const edge=j=>[...pos.slice(3*j,3*j+3),...normals.slice(3*j,3*j+3),...uv.slice(2*j,2*j+2)]
      if(previous)assert.deepEqual([edge(i),edge(i+1)],previous,'cold case seam')
      previous=[edge(i+3),edge(i+2)]
      const length=Math.hypot(pos[3*i+10]-pos[3*i+1],pos[3*i+11]-pos[3*i+2])
      assert(Math.abs(length/(uv[2*i+7]-uv[2*i+1])-.795)<.002,'cold case UV stretch')
      panes++
    }
    if(m!==k.enamel||normals[3*i+2]<.999||Math.abs(pos[3*i+2]-front)>tol||
      pos[3*i]<hood.x0||pos[3*i]>hood.x1||pos[3*i+1]<hood.bottom-tol||pos[3*i+1]>hood.top)continue
    // No hidden red samples behind the 346 x 66 mm control plate. A
    // single coarse chart here spreads its shadow across the whole hood.
    const x=pos[3*i]-centre,y=pos[3*i+1]-hood.bottom
    const w=pos[3*i+3]-pos[3*i],h=pos[3*i+7]-pos[3*i+1]
    assert(x+w<=-.803+tol||x>=-.457-tol||y+h<=.016+tol||y>=.082-tol,'covered enamel')
    const span=Math.max(light[2*i+4]-light[2*i],light[2*i+5]-light[2*i+1])
    assert(span>=Math.max(w,h)*(w>1?48:90),'under-sampled enamel')
    charts.add(light[2*i]+','+light[2*i+1])
    area+=w*h
  }
  assert(panes>=14,'coarse cold case')
  assert(charts.size>=4&&Math.abs(area-(1.714*.092-.346*.066))<1e-6,'missing fascia')
}

// Compare the tessellation, atlases, emitters and collider transforms in
// both assembly paths before tracing the routes. No browser or GPU needed.
function build(offline){
  const blocks=[],counts={},digest=createHash('sha256')
  const studio=[],food=[],paper=new Map()
  const g=new Joinery((batch,glass)=>{
    const {tag,pos,material,normals,uv,ix,light}=batch
    if(!offline&&!glass&&tag==='tenant:bride')studio.push(batch)
    if(!offline&&tag==='tenant:food')food.push(batch)
    const n=pos.length/3
    assert(n<=65535 && ix.every(i=>i>=0&&i<n))
    assert.equal(normals.length,n*3)
    assert.equal(material.length,n*4)
    assert.equal(uv.length,n*2)
    assert.equal(light.length,n*2)
    digest.update(tag+' '+glass)
    counts[tag]=(counts[tag]??0)+ix.length/3
    for(const list of [pos,material,normals,uv,ix,light]) {
      assert(list.every(Number.isFinite),tag)
      digest.update(new Float32Array(list))
    }
    for(let i=0;i<n;i++) {
      const m=material[i*4+3]
      if(m===k.print||m===k.neon)for(const j of [0,1])
        assert(uv[2*i+j]>0&&uv[2*i+j]<1,tag+' UV')
      if(m===k.print){
        const id=[uv[2*i]*PAPER-.5,uv[2*i+1]*PAPER-.5].join()
        if(!paper.has(id))paper.set(id,new Set())
        paper.get(id).add(tag)
      }
      assert(Math.abs(Math.hypot(...normals.slice(i*3,i*3+3))-1)<1e-5,tag+' normal '+i)
    }
  },offline)
  g.density=10
  const slices=Array.from(tenants(g,{block:b=>blocks.push(b)})).length
  g.group('end')
  if(!offline){
    checkStudio(studio,blocks,g.lampData)
    checkCounters(food,blocks)
  }
  const ids=new Set(blocks.map(b=>b.id))
  assert.equal(ids.size,blocks.length)
  for(const b of blocks)assert(b.x1>b.x0&&b.z1>b.z0&&b.top>b.bottom,b.id)
  const plates=[...g.plates.values()]
  assert(plates.every(p=>p.key.startsWith('t2:')))
  for(const [id,rooms] of Object.entries({slip:['bride'],grillSlip:['food','kitchen'],iceSlip:['food'],dinerSlip:['diner']})){
    const {x,y}=g.plates.get('t2:'+id)
    assert.deepEqual(paper.get([x,y].join()),new Set(rooms.map(r=>'tenant:'+r)),id+' in wrong shop')
  }
  const pixels=plates.reduce((a,p)=>a+p.w*p.h,0)
  const tris=Object.values(counts).reduce((a,b)=>a+b,0)
  assert(tris<140000&&pixels<2500000,'M2 tenant budget')
  assert(g.lampData.every(Number.isFinite)&&g.chartData.every(Number.isFinite))
  return {blocks,counts,tris,pixels,slices,plates,lamps:g.lampData,hash:digest.digest('hex')}
}
const live=build(false)
assert.deepEqual(build(true),live)
// Exercise all generated artwork keys. The deterministic print commands
// must have finite geometry and balance local transforms in the atlas.
function paint({key,w,h}){
  let depth=0
  const hash=createHash('sha256')
  const text=[]
  const context=new Proxy({},{
    get:(_,method)=>(...args)=>{
      assert(args.every(a=>typeof a!=='number'||Number.isFinite(a)),key+' '+method)
      if(method==='drawImage'){
        const [sheet,x,y,u,v]=args
        assert(x>=0&&y>=0&&x+u<=sheet.width&&y+v<=sheet.height,'Missing studio exposure '+key)
      }
      if(method==='save')depth++
      if(method==='restore')assert(--depth>=0,key+' unbalanced restore')
      if(method==='fillText')text.push(args[0])
      hash.update(JSON.stringify([method,...args]))
      return context
    },
    set:(_,property,value)=>{
      hash.update(property+':'+(value===context?'gradient':value))
      return true
    }
  })
  paintTenants(context,key,w,h,{width:1024,height:304})
  if(key.endsWith('Slip')){
    const rows=text.filter(s=>/\d\.\d\d$/.test(s))
    const cents=s=>Math.round(100*Number(s.split(' ').at(-1)))
    assert(rows.length>=3&&rows.at(-1).startsWith('TOTAL'),key+' missing bill')
    assert.equal(rows.slice(0,-1).reduce((sum,s)=>sum+cents(s),0),cents(rows.at(-1)),key+' wrong total')
  }
  assert.equal(depth,0,key+' unbalanced save')
  return hash.digest('hex')
}
for(const plate of live.plates)assert.equal(paint(plate),paint(plate),plate.key)
const blocks=[...live.blocks],supports=[]
const survey={block:b=>blocks.push(b),support:p=>supports.push(p)}
const structure=new Joinery(()=>{})
Array.from(shell(structure,survey))
shelters(structure,survey,hides)
const ground=new Ground({blocks,supports})
const probes={
  bride:[anchors.bride,[23.7,-1.2],[23.12,2.442],[24.48,1.786],[25.953,-4.715]],
  food:[[-21.05,2.85],[-22.542,-3.937],[-19.062,-3.937]],
  diner:[[-21.8,-19.50],[-23.086,-22.11],[-15.68,-18.733]],
  pantry:[[-25.925,-11.413]],
  kitchen:[[-20.45,-12.526],[-17.17,-10.85]]
}
const stats={pairs:0,approaches:0,passes:0,metres:0}
for(const [id,points] of Object.entries(probes)){
  const room=byId[id]
  const doors=room.doors.map(d=>[d.x,d.z])
  const h=upperHides.find(q=>q.room===id)
  const targets=[...doors,...points,...(h?fronts(h):[])]
  for(const [height,radius] of [[WALKER.height,WALKER.radius],[2.1,.316]]) {
    const bounds={x0:room.l,x1:room.right,z0:room.t,z1:room.b}
    // Use a separate 20 cm raster per shop so an external shortcut
    // cannot conceal a blockage. upper-reach checks the full patrol grid.
    const nav=navigation(ground,bounds,height,radius,.20,()=>0)
    for(const [i,p] of targets.entries()){
      const hit=ground.hit(p[0],p[1],0,height,radius)
      assert(!hit,id+' '+p+' blocked by '+hit?.id)
      for(const q of doors.slice(0,i)){
        const label=id+' '+p+' to '+q
        const path=nav.route(p,q)
        assert(path,label+' blocked')
        for(const leg of [path,[...path].reverse()]){
          const feet={x:leg[0][0],z:leg[0][1],y:0}
          for(const [j,[x,z]] of leg.entries())if(j>0){
            assert(nav.clear(leg[j-1],[x,z]),label+' not clear')
            assert(x>=room.l-.001&&x<=room.right+.001&&z>=room.t-.001&&z<=room.b+.001,label+' left room')
            const dx=x-feet.x,dz=z-feet.z
            stats.metres+=Math.hypot(dx,dz)
            if(radius===WALKER.radius)ground.move(feet,dx,dz,height)
            else {
              const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.045))
              for(let i=0;i<steps;i++)
                assert(ground.step(feet,feet.x+dx/steps,feet.z+dz/steps,height,radius),label+' entity clipped')
            }
            assert(Math.hypot(x-feet.x,z-feet.z)<.001,label+' drifted')
          }
          if(i<doors.length)stats.pairs++
          else stats.approaches++
        }
      }
    }
  }
  if(h)for(const [x,z] of fronts(h)) {
    const p={x,z,y:0}
    ground.move(p,0,2*(h.z-z),.84)
    assert(Math.abs(p.z+z-2*h.z)<.001,h.name+' crawl')
    assert(!ground.hit(p.x,p.z),h.name+' rise')
    stats.passes++
  }
}
function checkContact([x,z],[dx,dz],id) {
  const label=id+' from '+[x,z]+' toward '+[dx,dz]
  assert(!ground.hit(x,z),label+' start blocked')
  const p={x,z,y:0}
  ground.move(p,dx,dz)
  assert(!ground.hit(p.x,p.z),label+' clipped')
  assert(Math.hypot(x+dx-p.x,z+dz-p.z)>.08,label+' not stopped')
  const b=ground.hit(p.x+Math.sign(dx)*.05,p.z+Math.sign(dz)*.05)
  assert(b?.id.includes(id),label+' hit '+b?.id)
}
const contact=[
  [[24.478,.62],[0,-1.21],'tripod-brace'],
  [[24.478,1.78],[0,1.6],'dais'],
  [[-21.62,-9.34],[0,1.51],'chiller'],
  [[-21.62,-12.49],[0,-1.82],'wash'],
  [[-22.542,-3.94],[0,-1.12],'counter'],
]
for(const test of contact)checkContact(...test)

// From the two service positions and each gap between booths, walk into
// the counter, table edge and both seats. Check the actual first blocker.
const dining=[
  [probes.food[1],[0,-1.16],'food:counter:'],
  [probes.food[2],[0,-1.16],'food:counter:']
]
for(let j=0;j<3;j++){
  const x=-25.35+(j+.5)*4.578
  for(const dir of [-1,1]){
    dining.push([[x,-22.15],[dir*1.5,0],'diner:slab:'])
    for(const s of [-1,1])dining.push([[x,-22.15+1.18*s],[dir*1.5,0],'diner:bench:'])
  }
}
for(const test of dining)checkContact(...test)
stats.diningContacts=dining.length

// Both guards admit a view through glass. The opaque query must still hit
// the pane, and an ordinary low ray must stop on the metal well beneath it.
stats.diningRays=0
for(const x of [-22.02,-19.566]){
  const a=[x,-3.937],b=[x,-5.54]
  for(const [height,opaque,visible] of [[1.32,false,true],[1.32,true,false],[1.064,false,false]]){
    assert.equal(ground.sight(a,b,height,opaque),visible,'case at '+x+' height '+height+' opaque '+opaque)
    stats.diningRays++
  }
}
stats.metres=+stats.metres.toFixed(1)
console.log({triangles:live.tris,byRoom:live.counts,slices:live.slices,blocks:live.blocks.length,
  lamps:live.lamps.length/8,plates:live.plates.length,pixels:live.pixels,...stats})
