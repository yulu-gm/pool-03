// Resolve reflections against the real fixture centres and the C3 column.
// Read the linear scene, before gain, optical diffusion or tape encoding.
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {installMeter} from './linear.mjs'
import {groups} from '../cameras.mjs'
const {measure,build,frame,incidence}=await modules(`
 export {measure} from './src/v7/shared/survey'
 export {build} from './src/v7/main/plant'
 export {frame} from './src/v7/shared/world'
 export {incidence} from './src/v7/shared/incidence'`)
const low=process.argv.includes('--low'),win=process.argv.includes('--win')
const dir='checks/v7/slab'+(win?'-win':'')+(low?'-low':'')
mkdirSync(dir,{recursive:true})
const s=measure(build),id='B−2',world=frame(id).world
assert.equal(incidence(s).floorRows,736)
// Eight of the original 74 fittings have a wraparound cover. All
// apertures on a fitting share its ballast. Do not count the old output
// again after splitting it into the three luminous faces.
const edges=s.lights.filter(l=>l.id==='opal-strip-side')
assert.equal(edges.length,16)
assert.equal(s.lights.length-edges.length,74)
const paired=new Set()
for(const edge of edges){
  const dz=edge.normal[2]
  assert.equal(Math.abs(dz),1)
  const lamp=s.lights.find(l=>l.id==='twin-tube'&&
    Math.hypot(l.x-edge.x,l.z-edge.z+.083*dz,l.y-edge.y+.035)<.00001)
  assert(lamp&&lamp.color===edge.color&&edge.circuit===lamp.circuit)
  paired.add(lamp)
  const total=lamp.power+2*edge.power
  assert(Math.abs(edge.power-.131*total)<1e-7)
  const face=s.parts.find(p=>{
    const e=p.matrix.elements
    return p.mat.mat==='lamp'&&p.kind==='box'&&p.mat.color===lamp.color&&
      Math.hypot(e[12]-edge.x,e[13]-edge.y,e[14]-edge.z+dz*.0015)<.00001
  })
  assert(face)
  assert(Math.abs(face.mat.emit-edge.power*10.2)<.00001)
  assert(Math.hypot(face.matrix.elements[0]-edge.w,face.matrix.elements[5]-edge.d)<.00001)
}
assert.equal(paired.size,8)
const outward=s.lights.filter(l=>l.id==='opal'&&Math.abs(l.y-2.783)<.00001)
assert.equal(outward.length,4)
for(const lamp of outward){
  assert(lamp.circuit===7&&(lamp.z-.35)*lamp.normal[2]>1.57)
  assert(Math.abs(lamp.x-4.644)<.00001||Math.abs(lamp.x-20.639)<.00001)
}
const light=(x,z)=>s.lights.find(a=>Math.hypot(a.x-x,a.z-z)<.08&&!a.circuit)
const a=light(-14.831,5.85),pipe=light(12.789,.35)
const c=s.solids.find(p=>p.id.startsWith('pier:')&&Math.hypot(p.x+12.22,p.z-8.11)<.01)
assert(a&&pipe&&c)
const spots={},eye=1.62
function take(name,l,x,z,power=true){
  const h=eye/l.y
  const q=[x+(x-l.x)*h,eye,z+(z-l.z)*h,x,0,z,0,power?{power:1,l0C:1}:{}]
  spots[name]={q,mirror:world(l.x,-l.y,l.z)}
}
// Sight a virtual lamp in its reflection, in front of the base of
// a post that blocks the real light path but not the viewer.
const x=a.x+1.425*(c.x-a.x),z=a.z+1.425*(c.z-a.z)
for(let i=-9;i<=9;i++)take('pier'+i,a,x-i*.103,z+i*.119)
for(const on of [1,0])take(on?'line':'reserve',pipe,pipe.x+3.81,pipe.z,!!on)
// Check the two displaced covers independently. Under reserve power
// the caged lights stay on, but neither fluorescent image can survive.
const west=light(-23.947,4.307),south=light(2.549,2.918)
assert(west&&south&&paired.has(west)&&paired.has(south))
for(const [name,l] of [['grille',west],['elbow',south]])
  for(const suffix of ['','Off'])take(name+suffix,l,l.x+4.12,l.z,!suffix)
// Matched incidence, source, distance, frame size and view. Check a
// moist film from the south saddle against the dry half of the aisle.
for(const side of [1,-1])for(const [i,distance] of [5.73,5.82,5.91,6.].entries())
  take((side>0?'wet':'dry')+i,pipe,pipe.x+side*distance,pipe.z+.316)
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  const fails=errors(page)
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA)
  await page.evaluate(installMeter)
  const result={}
  for(const [name,{q,mirror}] of Object.entries(spots)){
    const data=await page.evaluate(async({id,q,mirror})=>{
      const api=poolQA
      await api.place(id,q.slice(0,6),q[7],5,q[1]);await api.wait()
      const state=api.draw('clean')
      const m=api.sensorInput().projection,[x,y,z]=mirror
      const part=i=>x*m[i]+y*m[i+4]+z*m[i+8]+m[i+12]
      const u=576*(1+part(0)/part(3)),v=432*(1-part(1)/part(3)),r=8
      const spot=[u-r,v-r,u+r,v+r]
      function sample(enabled){
        api.floorSpec(enabled)
        api.draw('clean')
        const a=inspectLight({spot})
        return {patch:a.patch.spot,hot:a.hot}
      }
      const plain=sample(false),lit=sample(true)
      return {room:state.room,local:state.local,u,v,plain,lit,added:lit.patch.mean-plain.patch.mean}
    },{id,q,mirror})
    result[name]=data
    assert.equal(data.room,/^(pier|grille)/.test(name)?'bay':'pipe')
    assert(!data.plain.hot&&!data.lit.hot)
    assert(Math.hypot(data.local.x-q[0],data.local.z-q[2])<.005,name+' obstructed')
    assert(Math.hypot(data.u-576,data.v-432)<1,name+' off axis')
    console.log(name,data.lit.patch.mean,data.added.toFixed(5))
  }
  writeFileSync(dir+'/shots.json',JSON.stringify(spots,null,2))
  writeFileSync(dir+'/meter.json',JSON.stringify(result,null,2))
  // Matched linear patches around the actual luminaires, before CCD.
  const photos={}
  const regions={
    pipe:{warm:[20,22,109,113],cold:[503,354,535,415],shaft:[660,207,690,292],wall:[52,329,187,398],
      lit:[461,396,492,434],opposite:[653,396,684,434],aisle:[483,518,666,536]},
    bay:{cold:[115,342,174,396],warm:[537,431,616,463],shaft:[536,109,627,161],wall:[337,329,403,381],
      lit:[762,377,799,407],opposite:[656,373,677,409],aisle:[557,491,790,509]}
  }
  for(const [room,patches] of Object.entries(regions)){
    const q=groups[id][room]
    const photo=await page.evaluate(async({id,q,patches})=>{
      await poolQA.place(id,q.slice(0,6),q[7],5,q[1])
      await poolQA.wait()
      poolQA.floorSpec(true)
      poolQA.draw('clean')
      return inspectLight(patches)
    },{id,q,patches})
    photos[room]=photo
    const {warm,cold,shaft,wall}=photo.patch
    assert(warm.rgb[0]>warm.rgb[2]*1.45&&cold.rgb[2]>cold.rgb[0]*1.04,room+' lamp balance')
    assert(shaft.mean>.006&&wall.mean>.005,room+' missing diffuse return')
    console.log(room,'warm',warm.rgb,'cold',cold.rgb,'ceiling',shaft.mean,'wall',wall.mean)
    // The vent and gallery reveal should read against a darker return.
    // Compare the same materials upstream of the exposure meter.
    const {lit,opposite,aisle}=photo.patch
    console.log(room,'end wall',lit.mean,'return',opposite.mean,'aisle',aisle.mean)
    assert(lit.mean>1.65*opposite.mean&&lit.mean>.4*aisle.mean,room+' lost the end wall')
    assert.equal(photo.hot,0)
  }
  // Before reaching the breaker the sign is the only instruction at
  // the C sight break. The reserve strip must light the actual letters.
  const legend=await page.evaluate(async id=>{
    const samples=[]
    for(const power of [0,1]){
      await poolQA.place(id,[1.152,1.58,.35,-2.24,2.16,.35],{power},5,1.58)
      await poolQA.wait()
      poolQA.draw('clean')
      samples.push(inspectLight({ink:[515,358,736,407]}).patch.ink)
    }
    return samples
  },id)
  for(const ink of legend)assert(ink.q95>.025&&ink.q95>4*ink.mid&&ink.peak<.55,'Unreadable panel sign')
  assert(legend[0].mean>1.6*legend[1].mean,'Missing reserve strip')
  console.log('Sign on reserve and mains',legend.map(p=>p.mean))
  writeFileSync(dir+'/light.json',JSON.stringify(photos,null,2))
  assert.deepEqual(fails,[])
  if(low)assert(Object.values(result).every(v=>v.added===0))
  else{
    assert(result.line.added>.015)
    assert.equal(result.reserve.added,0,'Dead centre tubes must contribute no reflected light')
    for(const name of ['grille','elbow']){
      const on=result[name],off=result[name+'Off']
      const gain=(sample,i)=>sample.lit.patch.rgb[i]-sample.plain.patch.rgb[i]
      assert(on.added>.002&&gain(on,2)>1.25*gain(on,0),name+' missing cold reflection')
      // floorSpec controls every footprint, including the amber reserve
      // strip on the sign. Its red tail can reach the elbow sample.
      assert.equal(gain(off,2),0,name+' blue reflection on reserve')
      assert(off.added<.00005,name+' residual reflection on reserve')
    }
    for(let i=0;i<4;i++){
      const film=result['wet'+i],dry=result['dry'+i]
      assert(film.added>.09&&dry.added>.002&&film.added>3*dry.added,'Missing damp/dry contrast '+i)
    }
    const delta=i=>result['pier'+i].added
    for(let k=-2;k<=2;k++)assert(delta(k)<.0002)
    assert(delta(-9)>.002&&delta(9)>.002)
  }
}finally{await browser.close()}
