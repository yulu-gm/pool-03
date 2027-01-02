import {physics} from '../shared/physics'
import {decodeSave,saveKey,type Save} from '../shared/registry'
import {rooms,frame,type Floor,type MainRoom,type Flags,type Pose} from '../shared/world'
import {ending,evidence,evidenceText,firstNote,lastNote,opening} from '../main/case'
import {controls,neutral,type Intent} from './input'
import {game,fresh} from './game'
import {graphics,type View} from './camera'
import {viewSystem} from './view'
import {watchPrograms} from './programs'
import {stock,nextFrame} from './resources'
import {layer} from './layer'
import {primeAudio} from './audio'
import {download,readRecord,slotLocation,fitsRecord,fileLimit} from './tape-file'
const $=(id:string)=>document.getElementById(id)!
const canvas=$('screen') as HTMLCanvasElement
const btn=$('play') as HTMLButtonElement
function show(id:string,on:boolean){$(id).hidden=!on}
function write(el:Element,text:string){if(el.textContent!==text)el.textContent=text}
function note(id:string,text:string){write($(id),text)}
function progress(n:number,text:string){
  note('load',text)
  $('slate').querySelector('b')!.style.width=n+'%'
}
function fail(e:unknown){
  console.error(e)
  show('slate',false);show('fault',true)
  write($('fault').querySelector('p')!,e instanceof Error?e.message:String(e))
  $('again').onclick=()=>location.reload()
}
const args=new URLSearchParams(location.search)
const qa=args.has('qa')
const get=(key:string)=>{try{return localStorage.getItem(key)}catch{return null}}
const put=(key:string,x:string)=>{try{localStorage.setItem(key,x);return true}catch{return false}}
const prefs=saveKey+':options'
const touch=matchMedia('(pointer:coarse)')
// Translate interaction gestures at the HUD boundary. Keep E stairs, C keys,
// evidence and the keyboard prompts in the story simulation unchanged.
function guide(text:string,action='操作'){
  if(!touch.matches||!text)return text
  return text.replace(/^按住 E  /,'按住「'+action+'」')
    .replace(/^E  /,'点「'+action+'」')
    .replaceAll('按住 Shift 冲刺','把左摇杆推到底冲刺')
    .replaceAll('按 R 试铃','点「试铃」')
    .replace(/按 R 试响([^，。]+)/g,'点「试铃」让$1响起')
    .replaceAll('R 试铃','试铃')
    .replace('按空格上浮，按 C 下潜','按「浮」上浮，按「潜」下潜')
}
function clockText(n:number){
  return Math.floor(n/3600)+':'+[Math.floor(n/60)%60,Math.floor(n%60)].map(a=>String(a).padStart(2,'0')).join(':')
}
async function init(){
  const data=get(prefs)||''
  const win=/Win/i.test(navigator.platform),small=touch.matches&&Math.min(innerWidth,innerHeight)<900
  const low=args.has('low')||small||win&&((navigator as any).deviceMemory??8)<6
  const renderer=graphics(canvas,low)
  const gl=renderer.getContext()
  let lost=false,epoch=0,timer=0,waiting=false
  const cancelPrograms=watchPrograms(renderer,resume=>{
    const loading=!$('slate').hidden
    if(ready&&!paused)pause()
    waiting=true
    show('slate',false);show('fault',true)
    write($('fault').querySelector('p')!,'显卡已超过 45 秒没有报告编译进度。可在当前页面分帧载入，保留调查进度。')
    note('again','以兼容模式继续')
    const again=$('again')
    again.onclick=()=>{
      if(!waiting)return
      waiting=false;again.onclick=null
      show('fault',false);show('slate',loading)
      if(ready&&!lost){slate();hud()}
      resume()
    }
    again.focus({preventScroll:true})
  })
  let invalidate:(()=>void)|undefined,reload:(()=>Promise<void>)|undefined,onRestored:(()=>void)|undefined
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();lost=true;epoch++
    cancelPrograms()
    if(waiting){waiting=false;$('again').onclick=null;show('fault',false)}
    clearTimeout(timer)
    timer=window.setTimeout(()=>{
      if(!lost)return
      show('slate',false);show('fault',true)
      write($('fault').querySelector('p')!,'图形设备尚未恢复。可以关闭其他 3D 标签页，再用低显存模式继续。')
      note('again','低显存模式重试')
      $('again').onclick=()=>{
        const url=new URL(location.href);url.searchParams.set('low','1');location.replace(url.href)
      }
    },8000)
    show('slate',true);progress(17,'恢复画面…')
    invalidate?.()
  })
  canvas.addEventListener('webglcontextrestored',async()=>{
    const id=epoch
    clearTimeout(timer);show('fault',false);show('slate',true)
    progress(51,'重新装入现场…')
    try{
      await reload?.()
      if(id!==epoch||gl.isContextLost())return
      lost=false;onRestored?.()
    }catch(e){if(id===epoch&&!gl.isContextLost())fail(e)}
  })
  async function available(){
    while(lost||gl.isContextLost())await nextFrame()
  }
  progress(10,'DV  /  SP')
  // Separate script initialization from inflating the local physics payload.
  await nextFrame()
  const [rig,textures]=await Promise.all([physics(),stock(low)])
  await available()
  primeAudio()
  const view=viewSystem(renderer,low,textures)
  let paused=true,page='',playing=false,hidden=false,saveDue=false,muted=data.includes('m'),reduced=data.includes('s')||matchMedia('(prefers-reduced-motion: reduce)').matches
  let saved=qa?null:decodeSave(get(saveKey)),resume=false,playback=false,ready=false,finish=false,cameFromGame=false
  let previous=0,acc=0,lastSave=0,needFrame=true,recoveries=0,queued=false
  const times:number[]=[],g=game({
    rig,cam:view.cam,cut:view.camera.cut,changed,problem:fail,
    async build(def,signal){
      const multi=!low&&!args.has('unbatch')&&renderer.extensions.has('WEBGL_multi_draw')
      const l=await layer(def,textures,low,multi,signal)
      try{signal.throwIfAborted();await view.upload(l);signal.throwIfAborted();return l}catch(e){l.dispose();throw e}
    }
  })
  const input=controls(canvas,command)
  const flash=()=>g.reduce(reduced)
  if(data.includes('g')!==g.body.steady&&data)g.body.stabilize()
  g.sound.mute(muted);flash()
  function store(){
    const v=g.save()
    if(!v||qa&&!playback)return
    saved=v;lastSave=g.clock;saveDue=false
    if(put(saveKey,JSON.stringify(v)))resume=false
    else if(!resume){g.say('浏览器未允许本地存档。本次进度只在当前窗口保留。',6);resume=true}
  }
  function changed(){
    saveDue=true
    // A portal may finish after pause(), visibility loss or a GPU reset.
    // No tick will consume saveDue or redraw the paused scene. Refresh
    // the current sheet in place, preserving its focus and any preview.
    if(!paused||!playing||!ready||qa||g.loading||!$('fault').hidden)return
    store();needFrame=true;updateMenu();hud()
    if(page==='keys')backupStatus()
    if(page==='record')journal()
  }
  function hud(force=false){
    const draw=force||!paused
    show('osd',draw&&!hidden&&view.mode==='dv')
    note('tc',clockText(g.clock))
    const t=guide(g.caption)
    const caught=g.event?.stage==='caught'
    const use=caught?'操作':g.event?.hide?'出来':g.event?.action?.includes('Desk')||g.event?.action?.includes('Locker')?'躲藏':'操作'
    show('talk',draw&&!hidden&&!!t);note('talk',t)
    show('hint',draw&&!hidden&&!!g.prompt&&!(t.startsWith('借用单')&&g.prompt.startsWith('借用单')))
    write($('hint').querySelector('span')!,guide(g.prompt,use))
    $('hint').classList.toggle('holding',g.progress>0)
    $('hint').querySelector('i')!.style.width=100*g.progress+'%'
    show('splice',g.loading)
    show('pad',!paused&&!qa&&(!hidden||touch.matches))
    show('up',!!g.flags.diving)
    show('bell',!caught&&!!g.flags.l0Fuse&&!!g.flags.l0Chase&&g.floor==='L0')
    note('duck',g.flags.diving?'潜':'蹲')
    note('use',use)
  }
  function options(){
    note('film',view.mode==='dv'?'画面  ·  DV':'画面  ·  清晰')
    note('steady',g.body.steady?'稳定镜头  ·  开':'稳定镜头  ·  关')
    note('quiet',muted?'声音  ·  关':'声音  ·  开')
    note('flashes',reduced?'减弱闪烁  ·  开':'减弱闪烁  ·  关')
    if(!qa)put(prefs,'v'+(muted?'m':'')+(reduced?'s':'')+(g.body.steady?'g':''))
  }
  function journal(){
    note('who',opening+' '+firstNote)
    note('objective',g.flags.done?lastNote:guide(g.objective||g.note||firstNote))
    const list=$('evidence');list.replaceChildren()
    for(const [key,label] of evidence)if(g.flags[key]){
      const dt=document.createElement('dt'),dd=document.createElement('dd')
      dt.textContent=label;dd.textContent=evidenceText(key,g.flags);list.append(dt,dd)
    }
  }
  let selected:Save|null=null,selection=0
  const file=$('file') as HTMLInputElement
  const dump=$('export') as HTMLButtonElement
  const choose=$('import') as HTMLButtonElement
  function backupStatus(){
    const current=!!g.save()
    dump.disabled=!saved
    choose.disabled=!current
    note('saved',!current?'正在过场，待动作结束后可导入。'+(saved?'可导出上次记录。':''):
      !saved?'开始调查后会自动保存。可读入已有的 V7 存档。':
      (resume?'浏览器未保存进度，请及时导出。':'本机自动存档　')+clockText(saved.elapsed))
  }
  function back(){
    if(page!=='importSheet'){if(cameFromGame)resumePlay();else sheet();return}
    sheet('keys')
    choose.focus()
  }
  function sheet(next=''){
    selection++
    if(next!=='importSheet')selected=null
    const prior=page
    page=next;show('paper',!!next)
    show('menu',!next&&paused&&!lost&&!qa)
    for(const id of ['keys','record','confirm','importSheet'])show(id,next===id)
    if(!next){
      if(prior&&!$('menu').hidden)$(prior==='keys'?'settings':prior==='confirm'?'restart':'journal').focus({preventScroll:true})
      return
    }
    note('ref',next==='record'?'CASE   /   041     •     18 JUL 98':next==='keys'?'DV SP   /   CONTROLS':next==='importSheet'?'DV SP   /   LOAD':'DV SP   /   ERASE')
    if(next==='keys'){options();backupStatus()}
    if(next==='record')journal()
    $('paper').querySelector('.sheet')!.scrollTop=0
    $('close').focus({preventScroll:true})
  }
  function updateMenu(){
    const end=finish||!!g.flags.done
    const here=g.roomTitle||rooms[g.room as MainRoom]?.title||(g.tag==='J'?'J 通道':g.tag?g.tag+' 梯':g.floor)
    note('track',end?'END  /  041':playing?'PAUSE  '+clockText(g.clock):'DV SP  /  01')
    note('intro',end?ending+' '+lastNote:playing||saved?here+'　'+guide(g.objective||firstNote):opening)
    write(btn.querySelector('span')!,end?'返回现场':playing?'继续调查':saved?'读取记录':'开始调查')
    show('restart',!!saved||playing||end)
    show('warning',!playing&&!end)
  }
  function slate(){updateMenu();sheet()}
  function pause(sheetId=''){
    if(!ready||lost)return
    cameFromGame=!!sheetId&&!paused
    paused=true;input.set(false);g.sound.pause();store();slate();sheet(sheetId);hud()
    needFrame=true
  }
  function resumePlay(lock=true){
    if(!ready||lost||waiting||g.loading)return
    paused=false;finish=false;hidden=false;cameFromGame=false
    input.set(true);g.sound.start();if(lock&&!touch.matches)input.lock()
    if(!playing&&!saved&&!qa)g.say(firstNote+(touch.matches?'　左杆移动，滑动转头。':'　WASD 行走，J 查记录。'),7.4)
    playing=true;acc=previous=0
    sheet();view.camera.cut();hud()
    if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
  }
  function command(key:string){
    if(!ready||lost||waiting)return
    if(['Escape','KeyP','Enter','Tab','KeyJ'].includes(key)){
      if(!paused){pause(key==='Tab'||key==='KeyJ'?'record':'');return}
      if(page){back();return}
      if(key==='KeyJ'||key==='Tab'){sheet('record');return}
      if(key!=='Escape'||playing)resumePlay()
      return
    }
    if(paused&&page!=='keys')return
    switch(key){
      case 'KeyF':if(!paused){view.light();g.sound.cue('fuse',undefined,.23)}break
      case 'KeyV':view.set(view.mode==='dv'?'clean':'dv');break
      case 'KeyB':if(qa)view.set(view.mode==='clay'?'clean':'clay');break
      case 'KeyG':g.body.stabilize();break
      case 'KeyH':hidden=!hidden;break
      case 'KeyM':muted=!muted;g.sound.mute(muted);break
      case 'flashes':reduced=!reduced;flash();break
    }
    options();hud();needFrame=true
  }
  btn.onclick=()=>resumePlay()
  $('settings').onclick=()=>sheet('keys')
  $('journal').onclick=()=>sheet('record')
  $('close').onclick=back
  $('keep').onclick=back
  show('memory',!qa)
  dump.onclick=()=>{
    if(!saved||!ready||lost||qa)return
    try{
      download(saved,clockText(saved.elapsed))
      note('saved','已请求下载　'+slotLocation(saved)+'　'+clockText(saved.elapsed))
    }catch{note('saved','无法导出，请检查浏览器的下载权限。')}
  }
  choose.onclick=()=>{
    if(ready&&!lost&&!qa&&page==='keys'){selection++;file.value='';file.click()}
  }
  file.onchange=async()=>{
    const data=file.files?.[0]
    file.value=''
    if(!data||page!=='keys'||qa||!ready||lost)return
    const token=++selection
    let v:Save|null=null
    try{if(data.size<=fileLimit)v=readRecord(await data.text())}catch{}
    if(token!==selection||lost||!ready||page!=='keys')return
    if(!v){note('saved','无法识别这份 V7 存档。当前记录已保留。');return}
    if(!g.installed(v.floor)){
      note('saved','此版本未安装存档所在区域。当前记录已保留。')
      return
    }
    selected=v
    note('stamp',slotLocation(v)+'　'+clockText(v.elapsed))
    note('replaceNote',saved?'确认后将替换当前记录。需要保留时，请先返回并导出。':'读入后将从这份记录继续调查。')
    sheet('importSheet')
  }
  $('replace').onclick=async()=>{
    const next=selected,prior=g.save()
    if(!next||!prior||lost||!ready||qa||page!=='importSheet')return
    // The candidate is not written to the slot until its level has
    // mounted, the camera has a floor, and the collider is usable.
    ready=false;sheet();show('menu',false);show('slate',true)
    progress(52,'读取记录…')
    try{
      try{
        await g.boot(next)
        await available()
        if(!fitsRecord(g)||!g.save())throw Error('Invalid destination')
      }catch{
        await g.boot(prior)
        await available()
        ready=true;needFrame=true;show('slate',false)
        slate();sheet('keys')
        note('saved','无法还原存档位置。当前记录已保留。')
        choose.focus()
        return
      }
      input.resetZoom()
      lastFinish=g.flags.done?1e9:0
      finish=false;playing=false
      acc=previous=0;needFrame=true
      store()
      ready=true;show('slate',false);slate();hud()
      if(resume)note('intro','仅在当前窗口读入了存档。离开前请在「操作」中导出。')
      btn.focus({preventScroll:true})
    }catch(e){fail(e)}
  }
  $('restart').onclick=()=>sheet('confirm')
  $('erase').onclick=()=>{
    if(lost)return
    playing=false;saved=null;lastFinish=0
    input.resetZoom();view.set('dv')
    if(view.torch)view.light()
    progress(62,'REWIND');sheet();show('menu',false);show('slate',true)
    ready=false
    g.boot(fresh()).then(available).then(()=>{
      ready=true;show('slate',false);needFrame=true;finish=false
      // Persist the clean slot immediately while keeping the new-game cue.
      store();saved=null;slate()
    }).catch(fail)
  }
  for(const [id,key] of Object.entries({film:'KeyV',steady:'KeyG',quiet:'KeyM',flashes:'flashes'}))$(id).onclick=()=>command(key)
  window.addEventListener('resize',()=>{queued=true;needFrame=true})
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused&&!qa)pause()})
  window.addEventListener('pagehide',()=>{if(ready&&playing)store()})
  invalidate=()=>{
    if(playing&&ready)store()
    paused=true;g.sound.pause();input.set(false)
    sheet();hud();view.invalidate()
  }
  reload=()=>view.restore(g)
  onRestored=()=>{
    recoveries++;previous=0;view.camera.cut();needFrame=true
    if(!ready)return
    show('slate',false);slate();hud()
  }
  function loop(time:number){
    requestAnimationFrame(loop)
    if(!ready||lost||waiting||gl.isContextLost()||document.hidden){previous=0;return}
    try{frameTick(time)}
    catch(e){
      // A driver may interrupt a draw before dispatching contextlost.
      if(gl.isContextLost()||lost)return
      ready=false;input.set(false);g.sound.pause();fail(e)
    }
  }
  function frameTick(time:number){
    if(queued){queued=false;view.camera.resize()}
    if(paused&&!needFrame){previous=0;return}
    const span=previous?(time-previous)*.001:1/60,dt=Math.min(.113,Math.max(.0001,span))
    previous=time
    if(!paused&&!g.loading){
      const k=input.read(dt)
      acc+=dt
      const steps=Math.floor(acc*60+1e-6)
      if(steps){
        k.dx/=steps;k.dy/=steps
        for(let n=0;n<steps;n++){g.tick(1/60,k);acc-=1/60}
      }else{
        // At high refresh rates keep input edges and mouse deltas intact.
        g.tick(dt,k);acc-=dt
      }
      if(qa){times.push(span*1000);if(times.length>240)times.shift()}
      if((saveDue&&g.clock-lastSave>.62||g.clock-lastSave>6)&&g.pauseSave)store()
      if(g.flags.done&&!finish&&lastFinish===0){lastFinish=g.clock;store()}
      if(lastFinish>0&&g.clock-lastFinish>5.12&&lastFinish<1e9){finish=true;lastFinish=1e9;pause()}
    }
    view.render(g,dt);hud()
    needFrame=false
  }
  let lastFinish=saved?.flags.done?1e9:0
  progress(27,'PORT ALDER  /  1998')
  await view.init(g)
  progress(58,'读取现场…')
  try{await g.boot(saved??fresh())}
  catch(e){
    if(!saved)throw e
    console.warn('存档位置无法复原',e)
    saved=null;await g.boot(fresh());g.say('旧记录的落点不可用，已返回登记处。',5)
  }
  do{
    await available()
    progress(94,'就绪')
    try{view.render(g,1/60)}catch(e){if(!gl.isContextLost())throw e}
    await nextFrame()
  }while(lost||gl.isContextLost())
  ready=true;show('slate',false);btn.disabled=false
  slate();hud();document.body.dataset.ready='1'
  if(qa){
    // This interface exists only for explicitly requested development runs.
    // It is not part of a save and never writes the player's progress.
    const state=()=>({...g.inspect(),...view.stats(),samplesMs:times.slice(),lost,recoveries,paused,
      stats:[...g.areas.active.values()].map(l=>l.stats)})
    function draw(mode:View=view.mode,suppress=true,fixed=true,holdMeter=false){
      hidden=suppress&&mode!=='dv'
      if(queued){queued=false;view.camera.resize()}
      view.set(mode);view.camera.cut();view.render(g,1/60,fixed,holdMeter);hud(true)
      if(suppress){show('talk',false);show('hint',false)}
      needFrame=false
      const c=view.cam
      return {...state(),optic:{centre:c.position.toArray(),angles:[c.rotation.y,c.rotation.x,c.rotation.z],zoom:c.zoom,vfov:c.getEffectiveFOV()}}
    }
    async function place(floor:Floor,q:number[],flags:Flags={},t=4,eye=1.58){
      paused=true;input.set(false);sheet()
      const [x,y,z,tx,ty,tz]=q
      const pose=frame(floor).pose({x,y:y-eye,z,yaw:Math.atan2(x-tx,z-tz),pitch:Math.atan2(ty-y,Math.hypot(tx-x,tz-z))})
      await g.boot({floor,pose,flags,elapsed:t,visited:[],version:7})
      g.body.settle(0,floor,g.motion,t,eye,true)
      return draw('clean')
    }
    // One synchronous development frame only. No counters, callbacks or
    // material changes in the normal render loop. Multi-draw pages report
    // the actual submitted index counts, not their buffer capacity.
    function submissions(mode:View='clean'){
      const emit=renderer.renderBufferDirect,list:{name:string;eye:boolean;triangles:number;calls:number}[]=[]
      renderer.renderBufferDirect=function(cam,scene,geometry,material,object,group){
        const info=renderer.info.render,ts=info.triangles,c=info.calls
        emit.call(renderer,cam,scene,geometry,material,object,group)
        list.push({name:object.name,eye:cam===view.cam,triangles:info.triangles-ts,calls:info.calls-c})
      }
      try{draw(mode);return list}finally{renderer.renderBufferDirect=emit}
    }
    const api={state,draw,place,submissions,sensorInput:view.camera.sensorInput,culling:view.culling,sunlight:view.sunlight,polish:view.polish,coast:view.coast,play:()=>resumePlay(false),pause:()=>pause(),save:g.save,
      async load(s:Save){paused=true;input.set(false);await g.boot(s);return draw()},
      async step(count=1,keys:Partial<Intent>={},render=false){
        for(let i=0;i<count;i++){
          if(g.pending)await g.pending
          g.tick(1/60,{...neutral(),...keys})
          if(render)view.render(g,1/60,true)
        }
        if(g.pending)await g.pending
        return state()
      },
      async wait(){for(const name of g.areas.wanted)await g.areas.load(name);return state()},
      air:(enabled:boolean)=>{
        for(const l of g.areas.active.values())l.u.extinction.value=Math.abs(l.u.extinction.value)*(enabled?1:-1)
      },
      facade:(enabled:boolean)=>{
        for(const {u} of g.areas.active.values())u.boxRow.value=(enabled?1:-1)*Math.abs(u.boxRow.value+1)-1
      },
      floorSpec:(enabled:boolean)=>{for(const {u} of g.areas.active.values())u.slabRow.value=Math.abs(u.slabRow.value)*(enabled?1:-1)},
      // Isolate stationary wall shadows from the moving specular return
      // with the normal water material and operator shadow still active.
      wallReturn:(enabled:boolean)=>{
        const layer=g.areas.active.get('P−1')
        if(!layer)throw Error('Pool not loaded')
        const band=layer.u.returnBand
        band.value=Math.abs(band.value)*(enabled?1:-1)
      },
      // Read back the exact texture bound by the water pass. A control
      // frame switches only this material to the generic shallow pool.
      waterEntry(enabled=true,zone:'P−1'|'00'='P−1'){
        const layer=g.areas.active.get(zone)
        if(!layer)throw Error('Water layer is not loaded '+zone)
        const water=layer.mats[2].uniforms
        const map=layer.u.tLight.value
        const {width,height}=map.image
        const rows=Math.round(height*layer.u.returnBand.value)
        water.returnBand.value=enabled?layer.u.returnBand.value:0
        const texture=(renderer.properties.get(map) as {__webglTexture:WebGLTexture}).__webglTexture
        return {texture,width,height,rows}
      },
      relief:(strength:number)=>{for(const layer of g.areas.active.values())layer.u.incidentResponse.value=Math.min(1,Math.max(0,strength))},
      practical:view.practical,porterShadow:view.porterShadow,torch:()=>view.light(),stabilize:()=>g.body.stabilize(),
      point:(pose:Partial<Pose>)=>{Object.assign(g.p,pose);return state()},
      image:()=>canvas.toDataURL('image/png'),
      renderFrame:()=>view.render(g,1/60,true),
      resetTiming(){times.length=0},
      key:command
    }
    Object.assign(window,{poolQA:api})
  }
  requestAnimationFrame(loop)
}
init().catch(fail)
