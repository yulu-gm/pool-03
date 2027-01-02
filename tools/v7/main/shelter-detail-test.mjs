// node tools/v7/main/shelter-detail-test.mjs --camera-list
// --play --images [linenLocker-shutter ...] [--win --low] [--out=review]
// --profile measures a live hidden idle. --loss restores it after WebGL loss.
// --target=checks/v7/start.html compares an older build. All interior shots
// actually enter the shelter, so the body, door, prompts and search are live.
import * as T from 'three'
import {modules} from '../import.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {launch,local,errors} from '../browser.mjs'
import {installMeter} from './linear.mjs'
const args=process.argv.slice(2),has=k=>args.includes('--'+k)
const opt=(k,d)=>args.find(t=>t.startsWith('--'+k+'='))?.slice(k.length+3)??d
const chosen=args.filter(k=>!k.startsWith('--')),win=has('win'),low=has('low')
const root='checks/v7/'+opt('out','shelters'+(win?'-win':'')+(low?'-low':''))
const target=opt('target','dist/POOL-03-V7.html')
const {hides}=JSON.parse(readFileSync('src/v7/shared/plan.json'))
assert(/^checks\/v7\/[a-z0-9_-]+$/i.test(root))
import {takes,arrival,chase} from './shelter-shots.mjs'
for(const name of chosen)assert(name in takes,name)
const visual=['images','play','profile','loss'].some(has)
if(has('camera-list')){
  console.log(JSON.stringify(takes,null,2))
  if(!visual)process.exit(0)
}
// Test the manufactured surfaces separately from the solid Rapier doors.
// Each door must clear its fellow even at the small inward excursion of
// the folded edge. Sample the actual punched openings with the eye ray.
async function fittings(){
  const {measure,jointMatrix,shelters,changing,officeHides,fronts}=await modules(`
    export {measure,jointMatrix} from './src/v7/shared/survey'
    export {shelters} from './src/v7/main/craft/storage'
    export {changing} from './src/v7/main/craft/occupation/service'
    export {officeHides} from './whitebox/v7h/officeHides'
    export {fronts} from './whitebox/v7h/shelters'`)
  const model=measure(b=>{shelters(b);changing(b)})
  const items=model.parts.filter(p=>!p.mat.bakeOnly),raw={},cube=new T.BoxGeometry()
  const material=new T.MeshBasicMaterial({side:T.DoubleSide})
  const ray=new T.Raycaster(),matrix=new T.Matrix4()
  assert.equal(officeHides.length,hides.length)
  for(const base of officeHides){
    const h=hides.find(t=>t.id===base.id)
    assert.deepEqual(h.fronts,fronts(base))
    assert(Math.abs(base.a-h.a)<.00001&&h.x===base.x&&h.z===base.z)
    if(h.kind==='desk'){
      const edges=items.filter(p=>Math.abs(p.matrix.elements[12]-h.x)<1.25&&Math.abs(p.matrix.elements[14]-h.z)<.65)
      let head=Infinity,side=Infinity
      for(const p of edges){
        const e=p.matrix.elements,d=i=>(Math.abs(e[i])+Math.abs(e[i+4])+Math.abs(e[i+8]))/2
        const x=Math.abs(e[12]-h.x)-d(0),y=e[13]-d(1)
        if(x<.31)head=Math.min(head,y)
        if(y<=.80)side=Math.min(side,x)
      }
      assert(head>.86&&head<.93&&side>.512&&side<.55,h.id+' crawlway')
      raw[h.id]={head,side}
      continue
    }
    const local=new T.Matrix4().makeRotationY(h.a).setPosition(h.x,0,h.z).invert()
    const moving=items.filter(p=>model.joints[p.moving]?.key===h.id)
    const leaves=[]
    for(const p of moving){
      if(p.kind==='print')continue
      const m=new T.Mesh(p.geometry??cube,material)
      m.matrixWorld.copy(local).multiply(p.original??p.matrix)
      leaves.push(m)
    }
    let gap=Infinity,seated=Infinity,entry=Infinity
    for(let step=0;step<=180;step++){
      const poses=new Map()
      for(const p of moving){
        const j=model.joints[p.moving],s=Math.sign(j.turn[1])
        if(!poses.has(j))poses.set(j,local.clone().multiply(jointMatrix(j,step/180,new T.Matrix4())))
        const e=matrix.copy(poses.get(j)).multiply(p.matrix).elements
        // Conservative projections also bound the points between the
        // vertices of the compound rods, hinge plates and bent blades.
        const r=i=>(Math.abs(e[i])+Math.abs(e[i+4])+Math.abs(e[i+8]))/2
        const x=s*e[12]-r(0),z=e[14]-r(2),y=e[13]-r(1),top=e[13]+r(1)
        gap=Math.min(gap,2*x)
        assert(!(s*e[12]+r(0)>.536&&z<.4585),'leaf into jamb')
        if((top>.15&&y<.168||top>2.0841&&y<2.103)&&x<.045&&s*e[12]+r(0)>.023){
          assert(z>.415,'crossed the retracted latch stop')
        }
        if(top>.17&&y<1.92){
          seated=Math.min(seated,Math.hypot(x,z),Math.hypot(x,1.4-e[14]-r(2)))
          if(step===180)entry=Math.min(entry,x)
        }
      }
    }
    assert(gap>.0005&&seated>.31&&entry>.31,h.id+' swing')
    ray.ray.origin.set(0,1.63,0)
    const open=(x,y)=>{
      ray.ray.direction.set(x,y-1.63,.44).normalize()
      return ray.intersectObjects(leaves,false).length===0
    }
    const windows=[]
    for(const x of [-.151,.151]){
      assert(!open(x,1.24),'see-through sheet')
      let clear=0,bands=0,last=false
      for(let i=0;i<300;i++){
        const visible=open(x,1.57+.001*i)
        if(!last&&visible)bands++
        if(visible)clear++
        last=visible
      }
      assert(clear>=112&&clear<258&&bands>=6,h.id+' vent sight '+clear+' / '+bands)
      windows.push({x,clear,bands})
    }
    raw[h.id]={gap,seated,entry,windows}
  }
  return raw
}
const hardware=await fittings()
console.log('Openings and swing clearance',JSON.stringify(hardware))
if(!visual)process.exit(0)
mkdirSync(root,{recursive:true})
const report={target,authoredHardware:hardware,sha256:createHash('sha256').update(readFileSync(target)).digest('hex'),shots:{},runs:[]}
const save=()=>writeFileSync(root+'/report.json',JSON.stringify(report,null,2))
const browser=await launch()
try{
  const page=await browser.newPage({offline:true,viewport:{width:1152,height:864}})
  const failed=errors(page)
  if(win)await page.addInitScript(low=>{
    Object.defineProperty(navigator,'platform',{get:()=> 'Win32'})
    Object.defineProperty(navigator,'deviceMemory',{get:()=>low?4:8})
  },low)
  await page.goto(local(target)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:45000})
  await page.evaluate(installMeter)
  report.host=await page.evaluate(()=>{
    const gl=document.querySelector('#screen').getContext('webgl2')
    const info=gl.getExtension('WEBGL_debug_renderer_info')
    return {platform:navigator.platform,low:poolQA.state().low,renderer:gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER),
      parallel:!!gl.getExtension('KHR_parallel_shader_compile')}
  })
  if(has('images'))for(const [name,take] of Object.entries(takes)){
    if(chosen.length&&!chosen.includes(name))continue
    const s=await page.evaluate(async ({q,clock,steps,flags,floor})=>{
      const a=poolQA
      await a.place(floor,q,flags,clock);await a.wait();await a.step(2)
      for(const [n,k] of steps)await a.step(n,k)
      return a.state()
    },take)
    if(!take.steps.length)assert.equal(s.clip.action,take.id)
    else assert.equal(s.clip.hide,take.id)
    report.office??=s.stats.find(v=>v.id==='L0')
    const {local:at,y,prompt,clip:{porter,hidden,stage,locker},time,room}=s
    const row=report.shots[name]={take,at,y,prompt,hidden,stage,locker,time,room}
    if(take.flags.l0Chase){
      row.porter=porter
      row.range=Math.hypot(at.x-porter.x,at.z-porter.z)
      assert(hidden&&porter.visible&&stage==='chase'&&row.range<4.1,name)
    }
    for(const mode of has('clean')?['clean']:['dv','clean','clay']){
      const {optic,light,data,calls,triangles}=await page.evaluate(mode=>{
        const a=poolQA.draw(mode)
        if(a.lost)throw Error('Lost WebGL during '+mode)
        return {optic:a.optic,calls:a.gpu.calls,triangles:a.gpu.triangles,
          light:mode==='clean'?inspectLight({centre:[363,262,789,602],below:[200,620,952,819]}):null,
          data:mode==='dv'?null:poolQA.image().split(',')[1]}
      },mode)
      if(row.optic)assert.deepEqual(row.optic,optic,'viewpoint drift in '+name)
      else row.optic=optic
      if(light){
        Object.assign(row,{light,calls,triangles})
        if(name.endsWith('Locker-inside')&&!args.some(x=>x.startsWith('--target='))){
          // Radiance before tone mapping. Catch a sealed sightline,
          // blacked-out hardware or a broad leak through a closed leaf.
          const p=light.patch
          assert(p.below.mid>.003&&p.below.mid<.04&&p.centre.hi>p.below.mid*3,
            name+' reverse exposure '+JSON.stringify(p))
        }
      }
      const path=root+'/'+name+'-'+mode+'.png'
      if(data)writeFileSync(path,Buffer.from(data,'base64'))
      else await page.screenshot({path})
    }
    assert.deepEqual(failed,[])
    console.log(name,stage,hidden?'inside':'moving',row.range?.toFixed(3)??'')
    save()
  }
  if(has('play')){
    for(const h of hides)for(const side of h.fronts.keys()){
      const locker=h.kind==='locker'
      const row=await page.evaluate(async ({h,q,locker,side,profile,chase})=>{
        const a=poolQA,check=(v,msg)=>{if(!v)throw Error(h.id+' '+msg)}
        const delta=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
        const run={id:h.id,side,frames:0,rendered:0,exits:[],calls:0,triangles:0,closest:Infinity}
        const render=async(k={})=>{
          const fresh=profile||run.frames%4===0
          const s=await a.step(1,k,fresh)
          check(s.room===h.room&&!s.lost&&!s.recoveries,'unexpected room or renderer change')
          run.frames++
          if(fresh){
            check(s.gpu.triangles>100,'blank')
            run.rendered++
            run.calls=Math.max(run.calls,s.gpu.calls)
            run.triangles=Math.max(run.triangles,s.gpu.triangles)
          }
          return s
        }
        async function enter(flags={}){
          await a.place('L0',q,flags,9);await a.wait();await a.step(2)
          let s=a.draw('dv',false)
          check(s.clip.action===h.id&&s.prompt.includes('E'),'approach')
          let open=0,last=s.local,hidden=0
          for(let i=0;i<122;i++){
            s=await render({use:true})
            check(s.clip.hide===h.id&&s.clip.hold,'lost hold')
            if(s.clip.hidden&&!hidden)hidden=i+1
            if(s.clip.hidden&&i<(locker?90:60))check(!a.save(),'premature save')
            check(delta(s.local,last)<.056,'position jumped')
            const d=delta(s.local,h)
            open=Math.max(open,s.clip.locker)
            if(locker){
              check(Math.abs(s.clip.locker-(s.motion[h.id]??0))<1e-4,'leaf out of sync')
              if(d>.08&&d<1.32)check(s.clip.locker>.999,'body crossed a closing leaf')
            }else if(d<.98)check(s.y<.72,'stood up inside table')
            last=s.local
          }
          check(hidden&&s.clip.hidden&&delta(s.local,h)<.01,'never hidden')
          check(Math.abs(s.y-(locker?1.48:.63))<.01,'wrong eye')
          check(locker?open===1&&!s.clip.locker:open===0,'travel')
          run.hiddenFrame=hidden
          return s
        }
        let s=await enter()
        const save=a.save()
        check(save&&save.flags.l0Hide,'stable save')
        for(let i=0;i<96;i++){
          s=await render({dx:.06544985,dy:i<24?.032:i<72?-.032:.032})
          check(s.clip.hidden&&delta(s.local,h)<.01,'lost concealment on turn')
        }
        for(const backwards of locker?[false]:[false,true]){
          const exit=h.fronts[locker?0:backwards?side:1-side]
          await a.load(save);await a.wait();await a.step(3)
          if(backwards)await a.step(58,{dx:Math.PI/58})
          s=await a.step()
          check(s.clip.hidden&&s.clip.hide===h.id,'reload')
          check(s.prompt.includes(locker?'离柜':backwards?'原路':'另一侧'),'exit prompt '+s.prompt)
          for(let i=0;i<109;i++){
            s=await render({use:i===0})
            if(i===0)check(!a.save(),'saved on exit')
            const d=delta(s.local,h)
            if(locker&&d>.08&&d<1.32)check(s.clip.locker>.999,'leaf struck exiting player')
            if(!locker&&d<.98)check(s.y<.72,'hit table on exit')
          }
          check(!s.clip.hide&&!s.clip.hidden&&!s.flags.l0Hide&&Math.hypot(s.local.x-exit[0],s.local.z-exit[1])<.03,'exit point')
          run.exits.push({x:s.local.x,z:s.local.z})
        }
        // The real search from an unseen entry. Do not seed the
        // pursuer's transform or play a canned path through this room.
        s=await enter(chase)
        const entrance={x:q[0],z:q[2]}
        let closest=Infinity
        for(let i=0;i<640;i++){
          // Look back towards the entrance on each side of the desks.
          const turn=!locker&&i<20?Math.PI/60:0
          for(let j=0;j<3;j++){
            if(closest<3.5||i%15===0||i<20)s=await render({dx:turn})
            else s=await a.step(1,{dx:turn})
            const b=s.clip.porter
            check(s.clip.stage==='chase'&&s.clip.hidden&&s.clip.hold&&b.visible,'concealment broken')
            const d=delta(b,h)
            closest=Math.min(closest,d)
            run.closest=Math.min(run.closest,delta(b,entrance))
          }
          if(run.closest<.15&&delta(s.clip.porter,h)>5)break
        }
        check(run.closest<.15&&delta(s.clip.porter,h)>5,'porter did not approach and pass')
        run.minRange=closest
        run.departed=delta(s.clip.porter,h)
        await a.step(1,{use:true})
        s=await a.step(118)
        check(!s.clip.hidden&&!s.clip.hold&&s.clip.stage==='chase','failed to slip out')
        return run
      },{h,q:arrival(h,side),locker,side,profile:has('profile'),chase})
      report.runs.push(row);save();assert.deepEqual(failed,[])
      console.log(h.id,side,row.exits.length,'exit(s)',row.rendered,'renders')
    }
  }
  if(has('profile')||has('loss')){
    const seated=async h=>page.evaluate(async q=>{
      const a=poolQA
      await a.place('L0',q,{},9);await a.wait();await a.step(2)
      await a.step(1,{use:true});await a.step(128)
      return a.draw('dv')
    },arrival(h))
    if(has('profile')){
      report.profile={}
      for(const h of hides){
        assert.equal((await seated(h)).clip.hide,h.id)
        await page.evaluate(()=>{poolQA.play();poolQA.resetTiming()})
        await page.waitForFunction(()=>poolQA.state().samplesMs.length>=96,null,{timeout:30000})
        const stat=await page.evaluate(()=>{
          poolQA.pause()
          const s=poolQA.state(),t=s.samplesMs.slice(16).sort((a,b)=>a-b)
          const q=p=>+t[Math.ceil(t.length*p)-1].toFixed(2)
          return {median:q(.5),p95:q(.95),max:q(1),frames:t.length,programs:s.programs,
            buffers:s.buffers,passes:s.passCount,calls:s.gpu.calls,tris:s.gpu.triangles,
            hide:s.clip.hide,hidden:s.clip.hidden,recoveries:s.recoveries,lost:s.lost}
        })
        assert(stat.frames>=80&&stat.median>0&&stat.hidden&&stat.hide===h.id&&!stat.lost&&!stat.recoveries)
        report.profile[h.id]=stat
        console.log(h.id,stat.median,stat.p95,stat.calls,stat.tris)
      }
      save()
    }
    if(has('loss')){
      const before=await seated(hides.find(h=>h.kind==='locker'))
      await page.evaluate(()=>{
        const gl=document.querySelector('#screen').getContext('webgl2')
        const ext=gl.getExtension('WEBGL_lose_context')
        gl.canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),240),{once:true})
        ext.loseContext()
      })
      await page.waitForFunction(()=>poolQA.state().recoveries&&!poolQA.state().lost,null,{timeout:30000})
      report.restore=await page.evaluate(async()=>{
        const s=poolQA.draw('clean'),light=inspectLight()
        const hide=s.clip.hide,hidden=s.clip.hidden
        await poolQA.step(1,{use:true})
        const e=await poolQA.step(121)
        return {room:s.room,pose:s.pose,hide,hidden,light,n:s.recoveries,exited:!e.clip.hide&&!e.clip.hold}
      })
      const r=report.restore
      assert.deepEqual([r.room,r.pose,r.hide],[before.room,before.pose,before.clip.hide])
      assert(r.exited&&r.hidden&&r.light.dark<.07&&r.light.peak>.02)
      console.log('Restored',r.hide,r.n)
    }
  }
  assert.deepEqual(failed,[]);save()
}finally{await browser.close()}
