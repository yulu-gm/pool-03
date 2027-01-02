// Use the ordinary reflection draw path, including the mobile budget and lens.
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

import {modules} from '../import.mjs'
const {operator,PerspectiveCamera,Vector3,n}=await modules(`
  export {reflectedOperator as operator} from './src/v7/main/operator'
  export {PerspectiveCamera,Vector3} from 'three'
  export * as n from './src/v7/main/operator/tailor'
`)

function exercise(low){
  const suit=operator(low),mesh=suit.coat.geometry
  const {position,coating,uv,normal}=mesh.attributes
  const bytes=Object.values(mesh.attributes).reduce((sum,a)=>sum+a.array.byteLength,mesh.index.array.byteLength)
  const count=mesh.index.count/3
  assert(count<(low?14000:22100)&&bytes<600000,'cost of a single operator draw')
  const joints=new Set()
  const tread=[]
  let toe=1
  for(let i=0;i<position.count;i++){
    const code=coating.getX(i),bone=code%16
    const mag=Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))
    assert(Number.isFinite(mag)&&mag>.97,'Missing normal at '+i+' on '+code)
    assert(bone<suit.bones.length&&Number.isInteger(bone))
    joints.add(bone)
    if(bone!==n.camera&&uv.getX(i))assert([n.left,n.right,n.left+2,n.right+2].includes(bone))
    if(bone===n.left+4&&code<240){
      toe=Math.min(toe,position.getY(i))
      if(position.getY(i)<-.057)tread.push([position.getY(i),position.getZ(i)])
    }
  }
  assert.equal(joints.size,13)
  assert(Math.abs(toe+.083)<.0005)
  const cam=new PerspectiveCamera(66,4/3,.032,126)
  const a=new Vector3(),b=new Vector3(),c=new Vector3()
  const {bones}=suit
  let steps=0,greatest=0,min=1,lift=0,longest=1,gap=1
  const start=performance.now()
  for(const angle of [-2.91,-.27,.37,2.92])for(const pitch of [-1.49,-.74,0,.57,1.48])
  for(const strafe of [-3,-2,-1,0,1,2,3,4].map(j=>Math.PI*j/4))for(const [speed,crouch,step] of [[0,0,.876],[2.68,0,.876],[5.2,0,1.147],[1.36,1,.59]]){
    const planted=[new Vector3(),new Vector3()]
    for(let i=0;i<96;i++){
      const phase=Math.PI*i/48,d=speed?i*step/48:0
      const x=-40.26-Math.sin(angle+strafe)*d,z=14.7-Math.cos(angle+strafe)*d
      cam.position.set(x,8.85+1.58-.651*crouch,z)
      cam.rotation.set(pitch,angle,0,'YXZ')
      suit.pose(cam,{x,z,floor:8.85,angle,vx:-speed*Math.sin(angle+strafe),vz:-speed*Math.cos(angle+strafe),stride:+!!speed,phase,crouch,step:0})
      steps++
      for(const m of bones)assert(m.elements.every(Number.isFinite))
      assert.equal(a.setFromMatrixPosition(bones[n.camera]).distanceTo(cam.position),0)
      a.setFromMatrixPosition(bones[n.left+4]);b.setFromMatrixPosition(bones[n.right+4])
      gap=Math.min(gap,a.distanceTo(b))
      for(const [s,bone]of [n.left,n.right].entries()){
        const target=s?[.098,-.078,.193]:[-.106,-.11,.125]
        a.set(...target).applyMatrix4(bones[n.camera])
        b.set(0,1,0).applyMatrix4(bones[bone+1])
        assert(a.distanceTo(b)<1e-8,'Hand shifted relative to handle')
        a.set(0,1,0).applyMatrix4(bones[bone+3]);b.setFromMatrixPosition(bones[bone+4])
        assert(a.distanceTo(b)<1e-8,'Shoe separated from shin')
        for(const [index,reach] of [[bone,.309],[bone+1,.264],[bone+2,.44],[bone+3,.417]]){
          const length=Math.hypot(...bones[index].elements.slice(4,7))
          longest=Math.max(longest,length/reach)
        }
        const sector=s?i%96:(i+48)%96
        const m=bones[bone+4].elements
        let clearance=1
        for(const [y,z]of tread)clearance=Math.min(clearance,b.y+y*m[5]+z*m[9]-8.85)
        min=Math.min(min,clearance)
        // Track the horizontal toe anchor throughout the heel roll.
        b.set(0,-.083,-.179).applyMatrix4(bones[bone+4])
        b.y=0
        if(sector===0)planted[s].copy(b)
        if(sector<(speed>4?28:48)){
          lift=Math.max(lift,clearance)
          greatest=Math.max(greatest,planted[s].distanceTo(b))
        }
        c.set(0,0,1).transformDirection(bones[bone])
        assert(Math.abs(c.length()-1)<1e-6)
      }
    }
  }
  assert(longest<1.001&&gap>.174,'Overextended segment or crossing ankles')
  assert(greatest<1e-6&&min>-.0005&&lift<.0015,'Foot drift '+greatest+', penetration '+min)
  const result={triangles:count,gap,longest,bytes,poses:steps,slip:greatest,lowest:min,lift,elapsedMs:Math.round(performance.now()-start)}
  suit.coat.geometry.dispose();suit.coat.material.dispose()
  console.log('operator',JSON.stringify(result))
  return result
}


const args=process.argv.slice(2),low=args.includes('--low')
const label=args.find(v=>v.startsWith('--out='))?.slice(6)||('operator'+(low?'-low':''))
assert.match(label,/^[a-zA-Z0-9_-]+$/)
const dir='checks/v7/'+label
mkdirSync(dir,{recursive:true})
const hotel='H+2',office='L0',pool='P−1'
const views=[
 ['glide',hotel,groups[hotel].glide],['mirror',hotel,groups[hotel].mirror],
 ['close',hotel,[4.55,1.58,14.55,4.55,1.58,15.22],3.8],
 ['left',hotel,[2.1,1.58,14.53,2.31,1.5,15.22],1.51],
 ['right',hotel,[1.126,1.58,14.53,.966,1.57,15.22],1.91],
 ['crouch',hotel,[1.15,1.58,14.37,1.15,1.59,15.22],2.47,true],
 ['up',hotel,[2.35,1.58,14.44,2.35,1.863,15.22]],
 ['lower',hotel,[1.16,1.58,13.4,1.20,1.26,15.22],1.95],
 ['down',hotel,[-.99,1.58,14.32,-1.0,.79,15.22]],
 ['counter',office,[-15.42,1.58,.81,-15.42,1.58,-.44],2.9],
 ['paper',office,groups.L0.spill],
 ['foot',office,[-21.965,1.58,-9.394,-21.968,.17,-9.51,0,{copy:1}]],
 ['sun',pool,[34.93,1.58,6.12,34.1,-.06,6.12]],
 ['ankle',pool,[-26.72,1.58,-11.18,-26.72,.055,-11.40]],
 ['deep',pool,groups[pool].dive]
]
const model=exercise(low)
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
 const fault=errors(page),log=[]
 await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
 await page.waitForFunction(()=>!!window.poolQA,null,{timeout:44000})
 for(const [name,floor,q,zoom=1,crouch=false] of views){
  if(args.some(n=>!n.startsWith('--'))&&!args.includes(name))continue
  const result=await page.evaluate(async({floor,q,zoom,crouch})=>{
   const a=window.poolQA
   await a.place(floor,q.slice(0,6),q[7]||{},5,q[1]-(q[6]||0))
   await a.wait()
   await a.step(101,{zoom,crouch})
   const s=a.draw('clean')
   return {floor:s.floor,room:s.room,plane:s.lastPlane,pose:s.local,calls:s.gpu.calls,triangles:s.gpu.triangles,buffers:s.buffers,programs:s.programs,passes:s.passCount}
  },{floor,q,zoom,crouch})
  assert.deepEqual(fault,[])
  assert.equal(result.floor,floor)
  assert(result.passes<=1)
  if(floor===hotel)assert.match(result.plane,/mirror/)
  if(name==='deep'||name==='ankle'||name==='foot'||name==='sun')assert(result.plane.includes('water'))
  console.log(name,result.room,result.plane,result.triangles,result.calls,result.programs)
  log.push({name,...result})
  if(args.includes('--images'))for(const v of args.includes('--all')?['clean','dv','clay']:['clean']){
   const img=await page.evaluate(v=>{poolQA.draw(v);return v==='dv'?null:poolQA.image()},v)
   const path=dir+'/'+name+'-'+v+'.png'
   if(img)writeFileSync(path,Buffer.from(img.split(',')[1],'base64'))
   else await page.screenshot({path})
  }
 }
 if(!args.some(n=>!n.startsWith('--'))||args.includes('walk')){
  const walk=await page.evaluate(async()=>{
   const a=window.poolQA
   await a.place('H+2',[1.326,1.58,11.527,1.326,1.246,15.21])
   await a.wait()
   const frames=[]
   for(const [ticks,keys]of [[54,{forward:1}],[45,{right:1}],[31,{forward:1,crouch:true}],[33,{right:-1}],[37,{forward:-1}]]){
    for(let i=0;i<ticks;i++){
     await a.step(1,keys,true)
     const s=a.state()
     frames.push([s.local.x,s.local.y,s.local.z,s.passCount,s.lastPlane,s.programs,s.gpu.calls,s.gpu.triangles])
    }
   }
   return frames
  })
  assert.deepEqual(fault,[])
  assert(walk.every(row=>row[3]===1&&row[4].includes('mirror')),'Lost mirror while crossing the landing')
  assert(Math.abs(walk[54][2]-walk[0][2])>1.75&&Math.abs(walk[99][0]-walk[54][0])>1.43)
  assert.equal(new Set(walk.map(row=>row[5])).size,1,'Program churn while walking')
  writeFileSync(dir+'/walking.json',JSON.stringify(walk))
  console.log('landing',walk.length,'frames, one reflection pass per frame')
 }
 writeFileSync(dir+'/shots.json',JSON.stringify({model,log},null,2))
}finally{await browser.close()}
