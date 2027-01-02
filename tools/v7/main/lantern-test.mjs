// Court 188. Check the real roof cuts, the planted trough and the moving
// camera independently of the neutral, clean and DV captures.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {modules} from '../import.mjs'
import {launch,errors,local} from '../browser.mjs'
import {installMeter} from './linear.mjs'
import {prepareTake} from '../reel.mjs'

const {measure,court,courtNumber,kentia,rooms,frame}=await modules(`
  export {measure} from './src/v7/shared/survey'
  export {court} from './src/v7/main/hotel/atrium'
  export {courtNumber} from './src/v7/main/hotel/number188'
  export {kentia} from './src/v7/main/hotel/kentia'
  export {rooms,frame} from './src/v7/shared/world'
`)
const args=process.argv.slice(2),win=args.includes('--win'),low=args.includes('--low')
const label='lantern'+(win?'-win':'')+(low?'-low':'')
const path='checks/v7/'+label
const poses={
  placard:[1.75,1.58,-4.55,1.75,2.274,-14.6],
  conservatory:[-0.26,1.58,-6.04,0.68,2.588,-14.614],
  print188:[1.817,1.54,-12.01,1.725,3.094,-14.81],
  awning:[6.714,1.635,-6.38,8.32,2.719,-13.56],
  centre:[1.783,1.58,-0.392,1.815,1.578,-12.426],
  aim:[1.791,1.58,-7.344,1.773,2.12,-14.619],
  bay188:[8.7,1.55,-11.641,7.79,1.178,-13.031],
  rain188:[7.616,1.58,-14.489,1.111,1.65,-14.84],
  swing:[4.83,1.571,-10.246,6.673,3.49,-12.794]
}
const r=rooms.court,f=frame(r.f)
assert.deepEqual([r.x,r.z,r.w,r.d,r.h],[1.75,-7.35,18.9,16.1,3.7])
assert.deepEqual(r.doors.map(({x,z,width,o})=>[x,z,width,o]),
  [[-7.7,-1.05,2.4,'guest'],[11.2,-7.35,2.4,'bridge'],[1.75,.7,2.4,'front']])
const near=(a,b)=>Math.abs(a-b)<1e-5
for(const p of [[r.x,0,r.z],...r.doors.map(d=>[d.x,d.up,d.z])]){
  const w=f.world(...p)
  assert(near(w[0],-39.5-p[0])&&near(w[1],8.85)&&near(w[2],p[2]+2.7))
  assert(f.local(...w).every((n,i)=>near(n,p[i])))
}
const {parts,lights,solids}=measure(court)
for(const [id,n] of [['court-planter',2],['bench',4],['court-post',4]])
  assert.equal(solids.filter(b=>b.id===id).length,n)
const [source]=lights.filter(l=>l.sun)
assert.equal(source.id,'188 skylight')
const {x,y,z,w,d,sun}=source
assert(near(x,0)&&near(y,14.516)&&near(z,-1.037)&&near(w,10.81)&&near(d,10.37))
assert(near(sun[0]/sun[1],.328)&&near(sun[2]/sun[1],.374))
const glass=parts.filter(p=>p.mat.mat==='glass'&&p.matrix.elements[13]>14)
assert.equal(glass.length,1)
const e=glass[0].matrix.elements
assert(near(e[0],w)&&near(e[10],d)&&near(e[12],x)&&near(e[14],z)&&near(e[5],.021))

// Same-sided overlaps in opposed wall skins are hard to see when the two
// pieces share paint. Include the underside and end stops of each extrusion.
const planes=new Map(),boxes=[]
for(const [i,p] of parts.entries()){
  if(p.kind!=='box'&&p.kind!=='print')continue
  const v=p.matrix.elements,c=v.slice(12,15),h=[]
  for(let a=0;a<3;a++){
    const axis=[v[a],v[a+4],v[a+8]].filter(k=>Math.abs(k)>1e-6)
    if(axis.length===1)h.push(Math.abs(axis[0])*.5)
  }
  if(h.length!==3)continue
  boxes.push({p,c,h})
  for(let a=0;a<3;a++)for(const sign of [-1,1]){
    const u=(a+1)%3,k=(a+2)%3,key=[a,sign,Math.round(1e4*(c[a]+sign*h[a]))].join('/')
    const set=planes.get(key)||[]
    for(const {j,m,g} of set)assert(Math.abs(c[u]-m[u])>=h[u]+g[u]-.00015||
      Math.abs(c[k]-m[k])>=h[k]+g[k]-.00015,'coplanar '+i+' / '+j+' at '+key)
    set.push({j:i,m:c,g:h})
    planes.set(key,set)
  }
}
const frameAt=(u,v)=>boxes.filter(({p,c,h})=>c[1]>14.304&&p.mat.mat!=='glass'&&p.mat.mat!=='sky'&&
  Math.abs(u-c[0])<h[0]&&Math.abs(v-c[2])<h[2])
for(let i=-5;i<=5;i++)for(let j=-6;j<=4;j++){
  const u=1.081*i,v=1.037*j
  assert(frameAt(u,v).length)
  if(i<5&&j<4)assert(!frameAt(u+.5405,v+.5185).length)
}
assert(frameAt(w/2+.5,0).length&&frameAt(0,z+d/2+.5).length)
const mould=measure(courtNumber).parts.filter(p=>p.kind==='mesh')
assert.equal(mould.length,3)
for(const p of mould){
  const {min,max}=p.geometry.boundingBox,Z=p.original.elements[14]
  assert(near(Z+min.z,.03389)&&max.z-min.z>.023&&max.y-min.y>.29)
}
let clearance=Infinity,reach=0,triangles=0
for(const p of measure(kentia).parts){
  const g=p.geometry,v=g.attributes.position
  triangles+=g.index.count/3
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),y=v.getY(i),z=v.getZ(i)
    reach=Math.max(reach,y)
    if(Math.abs(x)>1.44||Math.abs(z)>.49)clearance=Math.min(clearance,y)
    assert(z> -1.24,'frond in opening sash')
  }
}
assert(clearance>2.2&&reach>3.7&&triangles<7400)
const data={poses,panels:boxes.length,triangles,clearance,reach,frames:{}}
console.log('188',JSON.stringify({panels:boxes.length,triangles,clearance,reach}))
if(!args.some(a=>['--images','--play','--profile','--loss'].includes(a)))process.exit()
mkdirSync(path,{recursive:true})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  const faults=errors(page)
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA)
  await page.evaluate(installMeter)
  // Compare like finishes across the line cast by the east soffit,
  // once on two unglazed piers and once on the horizontal terrazzo.
  const patches={pierShade:[387,438,405,473],pierSun:[748,438,765,473],
    floorShade:[258,695,288,714],floorSun:[863,695,891,714]}
  const photos=args.includes('--images')
  for(const [name,q] of Object.entries(poses)){
    const p=await page.evaluate(prepareTake,{name,floor:'H+2',q})
    assert.equal(p.room,'court')
    for(const mode of ['clean','clay','dv']){
      const {light,at,pose,eye,optic,png}=await page.evaluate(({mode,areas,photos})=>{
        const a=poolQA,s=a.draw(mode)
        return {pose:s.pose,at:s.time,eye:s.y,optic:s.optic,light:inspectLight(areas),
          png:photos&&mode!=='dv'?a.image():null}
      },{mode,areas:name==='placard'?patches:{},photos})
      assert.deepEqual([pose,at,eye,optic],[p.pose,p.at,p.eye,p.optic],name+' moved')
      assert(!light.hot&&light.ev>0&&light.peak<8,name+' invalid sensor input')
      if(name==='placard'&&mode!=='dv'){
        const {pierShade,pierSun,floorShade,floorSun}=light.patch
        console.log(mode,pierSun.mid,pierShade.mid,floorSun.mid,floorShade.mid)
        assert(pierSun.mid>2*pierShade.mid&&floorSun.mid>1.6*floorShade.mid)
      }
      const id=name+'-'+mode
      if(photos){
        if(png)writeFileSync(path+'/'+id+'.png',Buffer.from(png.split(',')[1],'base64'))
        else await page.screenshot({path:path+'/'+id+'.png'})
      }
      data.frames[id]={light,at,pose,calls:p.calls,triangles:p.triangles}
    }
  }
  if(args.includes('--play')){
    data.walk=await page.evaluate(async()=>{
      const a=poolQA
      await a.place('H+2',[1.75,1.58,1.48,1.75,1.74,-10],{},5)
      await a.wait()
      a.draw('dv')
      const rooms=new Set(),out=[]
      let metres=0,ticks=0
      for(const [x,z] of [[1.75,-7.35],[-2.22,-7.35],[-2.22,-14.39],[-6.31,-14.39],[-6.31,-1.05],
        [-8.32,-1.05],[-6.26,-1.05],[-6.26,-7.35],[11.84,-7.35],[1.75,-7.35],[1.75,1.48]]){
        const p=a.state().local,d=Math.hypot(x-p.x,z-p.z),n=Math.ceil(60*d/2.68)
        a.point({yaw:Math.atan2(x-p.x,p.z-z),pitch:0})
        metres+=d
        for(let i=0;i<n;i++){
          const s=await a.step(1,{forward:60*d/(2.68*n)},i%11===0)
          rooms.add(s.room)
          if(!s.ground||Math.abs(s.local.y)>.004)throw Error('No support at '+JSON.stringify(s.local))
        }
        const s=await a.step(32)
        a.draw('clean')
        if(Math.hypot(x-s.local.x,z-s.local.z)>.023)throw Error('Blocked at '+JSON.stringify(s.local))
        ticks+=n+32
        out.push(s.local)
      }
      return {metres,ticks,rooms:[...rooms],out}
    })
    assert.deepEqual(data.walk.rooms,['front','court','guest','bridge'])
    console.log('Walk',data.walk.ticks,data.walk.metres.toFixed(2)+' m')
  }
  if(args.includes('--profile')){
    data.profile={}
    for(const name of ['placard','rain188','swing']){
      await page.evaluate(prepareTake,{name,floor:'H+2',q:poses[name]})
      await page.evaluate(()=>{
        const a=poolQA
        a.draw('dv')
        a.play()
        a.resetTiming()
      })
      await page.waitForFunction(()=>poolQA.state().samplesMs.length>=80,null,{timeout:30000})
      const sample=await page.evaluate(()=>{
        const a=poolQA
        a.pause()
        const s=a.state(),t=s.samplesMs.slice(16).sort((a,b)=>a-b)
        const quantile=k=>+t[Math.ceil(t.length*k)-1].toFixed(2)
        return {p50:quantile(.5),p95:quantile(.95),max:quantile(1),frames:t.length,
          programs:s.programs,buffers:s.buffers,pass:s.passCount,calls:s.gpu.calls,triangles:s.gpu.triangles,
          lost:s.lost,recoveries:s.recoveries}
      })
      assert(sample.frames>=64&&sample.p50>0&&!sample.lost&&!sample.recoveries)
      data.profile[name]=sample
      console.log(name,'p50',sample.p50,'p95',sample.p95,'calls',sample.calls,'triangles',sample.triangles)
    }
  }
  if(args.includes('--loss')){
    await page.evaluate(prepareTake,{name:'placard',floor:'H+2',q:poses.placard})
    const old=await page.evaluate(patches=>{
      const a=poolQA,s=a.draw('clean'),fields=inspectLight(patches).patch
      const gl=document.querySelector('#screen').getContext('webgl2'),ext=gl.getExtension('WEBGL_lose_context')
      gl.canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),230),{once:true})
      ext.loseContext()
      return {n:s.recoveries,pose:s.pose,fields}
    },patches)
    await page.waitForFunction(n=>poolQA.state().recoveries>n&&!poolQA.state().lost,old.n,{timeout:30000})
    const current=await page.evaluate(patches=>{
      const s=poolQA.draw('clean')
      return {n:s.recoveries,pose:s.pose,fields:inspectLight(patches).patch}
    },patches)
    assert.deepEqual(current.pose,old.pose)
    for(const [id,t]of Object.entries(old.fields))assert(Math.abs(t.mid-current.fields[id].mid)<.001,id)
    data.recoveries=current.n
  }
  writeFileSync(path+'/report.json',JSON.stringify(data,null,2))
  assert.deepEqual(faults,[])
}finally{await browser.close()}
