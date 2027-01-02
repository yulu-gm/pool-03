import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {frame,build,measure,physics,sunLadders,diveLadders,boarding,clearRungs,interaction,saveKey}=await modules(`
  export {frame} from './src/v7/shared/world'
  export {saveKey} from './src/v7/shared/registry'
  export {measure} from './src/v7/shared/survey'
  export {physics} from './src/v7/shared/physics'
  export {build} from './src/v7/main/pools'
  export {sunLadders,diveLadders} from './src/v7/main/pools/data'
  export {boarding,clearRungs} from './src/v7/main/pools/climb'
  export {interaction} from './src/v7/main/case'`)
const all=[...sunLadders,...diveLadders]
const f=frame('P−1'),s=measure(build),rig=await physics()
const rungs=s.solids.filter(b=>b.id==='pool-rungs')
const foot=([x,y,z])=>({x,y,z,pitch:0,yaw:0})
const args=process.argv.slice(2)
let samples=0,hits=0
try{
  rig.add('P−1',s)
  assert.equal(rungs.length,5)
  for(const l of all){
    const {x,z,nx,nz,deck,wet,deep}=l
    const b=rungs.find(b=>Math.hypot(b.x-x-.131*nx,b.z-z-.131*nz)<.0001)
    assert(b,'Ladder location')
    for(const enter of [false,true]){
      const start=enter?deck:wet,end=enter?wet:deck
      const local=foot(start),p=f.pose(local)
      assert(rig.canStand(p))
      if(!deep||enter)assert(rig.support(p.x,p.y,p.z))
      local.yaw=Math.atan2(start[0]-x,start[2]-z)
      const clear=v=>rig.line(p.x,p.y+1.58,p.z,...f.world(...v),.012)
      const action=(pitch,ok=clear,zoom=1)=>interaction(deep?'abyss':'sun',{...local,pitch},1.58,{diving:+(deep&&!enter)},ok,4,zoom)
      assert.equal(action(enter?-.621:.04)?.ladder,l)
      assert(!action(1.34,clear,3.8))
      assert(!action(enter?-.621:.04,()=>false))
      const trip=boarding(l,start,enter)
      let last=trip.position(0),tones=0
      for(let i=1;i<=512;i++){
        const v=trip.position(i/512),offset=(v[0]-x)*nx+(v[2]-z)*nz
        if(v[1]<-.001)assert(offset>=.57,'Hull at submerged wall')
        assert(Math.hypot(v[0]-last[0],v[1]-last[1],v[2]-last[2])<.022,'jump')
        if(trip.tread(last[1],v[1]))tones++
        // Normal posture on the deck and bottom. During the climb the
        // camera must clear the uprights and the concrete return even
        // in a hunched position, independently of horizontal look.
        for(const h of [1.58,.929]){
          const eye=[v[0],v[1]+h,v[2]]
          const axis=f.world(...eye)
          for(const d of [[0,.13,0],[0,-.13,0],[.15,0,0],[-.15,0,0],[0,0,.15],[0,0,-.15]]){
            assert(rig.line(...axis,...f.world(...eye.map((a,j)=>a+d[j])),.002),'Head intersects rail')
            samples++
          }
        }
        last=v
      }
      assert.deepEqual(last,end)
      assert.equal(tones,5)
    }
    for(const side of [-.29,0,.29])for(const crouch of [false,true]){
      const v=foot(wet)
      v.x+=side*nz;v.z-=side*nx
      const p=f.pose(v)
      for(let i=0;i<80;i++){
        if(deep)rig.swim(p,.038*nx,0,-.038*nz)
        else rig.move(p,.038*nx,-.038*nz,crouch)
        const q=f.pose(p,true)
        assert((q.x-x)*nx+(q.z-z)*nz>.553,'passing a rung')
        hits++
      }
    }
    const old={...foot(wet),x:x+.321*nx,z:z+.321*nz}
    assert(clearRungs(old,l.deep)&&rig.canStand(f.pose(old))&&!clearRungs(old,l.deep))
    for(const p of [foot(deck),foot(wet)])assert(!clearRungs(p,l.deep))
  }
  console.log('PASS',samples,'eye rays,',hits,'swept contacts, 5 rail sets, 10 moves, 50 footfalls')
}finally{rig.dispose()}
if(!args.some(k=>['--images','--play'].includes(k)))process.exit()
const low=args.includes('--low'),dir='checks/v7/ladders'+(low?'-low':'')
mkdirSync(dir,{recursive:true})
const log=[]
const browser=await launch()
try{
  const p=await browser.newPage({viewport:{width:960,height:720},offline:true})
  const faults=errors(p)
  const uri=local('dist/POOL-03-V7.html')
  await p.goto(uri+'?qa'+(low?'&low':''))
  await p.waitForFunction(()=>window.poolQA)
  const snap=async(name,full=false)=>{
    if(!args.includes('--images'))return
    for(const m of full?['clean','clay','dv']:['dv']){
      const data=await p.evaluate(m=>{poolQA.draw(m,true);return m==='dv'?null:poolQA.image()},m)
      const path=dir+'/'+name+'-'+m+'.png'
      if(data)writeFileSync(path,Buffer.from(data.split(',')[1],'base64'))
      else await p.screenshot({path})
    }
  }
  const tick=(n,k={})=>p.evaluate(([n,k])=>poolQA.step(n,k),[n,k])
  const save=()=>p.evaluate(()=>poolQA.save())
  const load=async s=>p.evaluate(async s=>{await poolQA.load(s);return poolQA.step(4)},s)
  const place=async([x,y,z],l,pitch)=>p.evaluate(async q=>{
    await poolQA.place('P−1',q);await poolQA.wait();return poolQA.step(7)
  },[x,y+1.58,z,l.x,y+1.58+Math.hypot(x-l.x,z-l.z)*Math.tan(pitch),l.z])
  const check=(s,pt)=>assert(Math.hypot(...pt.map((v,i)=>v-s.local[['x','y','z'][i]]))<.007,JSON.stringify([pt,s.local]))
  let witness
  for(const [i,l]of all.entries()){
    const name=['east','north','south','diveSouth','diveNorth'][i]
    let row=await place(l.deck,l,-.62)
    assert(row.prompt.includes('下水'),name+' top')
    await snap(name,true)
    await tick(15,{use:true});row=await tick(3)
    assert(!row.progress&&await save(),'partial hold')
    let count=0
    for(const enter of [true,false]){
      if(!enter){
        row=await tick(1,{dx:Math.PI,dy:row.local.pitch-.08})
        row=await tick(5)
        assert(row.prompt.includes('上岸'),name+' at waterline '+JSON.stringify(row.local))
        await snap(name+'Below',i===0||i===4)
      }
      row=await tick(33,{use:true})
      assert(!await save(),'saved during pickup')
      for(let j=0;j<5;j++){
        row=await tick(l.deep?15:26)
        assert(!await save(),'saved over the edge')
        if(i===0&&[1,2,3].includes(j))await snap((enter?'down':'up')+j,true)
        count++
      }
      row=await tick(55)
      check(row,enter?l.wet:l.deck)
      assert.equal(!!row.flags.diving,enter&&l.deep)
      const point=await save();assert(point)
      row=await load(point);check(row,enter?l.wet:l.deck)
      if(!l.deep&&enter){
        assert(!row.objective.includes('上浮'))
        const s=await tick(61,{crouch:true})
        assert(s.under&&!s.flags.diving)
        row=await tick(66,{rise:true})
        assert(!row.under&&!row.flags.diving);check(row,l.wet)
      }
    }
    if(!l.deep){
      const x=l.x+l.nx*.311,z=l.z+l.nz*.311
      const old=await save()
      old.pose=f.pose({x,z,y:l.wet[1],yaw:Math.atan2(l.nx,l.nz),pitch:.09})
      old.crouched=true
      if(i===0)witness={...old,elapsed:4}
      row=await load(old)
      row=await tick(80,{forward:1,crouch:true})
      const dist=(row.local.x-l.x)*l.nx+(row.local.z-l.z)*l.nz
      assert(dist>.559&&dist<.64&&row.under,'sweep failed')
      assert(row.prompt.includes('上岸'),'crouch cannot climb')
      await tick(31,{use:true,crouch:true});row=await tick(180)
      check(row,l.deck)
      await place([l.x+.302*-l.nx,0,l.z+.302*-l.nz],l,-.62)
      row=await tick(6)
      if(i===0)assert(row.prompt.includes('下水'),'close A entrance')
    }
    log.push({name,count,deck:l.deck,wet:l.wet})
    console.log('PASS',name)
  }
  // The tightest legacy save also has to work with an ordinary keyboard,
  // without the QA harness or any direct camera controls.
  await p.evaluate(([slot,data])=>localStorage.setItem(slot,JSON.stringify(data)),[saveKey,witness])
  await p.goto(uri+(low?'?low':''))
  await p.waitForSelector('body[data-ready="1"]',{timeout:35000})
  assert(!await p.evaluate(()=>window.poolQA))
  await p.locator('#play').click()
  await p.waitForFunction(()=>document.querySelector('#hint').textContent.includes('上岸'),undefined,{timeout:6000})
  if(args.includes('--images'))await p.screenshot({path:dir+'/restore.png'})
  await p.keyboard.down('e')
  await p.waitForFunction(()=>parseFloat(document.querySelector('#hint i').style.width)>7)
  await p.waitForFunction(()=>document.querySelector('#hint').hidden)
  await p.keyboard.up('e')
  await p.waitForFunction(()=>document.querySelector('#tc').textContent.endsWith(':09')||document.querySelector('#tc').textContent.endsWith(':10'),undefined,{timeout:9500})
  await p.keyboard.press('p');await p.waitForSelector('#menu')
  const last=await p.evaluate(slot=>JSON.parse(localStorage.getItem(slot)),saveKey)
  assert(!last.crouched&&!last.flags.diving)
  check({local:f.pose(last.pose,true)},all[0].deck)
  console.log('PASS · old pool save, stand, keyboard ascent, dry landing')
  assert.deepEqual(faults,[])
}finally{
  writeFileSync(dir+'/results.json',JSON.stringify(log,null,2))
  await browser.close()
}
