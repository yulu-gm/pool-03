import { optics, nextFrame, type View } from './shared/optics'
import { fresh, resume, persist } from './shared/save'
import { input, type Button } from './shared/input'
import { sound } from './shared/sound'
import { Journey } from './shared/journey'
import { WALKER } from './shared/space'
import { owner, world } from './shared/world'
import type { Frame, Pose, Services } from './shared/contract'
import { opening, registerAreas, views } from './areas'

const get = (id:string) => document.getElementById(id)!
const canvas=get('view') as HTMLCanvasElement, body=document.body
const query=new URLSearchParams(location.search), qa=query.has('qa')
const controls=get('action'), feedback=get('message')
const names={tape:'1998 DV',clean:'无滤镜',clay:'白模'}
const compatible=query.has('compat')
const retryURL=new URL(location.href)
retryURL.searchParams.set('compat','1')
get('retry').setAttribute('href',retryURL.href)
const view=query.get('view')
const phase=(text:string)=>{get('phase').textContent=text}
function fail(reason:unknown){
  console.error(reason)
  body.dataset.mode='loading'
  phase(reason instanceof Error?reason.message:String(reason))
  get('retry').hidden=false
}
const pad=(n:number)=>String(n).padStart(2,'0')

async function boot() {
  const start=performance.now()
  await nextFrame()
  await nextFrame()
  const lens=optics(canvas,compatible,view==='clay'||view==='clean'?view:'tape')
  const {renderer,scene,camera,target,field,hdr,mobile}=lens
  const first=opening(query.get('entry'),query.get('scene'))
  const slot=!qa&&!query.has('scene')&&!query.has('entry')
  const continued=slot&&!query.has('new')?resume():undefined
  const save=continued??fresh(first.pose,first.flags)
  const p=save.pose
  const audio=sound(p)
  let now=0, tick=0, elapsed=0, noticeEnd=0, autosave=0
  let live=false, ready=false, stopping=false, lost=false, steady=false, muted=false
  let flash=false, lamp=0, invalidate=3, last=performance.now(), raf=0, loaded=0
  let currentLabel='', glance=0
  const frame:Frame={pose:p,eye:WALKER.eye,speed:0,dt:0,time:0,flash:0,clay:false,active:false}
  function message(text:string,seconds=2.8){
    feedback.textContent=text
    noticeEnd=now+seconds
  }
  const ctx:Services={renderer,scene,camera,target,field,mobile,hdr,save,message,
    emit:audio.emit,rift:id=>void stage.rift(id),prefetch:id=>stage.prefetch(id),
    visible:id=>!!stage.registry.get(id)?.root.visible,progress:phase}
  const stage=new Journey(ctx,async dark=>{
    if(dark){
      get('cut').classList.add('rift')
      get('cut').style.opacity='1'
      await new Promise(r=>setTimeout(r,305))
    }else{
      controller.reset()
      lens.cut()
      invalidate=3
      await nextFrame()
      glance=0
      get('cut').style.opacity=''
      setTimeout(()=>get('cut').classList.remove('rift'),330)
    }
  },fail)
  const {registry}=stage
  registerAreas(registry)
  const controller=input(canvas,invoke)
  function checkpoint(){
    if(!ready||!slot||stage.busy||stage.active.canSave?.()===false)return false
    return persist(save)
  }
  function picture(v:View) {
    lens.setMode(v)
    body.dataset.view=v
    get('picture').querySelector('span')!.textContent=names[v]
    invalidate=3
  }
  function pause(){
    if(!ready||!live||lost)return
    live=false
    audio.set(false)
    controller.live(false)
    body.dataset.mode='paused'
    get('location').textContent=p.floor+'　'+(stage.active.titles?.[stage.active.room(p)]??(owner(p.floor)==='mall'?'潮汐广场':'主楼'))
    get('save').textContent='保存进度'
    checkpoint()
  }
  function play(pointer=true) {
    if(!ready||lost||live)return
    live=true
    audio.set(!muted)
    body.dataset.mode='live'
    steady=false
    lens.cut()
    last=performance.now()
    controller.live(true,pointer)
    canvas.focus({preventScroll:true})
  }
  function invoke(key:Button) {
    if(!ready||lost||stage.busy)return
    switch(key){
      case 'pause':pause();break
      case 'start':play();break
      case 'view':picture(lens.view()==='tape'?'clean':lens.view()==='clean'?'clay':'tape');break
      case 'mute':muted=!muted
        audio.set(live&&!muted)
        get('sound').querySelector('span')!.textContent=muted?'关':'开';break
      case 'action':if(live)stage.active.action?.(p)?.run();break
      case 'light':flash=!flash;get('lamp').querySelector('span')!.textContent=flash?'开':'关';invalidate=5;break
      case 'save':get('save').textContent=checkpoint()?'已保存':slot?'此时无法存档':'调试入口不写入存档';break
    }
  }
  picture(lens.view())
  get('sound').querySelector('span')!.textContent='开'
  for (const [id,name] of Object.entries({intro:'start',continue:'start',picture:'view',action:'action',save:'save',sound:'mute',hold:'pause',lamp:'light'})) {
    get(id).addEventListener('click',()=>invoke(name as Button))
  }
  if(continued)get('start').textContent='继续拍摄'
  if(matchMedia('(pointer: coarse)').matches){
    get('intro').querySelector('small')!.textContent='左手滑动行走　右手拖动环视'
    get('pause').querySelector('small')!.textContent='左手长滑快跑　靠近物件时点按互动'
  }
  function simulate(dt:number,move?:[number,number]) {
    const x=world(p.floor,[p.x,p.y,p.z])
    const active=live&&!stage.busy
    if(active) {
      const [dx,dz]=move??controller.tick(p,dt,!!stage.active.locked?.())
      stage.move(dx,dz)
      elapsed+=dt
      autosave+=dt
    }
    const area=stage.active
    const y=world(p.floor,[p.x,p.y,p.z])
    const speed=active?Math.hypot(y[0]-x[0],y[2]-x[2])/Math.max(.001,dt):0
    lamp+=(Number(flash)-lamp)*(1-Math.exp(-dt*16))
    frame.eye=WALKER.eye
    frame.time=now
    frame.speed=speed
    frame.dt=active?dt:0
    frame.flash=lamp
    frame.clay=lens.view()==='clay'
    frame.active=active
    area.update(frame)
    stage.stream(dt)
    const leg=controller.aim(camera,p,frame.eye,speed,y[1]-x[1],dt,now,steady)
    const mix=area.ambient(p)
    if(active){
      audio.sync(frame,mix,stage.ground(),leg,!!area.effects?.hidden)
      const location=p.floor+'.'+mix.room
      if(!save.visited.includes(location)) save.visited.push(location)
      const label=area.action?.(p)?.label??''
      if(label!==currentLabel){
        controls.textContent=(mobile?'':'X　')+label
        controls.hidden=!label
        currentLabel=label
      }
      if(noticeEnd>0&&now>=noticeEnd){feedback.textContent='';noticeEnd=0}
      if(autosave>12){checkpoint();autosave=0}
    }
    return mix
  }
  function paint(dt:number) {
    renderer.info.reset()
    const mix=simulate(dt)
    for(const area of registry.all()) if(area.root.visible)area.render?.(frame)
    lens.draw(now,dt,mix.outside)
    const seconds=Math.floor(elapsed)
    get('time').textContent=Math.floor(seconds/3600)+':'+pad(Math.floor(seconds/60)%60)+':'+pad(seconds%60)
    const blackout=stage.active.effects?.blackout??0
    if(!stage.busy&&glance!==blackout){glance=blackout;get('cut').style.opacity=String(glance)}
    tick++
  }
  function loop(stamp:number) {
    if(stopping)return
    raf=requestAnimationFrame(loop)
    if(lost||document.hidden||!ready)return
    const dt=Math.max(.001,Math.min(.08,(stamp-last)*.001))
    last=stamp
    if(!live&&invalidate<=0)return
    if(invalidate>0)invalidate--
    if(!steady)now+=dt
    try { paint(dt) }
    catch(e) { if(!renderer.getContext().isContextLost()){cancelAnimationFrame(raf);fail(e)} }
  }
  function stats(){
    const {memory,render,programs}=renderer.info
    const area=stage.active,g=stage.ground(),data=area.root.userData
    return {pose:{...p},eye:frame.eye,room:area.room(p),mode:body.dataset.mode,
      time:now,elapsed,frame:tick,loaded,view:lens.view(),hdr,mobile,compat:compatible,
      size:[canvas.width,canvas.height],calls:render.calls,triangles:render.triangles,
      textures:memory.textures,geometries:memory.geometries,programs:programs?.length,
      bake:registry.get('M1')?.root.userData.bake,labels:data.labels,model:data.triangles,
      active:live,lost,visible:Array.from(registry.all()).filter(a=>a.root.visible).map(a=>a.floor),
      resident:Array.from(registry.all()).map(a=>a.floor),hit:g.hit(p.x,p.z,p.y)?.id,
      supported:Number.isFinite(g.floor(p.x,p.z,p.y)),action:area.action?.(p)?.label,
      game:data.game?.state,notice:feedback.textContent}
  }
  async function warp(location:Pose) {
    controller.reset()
    await stage.place({...location},false)
    await stage.prepare()
    lens.cut()
    invalidate=4
  }
  async function shot(name:string|Pose,mode:View='clean') {
    live=false
    steady=true
    audio.set(false)
    controller.live(false)
    const pose=typeof name==='string'?views[name]:name
    if(!pose)throw Error('未知机位 '+name)
    await warp(pose)
    body.dataset.mode='survey'
    picture(mode)
    for(let i=0;i<5;i++)await nextFrame()
    invalidate=2
    await nextFrame()
    await nextFrame()
    return stats()
  }
  function dispose() {
    checkpoint()
    stopping=true
    cancelAnimationFrame(raf)
    controller.dispose()
    audio.dispose()
    registry.dispose()
    lens.dispose()
  }
  let previous='ready',timer=0,generation=0
  const interrupted=()=>lost||renderer.getContext().isContextLost()
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    if(stopping)return
    generation++
    clearTimeout(timer)
    if(!lost)previous=body.dataset.mode??'ready'
    lost=true
    audio.set(false)
    controller.live(false)
    live=false
    body.dataset.mode='loading'
    phase('显卡连接中断，正在恢复')
    timer=window.setTimeout(()=>{if(lost)get('retry').hidden=false},6500)
  })
  canvas.addEventListener('webglcontextrestored',()=>{
    void (async()=>{
      const job=generation
      clearTimeout(timer)
      get('retry').hidden=true
      if(!ready){
        // A partial upload is not a usable first frame. Rebuild from the
        // saved pose once. Avoid an infinite loop on a failing driver.
        try{
          if(sessionStorage.getItem('pool03.v7.retry')){
            phase('显卡连接再次中断')
            get('retry').hidden=false
            return
          }
          sessionStorage.setItem('pool03.v7.retry','1')
        }catch{
          // We have no durable one-retry guard in this browser. An automatic
          // reload could keep resetting the same driver indefinitely.
          phase('显卡连接中断，请手动重试。')
          get('retry').hidden=false
          return
        }
        location.reload()
        return
      }
      phase('重新校准镜头')
      renderer.info.autoReset=false
      await lens.prepare()
      for(const a of registry.all()){
        if(job!==generation)return
        await a.restore?.()
      }
      if(job!==generation||renderer.getContext().isContextLost())return
      lens.cut()
      lost=false
      invalidate=5
      body.dataset.mode=previous==='live'?'paused':previous
      if(previous==='live')get('location').textContent='画面已恢复'
    })().catch(fail)
  })
  let resizeTimer=0
  addEventListener('resize',()=>{
    clearTimeout(resizeTimer)
    resizeTimer=window.setTimeout(()=>{lens.resize();invalidate=3},100)
  })
  addEventListener('pagehide',e=>{if(!e.persisted)dispose();else pause()})
  phase('检查录像磁带')
  await lens.prepare()
  if(interrupted())return
  if(!registry.has(p.floor)||!await stage.place({...p},!qa)){
    if(interrupted())return
    if(!await stage.place({...opening().pose})) throw Error('无法找到安全落脚位。')
  }
  await stage.prepare()
  steady=qa
  for(let i=0;i<3;i++){
    await nextFrame()
    if(interrupted())return
    paint(1/60)
  }
  if(interrupted())return
  try{sessionStorage.removeItem('pool03.v7.retry')}catch{}
  loaded=performance.now()-start
  ready=true
  last=performance.now()
  body.dataset.mode=qa?'survey':'ready'
  if(qa) Object.assign(window,{__v7:{
    stage,lens,audio,save,stats,shot,warp,views,frame,start:()=>play(false),pause,invoke,dispose,picture,
    step:(dt:number,move?:[number,number])=>{now+=dt;simulate(dt,move);invalidate=2},
  }})
  raf=requestAnimationFrame(loop)
}
void boot().catch(fail)
