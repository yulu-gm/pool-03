// Exercise two co-visible images through an open door. Glare on the floor
// may be reprojected between frames. The linen cart mirror must never be.
import {launch,errors,local} from '../browser.mjs'
import {groups} from '../cameras.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
const args=process.argv.slice(2),low=args.includes('--low')
const dir='checks/v7/terrazzo'+(low?'-low':'')
mkdirSync(dir,{recursive:true})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:896,height:672},offline:true})
  const faults=errors(page)
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:36000})
  const shots={...groups['H+2'],
    doorway:[1.726,1.58,2.67,1.76,.756,-7.85],
    blocked:[1.726,1.58,2.67,9.32,.78,4.67],
    farRoom:[1.726,1.58,6.33,1.76,.756,-7.85]}
  const frames=[]
  for(const [name,stone,wall] of [
    ['sunCourt',1,0],['promenade',1,0],['porterCourt',1,0],['railCourt',1,1],
    ['doorway',1,0],['blocked',0,0],['farRoom',0,0],['skylight',0,0],
    ['guest501',0,0],['party',0,0],['mirror',0,1],['glide',0,1],['transom',0,1]
  ]){
    const {on,off,...r}=await page.evaluate(async ([q,pictures])=>{
      const a=window.poolQA
      await a.place('H+2',q.slice(0,6),q[7]||{},5,q[1]-(q[6]||0))
      await a.wait()
      const c=document.getElementById('screen'),gl=c.getContext('webgl2')
      const w=c.width,h=c.height,n=w*h
      const snap=(show)=>{
        a.polish(show)
        const s=a.draw('clean'),p=new Uint8Array(4*n)
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p)
        return {p,s,image:pictures?a.image():null}
      }
      const no=snap(false),yes=snap(true)
      let area=0,peak=0
      for(let i=1;i<4*n;i+=4){
        const d=Math.abs(yes.p[i]-no.p[i])
        if(d>3)area++
        peak=Math.max(peak,d)
      }
      const clay=a.draw('clay')
      return {room:yes.s.room,pass:yes.s.courtPass,wall:yes.s.passCount,n,area,peak,
        mirror:yes.s.lastPlane,stationary:no.s.passCount===yes.s.passCount,
        count:yes.s.courtDraws-no.s.courtDraws,clay:clay.courtPass,
        full:yes.s.gpu.triangles,without:no.s.gpu.triangles,on:yes.image,off:no.image}
    },[shots[name],args.includes('--images')&&stone])
    frames.push({name,...r})
    console.log(name,r.room,+r.pass,r.wall,r.area,r.peak,r.full,r.without)
    if(on)for(const [kind,png] of [['on',on],['off',off]])
      writeFileSync(dir+'/'+name+'-'+kind+'.png',Buffer.from(png.split(',')[1],'base64'))
    assert.equal(+r.pass,stone,name)
    assert.equal(r.count,stone,name)
    assert.equal(r.wall,wall,name)
    assert(r.stationary&&!r.clay,name)
    if(stone)assert(r.area>.001*r.n&&r.peak>6&&r.full>r.without,name)
    else assert(r.area<4&&r.full===r.without,name)
  }
  const rest=await page.evaluate(async q=>{
    const a=window.poolQA
    await a.place('H+2',q.slice(0,6),{},9,q[1]);await a.wait()
    a.stabilize()
    const start=a.draw('clean')
    let s
    for(let i=0;i<48;i++){await a.step(1);s=a.draw('clean',false,false)}
    await a.step(14,{right:1})
    const moving=a.draw('clean',false,false)
    return {idle:s.courtDraws-start.courtDraws,moved:moving.courtDraws-s.courtDraws}
  },shots.porterCourt)
  console.log('rest',rest)
  assert(rest.idle<=1&&rest.moved===1)
  assert.deepEqual(faults,[])
  writeFileSync(dir+'/measure.json',JSON.stringify({frames,rest},null,2))
}finally{await browser.close()}
