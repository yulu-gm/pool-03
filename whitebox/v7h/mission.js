import * as T from 'three'
import {createFigure} from './figure.js'
import {pursuit} from './pursuit.js'
import {hides} from './shelters.js'
import {floors,motion} from './model.js'
import {survey} from './navigation.js'
const $=id=>document.getElementById(id)
const accent='#147c69',danger='#b23d28',mint='#59d4b2',amber='#fab95b'
const btn=(k,t,cls='')=>`<button class="${cls}" data-move="${k}">${t}</button>`
const title={L0:'跳闸后的东廊','M−1':'被压住的回执'}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const clip=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
// Separate plotting pawn for the low service level. Preserve the effigy's
// proportions, using the shoulder and elbow pivots from pressure.js.
// Y rotations fold the original arm clusters with their fingers and flower
// heads still attached. Only the cloned instance buffers are changed.
export function servicePawn(source){
 const pawn=source.clone()
 const turn=(x,z,yaw)=>new T.Matrix4().makeTranslation(x,0,z)
   .multiply(new T.Matrix4().makeRotationY(yaw))
   .multiply(new T.Matrix4().makeTranslation(-x,0,-z))
 for(const side of [-1,1]){
   const sleeve=turn(side*.55,0,-side*.91)
   const wrist=sleeve.clone().multiply(turn(side*.887,.171,-side*.72))
   const matrix=new T.Matrix4()
   for(const mesh of pawn.children)if(mesh.isInstancedMesh){
     for(let j=0;j<mesh.count;j++){
       mesh.getMatrixAt(j,matrix)
       const x=side*matrix.elements[12]
       if(x<.54)continue
       matrix.premultiply(x>.90?wrist:sleeve)
       mesh.setMatrixAt(j,matrix)
     }
     mesh.instanceMatrix.needsUpdate=true
     mesh.boundingBox=mesh.boundingSphere=null
   }
 }
 for(const mesh of pawn.children)mesh.position.z-=.14
 pawn.scale.setScalar(.575)
 return pawn
}
function evidenceProps(id){
 const office=id==='L0',root=new T.Group(),cube=new T.BoxGeometry(),lamps=[]
 const source=floors[office?'L0':'M1'].group.getObjectByName(office?'night-porter':'trolley-effigy')
 const enemy=office?source.clone():servicePawn(source),actor=createFigure()
 enemy.visible=true;if(office)enemy.scale.setScalar(1)
 root.add(actor,enemy)
 const box=(x,y,z,w,h,d,c,lit=false)=>{
   const m=new T.Mesh(cube,lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c}))
   m.position.set(x,y,z);m.scale.set(w,h,d);root.add(m);return m
 }
 const metal=0x314344
 const shutter=office?box(30.83,1.21,1.2,.18,2.42,2.24,metal):box(16.01,1.12,13.19,1.52,1.86,.09,0x737e82)
 const latch=office?box(30.71,.95,1.2,.1,.15,.91,0xe8a05c,true):box(16.01,.22,13.12,1.52,.12,.1,0xe8a05c,true)
 let toggle,signal,plate,benchSwitch,reelLight
 if(office){
    box(10.84,1.31,8.59,1.24,1.31,.4,metal)
    box(10.84,1.39,8.82,1.03,1.03,.114,0xcdcdc2)
    toggle=box(10.84,1.34,9.05,.25,.18,.58,0xcc5a24)
    signal=box(10.51,1.75,8.91,.12,.12,.1,0xc73c1e,true)
 }else{
    box(16.01,1.19,13.29,1.77,2.36,.21,metal)
    box(15.97,.77,13.06,1.96,.13,.78,0xc3b89a)
    box(-21.46,1.21,12.29,.75,1.24,.32,metal)
    toggle=box(-21.46,1.35,12.01,.19,.19,.43,0xe47335)
    signal=box(-21.46,1.73,12.01,.16,.11,.12,0xe45923,true)
    // The patch panel sits on the repair counter. A borrowed cassette
    // deck is strapped to the back of the CRT pallet inside salvage.
    box(-6.43,1.29,-12.12,.55,.56,.33,metal)
    benchSwitch=box(-6.43,1.25,-11.886,.125,.091,.226,0xe47335)
    box(18.55,1.26,-12.05,1.08,.613,.15,metal)
    box(18.44,1.26,-12.145,.71,.324,.056,0xe4ddcc)
    for(const x of [18.29,18.59])box(x,1.26,-12.18,.116,.12,.046,metal)
    reelLight=box(18.949,1.39,-12.14,.106,.103,.04,0xc14327,true)
    plate=box(6.65,.06,1.6,1.89,.08,1.57,0xc18c54)
    for(let i=-3;i<=3;i++)box(6.65+i*.24,.105,1.6,.055,.018,1.43,metal)
 }
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128
 const ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(64,64,1,64,64,64)
 for(const [u,a] of [[0,'.62'],[.41,'.32'],[1,'0']])grad.addColorStop(u,'rgba(255,255,246,'+a+')')
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 const tex=new T.CanvasTexture(canvas)
 const sites=office?[[-24,1],[-12,1],[-3.2,1],[1.1,1],[5.5,1],[9.85,1],[14.2,1],[18.55,1],[25,1],[22,11],[10.56,11],[0,10],[-10,10],[-24,8],[-12,-9],[0,-9]]:
   [[-25,0],[-17,0],[-10,0],[-3,0],[6.65,1.6],[21.8,0],[-20.8,11.25],[-8.15,9.8],[3,10],[15.9,12.2],[22,12.2],
   [-24,-10.45],[-19.8,-18.85],[-10.15,-18.85],[-7.2,-11.2],[-15.8,-11.2],
   [18.55,-12.85],[22.23,-18.97],[28.92,-10.26]]
 for(const [x,z] of sites){
    const lit=box(x,2.74,z,1.28,.075,.19,0xf8ffff,true)
    const pool=new T.Mesh(new T.PlaneGeometry(6.5,5.2),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
    pool.rotation.x=-Math.PI/2;pool.position.set(x,.095,z)
    root.add(pool);lamps.push({p:[x,z],lit,pool})
 }
 function show(s,flicker){
    for(const [node,a] of [[actor,s.player],[enemy,s.hunter]]){
       node.position.set(a.at[0],.058,a.at[1]);node.rotation.y=a.angle+(node===enemy&&office?-Math.PI/2:0)
    }
    actor.visible=!s.hidden
    const k=s.latched?1:s.holding?clip((s.t-s.holding)/1.25):s.phase==='won'?1:0
    shutter.scale.y=(office?2.42:1.86)*(1-k*.97)
    shutter.position.y=(office?2.42:2.05)-shutter.scale.y/2
    latch.position.y=(office?.95:.22)+k*(office?1.45:1.75)
    toggle.rotation.x=s.power&&!s.annex?-.88:.88
    if(benchSwitch){
       benchSwitch.rotation.x=s.power&&s.annex?-.88:.88
       reelLight.material.color.setHex(s.annex&&s.item?0x6ef8bf:s.annex&&s.power?0xffd760:0x603536)
    }
    signal.material.color.setHex(s.power?0x6ef8bf:0xff5d2c)
    if(plate)plate.material.color.setHex(s.signal&&s.holding?0x65d0af:0xc58a45)
    for(const {p,lit,pool} of lamps){
       const near=clip(1-dist(p,s.hunter.at)/11),distress=near*flicker
       const power=s.power?.95:.23
       const live=Math.max(.04,power*(1-.87*distress))
       lit.material.color.setHex(near>.45?0xff9373:0xe8fffd).multiplyScalar(live)
       pool.material.color.setHex(near>.45?0xff5033:0xaeefe8)
       pool.material.opacity=.55*live+near*.22
    }
 }
 return {root,show}
}
export function board({scene,fx,refresh,draw,reduce,enable}){
 const models={},cache={}
 let arrival='',game=null,props,prev=0,slow=false,which=0,annex=false,pending='',lastHide
 const s=()=>game?.state
 function enter(id,key='',story){
   pending=key;annex=false
   arrival=key==='repair'?story.at:''
   const f=floors[id]
   f.group.updateWorldMatrix(true,true)
   cache[id]??=survey(f,T)
   props=models[id]??=evidenceProps(id)
   scene.add(props.root)
   reset(id)
 }
 function reset(id=s().id){
   game=pursuit(id,cache[id],id==='L0'?which:Number(annex),v=>fx.play(v),arrival)
   prev=0;fx.stop();clean()
 }
 function clean(){
   if(lastHide)motion('hide-'+lastHide,0)
   lastHide=null
 }
 function leave(){
   clean();fx.stop()
   if(props)scene.remove(props.root)
   game=null;prev=0
 }
 function handle(cmd){
   if(!game)return
   if(cmd==='classic'||cmd==='annex'){
      if(s().phase!=='ready'||s().office)return
      annex=cmd==='annex';reset();refresh();draw();return
   }
   if(cmd==='again'){if(s().office)which++;reset()}
   else if(cmd==='retry')reset()
   else if(cmd==='rate')slow=!slow
   else if(cmd==='pause'&&s().phase==='running'){game.pause();fx.stop()}
   else if(cmd==='go'||cmd==='pause'){enable();game.start();prev=0}
   else {
     if(s().phase==='ready'){enable();game.start();prev=0;refresh()}
     game.choose(cmd)
   }
   if(typeof cmd==='string'&&['go','pause','again','rate','retry'].includes(cmd))refresh()
   draw()
 }
 function tick(time){
   if(!game)return
   const q=s()
   if(q.phase==='running'){
     let remaining=prev?Math.min(.21,(time-prev)/1000)*(slow?.55:1):0
     while(remaining>.000001){const d=Math.min(1/30,remaining);game.tick(d);remaining-=d}
     prev=time
     if(q.phase!=='running'){fx.stop();fx.play(q.phase==='won'?'win':'caught');refresh()}
     else draw()
   }
   const pressure=q.pressure||0
   const f=reduce?pressure:pressure*(.1+.9*Math.pow((1+Math.sin(q.t*9.4+Math.sin(q.t*3.2)))/2,4))
   q.flicker=f
   if(q.phase==='running')fx.update(q.office?'office':'market',q.t,{distance:q.distance,flicker:f,walking:!!q.player.path.length,hidden:q.hidden,power:q.power,exposed:q.exposed,pan:clip((q.hunter.at[0]-q.player.at[0])/14,-1,1)})
   props.show(q,f)
   const h=q.hide
   if(h?.h.kind==='locker'){
     lastHide=h.h.id
     const t=q.t-h.at;motion('hide-'+lastHide,clip(Math.min(t*6,(.75-t)*5,4.55-t<.8?0:1)+clip(1-Math.abs(t-4.12)*3)))
   }else if(lastHide)clean()
   update()
 }
 function panel(){
   const q=s(),{office,id,phase}=q,running=phase==='running',over=['lost','won'].includes(phase)
   const brief=office?'东廊断电。去打字室合闸。借用单能指明钥匙位置，用试铃把瘦影引向另一边，再带钥匙回检修梯。':(arrival==='sorting'?'背门已经消失。':'')+(annex?'在维修铺给广播接上临时电源，到拆机库倒带。用试音引开巨轮，沿拆件后场从另一侧折回寄存窗。':'巨轮追着声音走。给卸货口送电，在分拣台装好试音带。让它替你压住南扶梯旁的铜板。')
   const lists=office?['合上电闸','找检修钥匙','开启 C 梯']:annex?['临时供电','拆机库倒带','压板取单']:['恢复供电','装试音带','压板取单']
   return `<div class="sites playSites">${['L0','M−1'].map((a,i)=>`<button data-live="${a}" class="${a===id?'on':''}">${i?'地下商街':'办公室'}</button>`).join('')}</div>
    ${!office&&phase==='ready'?`<div class="sites playSites" role="group" aria-label="追逐路线"><button data-move="classic" aria-pressed="${!annex}" class="${annex?'':'on'}">卸货口</button><button data-move="annex" aria-pressed="${annex}" class="${annex?'on':''}">后场绕行</button></div>`:''}
    <h2>${phase==='lost'?'被截住了':phase==='won'?'脱身':annex?'拆机库的试音带':title[id]}</h2>
    ${phase==='ready'?`<p>${brief}</p>`:''}
    <div class="tasks">${lists.map((t,i)=>`<span id="mt${i}">${t}</span>`).join('')}</div>
    <div class="danger"><span id="risk"></span><b id="clock"></b></div>
    <div id="missionMeter"><i></i></div>
    <div id="objective"></div><p id="update" aria-live="polite"></p>
    <div id="orders"></div>
    ${over?`<div class="missionEnd">${phase==='won'&&pending?btn('continue','继续调查  →','go'):btn(phase==='lost'?'retry':'again',phase==='lost'?'重试这场追逐':'再来一场','go')}</div>`:
    `<div class="transport">${btn(running?'pause':'go',running?'暂停':phase==='paused'?'继续':'开始追逐','go')}${btn('rate',slow?'0.55× 慢速':'1× 实时')}${btn('retry','复位')}</div>`}
    <div class="controls">${office?'<button data-shot="hall">看东廊异变 ↗</button>':''}<button data-site="${id}">路线实验 ↗</button>${btn('sound',fx.enabled?'声音开':'声音关')}</div>
    <p class="method">点金色任务或行动按钮，抵达后自动操作。点空地可改道，圆点「柜」「桌」可躲藏。红圈越近，附近灯越不稳。${office?'':'地下巨轮为收臂推演模型。'}${pending?'完成后可继续调查，退出这场追逐会留在原调查点。':''}</p>`
 }
 function update(){
   if(!$('risk'))return
   const q=s(),p=q.phase,go=p==='running',ready=p==='ready',paused=p==='paused'
   $('clock').textContent=q.t.toFixed(1)+' s'
   $('risk').textContent=paused?'已暂停':ready?'尚未开始':p==='lost'?'追兵已经赶上':p==='won'?'已完成':q.hidden?'暂时隐蔽':q.distance<8?'灯管正在跳闪':q.exposed?'处于视线中':'有遮挡'
   $('risk').classList.toggle('hot',go&&q.distance<8)
   const operate=q.job&&!q.player.path.length
   const ratio=operate&&q.job.secs?q.work/q.job.secs:0
   const bar=$('missionMeter').firstElementChild
   bar.style.transform='scaleX('+clip(operate?ratio:q.pressure||0)+')'
   bar.style.background=operate?'#1f826a':'#c14a31'
   const onPlate=q.job?.id==='hatch'&&!q.latched
   $('objective').textContent=!go?'':q.hide?'压低呼吸…':operate?(onPlate?'等铜板下沉':q.job.verb+'  '+Math.round(100*ratio)+'%'):q.job?'去'+(q.job.name||q.job.h.name):'等待指令'
   const tip=q.step===1&&q.office?(q.signal?'它转身了，趁现在！':q.bell?'试铃冷却中。':'先按'+q.bellName+'试铃引开它。')+(q.key==='copy'?'借用单背面有复印机的墨粉印。':'借用单背面粘着取号小票。'):q.step===2&&!q.office&&!q.signal&&!q.latched?(q.annex?'按播音键，趁巨轮折回南扶梯，从回收区绕到寄存窗。':'需要先按播音键，引它去南扶梯。'):''
   $('update').textContent=ready?'选好方向再出发。':paused?'时间已停止。':go&&tip&&!q.checked?tip:q.memo
   for(let i=0;i<3;i++)$('mt'+i).className=q.step>i?'done':q.step===i?'now':''
   const sig=[q.step,p,q.checked,q.signal,!!q.bell,q.latched,!!q.hide].join('/')
   if($('orders').dataset.sig===sig)return
   $('orders').dataset.sig=sig
   $('orders').innerHTML=go||ready?`${game.active().map(a=>btn(a.id,a.verb+' · '+a.name,'order')).join('')}${(q.office?q.power:q.item)&&!q.latched?btn('bell',q.signal?'正在响铃 · '+q.bellName:q.bell?'试铃冷却中':q.office?'引开它 · '+q.bellName+'试铃':'播音 · 诱导巨轮压板','dial'):''}`:''
   for(const b of $('orders').children)b.disabled=b.dataset.move==='bell'?!!(q.signal||q.bell):!!q.hide
 }
 function overlay(xyz,w,h,tags,lines,line,dot,mark){
   const q=s(),mini=w<590,pt=a=>xyz(a[0],.22,a[1]),map=q.id
   const you=pt(q.player.at),it=pt(q.hunter.at)
   let out=''
   if(lines&&q.player.path.length)out+=line([you,...q.player.path.map(pt)],accent,2.3,'5 4')
   if(tags){
     for(const [i,site] of hides[map].entries()){
       const p=pt([site.x,site.z])
       mark(p[0],p[1]-6,site.kind==='desk'?'桌':'柜','siteDot','hide-'+i)
     }
     const goals=game.active()
     for(const [i,a] of goals.entries()){
       const p=pt(a.p),dx=mini&&a.id==='exit'?-18:0,dy=mini?25:34
       const y=clip(p[1]+(a.id==='copy'||a.id==='exit'||a.id==='deck'||a.id==='reel'?-dy:dy),55,h-55),x=clip(p[0]+dx,mini?33:48,w-(mini?33:48))
       out+=line([p,[x,y]],'#bb7432',1.6)+dot(p,amber,4.5)
       mark(x,y,a.name,'goalDot',a.id)
     }
     if(q.signal||!q.office&&q.item){
       const p=pt(q.bellAt)
       out+=dot(p,amber,5)
       mark(p[0],p[1]-25,q.office?'试铃':q.latched?'窗锁已卡住':'感应板','spotDot','')
     }
   }
   const ring=(p,c,size)=>`<circle cx="${p[0]}" cy="${p[1]}" r="${size}" stroke-width="2.3" fill="none" stroke="${c}"/>`
   out+=ring(it,'#fa684e',(mini?7:11)+4*(q.flicker||0))+ring(you,mint,mini?7:10)
   if(tags&&q.phase==='ready'){
      mark(you[0],you[1]-30,'你','spotDot','')
      mark(it[0],it[1]-30,q.office?'瘦影':'巨轮','spotDot red','')
   }
   return out
 }
 return {enter,handle,tick,panel,leave,overlay,get state(){return game?.state},get pending(){return pending},pause(){if(s()?.phase==='running')handle('pause')}}
}
