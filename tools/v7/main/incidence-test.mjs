import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {modules} from '../import.mjs'
import {groups} from '../cameras.mjs'
import {launch,local,errors} from '../browser.mjs'
import {installMeter} from './linear.mjs'

const args=process.argv.slice(2),live=args.includes('--play'),low=args.includes('--low')
const dir='checks/v7/incidence'+(args.includes('--win')?'-win':'')+(low?'-low':'')
mkdirSync(dir,{recursive:true})

async function packing(){
 const file=dir+'/slopes'+(process.platform==='win32'?'.exe':'')
 execFileSync(process.env.CXX||'c++',['-std=c++17','-pthread','-O2','tools/v7/main/incidence-test.cpp','-o',file],{stdio:'inherit'})
 execFileSync(file,{stdio:'inherit'})
 const {mainModules,incidence,incidenceLive,probeLayout,pack,measure,ShaderMaterial,charts,liquidId,refractionMesh,BoxGeometry}=await modules(`
  export {mainModules} from './src/v7/main'
  export * from './src/v7/shared/incidence'
  export {probeLayout} from './src/v7/shared/probes'
  export {pack} from './src/v7/app/pack'
  export {measure} from './src/v7/shared/survey'
  export {charts} from './src/v7/shared/charts'
  export {ShaderMaterial,BoxGeometry} from 'three'
  export {liquidId,refractionMesh} from './src/v7/main/pools/optics'`)
 const jobs=[]
 mainModules((id,load)=>jobs.push(load))
 let total=0,vertices=0,count=0
 const skip=async()=>{}
 for(const load of jobs){
   const d=await load()
   if(!d.directional)continue
   const s=measure(d.build),atlas=charts(s)
   const r=incidence(s)
   assert.deepEqual(r,await incidenceLive(s,skip))
   const field=probeLayout(d.probes,r,d.practical,d.air)
   const meta=JSON.parse(readFileSync('assets/v7/main/'+d.bake+'.json','utf8'))
   assert.deepEqual(field,meta.probe)
   assert.equal(atlas.checksum,meta.checksum)
   const table=new Int32Array(r.rows*512),art=new Map()
   const ordinals=new Int32Array(r.rows*512)
   for(const p of s.parts)if(p.mat.mark)art.set(p.mat.mark.key,[0,0,1,1])
   for(let i=0;i<r.rect.length;i+=4){
     const x=r.rect[i],y=r.rect[i+1],w=r.rect[i+2],h=r.rect[i+3]
     if(!w)continue
     assert(x>=0&&x+w<=512&&y>=0&&y+h<=r.rows)
     for(let j=0;j<h;j++)for(let k=0;k<w;k++){
       const p=x+k+512*(y+j)
       assert(p&&table[p]===0)
       table[p]=i+1
     }
   }
   assert.equal(table.reduce((n,p)=>n+!!p,0),r.points)
   const mat=new ShaderMaterial(),create=rect=>pack(d.id,s,atlas,art,[mat,mat,mat],d.probes,undefined,skip,rect)
   const plain=await create(undefined),full=await create(r.rect),base=new Map()
   plain.root.traverse(o=>{if(o.geometry)base.set(o.name,o.geometry.attributes.sourceIds.array)})
   let corners=0,maxError=0,subdivided=0,omitted=0
   full.root.traverse(o=>{
     if(!o.geometry)return
     const {sourceIds,chart,surface}=o.geometry.attributes,before=base.get(o.name)
     assert(before&&before.length===sourceIds.array.length)
     for(let i=0;i<sourceIds.count;i++){
       const at=i*4,a=sourceIds.array
       const code=(a[at]>>10)+((a[at+1]>>10)<<6)+((a[at+2]>>10)<<12)
       assert((a[at]&1023)===before[at]&&(a[at+1]&1023)===before[at+1]&&(a[at+2]&1023)===before[at+2]&&a[at+3]===before[at+3])
       if(!code)continue
       const j=table[code]-1
       assert(j>=0)
       const u=chart.getX(i)*atlas.width-.5-atlas.rect[j],v=chart.getY(i)*atlas.height-.5-atlas.rect[j+1]
       const bits=surface.getY(i)
       const dx=(code&511)-r.rect[j]+(bits&15)/16,dy=(code>>9)-r.rect[j+1]+(bits>>4)/16
       assert(!s.parts[Math.floor(j/24)].mat.emit)
       for(const [p,n,q,m] of [[u,atlas.rect[j+2],dx,r.rect[j+2]],[v,atlas.rect[j+3],dy,r.rect[j+3]]]){
         assert(q>=0&&q<=m-1)
         if(n===1)continue
         const delta=Math.abs(p*(m-1)/(n-1)-q)
         maxError=Math.max(maxError,delta)
         assert(delta<=1/32+.0005,JSON.stringify({p,n,q,m,i,j,dx,dy,delta}))
         if(Math.abs(p)<.00011)assert.equal(q,0)
         if(Math.abs(p-n+1)<.00011)assert.equal(q,m-1)
       }
       ordinals[r.rect[j]+512*r.rect[j+1]]++
       corners++
     }
   })
   // A segmented pool lining has interior vertices. On five bed slabs
   // the underside and four buried returns are intentionally culled.
   const box=new BoxGeometry(1,1,1)
   for(let i=0;i<r.rect.length;i+=4)if(r.rect[i+2]){
     const n=ordinals[r.rect[i]+512*r.rect[i+1]]
     if(n===4)continue
     const p=s.parts[Math.floor(i/24)],tank=liquidId(p,d.id)
     if(p.geometry?.userData.flatReceiver){
       assert.equal(i/4%6,2)
       assert(p.mat.reflectFloor&&p.geometry.userData.lightFace===2)
       assert.equal(n,p.geometry.attributes.position.count)
       assert(n>4)
       subdivided++
       continue
     }
     assert(tank)
     const shape=refractionMesh(p,box,tank)
     const normal=shape.attributes.normal,axis=(i/4%6)>>1,sign=(i&4)?-1:1
     let expected=0
     for(let k=0;k<normal.count;k++)if(normal.getComponent(k,axis)*sign>.99)expected++
     assert.equal(n,expected)
     if(n)subdivided++;else omitted++
     if(shape!==box)shape.dispose()
   }
   box.dispose()
   assert.equal(omitted,d.id==='P−1'?20:d.id==='00'?5:0)
   plain.dispose();full.dispose();mat.dispose()
   console.log(d.id,r.faces,'sheets',r.points,'samples',r.rows,'rows',corners,'verified vertices, error',maxError,subdivided,'splits',omitted,'buried')
   count++;total+=r.points;vertices+=corners
 }
 assert.equal(count,9)
 console.log('PASS',total,'independent addresses and',vertices,'packed surface vertices')
}

async function eye(){
 const b=await launch()
 try{
  const page=await b.newPage({offline:true,viewport:{width:1152,height:864}})
  const warnings=errors(page),audit={}
  if(args.includes('--win'))await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=> 'Win32'}))
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA)
  await page.evaluate(installMeter)
  const flights={
    'L0':{
      upperA:[-36.8,1.58,1.02,-34.65,1.79,2.06,0],
      lowerC:[37.08,-10.07,3.69,36.58,-8.64,9.83,-11.65,{l0C:1,l0Key:1,l0Fuse:1,power:1,tape:1,record:1}],
      crossingD:[37.38,3.73,-1.72,32.3,2.06,.73,2.15,{l0C:1,l0Key:1,l0Fuse:1,power:1,tape:1,record:1}]
    }
  }
  const list=['upperA','lowerC','crossingD','desk','east','tea','lamp501','wallJoint','guest501','tile03','sunlight','backC','service','doorF','claimBay','salt','moon']
  for(const [floor,shots] of [...Object.entries(groups),...Object.entries(flights)]){
    for(const [name,q] of Object.entries(shots)){
      if(!list.includes(name))continue
      const rows=await page.evaluate(async({floor,q})=>{
        const a=poolQA
        await a.place(floor,q.slice(0,6),q[7]||{},5,q[1]-(q[6]||0))
        await a.wait()
        const capture=(mode,on)=>{
          a.relief(on)
          const s=a.draw(mode)
          let l
          inspectLight({},false,x=>l=x)
          return {pixels:l,samples:s.samples,draws:s.gpu.calls,tris:s.gpu.triangles}
        }
        return ['clean','clay'].map(mode=>{
          const first=capture(mode,0),a=capture(mode,0),b=capture(mode,1),hold=capture(mode,1),back=capture(mode,0),last=capture(mode,0)
          if(a.draws!==b.draws||a.tris!==b.tris)throw Error('cost')
          let drift=0,changed=0,mean=0,peak=0,bright=0,noise=0,unstable=0,worstDrift=0,reverse=0
          for(let i=0;i<a.pixels.length;i+=4){
            const x=a.pixels[i+1],y=b.pixels[i+1]
            const dx=Math.abs(back.pixels[i+1]-x)
            noise+=dx
            if(dx){drift++;worstDrift=Math.max(worstDrift,dx)}
            const transient=first.pixels[i+1]!==x||hold.pixels[i+1]!==y||back.pixels[i+1]!==last.pixels[i+1]
            if(transient){unstable++;continue}
            if(dx){reverse++;continue}
            const h=Math.abs(x-y)/Math.max(.02,x)
            if(h>.003)changed++
            if(h>.065)bright++
            mean+=h;peak=Math.max(peak,h)
          }
          const count=a.pixels.length/4
          return {mode,changed,bright,drift,reverse,unstable,count,samples:a.samples,mean:mean/count,noise:noise/count,worstDrift,peak,draws:a.draws}
        })
      },{floor,q})
      audit[name]=rows
      const [r,clay]=rows
      console.log(name,rows.map(r=>[r.samples,r.changed,r.bright,r.drift,r.unstable,r.reverse,r.noise.toExponential(2),r.worstDrift.toFixed(6),r.mean.toFixed(5),r.peak.toFixed(4)].join(' ')).join(' / '))
      for(const v of rows){
        assert.equal(v.drift,0)
        assert.equal(v.unstable,0)
      }
      assert.equal(clay.peak,0)
      assert(Number.isFinite(r.mean)&&r.mean<.072)
      if(low)assert.equal(r.peak,0)
      else assert(r.changed>120)
      if(args.includes('--images'))for(const i of [0,1]){
         const raw=await page.evaluate(i=>{poolQA.relief(i);poolQA.draw('clean');return poolQA.image()},i)
         writeFileSync(dir+'/'+name+'-'+i+'.png',Buffer.from(raw.split(',')[1],'base64'))
      }
    }
  }
  writeFileSync(dir+'/readings.json',JSON.stringify(audit,null,2))
  assert(Object.keys(audit).length===list.length)
  assert.deepEqual(warnings,[])
 }finally{await b.close()}
}
if(live)await eye()
else await packing()
