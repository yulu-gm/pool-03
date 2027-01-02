// Pixel compare the same real WebGL frame with portal filtering switched off
// and on. This includes parked reflection operators and transparent transoms.
import {execFileSync} from 'node:child_process'
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const args=process.argv.slice(2),low=args.includes('--low'),all=args.includes('--pan')
const stairs=args.includes('--stairs'),tilt=args.includes('--tilt')
const out=args.find(arg=>arg.startsWith('--out='))?.slice(6)
const unbatch=args.includes('--unbatch')
assert(!out||/^[a-z0-9_-]+$/i.test(out))
const dir=out?'checks/v7/'+out:'checks/v7/sight'+(stairs?'-stairs':'')+(tilt?'-tilt':'')+(low?'-low':args.includes('--win')?'-win':'')+(unbatch?'-unbatch':'')
const {links}=JSON.parse(readFileSync('src/v7/shared/plan.json','utf8'))
const frames=[],differences=[]
mkdirSync(dir,{recursive:true})
if(stairs){
  const out=dir.split('/').at(-1)
  execFileSync(process.execPath,['tools/v7/main/stair-detail-test.mjs','--camera-list','--out='+out])
  const cameras=JSON.parse(readFileSync(dir+'/cameras.json','utf8'))
  for(const [id,{floor,q,tag}] of Object.entries(cameras)){
    if(args.some(s=>!s.startsWith('-'))&&!args.includes(id)&&!args.includes(tag))continue
    frames.push([floor,id,q,tag])
  }
}else for(const [f,group] of Object.entries(groups))for(const [id,q] of Object.entries(group)){
  if(args.some(s=>!s.startsWith('-'))&&!args.includes(id)&&!args.includes(f))continue
  frames.push([f,id,q])
}
if(all&&!stairs&&!args.includes("--shots"))for(const [tag,link] of Object.entries(links)){
  for(const p of [link.a,link.b]){
    const [x,y,z]=p.local,dx=+(p.side==='E')- +(p.side==='W'),dz=+(p.side==='S')- +(p.side==='N')
    const flags={power:1,l0C:1,copy:1,paper:1,mirror:1,liftDown:+(p.f==='00')}
    const step=tag==='H'?1.18:.83
    frames.push([p.f,tag+'-'+p.room,[x-step*dx,y+1.59,z-step*dz,x+4*dx,y+1.47,z+4*dz,y,flags]])
  }
}
const browser=await launch()
try{
  const w=Number(process.env.WIDTH||800)
  const p=await browser.newPage({viewport:{width:w,height:w*.75}})
  if(args.includes('--win'))await p.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=> 'Win32'}))
  const faults=errors(p)
  await p.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':'')+(unbatch?'&unbatch':''))
  await p.waitForFunction(()=>window.poolQA)
  const rows=[]
  for(const [floor,id,q,tag] of frames){
    const pans=await p.evaluate(async({floor,q,all,tag,tilt})=>{
      const a=window.poolQA
      const r=await a.place(floor,q,q[7]||{},5,q[1]-(q[6]||0))
      await a.wait()
      if(tag&&r.tag!==tag)throw Error('Missing tread '+tag)
      const screen=document.getElementById('screen')
      const gl=screen.getContext('webgl2')
      const {width,height}=screen
      const sample=v=>{
        a.culling(v)
        const {gpu,culled,passCount,active}=a.draw('clean')
        const pixels=new Uint8Array(4*width*height)
        gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
        return {pixels,triangles:gpu.triangles,calls:gpu.calls,passCount,culled,active}
      }
      function delta(b,c){
        let changed=0,strong=0,max=0,mass=0
        for(let j=0;j<b.length;j+=4){
          const k=Math.max(Math.abs(b[j]-c[j]),Math.abs(b[j+1]-c[j+1]),Math.abs(b[j+2]-c[j+2]))
          if(k>1)strong++
          if(k>0){changed++;mass+=k;if(k>max)max=k}
        }
        return {changed,strong,max,mass}
      }
      const rows=[],count=width*height
      for(let i=0;i<(all?6:1);i++){
        a.point({yaw:r.pose.yaw+(tilt?.31:0)+i*Math.PI/3,pitch:tilt?(i%2?.56:-.51):r.pose.pitch})
        const {pixels:b,...before}=sample(false),{pixels:c,...after}=sample(true)
        const first=delta(b,c),{strong,max,mass}=first
        // Count a fringe pixel only above the same 1-code rounding
        // tolerance used on a clean frame. Even those 1-code changes
        // contribute to the full integrated error. Single-sample paths
        // (including Win32 and compatibility mode) never use this exception.
        const msaa=r.samples>1
        const fringe=msaa&&strong<=.0001*count&&max<=48&&mass<=.00035*count
        const images=[]
        let repeat
        if(max>1&&!fringe){
          // Some Metal MSAA resolves fluctuate even with culling unchanged.
          // Disambiguate by replaying both orders without moving the lens.
          // Accept a transient only if both replays agree to within one code
          // and the original excursion also occurs against its own control.
          const x=sample(true).pixels,y=sample(false).pixels
          const u=sample(false).pixels,v=sample(true).pixels
          const self=[delta(c,x),delta(b,y)],pairs=[delta(y,x),delta(u,v)]
          const transient=msaa&&strong<=.0001*count&&mass<=.00035*count&&
            pairs.every(d=>d.max<=1)&&self.some(d=>d.max>=max-1)
          repeat={self,pairs,transient}
          if(!transient)for(const v of [false,true]){a.culling(v);a.draw('clean');images.push(a.image())}
        }
        rows.push({i,before,after,...first,samples:r.samples,fringe,repeat,images})
      }
      return rows
    },{floor,q,all,tag,tilt})
    for(const {images,...r} of pans){
      const name=id+(r.i?'_'+r.i:'')
      const entry={floor,name,...r}
      rows.push(entry)
      if(images.length){
        differences.push(name)
        console.log('CHECK',name,r.changed,'pixels, max',r.max)
        for(const [i,label] of ['full','clean'].entries())
          writeFileSync(dir+'/'+name+'-'+label+'.png',Buffer.from(images[i].split(',')[1],'base64'))
      }
    }
    if(faults.length)throw Error(faults[0].slice(0,400))
  }
  const summary={}
  for(const f of ['all',...new Set(rows.map(r=>r.floor))]){
    const s=f==='all'?rows:rows.filter(r=>r.floor===f)
    const avg=(k,name)=>Math.round(s.reduce((a,r)=>a+r[k][name],0)/s.length)
    const pair=name=>['before','after'].map(k=>avg(k,name))
    summary[f]={frames:s.length,edge:s.filter(r=>r.max>1&&r.fringe).length,transient:s.filter(r=>r.repeat?.transient).length,differences:s.filter(r=>r.max>1&&!r.fringe&&!r.repeat?.transient).length,calls:pair('calls'),triangles:pair('triangles')}
  }
  console.log(summary)
  writeFileSync(dir+'/report.json',JSON.stringify({summary,differences,rows},null,2))
  assert.deepEqual(differences,[])
  assert(rows.length)
}finally{await browser.close()}
