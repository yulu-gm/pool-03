// Work entirely on the main side of the service passage. The external
// provider may replace the west door, its frame and both dressing bays.
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {measure,build,level,physics,links,frame}=await modules(`
  export {measure} from './src/v7/shared/survey'
  export {physics} from './src/v7/shared/physics'
  export {frame,links} from './src/v7/shared/world'
  export {build} from './src/v7/main/bridge'
  export {build as level} from './src/v7/main/plant'`)
const {a,b}=links.J
const [X,Y,Z]=a.world,len=b.world[0]-X
const tag=process.argv.find(s=>/^--out=[\w-]+$/.test(s))?.slice(6)??'connector'
const low=process.argv.includes('--low'),win=process.argv.includes('--win'),images=process.argv.includes('--images')
const dir='checks/v7/'+tag+(low?'-low':win?'-win':'')
const shots={
  serviceJ:[-.868,1.582,.22,8.76,1.307,.08],
  airJ:[1.819,1.562,-.388,1.13,2.248,-.84],
  crossJ:[1.834,1.559,.154,12.264,1.071,-.321],
  returnJ:[14.756,1.594,-.359,5.41,1.136,.16],
  railJ:[13.901,1.216,.093,14.911,.85,.867],
  guideJ:[6.727,1.582,.365,7.761,1.61,-.935],
  lineJ:[9.042,1.564,-.301,10.1,2.256,.449],
  sealedJ:[11.137,1.582,.399,15.158,1.531,-.053,0],
  postJ:[2.487,1.515,-.316,3.499,1.5,.948],
  drainJ:[4.901,.931,.394,5.88,.017,-.513],
  endJ:[14.672,1.569,.166,15.212,1.509,-.914],
  hingeJ:[.797,1.531,.285,.119,1.503,-.947],
}
const locations={},id='B−2',f=frame(id)
function place(x,y,z){return f.local(X+x,Y+y,Z+z)}
for(const [name,[x,y,z,u,v,w,power=1]] of Object.entries(shots)){
  const feet=place(x,0,z)[1]
  const q=[...place(x,y,z),...place(u,v,w),feet,{power}]
  locations[name]={floor:id,q,tag:x>0?'J':''}
}
const plan=measure(build),rig=await physics()
// Project each pair onto the normal to its straight segment. The mitre
// can be longer, but lateral wheel separation must remain 720 mm.
const prints=plan.parts.filter(p=>p.mat.mark?.key.startsWith('J:tyre:'))
assert.equal(prints.length,12)
for(let j=0;j<6;j++){
  const a=prints[j].matrix.elements,b=prints[j+6].matrix.elements
  const gauge=Math.abs((a[12]-b[12])*a[0]+(a[14]-b[14])*a[2])/Math.hypot(a[0],a[2])
  assert(Math.abs(gauge-.72)<1e-5,'Axle width '+gauge)
}
try{
  rig.add('J',plan);rig.add(id,measure(level))
  for(const [name,[x,h,z,,,,power=1]] of Object.entries(shots)){
    rig.sync({power})
    const p={x:X+x,y:Y,z:Z+z,yaw:0,pitch:0}
    assert(rig.canStand(p)&&rig.support(p.x,p.y,p.z),'Unsafe viewpoint '+name)
  }
  let n=0
  for(const z of [-.481,-.337,0,.337,.481])for(const side of [-1,1]){
    const p={x:X+(side===1?-.832:len-.262),y:Y,z:Z+z,yaw:0,pitch:0}
    const s=(len+.57)/436
    const start=p.x
    for(let i=1;i<=436;i++){
      rig.move(p,s*side,0)
      assert(Math.hypot(p.x-start-i*s*side,p.y-Y,p.z-Z-z)<.006,'J contact '+JSON.stringify({z,side,i,p}));n++
    }
  }
  console.log(n,'true scale J steps ·',plan.parts.length,'components,',plan.lights.length,'light sources')
}finally{rig.dispose()}
if(images||process.argv.includes('--play')){
  mkdirSync(dir,{recursive:true})
  const browser=await launch(),stats=[]
  try{
    const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
    if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=> 'Win32'}))
    const faults=errors(page)
    await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
    await page.waitForFunction(()=>window.poolQA)
    for(const [name,{floor,q,tag}] of Object.entries(locations)){
      const state=await page.evaluate(async({floor,q})=>{
        const a=poolQA
        await a.place(floor,q,q[7],5,q[1]-q[6])
        await a.wait()
        const {tag,gpu,active,lastPlane}=a.draw('clean')
        return {tag,gpu,active,lastPlane}
      },{floor,q})
      assert.equal(state.tag,tag,name)
      assert(state.active.includes('J'),name)
      stats.push({name,...state})
      if(images)for(const mode of process.argv.includes('--one')?['clean']:['clean','clay','dv']){
        const png=await page.evaluate(mode=>{poolQA.draw(mode);return mode==='dv'?null:poolQA.image()},mode)
        const path=dir+'/'+name+'-'+mode+'.png'
        if(png)writeFileSync(path,Buffer.from(png.split(',')[1],'base64'))
        else await page.screenshot({path})
      }
    }
    assert.deepEqual(faults,[])
    writeFileSync(dir+'/cameras.json',JSON.stringify(locations))
    writeFileSync(dir+'/measure.json',JSON.stringify(stats))
    console.log(stats.length,'supported J views, peak',Math.max(...stats.map(x=>x.gpu.triangles)))
  }finally{await browser.close()}
}
