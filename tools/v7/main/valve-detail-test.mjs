// Check the installed shaft stack against the six measured guard volumes.
// --play reads actual scene-linear lamp returns on the lowest, cold main.
import assert from 'node:assert/strict'
import {Mesh,Raycaster,Vector3} from 'three'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {prepareTake} from '../reel.mjs'
import {installMeter} from './linear.mjs'

const {build,measure}=await modules(`
  export {build} from './src/v7/main/plant'
  export {measure} from './src/v7/shared/survey'
`)
const s=measure(build),near=(x,y)=>Math.abs(x-y)<1e-6
const marked=name=>s.parts.filter(p=>p.mat.mark?.key==='B1:'+name)
const covers=marked('bonnet'),heads=marked('fastener'),guards=s.solids.filter(b=>b.id==='pipe:valve')
const runs=s.parts.filter(p=>p.seg===24&&p.mat.axialStep)
const spokes=s.parts.filter(p=>p.mat.mat==='enamel'&&p.mat.axialStep&&p.seg<24&&near(Math.hypot(...p.matrix.elements.slice(0,3)),.028))
assert.equal(spokes.length,30)
for(const p of spokes){
  const e=p.matrix.elements,axis=Math.hypot(...e.slice(4,7))
  assert(axis>.25&&axis<.254&&axis/p.mat.axialStep>3)
}
assert.equal(covers.length,6)
assert.equal(heads.length,48)
assert.equal(guards.length,6)
assert.equal(runs.length,30)
assert(runs.every(p=>p.mat.mat===(p.matrix.elements[13]<2?'enamel':'steel')),'Missing room reflection')
// Each raised-output caged lamp has a front-aligned lens and a real
// 2.4 mm pressed shield. Keep the lens clear of the front return.
const headsUp=s.lights.filter(l=>l.id==='opal'&&near(l.y,2.783))
assert.equal(headsUp.length,4)
for(const l of headsUp){
  const sign=Math.sign(l.z-.35)
  const lens=s.parts.find(p=>{
    const e=p.matrix.elements
    return p.mat.mat==='lamp'&&near(e[12],l.x)&&near(e[13],l.y)&&near(e[14]+sign*.028,l.z)
  })
  assert(lens&&near(lens.mat.emit,4.2*l.power/1.1/.413))
  const hood=s.parts.find(p=>{
    const e=p.matrix.elements
    return near(e[12],l.x)&&near(e[13]-l.y,.0991)&&near(e[5],.0024)&&near(e[0],.407)&&
      (e[14]-l.z)*sign>0&&(e[14]-l.z)*sign<e[10]*.5
  })
  assert(hood&&hood.mat.shadow!==false)
}
// Every removed rear disc must still have a complete seat. Trace the
// actual twelve corners against each of the 48 installed cast necks.
const rings=s.parts.filter(p=>p.geometry&&near(Math.abs(p.matrix.elements[4]),.004)&&near(Math.abs(p.matrix.elements[1]),.052))
const collars=s.parts.filter(p=>p.geometry&&near(p.matrix.elements[0],.095)&&near(p.matrix.elements[5],.644))
assert.equal(rings.length,480)
assert.equal(collars.length,48)
const caster=new Raycaster(),origin=new Vector3()
const seats=collars.map(p=>{
  const mesh=new Mesh(p.geometry)
  mesh.matrixAutoUpdate=false;mesh.matrixWorld.copy(p.original)
  return mesh
})
let contacts=0
for(const ring of rings){
  const e=ring.original.elements,d=Math.sign(e[4])
  caster.ray.direction.set(-d,0,0)
  const seat=seats.find(m=>{
    const a=m.matrixWorld.elements
    return near(e[12]-a[12],d*.078)&&near(Math.hypot(e[13]-a[13],e[14]-a[14]),.289)&&
      near(m.geometry.boundingBox.getCenter(origin).x*d,.0535)
  })
  assert(seat)
  const g=ring.geometry,p=g.attributes.position,n=g.attributes.normal
  assert.equal(g.index.count,108)
  for(let j=0;j<p.count;j++){
    if(p.getY(j)>0)continue
    caster.ray.origin.fromBufferAttribute(p,j).applyMatrix4(ring.original)
    caster.ray.origin.x+=d*.005
    const hit=caster.intersectObject(seat,false)[0]
    assert(hit&&near(hit.distance,.005),'Unsupported flange washer')
    contacts++
  }
  const front=new Vector3().fromBufferAttribute(n,n.count-1).transformDirection(ring.original)
  assert(near(front.x,d),'Inward facing bearing surface')
}
assert.equal(contacts,5760)
let faces=0
for(const cover of covers){
  const m=cover.original.elements,[x,y,z]=m.slice(12,15),sign=Math.sign(m[10])
  const centred=s.parts.filter(p=>near(p.matrix.elements[12],x)&&near(p.matrix.elements[13],y))
  const zLocal=p=>(p.matrix.elements[14]-z)*sign
  const guard=guards.find(b=>near(b.x,x)&&near(b.y,y))
  assert(guard&&sign*guard.z<0)
  const shaft=centred.find(p=>p.seg===12&&p.mat.mat==='brass'&&near(p.matrix.elements[0]*sign,.052))
  const nut=centred.find(p=>p.geometry&&p.mat.mat==='brass'&&zLocal(p)>.4)
  const end=centred.find(p=>p.seg===14&&p.mat.mat==='steel'&&near(p.matrix.elements[0]*sign,.034))
  const thread=centred.find(p=>p.geometry&&p.mat.mat==='steel'&&near(p.matrix.elements[10]*sign,.178))
  assert(shaft&&nut&&end&&thread)
  const outer=zLocal(nut)+nut.matrix.elements[10]*sign/2
  assert(zLocal(shaft)+Math.abs(shaft.matrix.elements[6])*.5<outer-.005,'Spindle protrudes through slotted lock')
  assert(near(zLocal(end)-outer,.004),'Lock shoulder not seated')
  assert(zLocal(end)+Math.abs(end.matrix.elements[6])*.5<(guard.z-z)*sign+guard.d*.5)
  const seat=s.parts.filter(p=>{
    const e=p.matrix.elements
    return p.kind==='cyl'&&p.seg===12&&near(Math.hypot(e[12]-x,e[13]-y),.1537)&&near(e[0]*sign,.044)
  })
  const bolts=heads.filter(p=>near(Math.hypot(p.matrix.elements[12]-x,p.matrix.elements[13]-y),.1537)&&near(zLocal(p),.0435))
  assert.equal(seat.length,8)
  assert.equal(bolts.length,8)
  for(const p of bolts){
    const e=p.original.elements
    const washer=seat.find(w=>near(w.matrix.elements[12],e[12])&&near(w.matrix.elements[13],e[13]))
    assert(washer,'Missing load spreader')
    const h=Math.abs(washer.matrix.elements[6])*.5
    assert(near((e[14]-z)*sign,zLocal(washer)+h))
    assert(near(zLocal(washer)-h,cover.geometry.boundingBox.max.z))
  }
  const halves=s.parts.filter(p=>p.geometry?.type==='ExtrudeGeometry'&&p.original&&
    near(p.original.elements[12],x)&&near(p.original.elements[13],y)&&near((p.original.elements[14]-z)*sign,.47522))
  assert.equal(halves.length,2)
  for(const half of halves){
    const {min,max}=half.geometry.boundingBox
    assert(min.y>.0015&&min.y<.0017&&max.z-min.z>.004)
    assert((half.original.elements[14]-z)*sign+max.z<(guard.z-z)*sign+guard.d*.5)
    faces+=half.geometry.attributes.position.count/3
  }
  for(const p of [cover,nut,thread,...bolts]){
    const g=p.geometry
    faces+=(g.index?.count??g.attributes.position.count)/3
    for(const t of g.attributes.uv.array)assert(t>=0&&t<=1)
  }
}
assert(faces<8200,'Detailed pieces exceed the six-valve budget')
console.log('PASS ·',contacts,'supported washer corners · 6 slotted locks, 48 flush bolt stacks, 30 coated runs ·',faces,'detail triangles')
if(!process.argv.includes('--play'))process.exit()
const low=process.argv.includes('--low'),win=process.argv.includes('--win')
const target=process.argv.find(a=>a.startsWith('--target='))?.slice(9)||'dist/POOL-03-V7.html'
const browser=await launch()
try{
  const page=await browser.newPage({offline:true,viewport:{width:1152,height:864}})
  const failures=errors(page)
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  await page.goto(local(target)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:35000})
  await page.evaluate(installMeter)
  const returns=[]
  for(const [dx,power] of [[-.096,1],[-.048,1],[0,1],[.048,1],[.096,1],[0,0]]){
    const q=[8.552+dx,.927,3.404,9.078+dx,.721,4.756,0,{power,l0C:1}]
    const take=await page.evaluate(prepareTake,{floor:'B−2',name:'valve',q,zoom:2.12})
    assert.equal(take.room,'pipe')
    assert(Math.hypot(take.local.x-q[0],take.local.z-q[2])<.01)
    for(const mode of dx===0&&power?['clean','clay']:['clean']){
      const v=await page.evaluate(mode=>{
        const a=poolQA.draw(mode)
        let energy=0,xSum=0,ySum=0
        const region=[48,197,433,458]
        const {hot,patch:{pipe}}=inspectLight({pipe:region},false,(field,w,h)=>{
          const [left,top,right,bottom]=region.map(v=>Math.round(v*w/1152))
          for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
            const i=4*((h-1-y)*w+x)
            const luminance=field[i]*.244+field[i+1]*.672+field[i+2]*.084
            const weight=Math.max(0,luminance-.025)
            energy+=weight;xSum+=x*weight;ySum+=y*weight
          }
        })
        return {hot,peak:pipe.peak,mid:pipe.mid,energy,x:energy?xSum/energy:0,y:energy?ySum/energy:0,
          lost:a.lost,time:a.time,extra:a.passCount,programs:a.programs}
      },mode)
      assert(v.time===take.at&&!v.extra&&!v.lost&&!v.hot&&v.programs===take.programs)
      returns.push({dx,power,mode,...v})
    }
  }
  console.table(returns.map(({dx,power,mode,peak,mid,energy,x,y})=>({dx,power,mode,peak,mid,
    energy:+energy.toFixed(3),x:+x.toFixed(2),y:+y.toFixed(2)})))
  const glints=returns.filter(v=>v.mode==='clean'&&v.power)
  const [lit,clay,backup]=[glints[2],returns[3],returns.at(-1)]
  assert(lit.peak>4*backup.peak&&lit.peak>2*clay.peak,'Cold pipe lost its controlled glint')
  assert(glints.every(v=>v.energy>1&&v.peak<.85&&v.peak>3*v.mid))
  assert(glints.at(-1).x-glints[0].x>18,'Reflection locked to the camera')
  assert(Math.abs(glints.at(-1).y-glints[0].y)<5,'Highlight slipped off the barrel')
  assert.deepEqual(failures,[])
}finally{await browser.close()}
