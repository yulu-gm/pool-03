// Check the hinge and both illumination endpoints on each office door
// and each locker leaf. Film the reverse of C from D in both pipelines.
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {installMeter} from './linear.mjs'
const {measure,charts,jointMatrix,Matrix4,build,stairs,hides}=await modules(`
  export {hides} from './src/v7/shared/world'
  export {measure,jointMatrix} from './src/v7/shared/survey'
  export {charts} from './src/v7/shared/charts'
  export {Matrix4} from 'three'
  export {build} from './src/v7/main/office'
  export {build as stairs} from './src/v7/main/flights'
`)
const s=measure(build),a=charts(s),peer=measure(stairs)
const swings=s.joints.filter(j=>j.swingLight)
const doors=swings.filter(j=>['C','D','ghostcloth'].includes(j.key))
assert.equal(doors.length,6)
for(const key of ['C','D','ghostcloth'])for(const side of [-1,1]){
  const leaf=doors.filter(j=>j.key===key&&Math.sign(j.pivot[0])===side)
  assert.equal(leaf.length,1,key+' hinge '+side)
  assert.deepEqual(leaf[0].turn,[0,-side*(key==='ghostcloth'?1.502:1.557),0])
}

// One physical leaf and one overlay per side. The overlay carries both
// faces' wear and uses the same world hinge without duplicating a collider.
const lockers=hides.filter(h=>h.kind==='locker')
assert.equal(lockers.length,2)
assert.equal(swings.length-doors.length,8)
for(const h of lockers)for(const side of [-1,1]){
  const pair=swings.filter(j=>j.key===h.id&&Math.sign(j.pivot[0])===side)
  assert.equal(pair.length,2,h.id+' hinge '+side)
  assert.deepEqual(pair[0],pair[1],h.id+' detached finish')
  assert.deepEqual(pair[0].pivot,[side*.538,0,.468])
  assert.deepEqual(pair[0].turn,[0,side*1.625,0])
  assert.equal(pair[0].axis,h.a)
  const leaves=pair.map(j=>s.joints.indexOf(j))
  const bodies=s.solids.filter(b=>leaves.includes(b.joint))
  assert.deepEqual(bodies.map(b=>b.id),['door-'+h.id])
  const trim=leaves.find(i=>i!==bodies[0].joint)
  const marks=s.parts.filter(p=>p.moving===trim&&p.mat.mark&&!p.mat.bakeOnly)
  for(const face of [-1,1])assert(marks.some(p=>{
    const e=p.matrix.elements
    return face*(e[8]*Math.sin(h.a)+e[10]*Math.cos(h.a))>0
  }),h.id+' missing finish on face '+face)
}
for(const l of s.lights.filter(l=>l.id?.startsWith('landing:'))){
  const real=peer.lights.find(f=>f.id==='flight:'+l.id.slice(-1)&&Math.hypot(f.x-l.x,f.z-l.z)<.1)
  assert(l.transfer&&real)
  for(const k of ['x','y','z','w','d','power','color','circuit'])assert(Math.abs(l[k]-real[k])<1e-6)
}
assert.equal(s.lights.filter(l=>l.id?.startsWith('landing:')).length,2)
let n=0
for(const p of s.parts){
  const j=s.joints[p.moving]
  if(p.mat.bakeOnly||!j?.swingLight||p.mat.emit)continue
  assert(p.opened?.mat.bakeOnly&&p.opened.mat.shadow===false&&!p.opened.mat.mark)
  assert(p.opened.chart>p.chart)
  const m=jointMatrix(j,1,new Matrix4()).multiply(p.matrix)
  assert(m.equals(p.opened.matrix))
  for(let i=0;i<6;i++){
    const k=(p.chart+i)*4,t=(p.opened.chart+i)*4
    assert.equal(a.rect[k+2],a.rect[t+2]);assert.equal(a.rect[k+3],a.rect[t+3])
    assert(a.rect[k]!==a.rect[t]||a.rect[k+1]!==a.rect[t+1])
  }
  n++
}
console.log(doors.length,'door leaves',swings.length-doors.length,'locker and finish groups',n,'paired parts',6*n,'chart pairs')
const args=process.argv.slice(2),low=args.includes('--low'),survey=args.includes('--survey')
if(!args.includes('--play')&&!args.includes('--images')&&!survey)process.exit()
const file=args.find(s=>s.startsWith('--target='))?.slice(9)||'dist/POOL-03-V7.html'
const dir='checks/v7/hinges'+(low?'-low':'')+(survey?'-survey':'')
mkdirSync(dir,{recursive:true})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  const issues=errors(page)
  await page.goto(local(file)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:35000})
  await page.evaluate(installMeter)
  const {patches,poses,screens}=await page.evaluate(async save=>{
    const a=window.poolQA,screens={},poses=[]
    const shot=n=>{if(save)screens[n+'-clean']=a.image()}
    await a.place('L0',[37.38,3.73,-1.72,32.3,2.06,.73],{l0C:1,l0Key:1,l0Fuse:1,copy:1,power:1,paper:1,record:1,tape:1},5,1.58)
    await a.wait()
    const r=a.draw('clean')
    if(r.tag!=='D')throw Error('D sight line no longer reachable')
    shot('landing')
    const patches=inspectLight({plate:[635,493,647,540],wood:[501,407,516,459],window:[642,425,650,453]})
    const q=[29.63,1.58,1.24,30.71,.95,1.2]
    await a.place('L0',q,{l0Chase:1,l0Seen:1,l0Fuse:1,l0Checked:1,l0Key:1},6,1.58)
    await a.wait()
    await a.step(71,{use:true})
    for(let i=0;i<65;i++){
      const r=await a.step(1,{use:true})
      const s=a.draw('clean')
      if(i%8===0)shot('open-'+i)
      poses.push({angle:r.motion.C,programs:s.programs,ev:inspectLight({},true).ev,loss:s.lost})
    }
    return {patches,poses,screens}
  },args.includes('--images'))
  console.log(patches.patch.plate,poses[0],poses.at(-1))
  for(const [name,url] of Object.entries(screens))writeFileSync(dir+'/'+name+'.png',Buffer.from(url.split(',')[1],'base64'))
  writeFileSync(dir+'/report.json',JSON.stringify({patches,poses},null,2))
  assert.deepEqual(issues,[])
  if(!survey){
    assert(patches.patch.plate.mid>.006,'open leaf lost the landing light')
    assert.equal(poses[0].angle,0)
    assert.equal(poses.at(-1).angle,1)
    assert(poses.filter(p=>p.angle>0&&p.angle<1).length>48)
    for(const [i,p] of poses.entries()){
      assert(!p.loss&&p.programs===poses[0].programs)
      if(i)assert(p.angle>=poses[i-1].angle&&p.angle-poses[i-1].angle<.019)
    }
  }
}finally{await browser.close()}
