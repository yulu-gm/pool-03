import * as T from 'three'
import {threshold,thresholdCuts} from './threshold.js'
import {blackout,cuts} from './blackout.js'
import {poolShots,setDeepPool} from './deepPool.js'
import {floors} from './model.js'
const clip=T.MathUtils.clamp,$=id=>document.getElementById(id)
export function director({scene,renderer,fx,refresh,draw,reduce,enable,commit,canFlood}){
 const waterCam=new T.PerspectiveCamera(60,1,.045,190)
 const pool=floors['P−1'].group
 let film,mode='',seconds=0,prev=0,playing=false,angle='rim',lamp=false,level=0,pending='',soft=reduce
 const shots={rim:'池边',gauge:'水尺',dive:'水下',cut:'剖面',top:'俯看'}
 let doorway,behind=false,committed=false
 let unlit=false
 const special=()=>mode==='depth'
 const waterGate=()=>special()&&pending&&canFlood()
 const waterOpen=()=>waterGate()&&unlit&&!lamp
 function enter(k,request=''){
    mode=k;pending=request;seconds=prev=level=0;angle='rim';lamp=false
    playing=!reduce
    unlit=false
    if(waterGate()){lamp=true;level=1;angle='gauge'}
    if(k==='night'||k==='tide'){
      doorway=threshold(k);behind=committed=false
    }else if(!special())film??=blackout()
    if(special())for(const n of pool.children)n.visible=n.name==='abyss'
    $('filmHUD').hidden=false
 }
 function leave(){
    if(special()){
      setDeepPool({})
      for(const n of pool.children)n.visible=n!==floors['P−1'].underlay
      scene.background=null
    }
    doorway?.dispose();doorway=null
    $('filmHUD').hidden=true
    mode='';pending='';playing=false;fx.stop()
 }
 function doorPanel(){
    const night=mode==='night',done=seconds>=doorway.duration
    const tabs=[['night','夜班背门'],['tide','旧水位门']]
    const play=`<button data-clip="run" class="go">${playing?'暂停':done?'再走一次':seconds?'继续':'跨过门槛'}</button>`
    const back=`<button data-clip="return" class="${committed?'go':''}">${committed?'继续调查 →':'退回原处'}</button>`
    return `<div class="sites">${tabs.map(([id,t])=>`<button data-shot="${id}" ${pending?'disabled':''} class="${mode===id?'on':''}">${t}</button>`).join('')}</div>
    <h2>${night?'夜班分拣室':'水位线上的门'}</h2>
    <div class="caseHead"><b>${night?'L0　→　M−1':'P−1　→　H+2'}</b><span>${night?'地下商街 · 分拣台':'旅馆 · 布草间'}</span></div>
    <p>${behind?'门牌和电话还在。两者之间只剩一面墙，踢脚线连成了一整条。':committed?(night?'货架后面传来滚轮声。前方是地下商街的分拣台。':'水声停了。面前的布草车还在往地毯上滴水。'):night?'瘦影走过东廊第五格时，跟着水印走。隔夜派工单背后的门通往商场地下，门外能听见滚轮转动。':'打开车库录像回路，放低天井池水位。关掉 08 池检修灯，旧水痕上会出现一扇门。'}</p>
    <div class="filmStatus"><span id="doorStage"></span><b id="timecode"></b></div>
    <div class="transport">${pending&&done&&committed?'':play}${pending?back:''}${done&&committed?`<button data-clip="behind">${behind?'看前方':'看身后'}</button>`:''}</div>
    ${pending?'':`<div class="cuts">${thresholdCuts.map((c,i)=>`<button data-clip="${i}"><span>${c.at.toFixed(1)}</span> ${c.name}</button>`).join('')}</div>`}
    <p class="method">${pending?'跨过门框后，来路一离开视野就会消失。':'独立预演，不影响主线进度。直走即可通过，抵达后可查看身后的墙。'}</p>
    <div class="controls">${pending?'':`<button data-map="${night?'dispatch':'waterdoor'}">看跨层位置 ↗</button>`}<button data-clip="sound">${fx.enabled?'关闭声音':'开启声音'}</button>${pending?'':'<button data-clip="return">回到主线</button>'}</div>`
 }
 function doorFrame(aspect){
    const done=playing&&seconds>=doorway.duration
    if(done){seconds=doorway.duration;playing=false;fx.stop()}
    const sealed=doorway.seek(seconds,aspect,behind)
    if(sealed!==committed){
      committed=sealed
      if(sealed&&pending)commit(pending)
      refresh()
    }else if(done)refresh()
    if(playing)fx.update(mode==='night'?'office':'pool',seconds,{distance:22,walking:true,power:true,flicker:0,dive:false,light:0,pan:0})
    renderer.render(doorway.scene,doorway.camera)
    $('filmHUD').textContent=(mode==='night'?'L0   /   M−1':'P−1   /   H+2')+'    '+(sealed?'02':'01')
    $('timecode').textContent=seconds.toFixed(1)+' / '+doorway.duration+' s'
    $('doorStage').textContent=behind?'身后只剩墙':thresholdCuts.filter(c=>c.at<=seconds).at(-1).name
    if(playing)draw()
 }
 function panel(){
    if(doorway)return doorPanel()
    const depth=special()
    const btn=(k,t,cl='')=>`<button data-clip="${k}" class="${cl}">${t}</button>`
    const run=btn('run',playing?'暂停':!depth&&seconds>=film.duration?'重播':seconds?'播放':'开始','go')
    return `<div class="sites"><button data-shot="hall" class="${depth?'':'on'}">东廊</button><button data-shot="depth" class="${depth?'on':''}">深潜大厅</button></div>
    <h2>${depth?'水下二十四米':'从尽头熄灭'}</h2>
    ${depth?`<div class="filmOptions">${Object.entries(shots).map(([k,t])=>btn(k,t,k===angle?'on':'')).join('')}</div>
     <button class="lamp ${lamp?'on':''}" data-clip="lamp">${lamp?'关闭水下检修灯':'打开水下检修灯'}</button>
     ${waterOpen()?`<p>灯灭了，门下仍有暖光。你听见推车碾过地毯，水声却停了。</p><div class="missionEnd">${btn('enterTide','沿旧水痕推门 →','go')}</div>`:waterGate()?'<p>灯太亮了。水尺边有一条很细的光缝，试着熄掉岸上的检修灯。</p>':'<p>从浅水柱廊的北门进入，栏杆在栈道尽头断开。池底没有泳道线，检修灯照亮时，才能看清水下的轮廓。</p>'}
     <div class="core-data"><span>池口 <b>26 × 32.6 m</b></span><span>水深 <b>24 m</b></span></div>
     <div class="transport">${run}${btn('sound',fx.enabled?'关闭环境声':'开启环境声')}</div>`:
    `<div class="filmStatus"><span id="sceneBeat"></span><b id="timecode"></b></div>
    <input id="filmTime" aria-label="东廊时间轴" type="range" min="0" max="12" step="0.01" value="${seconds}"/>
    <div class="transport">${run}${btn('sound',fx.enabled?'关闭声音':'开启声音')}${btn('soft','低动态',soft?'on':'')}</div>
    <div class="cuts">${cuts.map((c,i)=>btn(i,`<span>${c.at.toFixed(1)}</span> ${c.name}`)).join('')}</div>
    <p>灯灭的顺序指向逼近的脚步。恢复照明后，留意右侧打字室门前的拖痕。</p>
    <p class="method">包含短暂的明暗变化和血迹。低动态模式分段定格，可手动切换镜头。</p>`}
    <div class="controls">${depth?btn('return',pending?'回到调查':'看池核楼层'):btn('pursue',pending?'进入任务追逐 →':'试玩办公室追逐 →')}${depth?'':btn('return','返回主线')}</div>`
 }
 function handle(cmd){
   if(cmd==='run'){
      if(doorway){
        if(seconds>=doorway.duration){seconds=0;behind=committed=false}
      }else if(!special()&&seconds>=film.duration)seconds=0
      playing=!playing;prev=0
      if(playing)enable();else fx.stop()
   }else if(cmd==='behind'&&doorway&&committed&&seconds>=doorway.duration){
      behind=!behind
   }else if(cmd==='soft'){soft=!soft;playing=false;fx.stop()}
   else if(cmd==='lamp'){
      enable();lamp=!lamp;unlit=!lamp;if(waterGate())angle='gauge';fx.play('water')
      if(!playing||reduce)level=+lamp
   }else if(Object.hasOwn(shots,cmd)){angle=cmd;prev=0}
   else if(/^\d+$/.test(cmd))seek((doorway?thresholdCuts:cuts)[+cmd].at)
   refresh();draw()
 }
 function seek(t){behind=false;seconds=t;playing=false;prev=0;fx.stop();draw()}
 function pause(){if(playing)handle('run')}
 function frame(now,w,h){
    const dt=prev?clip((now-prev)/1000,0,.15):0
    prev=now
    if(playing)seconds+=dt
    const depth=special(),aspect=w/h
    if(doorway){doorFrame(aspect);return}
    if(depth){
      const view=poolShots[angle]
      level+=clip(+lamp-level,-dt*1.35,dt*1.35)
      setDeepPool({view:angle,light:level,time:seconds,threshold:!!waterGate()})
      const world=p=>pool.localToWorld(new T.Vector3(...p))
      waterCam.position.copy(world(view.eye));waterCam.lookAt(world(view.target))
      waterCam.aspect=aspect;waterCam.fov=Math.min(106,Math.atan(Math.tan(view.fov*Math.PI/360)/Math.min(1,aspect))*360/Math.PI);waterCam.updateProjectionMatrix()
      scene.background=new T.Color(angle==='cut'||angle==='top'?0xe4edea:0x06171c)
      renderer.render(scene,waterCam)
      $('filmHUD').textContent='P−1   /   08    '+shots[angle]+'    '+(lamp?'检修灯亮':'检修灯灭')
      if(playing)fx.update('pool',seconds,{dive:angle==='dive',light:level})
    }else{
      if(seconds>=film.duration&&playing){seconds=film.duration;playing=false;fx.stop();refresh()}
      const t=soft&&playing?cuts.filter(c=>c.at<=seconds).at(-1).at:seconds
      film.seek(t,aspect)
      renderer.render(film.scene,film.camera)
      if(playing)fx.update('hall',seconds)
      $('filmHUD').textContent='L0    CAM 05    '+(playing?'● REC':'Ⅱ HOLD')+'    00:'+seconds.toFixed(1).padStart(4,'0')
      $('filmTime').value=seconds
      $('timecode').textContent=seconds.toFixed(1)+' / 12 s'
      $('sceneBeat').textContent=film.stage(t)
    }
    if(playing)draw()
 }
 return {enter,leave,handle,frame,panel,seek,pause,get pending(){return pending},get waterOpen(){return !!waterOpen()}}
}
