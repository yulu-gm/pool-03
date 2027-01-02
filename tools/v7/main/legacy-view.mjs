// Rephotograph the existing local V6.3 release. This is an art reference
// only. The two titles use different maps, elevations and FOVs.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {launch,local,errors} from '../browser.mjs'
import assert from 'node:assert/strict'
const poses={
  offices:[27.25,1.59,11.7,.038,-.08,68],yellow:[27.2,1.58,-5.056,-3.02,-.06],
  lobby:[15.61,1.56,8.4,-1.21,-.096],pane:[18.71,1.58,6.437,-1.66,-.032],
  pool:[-3,1.58,4.2,0,-.14],h1:[-2.04,1.58,9.63,-.212,-.127,67],h2:[-1.66,1.59,9.13,-.102,-.125,64],
  intake:[42.622,1.59,14.717,0,-.219],bay:[38.22,1.59,-2.684,-.852,-.047],
  shutter:[47.16,1.59,-28.268,.006,-.071],main:[41.076,1.59,19.872,1.464,-.521],
  sconce:[13.351,1.586,27.048,.78,.451,61],passage:[11.21,1.59,28.327,-1.503,-.029,61],
  gallery188:[15.312,1.59,30.012,-3.231,.064,67],bridge:[19.22,9.741,35.44,2.406,.216,61,2],
  front:[25.19,1.59,35.61,1.458,-.082],party:[-.39,1.59,35.515,3.085,-.01],
  linen:[21.26,1.586,28.74,.22,-.46,61],pbx:[52.17,5.67,7.35,2.222,-.175,66,1],
  moon:[31.686,1.59,-43.57,1.531,-.19],shallow:[7.404,1.59,-40.449,-1.028,-.107],
}
const dest='checks/v7/legacy',file='dist/POOL-03.html'
const hash=b=>createHash('sha256').update(b).digest('hex')
const sha256=hash(readFileSync(file)),shots={}
const browser=await launch()
mkdirSync(dest,{recursive:true})
try{
  const p=await browser.newPage({offline:true,viewport:{width:1152,height:864}})
  const issues=errors(p)
  await p.goto(local(file)+'?qa')
  await p.waitForFunction(()=>window.info?.().count>6,null,{timeout:45000})
  for(const [name,q] of Object.entries(poses)){
    const s=await p.evaluate(q=>{
      const [x,y,z,yaw,pitch,fov=66,floor=0]=q,frame=[x,y,z,yaw,pitch,0,fov,0,0],take={}
      walker.moveTo(x,z,yaw,pitch,floor)
      engine.resize()
      for(const mode of ['clean','tape','clay']){
        engine.setVideoMode(mode)
        for(let i=0;i<=8;i++)shotFrame(frame,5-(8-i)*.026,i?.026:3.2)
        const el=engine.renderer.domElement
        take[mode]={raw:el.toDataURL('image/png').split(',')[1],pose:window.info().pose,
          tri:engine.renderer.info.render.triangles,res:[el.width,el.height]}
      }
      return take
    },q)
    shots[name]={}
    for(const [view,{raw,...info}] of Object.entries(s)){
      assert.deepEqual(info.pose,s.clean.pose)
      assert.deepEqual(info.res,[1152,864])
      const mode=view==='tape'?'dv':view,data=Buffer.from(raw,'base64')
      shots[name][mode]={...info,hash:hash(data)}
      writeFileSync(dest+'/'+name+'-'+mode+'.png',data)
    }
    console.log(name,s.clean.tri)
  }
  assert.deepEqual(issues,[])
  assert.equal(hash(readFileSync(file)),sha256)
  writeFileSync(dest+'/roll.json',JSON.stringify({file,sha256,shots},null,2))
}finally{await browser.close()}
