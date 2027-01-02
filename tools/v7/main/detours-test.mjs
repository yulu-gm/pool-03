// Independent main-building playthroughs. From the checkout root:
//   node tools/v7/main/detours-test.mjs [--low] [--images] [route ...]
// The first run builds the isolated game, runs the existing pilot and takes
// its actual checkpoints. Use --reuse to replay that exact build and seed.
// --current uses the already built local game with the integration stubs.
// No q.place(), q.point(), flag unlock, wall override or culling override.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {launch,local,errors} from '../browser.mjs'
import {sampleDepth} from './read-depth.mjs'
import {installMeter} from './linear.mjs'
import {installDispatchWalk} from './dispatch-walk.mjs'

process.chdir(fileURLToPath(new URL('../../../',import.meta.url)))
const args=process.argv.slice(2),has=s=>args.includes('--'+s)
const images=has('images'),low=has('low')
const current=has('current')
const file=current?'dist/POOL-03-V7.html':'dist/main/POOL-03-V7.html'
const base='checks/v7/detours'+(current?'-current':'')
const dir=base+(low?'-low':''),seed=base+'/seed.json'
const plan=JSON.parse(readFileSync('src/v7/shared/plan.json','utf8'))
const labels={
  fold:'后梯未接线，三次折返',
  submerged:'日光大厅三梯交替上下水',
  closed:'未排水时潜入闸前，蹲行退回',
  drain:'先排水后取带，中途读档',
  deep:'深潜至池底，换梯上岸',
  AB:'未动双控，反走 B、A 梯',
  dispatch:'北墙逗留，分拣台与回拨读档',
  chasePool:'追逐中走 A 梯离开并返回',
  reentry:'调查空取号盒，追逐中走后梯',
  west:'逃离后反向穿过茶水间，四处藏身读档',
  unpowered:'未送电跨 C、D 平台再退回',
  tv:'先查断电录像机，送电后放入转存带重播',
  reroute:'送电后首次走夜班背门，改由 J 返回',
  nested:'C、D 直接往返，迁移两个方向的旧记录',
  wetdoor:'供电后经水痕进入布草间，逆行 F 梯',
  E:'上端试门，抽纸带后双向过 E 梯',
  north:'先医务室后收发室，越过总机，反向登桥',
  F:'不取纸带，F、D 连续折返',
  lift:'先铜牌后原带，四趟贯通电梯',
  recall:'先原带，出电梯后经 F、E 折返',
  east:'月池干湿两路，再取铜牌'
}
const requested=args.filter(a=>!a.startsWith('--'))
const ids=requested.length?[...new Set(requested)]:Object.keys(labels)
for(const id of ids)assert(Object.hasOwn(labels,id),'Unknown detour '+id)
mkdirSync(dir,{recursive:true})
mkdirSync(base,{recursive:true})
const json=(path,obj)=>writeFileSync(path,JSON.stringify(obj,null,2))
function node(...args){
  const r=spawnSync(process.execPath,args,{stdio:'inherit'})
  if(r.error)throw r.error
  assert.equal(r.status,0,'Failed to generate checkpoints: '+args.join(' '))
}
if(!has('reuse')){
  if(!current)node('tools/v7/package.mjs','--main-only')
  node('tools/v7/pilot.mjs','--out=detour-seed',...current?[]:['--main-only'])
}
const hash=createHash('sha256').update(readFileSync(file)).digest('hex')
if(!has('reuse')){
  const saves={}
  for(const id of ['pool','dive','archive','dispatch','pursuit','plant','return','north','moon'])
    saves[id]=JSON.parse(readFileSync('checks/v7/detour-seed/'+id+'.save.json','utf8'))
  json(seed,{hash,saves})
}
const {hash:original,saves}=JSON.parse(readFileSync(seed,'utf8'))
assert.equal(hash,original,'Build changed. Run without --reuse to generate fresh checkpoints.')
const rows=[],entered=new Set()
const title=(f,id)=>f+' '+(plan.rooms[id]?.title||({H:'贯通电梯',phone:'西门电话',sorting:'分拣间'})[id]||id)
function report(){
  const totals={}
  for(const k of ['metres','ticks','frames','crossings','reloads','drift','unsupported','gaps','faults'])
    totals[k]=rows.reduce((n,r)=>n+r[k],0)
  const missed=Object.keys(plan.rooms).filter(id=>!entered.has(id))
  const failed=rows.filter(r=>!r.ok).map(r=>r.id)
  const out=requested.length?dir+'/replay':dir+'/summary'
  json(out+'.json',{file,hash,low,rows,totals,missed,failed})
  const lines=[
    '# POOL–03 主楼非标准路线',
    '',
    (current?'当前联调版':'主楼独立包')+' `'+hash+'`，'+(low?'低显存':'默认')+'模式。由实际通关节点出发，使用 60 Hz 输入、角色碰撞和真实交互。房间覆盖仅统计各段实际进入的空间，不计继承的访问历史。',
    '',
    '通过 '+(rows.length-failed.length)+' / '+rows.length+' 段，实走 '+totals.metres.toFixed(1)+' m，'+totals.ticks+' 步模拟，'+totals.crossings+' 次换层，'+totals.reloads+' 次读档。画面抽样 '+totals.frames+' 次。已进入 '+(Object.keys(plan.rooms).length-missed.length)+' / '+Object.keys(plan.rooms).length+' 个房间。'+(missed.length?'本次未覆盖 '+missed.join('、')+'。':''),
    '',
    '| 路线 | 起点 | 终点 | 水平米数 | 模拟步 | 换层 | 读档 | 画面抽样 | 结果 |',
    '| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- |'
  ]
  for(const r of rows)lines.push('| '+[r.id+' · '+labels[r.id],r.start,r.end,r.metres.toFixed(1),r.ticks,r.crossings,r.reloads,r.frames,r.ok?'通过':'失败'].join(' | ')+' |')
  lines.push('','仅统计水平步行和游泳，不含电梯垂距与异常传送。换层含楼梯、跨区切换和电梯。移动按距离抽帧，加载期间按动画帧让出主线程，不用于帧率评估。旧记录只更改历史楼层标签或旧爬梯偏移。')
  writeFileSync(out+'.md',lines.join('\n')+'\n')
  return {totals,missed,failed}
}
const browser=await launch()
try{
  const p=await browser.newPage({offline:true,viewport:{width:560,height:420}})
  const faults=errors(p)
  await p.addInitScript({content:'window.readOpaqueDepth='+sampleDepth.toString()})
  await p.goto(local(file)+'?qa'+(low?'&low':''))
  await p.waitForFunction(()=>window.poolQA)
  await p.evaluate(installMeter)
  await p.evaluate(installDispatchWalk)
  await p.evaluate(install,{plan,saves})
  for(const id of ids){
    const from=faults.length
    const run=await p.evaluate(key=>window.detour(key),id)
    run.errors=faults.slice(from)
    const row={
      id,start:title(...run.start),end:title(...run.end),metres:run.metres,ticks:run.ticks,
      crossings:run.crossings,reloads:run.replays.length,frames:run.frames,active:run.activeMax,
      unsupported:run.unsupported,drift:run.drift.length,gaps:run.holes.length,faults:run.errors.length,
      ok:!run.error&&!run.unsupported&&!run.drift.length&&!run.holes.length&&!run.errors.length
    }
    for(const room of run.entered)entered.add(room)
    rows.push(row)
    json(dir+'/'+id+'.json',run)
    if(images||!row.ok){
      for(const mode of ['clean','clay','dv']){
        const png=await p.evaluate(m=>{
          poolQA.draw(m,m!=='dv')
          return m==='dv'?null:poolQA.image().split(',')[1]
        },mode)
        const file=dir+'/'+id+'-'+mode+'.png'
        if(png)writeFileSync(file,Buffer.from(png,'base64'))
        else await p.screenshot({path:file})
      }
    }
    report()
    console.log(row.ok?'PASS':'FAIL',id,row.start,'→',row.end,row.metres.toFixed(1)+'m',row.reloads+' reloads',run.error||'')
  }
  const {totals,missed,failed}=report()
  console.log(totals)
  if(!requested.length)assert.deepEqual(missed,[],'Missed rooms: '+missed)
  assert.deepEqual(failed,[],'Failing detours: '+failed)
}finally{await browser.close()}

function install({plan,saves}){
  const {floors,links}=plan,{abs,sin,cos,hypot,atan2,min,max,PI}=Math
  const q=poolQA,round=n=>+n.toFixed(4)
  let r,s,lastRead,entered
  function info(){
    return [s.floor,s.tag||s.room,s.clip?.stage,...['x','y','z'].map(k=>round(s.local[k])),s.prompt,s.caption,s.objective,s.active.join('/')]
  }
  const need=(ok,why='Unexpected state')=>{if(!ok)throw Error(why+' '+info().join(' '))}
  const event=key=>r.events.push([r.ticks,key,...info()])
  const note=(...a)=>event(a.join(' '))
  function enter(){
    if(Object.hasOwn(plan.rooms,s.room))entered.add(s.room)
    event('enter')
  }
  async function load(key){
    s=await q.load(saves[key])
    r.start=info()
    enter()
  }
  // Clear colour is #050606. Check linear input before autoexposure. Avoid
  // false positives from isolated subpixel edges or a single 8-bit texel.
  function check(why){
    const {optic}=q.draw('clean')
    r.frames++
    lastRead=r.metres
    let count=0,mid=0,longest=0,field
    const {w,h}=inspectLight({},false,(pixels,w,h)=>{field=pixels})
    const scan=depth=>{
      count=mid=longest=0
      const pixels=field
      let run=0
      for(let i=0;i<pixels.length;i+=4){
        const x=i/4%w,y=(i/4/w)|0
        if(x===0)run=0
        if(depth&&depth[i/4]<1){run=0;continue}
        if(abs(pixels[i]-.001517635)>.0000021||abs(pixels[i+1]-.001821162)>.0000021||abs(pixels[i+2]-.001821162)>.0000021){run=0;continue}
        longest=max(longest,++run)
        count++
        if(abs(x/w-.5)<.25&&abs(y/h-.5)<.25)mid++
      }
    }
    const candidate=()=> (count>w*h*.00052||mid>w*h*.0002)&&longest>=6
    scan()
    // In the 8-bit path a dark CRT or a painted cabinet can quantize
    // to the exact RGB clear value. Prove a world gap against the same
    // frame's untouched opaque depth before reporting it.
    if(!candidate())return
    const pixels=count,depth=readOpaqueDepth(true)
    scan(depth)
    r.depthChecks.push({tick:r.ticks,pixels,background:count})
    if(candidate())r.holes.push({why,tick:r.ticks,info:info(),pose:s.pose,optic,count,mid,longest})
  }
  function box(x,z,f=s.floor){
    const {origin:o,axisX:a,axisZ:b}=floors[f]
    return [o[0]+x*a[0]+z*b[0],o[2]+x*a[2]+z*b[2]]
  }
  function path(tag,reverse=false,more=.76){
    const arr=links[tag].path.map(([x,,z])=>[x,z])
    if(reverse)arr.reverse()
    const [x,z]=arr.at(-1),[u,v]=arr.at(-2),w=more/hypot(x-u,z-v)
    if(more)arr.push([x+w*(x-u),z+w*(z-v)])
    return arr
  }
  async function play(key,migrate){
    const original=q.save()
    need(original,'No save '+key)
    const v=structuredClone(original)
    if(migrate)migrate(v)
    const a=info()
    check(key+' before')
    s=await q.load(v)
    check(key+' after')
    const b=info(),delta=hypot(...Object.keys(original.pose).map(k=>original.pose[k]-s.pose[k]))
    const row={key,n:r.ticks,a,b,delta,legacy:migrate?v.pose:undefined,source:v.floor,resumed:s.pose}
    r.replays.push(row)
    if(delta>.015||a[0]!==b[0]||a[1]!==b[1])r.drift.push(row)
    for(const k of ['power','paper','tape','drain','record','night','l0Hatch','l0Posted','mirror','master','badge','l0C','l0Fuse','l0Key'])
      need(!!original.flags[k]===!!s.flags[k],'Lost '+k+' when loading '+key)
  }
  async function tick(n=1,input={},render=true){
    const prev=s
    s=await q.step(n,input)
    r.ticks+=n
    const d=hypot(s.pose.x-prev.pose.x,s.pose.z-prev.pose.z)
    if(d<.5*n&&s.floor===prev.floor)r.metres+=d
    if(prev.floor!==s.floor)r.crossings++
    if(s.caption&&s.caption!==prev.caption)event('caption')
    if(s.prompt&&s.prompt!==prev.prompt)event('prompt')
    if(s.room!==prev.room||s.floor!==prev.floor||s.clip?.stage!==prev.clip?.stage)enter()
    // P−1 ladder animation temporarily has neither ground nor a saveable pose.
    if(!s.ride&&!s.flags.diving&&!s.ground&&!s.flags.l0Hide&&(s.floor!=='P−1'||q.save()))r.unsupported++
    need(!s.lost,'WebGL context lost')
    r.activeMax=max(r.activeMax,s.active.length)
    if(s.wanted.some(k=>!s.active.includes(k))){
      await new Promise(resolve=>requestAnimationFrame(resolve))
      q.renderFrame()
      s=q.state()
    }
    if(render&&(s.room!==prev.room||s.floor!==prev.floor||r.metres-lastRead>(s.tag ? .8 : 1.25)))check('move')
    return s
  }
  async function turn(yaw,pitch=0){
    const d=s.pose.yaw-yaw
    return tick(1,{dx:atan2(sin(d),cos(d)),dy:s.pose.pitch-pitch},false)
  }
  async function pan(id,n=4){
    const {yaw,pitch}=s.pose
    for(let i=0;i<n;i++){
      await turn(yaw+i*2*PI/n,pitch)
      check(id+'-'+i)
    }
    return turn(yaw,pitch)
  }
  async function walk(points,{f=s.floor,keys={},stop,stall=false,target=.046}={}){
    for(let i=0;i<points.length;i++){
      const [x,z]=points[i],[X,Z]=f?box(x,z,f):points[i],last=i===points.length-1
      let best=1e4,blocked=0
      for(let j=0;j<2600;j++){
        const u=s.pose.x-X,v=s.pose.z-Z,d=hypot(u,v)
        if(stop?.(s))return
        if(d<(last?target:.14))break
        if(best>d+.005){best=d;blocked=0}
        else if(++blocked>60||j===2599){
          if(stall&&last){note('blocked',f,x,z,d.toFixed(3));return}
          throw Error('Blocked '+[f,x,z]+' #'+i+' '+info().join(' '))
        }
        const da=s.pose.yaw-atan2(u,v)
        await tick(1,{forward:min(1,d*(last?1.62:3.22)),dx:atan2(sin(da),cos(da)),dy:s.pose.pitch,sprint:true,...keys})
        if(s.clip?.stage==='blackout')return
      }
    }
    await tick(10,keys)
  }
  const run=(...p)=>walk(p)
  const world=(points,opt={})=>walk(points,{f:null,...opt})
  async function pass(tag,reverse=false){
    const L=links[tag],a=reverse?L.b:L.a,b=reverse?L.a:L.b
    need(s.floor===a.f,'Wrong approach '+tag)
    await world(path(tag,reverse))
    need(s.floor===b.f&&s.room===b.room,'Landing '+tag)
  }
  async function look(x,y,z){
    const [a,b]=box(x,z),u=s.pose.x-a,v=s.pose.z-b
    await turn(atan2(u,v),atan2(y-s.local.y-s.y,hypot(u,v)))
    return tick(1)
  }
  async function use(text,n,at){
    await tick(2)
    if(at)await look(...at)
    need(s.prompt.includes(text),'Expected '+text)
    await tick(1,{use:true})
    await tick(n-1,{use:true})
    await tick(2)
  }
  const toPanel=[[24.86,.35],[3,.35],[-1.12,.35],[-1.12,4.412],[-5.234,4.412],[-5.22,.431],[-12.921,.431],[-12.921,-6.031],[-10.326,-6.031],[-10.326,-9.735],[-7.9,-10.52]]
  const tv=[[-7.9,-10.52],[-2.55,-10.85],[1,-10.85],[13.668,-10.85],[16.42,-9.22],[18.15,-9.22]]
  const routes={
    async fold(){
      await load('pool')
      await run([-16.21,1.2],[-12.3,1.2],[-12.24,5.5],[-12.8,10.51],[0,10.8],[0,14.5])
      const E=path('E',true)
      await pan('lower',4)
      for(let i=0;i<3;i++){
        await world([...E.slice(0,3),[-47.22,17.04]])
        await play('tape'+i)
        check('beforeFold'+i)
        await world([E[3]],{stop:u=>u.local.z<15.001})
        need(s.flags.fold&&!s.flags.paper&&!s.active.includes('N+1'),'E anomaly')
        note('reset')
        if(i===1)await play('repeat')
      }
      await run([0,10.8],[-12.8,10.51],[-12.24,5.5],[-12.3,1.2],[-30.45,1.2])
      need(s.floor==='L0'&&!s.flags.l0C&&!s.flags.power)
    },
    async submerged(){
      await load('pool')
      await run([-16.21,1.2],[-24.9,1.2],[-30.46,1.2]);await pass('A')
      await run([35.42,7.2])
      await use('下水',35,[34.70,.34,7.2])
      need(!q.save());await tick(78);check('descent')
      await tick(107);await play('wet')
      need(s.local.y< -1.42&&!s.flags.diving)
      await walk([[34.70,7.2]],{keys:{crouch:true},stall:true})
      await play('legacy',v=>{v.pose.x=-43-(34.70-.31)})
      await tick(31,{crouch:true});need(s.under)
      await walk([[32.08,7.2],[31.78,.46]],{keys:{crouch:true}})
      await pan('north',4);await play('north')
      await use('上岸',35,[31.78,-.08,-.52])
      await tick(188)
      await play('tile');note('sun-north')
      need(s.local.y===0)
      await use('下水',35,[31.78,.34,-.52]);await tick(170)
      await run([31.78,9],[28.86,14.023])
      await play('south');await use('上岸',34,[28.86,-.08,14.92])
      await tick(177);need(s.local.y===0);note('sun-south')
      await run([35.213,15.8],[35.213,7.2]);await pass('A',true)
      need(!s.flags.drain&&!s.flags.tape)
    },
    async closed(){
      await load('pool')
      await run([-16.21,1.2],[-24.9,1.2],[-30.46,1.2]);await pass('A')
      await run([35.21,7.2],[35.209,-1.666],[16.767,-1.666],[16.767,1.44],[13.265,1.44],[13.265,0])
      await walk([[-6.11,.1]],{stall:true});await tick(18);note('un-drained-gate')
      check('at-gate');await play('gate')
      await tick(62,{sprint:true,crouch:true,forward:1});need(!s.flags.drain&&s.room==='well')
      note('un-drained-crouch');check('gate-low');await play('gate-low')
      await walk([[7.143,0],[13.265,0],[13.265,1.44],[16.767,1.44]],{keys:{crouch:true}})
      await tick(82);need(!s.under)
    },
    async drain(){
      await load('pool')
      await run([-16.21,1.2],[-24.9,1.2],[-30.46,1.2]);await pass('A')
      await run([35.21,7.2],[35.209,-1.666],[16.767,-1.666],[16.767,1.44],[13.265,1.44],[13.265,0])
      await walk([[10.552,.1]],{stall:true});note('undrained');await pan('full',4);await play('full')
      await run([13.265,0],[13.265,1.44],[16.767,1.44],[16.767,11.52],[8.77,10.978])
      await use('手轮',86,[8.77,1.55,9.52]);need(s.flags.drain&&!s.flags.tape)
      await run([10.104,11.52],[16.767,11.52],[16.767,1.44],[13.265,1.44],[13.265,0])
      await run([8.55,0]);check('partial');note('draining',s.motion.drain)
      await play('partial');note('loaded level',s.motion.drain)
      await run([7.143,0],[-2.34,1.03]);await use('轮印',28,[-2.30,-2.0,0])
      await run([-5.15,0],[-14.052,1.62]); await play('arch')
      await run([-5.15,0],[7.143,0],[13.265,0],[13.265,1.44],[16.767,1.44],[16.767,11.52],[7.55,11.52],[6.194,13.132],[3.103,13.132])
      await use('17 号',41,[2.52,1.18,14.35]);need(s.flags.tape);await play('locker')
    },
    async deep(){
      await load('dive')
      await run([-6.77,-40.25]);await look(-5.45,1.03,-40.25);note('locked')
      await tick(65,{use:true});need(!s.flags.waterdoor&&s.floor==='P−1')
      await run([-6.77,-19.284],[-23.39,-19.203],[-23.39,-20.16])
      await use('下水',36,[-23.39,-.08,-20.94]);await tick(111)
      await play('deep-edge')
      await walk([[-23.39,-21.035]],{stall:true,keys:{rise:true}})
      await play('deep-legacy',v=>{v.pose.z=-14.4-20.78-.336})
      await tick(35,{crouch:true,sprint:true});await play('wall-submerged')
      await tick(390,{crouch:true,sprint:true});await pan('dark',4)
      await play('bottom');need(s.under&&s.local.y< -23.96)
      await walk([[-12.30,-52.44]],{keys:{crouch:true},target:.14})
      await tick(522,{rise:true,sprint:true})
      await play('north-water');await pan('deep-north',4)
      note('abyss-north')
      await use('上岸',32,[-12.30,-.08,-53.38]);await tick(110);need(!s.flags.diving)
      await play('deep-shore');await use('下水',36,[-12.30,-.08,-53.38]);await tick(111)
      await walk([[-23.39,-21.72]],{keys:{rise:true},target:.135})
      await tick(33);await use('上岸',32,[-23.39,-.08,-20.94]);await tick(110);need(!s.flags.diving)
      await run([-23.39,-19.203],[-20,-19.203]);note('deep-returned')
    },
    async AB(){
      await load('archive')
      await run([-23.39,-19.203],[-20,-19.203],[-20.019,-11.52],[-3.996,-11.52],[4.4,-8.01],[.036,-9.242],[.036,-13.14],[7.933,-13.14],[10.4,-13.14])
      const B=path('B')
      await world(B.slice(0,3));await pan('B',6);await play('B-entry')
      await world(B.slice(3));await run([-21.3,-9.61],[-20.03,-9.61],[-20.03,-6.88])
      await play('wet');await pan('wet',5)
      await run([-20.03,-9.61],[-21.3,-9.61]);await pass('B',true)
      await run([10.4,-13.14],[7.933,-13.14],[.036,-13.14],[.036,-9.242],[4.4,-8.01],[-3.996,-11.52],[-20.019,-11.52],[-20.019,-7.14],[-21.56,-6.781],[-21.56,1.62],[-14.052,1.62],[-5.15,0],[7.143,0],[13.265,0],[13.265,1.44],[16.767,1.44],[16.767,-1.666],[35.209,-1.666],[35.209,7.2])
      const A=path('A',true)
      await world(A.slice(0,4));await play('A-mid');await pan('A',6);await world(A.slice(4))
      need(s.floor==='L0'&&!s.flags.copy)
      await pass('A')
    },
    async dispatch(){
      await load('dispatch')
      await run([13.98,1.2],[13.98,-3.6]);need(s.clip.stage==='window')
      await tick(563);need(s.clip.stage==='window')
      await play('seam');await run([13.98,-4.86]);await play('inner')
      need(s.flags.night);await run([13.95,-7.955])
      await look(13.95,1.06,-9.03);await tick(26,{use:true});await play('short');await tick(22,{use:true})
      need(s.room==='ghost'&&!s.flags.l0Hatch&&s.motion.dispatchSwing===0,'held E opened the door after load')
      await use('夜班',41,[13.95,1.06,-9.03]);await window.walkDispatch(tick,()=>s)
      await play('sorting')
      await run([-8.15,8.72]);await use('西门',3,[-8.15,1.32,7.58])
      await use('来电',3,[-35.45,1.41,-5]);await play('heard');await tick(3);note('reload-test-signal')
      if(s.prompt.includes('来电'))await use('来电',3,[-35.45,1.41,-5])
      await use('回拨',3,[-35.45,1.41,-5]);await play('desk')
      need(s.room==='desk'&&!s.flags.call&&s.flags.night)
      await run([-7.11,1.2],[6.3,1.2]);need(s.clip.stage==='chase','Missing chase after redial')
    },
    async chasePool(){
      await load('dispatch')
      await run([-12.3,1.2],[-24.9,1.2],[-30.46,1.2]);note('west')
      await pass('A')
      note('pool');await play('pool');await run([35.209,7.2],[35.209,-1.666],[16.767,-1.666])
      await tick(1234);await run([35.209,-1.666],[35.209,7.2])
      await pass('A',true);note('back')
      await play('west');await run([-24.9,1.2],[-16.32,1.2])
      await tick(451);need(s.clip.stage==='caught','Chase did not resume')
    },
    async reentry(){
      await load('pursuit')
      await run([-7.11,1.2],[6.3,1.2],[9.4,2.1],[10.56,7.5],[10.56,10.8])
      await use('送电',84,[11.60,1.34,9.43]);await tick(1,{bell:true})
      await run([1.23,10.7],[-5.7,10.64],[-18.9,10.74],[-20.4,10.5],[-24,8])
      await use('取号盒',117,[-24,1.24,9.39]);note('offcue')
      await run([-20.4,10.5],[-12.3,10.8],[0,10.8],[0,14.5])
      await world(path('E',true).slice(0,4),{stop:u=>u.flags.fold})
      await play('chase-fold');need(s.flags.fold&&s.clip.stage==='chase')
    },
    async west(){
      await load('plant')
      await run([28.2,-.5],[23.8,2.5],[22.12,5.51],[22.12,12.84],[20.7,12.84],[18.8,11.3],[10.56,10.8])
      await play('tea')
      await run([10.56,5.5],[9.2,1.7],[6.4,-.3],[4.22,-3.68],[-1.6,-9.1],[-3.56,-9.7],[-3.57,-11.82])
      await look(-4.97,1.22,-11.82);note('cloth')
      need(s.clip.action==='linenLocker','cabinet')
      await tick(2,{use:true});await tick(115);need(s.clip.hidden,'must hide');await play('linen');need(s.clip.hidden)
      await tick(3);await tick(2,{use:true});await tick(105);note('out')
      await run([-3.56,-9.7],[-6.2,-9.57],[-11.6,-8.7],[-12.3,-9.6],[-12.3,1.2],[-9.27,1.08])
      await look(-9.27,.63,-.42);note('table')
      need(s.clip.action==='registryDesk')
      await tick(2,{use:true});await tick(107);need(s.clip.hidden);await play('desk')
      await tick(3);await tick(2,{use:true});await tick(108)
      await run([-12.3,1.2],[-12.24,5.5],[-12.8,10.51],[-7.84,10.6],[-7.84,8.93])
      await look(-6.44,1.19,8.93);note('coat')
      need(s.clip.action==='meetingLocker')
      await tick(2,{use:true});await tick(107);need(s.clip.hidden);await play('meet')
      await tick(3);await tick(2,{use:true});await tick(108)
      await run([-7.84,10.6],[1.23,10.7],[10.56,10.8],[15.92,10.88])
      await look(15.92,.61,12.38);note('type desk');need(s.clip.action==='typingDesk')
      await tick(2,{use:true});await tick(107);need(s.clip.hidden);await play('typing')
      await tick(3);await tick(2,{use:true});await tick(108);need(!s.clip.hidden&&s.clip.stage==='escaped')
    },
    async unpowered(){
      await load('plant')
      await pass('C')
      const C=path('C',true,0),D=path('D')
      await world([...C.slice(0,-2),[-11.21,1.2]])
      await play('afterC')
      await world([[-11.21,-1.9],D[2]],{stall:true})
      await tick(8);await pan('darkD',5);note('before-power')
      need(!s.flags.power&&!s.active.includes('N+1'),'D should stay locked')
      await play('darkD');await world([[-11.21,-1.9],[-11.21,1.2],...path('C').slice(1)])
      need(s.floor==='B−2','C reentry')
    },
    async tv(){
      await load('plant');await pass('C')
      await walk(toPanel)
      await walk(tv)
      await play('before');await look(18.15,1.05,-10.45);note('unpowered TV')
      await tick(100,{use:true});need(!s.flags.record&&!s.flags.power)
      await tick(4);await walk([...tv].reverse());await use('录像回路',64,[-7.90,1.55,-11.67]);await play('power')
      await walk(tv);await use('转存带',51,[18.15,1.05,-10.45]);await play('deck')
      await tick(549);await use('重看',41,[18.15,1.05,-10.45]);need(s.flags.record&&s.flags.power)
    },
    async reroute(){
      // The main pilot has already used the one-way door by 'return'.
      // Let the first opening lapse, survive the chase and restore power
      // before hearing the footsteps again. Keep the original save intact.
      await load('dispatch');await tick(482)
      need(s.clip.stage==='chase'&&!s.flags.night&&!s.flags.l0Posted,'Missed window bypassed the chase')
      await run([6.3,1.2],[9.4,2.1],[10.56,7.5],[10.56,10.8])
      await use('送电',84,[11.6,1.34,9.43]);await tick(1,{bell:true})
      await run([10.56,5.5],[9.2,1.7],[6.4,-.3],[4.22,-3.68],[-1.6,-9.1],[-6.2,-9.57],[-11.6,-8.7],[-12.3,-9.6])
      await use('托盘',107,[-11.31,1.02,-9.60])
      await run([-11.4,-8.7],[-6.2,-9.3],[-1.4,-9.1],[4.25,-3.68],[7,-.5],[7.2,.5],[29.5,1.2])
      await use('钥匙',81,[30.71,.95,1.2]);await tick(65)
      need(s.clip.stage==='escaped'&&s.motion.C===1)
      await pass('C');await walk(toPanel);await use('录像回路',64,[-7.90,1.55,-11.67])
      await walk(tv);await use('转存带',51,[18.15,1.05,-10.45])
      await walk([...tv].reverse());await walk([...toPanel].reverse());await pass('C',true)
      await run([29.26,1.2],[5.42,1.2]);await use('脚步',3)
      need(s.clip.stage==='window');await play('power-window')
      await run([13.98,1.2],[13.98,-4.91],[13.95,-7.955])
      need(s.flags.night&&s.flags.power)
      note('post-power');check('post-power')
      await play('dispatch');await use('夜班',41,[13.95,1.06,-9.03])
      await window.walkDispatch(tick,()=>s);need(s.room==='sorting')
      await play('sorting');await run([-8.15,8.72]);await use('西门',3,[-8.15,1.32,7.58]);need(s.floor==='M1')
      await play('phone');await look(-35.45,1.41,-5)
      note('post-power-phone');check('phone');await tick(54,{use:true});await tick(3)
      need(s.room==='phone'&&s.flags.night&&!s.flags.call)
      await run([-35.45,5.95],[-40.23,5.95]);await pass('J',true)
      need(s.room==='ramp'&&s.flags.power)
      await run([24.3,11.2],[-5.25,11.2],[-5.234,4.412],[-1.12,4.412],[-1.12,.35],[3,.35],[24.86,.35])
      await pass('C',true);need(s.floor==='L0'&&s.clip.stage==='escaped'&&s.flags.record)
    },
    async nested(){
      await load('return')
      await walk([[-5.234,4.412],[-1.12,4.412],[-1.12,.35],[3,.35],[24.86,.35]])
      const C=path('C',true,0),D=path('D')
      await world([...C.slice(0,-2),[-10.82,1.2]])
      for(const [i,[x,z]] of [[-10.82,.14],[-10.82,-.17],[-10.82,-.58],[-10.82,-1.9],D[1],D[2]].entries()){
        await world([[x,z]],{target:.08});note(i);await pan('apron'+i,8);await play('a'+i,v=>{v.floor='B−2'})
      }
      await world(D.slice(3));need(s.floor==='N+1')
      await play('arriveD')
      await world([...path('D',true,0).slice(0,-2),[-10.82,-1.9]])
      for(const [i,[x,z]] of [[-10.82,-.58],[-10.82,-.17],[-10.82,.14],[-10.82,1.2],C.at(-3)].entries()){
        await world([[x,z]],{target:.08});note('return'+i);await pan('back'+i,4);await play('b'+i,v=>{v.floor='N+1'})
      }
      await world(path('C').slice(2));need(s.floor==='B−2')
    },
    async wetdoor(){
      await load('return')
      await run([-5.234,4.412],[-1.12,4.412],[-1.12,.35],[3,.35],[24.86,.35]);await pass('C',true)
      await run([29.26,1.2],[-7.11,1.2],[-16.21,1.2],[-24.9,1.2],[-30.46,1.2]);await pass('A')
      await run([35.21,7.2],[35.209,-1.666],[16.767,-1.666],[16.767,1.44],[13.265,1.44],[13.265,0],[7.143,0],[-2.34,1.03])
      await run([-5.15,0],[-14.052,1.62],[-21.56,1.62],[-21.56,-6.781],[-20.019,-7.14],[-20.019,-11.52],[-20,-19.203],[-6.77,-19.284],[-6.77,-40.25])
      await look(-5.45,1.03,-40.25)
      await play('door');await tick(24,{use:true});await tick(8)
      check('door');await play('partial')
      await use('水痕',72,[-5.45,1.03,-40.25])
      need(s.room==='linen')
      note('arrived');await pan('linen',6);await play('linen')
      await run([18.9,8.05],[1.75,8.05],[-17.15,8.05],[-17.15,7.08],[-20.9,6.3])
      await pass('F',true)
      need(s.floor==='N+1');note('north from water')
    },
    async E(){
      await load('north')
      const E=path('E')
      await run([-11.4,12.65]);await world(E.slice(0,4),{stall:true});await tick(12)
      note('before-paper');await pan('locked',6)
      need(!s.flags.paper&&!s.active.includes('L0'),'E locked')
      await play('locked');await tick(3);await world(E.slice(0,3).reverse())
      await run([-11.4,12.6],[-11.4,4.124],[-14.91,4.124]);await use('纸带',54,[-14.91,1.038,3.625])
      note('paper');await play('PBXboot')
      await run([-11.4,4.124],[-11.4,12.65]);await world(E.slice(0,5))
      need(s.flags.paper)
      await pan('open',4);await play('E-mid')
      await world(E.slice(0,4).reverse());await run([-11.4,12.6])
      await pass('E');await run([0,10.8]);await pass('E',true)
      await run([-11.4,7.8])
      need(s.flags.paper&&!s.flags.fold)
    },
    async north(){
      await load('north')
      await run([-11.4,4.124],[-11.4,-5.525],[3.281,-5.525],[4.871,-4.23],[5.23,-1.935])
      await use('登记簿',41,[6.392,1.11,-1.935]);await play('clinic')
      await run([4.871,-4.23],[3.281,-5.525],[-4.845,-5.525],[-17.955,-5.525],[-23.655,-5.525],[-25.386,-6.563])
      await use('信封',40,[-25.756,.921,-7.386])
      await run([-23.655,-5.525],[-23.655,7.8]);await play('post')
      await run([-17.955,7.8],[-11.4,7.8])
      need(s.flags.clinic&&s.flags.letter&&!s.flags.paper)
      await run([17.75,7.8],[28.29,7.8]);await pass('F')
      await run([-20.9,6.3],[-17.15,7.08],[-17.15,8.05],[1.75,8.05],[1.75,-7.35],[12.25,-7.35],[19.03,-7.35])
      await play('gallery');need(s.local.y>2.3)
      await run([12.25,-7.35],[1.75,-7.35],[1.75,-1.05],[-7.7,-1.05],[-17.15,-1.05],[-17.15,-11.39])
      await play('party');await run([-17.15,7.08],[-20.9,6.3]);await pass('F',true)
      need(s.flags.clinic&&s.flags.letter&&!s.flags.paper&&s.floor==='N+1')
    },
    async F(){
      await load('north')
      await run([17.75,7.8],[28.29,7.8])
      await pass('F')
      const F=path('F',true)
      await world(F.slice(0,5)); await pan('F',6);await play('Fmiddle')
      await world(F.slice(5));await run([17.75,7.8]);await pass('D',true)
      need(s.floor==='L0'&&!s.flags.paper)
      await pass('D');await run([17.75,7.8],[28.29,7.8]);await pass('F')
      await run([-20.9,6.3],[-17.15,7.08],[-17.15,8.05],[1.75,8.05])
      await run([1.75,14.1],[3.82,14.1]);await look(3.82,1.167,15.17);note('lift prompt');await pan('lift',4);need(!s.flags.paper&&!s.flags.mirror)
    },
    async lift(){
      await load('north')
      await run([17.75,7.8],[28.29,7.8]);await pass('F')
      await run([-20.9,6.3],[-17.15,7.08],[-17.15,8.05],[1.75,8.05],[1.75,14.1])
      await walk([[1.75,17.63]],{stall:true})
      await play('locked');need(!s.flags.mirror&&!s.ride&&s.room==='front')
      await run([1.75,14.1],[3.82,14.1]);await use('开门键',41,[3.82,1.167,15.17]);await tick(26)
      need(s.flags.mirror&&!s.flags.ledger&&!s.flags.paper)
      note('moving doors',s.motion.liftTop);await play('opening')
      await run([1.75,14.1])
      const top=[[1.75,15.33],[1.75,15.57],[1.75,16.04],[1.75,17.63]]
      const floor=[[-17.73,1.2375],[-16.91,1.2375],[-16.04,1.2375],[-15.76,1.2375],[-15.47,1.2375],[-14.95,1.2375]]
      const probe=async(points,prefix)=>{
        for(let i=0;i<points.length;i++){
          await walk([points[i]],{target:.075});await play(prefix+i);await pan(prefix+i,4)
        }
      }
      const ride=async dir=>{
        const down=dir==='down'
        await tick(3);await use(down?'下行':'上行',2)
        need(!q.save()&&s.ride)
        let count=0
        while(s.ride&&count<950){
          const prev=s
          await tick(1,{forward:1,crouch:true,use:true,dx:.025})
          if(s.ride)need(!q.save(),'in air save')
          if((count%30)===0||count>=520&&count%12===0){
            check(dir+'-'+count)
          }
          need(Math.abs(prev.pose.y-s.pose.y)<.121,'step')
          count++
        }
        need(!s.ride&&!!q.save()&&s.floor===(down?'00':'H+2'),'ride '+dir)
        note('landed',count)
        await play(dir+'-instant')
        await tick(2)
      }
      await probe(top,'u')
      await ride('down')
      await probe(floor,'l')
      await run([-8.4,1.2375],[1.065,1.2375],[1.065,5.46],[7.2,5.571],[7.2,10.924],[7.56,12.72])
      await use('红绳',63,[7.56,.46,13.86]);need(s.flags.badge&&!s.flags.master)
      note('badge-first');await play('badge')
      await run([7.2,10.924],[7.2,5.571],[1.065,5.46],[1.065,1.2375],[-8.4,1.2375],[-14.92,1.2375],[-17.73,1.2375])
      await ride('up')
      await run([1.75,8.05],[8.586,8.05],[8.586,6.87]);await use('原带',94,[8.586,1.234,5.63]);need(!s.flags.done)
      note('missing-tape')
      await run([8.586,8.05],[1.75,8.05],[1.75,17.63])
      await ride('down')
      await run([-14.92,1.2375],[-8.4,1.2375],[1.065,1.2375],[1.065,-9.7625],[-6.936,-9.7625],[-7.194,-8.47],[-8.4,-8.47])
      await use('原带',60,[-8.48,1.55,-9.43]);await play('tape')
      await run([-7.194,-8.47],[-6.936,-9.7625],[1.065,-9.7625],[1.065,1.2375],[-8.4,1.2375],[-14.92,1.2375],[-17.73,1.2375])
      await ride('up')
      await run([1.75,8.05],[8.586,8.05],[8.586,6.87]);await use('对齐',94,[8.586,1.234,5.63]);need(s.flags.done&&!s.flags.paper&&!s.flags.ledger)
      await play('finish')
      note('record verified')
    },
    async recall(){
      await load('moon');await play('bottom')
      await run([-14.9,1.2375],[-8.4,1.2375],[1.065,1.2375],[1.065,-9.7625],[-6.936,-9.7625],[-7.194,-8.47],[-8.4,-8.47])
      await use('原带',60,[-8.48,1.55,-9.43])
      await run([-7.194,-8.47],[-6.936,-9.7625],[1.065,-9.7625],[1.065,1.2375],[-8.4,1.2375],[-14.92,1.2375],[-17.73,1.2375])
      await use('上行',2);for(let i=0;i<75&&s.ride;i++)await tick(15);need(!s.ride)
      await run([1.75,8.05],[8.586,8.05],[8.586,6.87]);await use('铜牌',94,[8.586,1.234,5.63]);need(!s.flags.done)
      note('no badge')
      await run([8.586,8.05],[1.75,8.05],[-17.15,8.05],[-17.15,7.08],[-20.9,6.3]);await pass('F',true)
      await run([22,7.8],[17.75,7.8],[-11.4,7.8],[-11.4,12.6]);await pass('E')
      await run([0,10.8]);await pass('E',true)
      await run([-11.4,7.8],[17.75,7.8],[28.29,7.8]);await pass('F')
      await run([-20.9,6.3],[-17.15,7.08],[-17.15,8.05],[1.75,8.05],[1.75,17.63]);await play('recall')
      await use('下行',2);for(let i=0;i<85&&s.ride;i++)await tick(13);need(!s.ride)
      await run([-14.9,1.2375],[-8.4,1.2375],[1.065,1.2375])
      need(s.floor==='00'&&s.flags.master&&!s.flags.badge)
      note('back in 00')
    },
    async east(){
      await load('moon')
      await run([-14.92,1.2375],[-8.4,1.2375],[1.065,1.2375],[1.065,-13.77],[13.34,-13.77])
      await pan('far',12)
      await run([13.34,5.46],[7.2,5.571],[1.065,5.46],[1.065,-13.77],[2.61,-13.77],[2.61,-11.65],[2.61,-5.044],[7.2,-5.044])
      await play('wet')
      await run([7.2,3.12],[7.2,3.48],[7.2,3.84],[7.2,4.2],[7.2,5.571],[7.2,10.924],[7.56,12.72])
      await use('红绳',63,[7.56,.46,13.86]);need(s.flags.badge&&!s.flags.master)
    }
  }
  window.detour=async id=>{
    lastRead=-100
    entered=new Set()
    r={id,metres:0,ticks:0,frames:0,crossings:0,activeMax:0,unsupported:0,
      events:[],replays:[],drift:[],holes:[],depthChecks:[],start:['',''],end:['','']}
    try{
      await routes[id]()
      check('end')
    }catch(e){r.error=e.message+'\\n'+e.stack.slice(0,480)}
    r.entered=[...entered]
    if(s){r.end=info();r.flags=s.flags}
    return r
  }
}
