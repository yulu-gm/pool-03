import {mallPages,mallStudy} from './mallStudy.js'
import {prepareMall} from './mallRoutes.js'
import {anomalies,levelOf,nameOf} from './caseflow.js'
import {board} from './mission.js'
import {director} from './director.js'
import {foley} from './foley.js'
import {investigation} from './investigation.js'
import {upperInsert,sectionTable} from './plates.js'
import {chaseBoard} from './chase.js'
import {connect,datum,datumY,place,routes} from './assembly.js'
import {visitor,effects,foam} from './presentation.js'
import * as T from 'three'
import {floors,rooms,features,links,motion,construct} from './model.js'
import {contacts} from './occlusion.js'
import {plans,chapters,demos} from './design.js'
const $=id=>document.getElementById(id),view=$('view'),canvas=$('canvas'),marks=$('marks'),paths=$('paths'),panel=$('panel')
const V=T.Vector3,clamp=T.MathUtils.clamp
const ico=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`
const arrow=ico('M4 12h16m-6-6 6 6-6 6')
$('lines').innerHTML=ico('M3 4h6v6H3zM15 14h6v6h-6zM9 7h9v7')+'<span class="name">层间连接</span>'
$('plus').innerHTML=ico('M5 12h14M12 5v14')
$('minus').innerHTML=ico('M5 12h14')
const all=Object.values(floors),numbers=Object.keys(demos)
$('levels').innerHTML='<option value="">选择楼层</option>'+all.map(f=>`<option value="${f.id}">${f.id}　${f.name}</option>`).join('')
const scene=new T.Scene()
const camera=new T.OrthographicCamera(-1,1,1,-1,.1,1400)
let renderer
try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})}
catch(e){$('title').textContent='浏览器无法创建 WebGL 2 画面';$('panel').innerHTML='<p>可以直接看随附的全馆与东廊白盒图。若要旋转模型，请在支持 WebGL 2 的浏览器打开这个文件。</p>';throw e}
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.shadowMap.autoUpdate=false
renderer.setClearColor(0,0)
const key=new T.DirectionalLight(0xfff8ef,2.10)
const hemi=new T.HemisphereLight(0xf4fbff,0xc4d1d3,1.51)
key.castShadow=true
key.shadow.mapSize.setScalar(Math.min(3072,renderer.capabilities.maxTextureSize))
key.shadow.bias=-.00024;key.shadow.normalBias=.027;key.shadow.radius=2.4
scene.add(hemi,key,key.target)
construct(scene)
prepareMall()
// Ambient contact under each irregular floorplate. Separate from the cast shadows.
function grounding(f){
 const sheet=document.createElement('canvas'),c=sheet.getContext('2d'),w=f.w+16,d=f.d+16,k=9
 sheet.width=w*k;sheet.height=d*k
 for(const [blur,strength,off] of [[2.4,.29,1.22],[.58,.22,.18]]){
   c.filter='blur('+(blur*k)+'px)';c.fillStyle='rgba(255,255,255,'+strength+')';c.beginPath()
   for(const r of f.list)if(r.id!=='abyss')c.rect((r.l+w/2-f.cx+off)*k,(r.t+d/2-f.cz+off*.6)*k,r.w*k,r.d*k)
   c.fill()
 }
 if(f.id==='M1')c.clearRect((rooms.store.x-1.6+w/2-f.cx)*k-1,(rooms.store.z-10.65+d/2-f.cz)*k-1,3.2*k+2,5.6*k+2)
 if(f.id==='M1')c.clearRect((-38.35+w/2-f.cx)*k-1,(.2+d/2-f.cz)*k-1,7.85*k+2,2.2*k+2)
 const tex=new T.CanvasTexture(sheet)
 const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:tex,color:0x405753,transparent:true,depthWrite:false}))
 m.rotation.x=-Math.PI/2;m.position.set(f.cx,f.id==='P−1'?-2.6:-.85,f.cz);f.group.add(m);f.underlay=m
}
all.forEach(grounding);all.forEach(contacts)
const structure=connect(scene,upperInsert),sectionView=sectionTable(scene,structure),human=visitor(scene),light=effects(scene,key,hemi)
const shop=mallStudy(human,redraw)
const mallOpen=()=>mode==='single'&&!demo&&mallPages.includes(focus)
function openMall(id='M1',detail=-1,walk=-1){
   showTags=true;person=true;showLinks=false
   selectFloor(id,'',0,'single')
   if(detail>=0||walk>=0){
     shop.set(id,detail,walk);home();panelContent()
   }
}
const story=investigation({scene,human,portal})
let storyLines=true,wide=false,rift=''
const thresholdNotes={
 dispatch:'瘦影经过东廊第五格时，跟着水印去夜班分拣室。穿过背门后，门一离开视野就会消失。',
 waterdoor:'车库送电、天井池排水后，关掉 08 池检修灯。沿旧水线推门，来路在视野外消失。',
 redial:'从夜班背门提前进入商场，取回拆线回执并放完试映片。接起西门电话，拨 041 回登记处。'
}
function riftPanel(){
 const spec=anomalies[rift]
 const tabs=Object.keys(anomalies).map(k=>`<button data-rift="${k}" class="${rift===k?'on':''}">${anomalies[k].tag}</button>`).join('')
 if(!spec)return `<div class="small riftHead">异常通路</div><div class="controls">${tabs}</div>`
 const endpoint=id=>levelOf[id]+' '+nameOf[id]
 return `<div class="small riftHead">异常通路<button data-rift="">收起</button></div><div class="controls">${tabs}</div><div class="riftNote"><b>${endpoint(spec.from)} → ${endpoint(spec.to)}</b><p>${thresholdNotes[rift]}</p>${rift==='redial'?'':`<button data-shot="${rift==='dispatch'?'night':'tide'}">看穿门过程 ↗</button>`}</div>`
}
function drawRift(){
 const {from,to}=anomalies[rift]
 const end=id=>{
   const r=rooms[id],f=floors[r.f]
   const v=({ghost:[13.95,1,-9.12],sorting:[-8.15,.5,9.8],abyss:[-5.5,.5,-40.66],phone:[-35.45,1.5,-5]})[id]||[r.x,1,r.z]
   return toScreen(f.group.localToWorld(new V(...v)))
 }
 const a=end(from),b=end(to),off=Math.min(114,Math.max(34,Math.hypot(a[0]-b[0],a[1]-b[1])*.22))
 const mid=[(a[0]+b[0])/2+off,(a[1]+b[1])/2-off]
 const curve=Array.from({length:25},(_,i)=>a.map((v,j)=>{
   const t=i/24
   return v*(1-t)**2+2*mid[j]*t*(1-t)+b[j]*t*t
 }))
 buffer+=linePath(curve,ember,2.8,'8 5',true)+dot(a,ember,5)+dot(b,ember,5)
 for(const [id,p,dx] of [[from,a,-1],[to,b,1]]){
   const x=clamp(p[0]+dx*(isSmall()?36:53),isSmall()?42:77,w-(isSmall()?42:77)),y=clamp(p[1]+dx*28,62,h-55)
   buffer+=linePath([p,[x,y]],ember,1.3)
   marker(x,y,(dx<0?'从 ':'到 ')+levelOf[id]+(isSmall()?'':' · '+nameOf[id]),'rift',levelOf[id])
 }
}
const anomaly=()=>mode==='story'&&(story.state.flags.shadow===1||story.state.flags.roller===1)
function showStory(){person=true;wide=false;selectFloor(story.id,'',0,'story')}
// The first chance to follow the footprints lasts eight visible seconds.
// The decision itself survives switching to a different design view.
let crossing=null,windowTick=0
function updateWindow(){
  clearInterval(windowTick)
  if(mode!=='story'||story.state.flags.shadow!==1||reduce)return
  if(crossing?.state!==story.state)crossing={state:story.state,left:8}
  const current=crossing
  let prev=performance.now()
  function clock(){
    const now=performance.now()
    if(!document.hidden)current.left-=Math.min(.25,(now-prev)/1000)
    prev=now
    if(current.left<=0){
      clearInterval(windowTick);crossing=null
      story.step('miss');showStory()
      return
    }
    const label=$('footSeconds')
    if(label){
      label.textContent=current.left.toFixed(1)+' s'
      $('footTime').value=current.left
    }
  }
  windowTick=setInterval(clock,90)
}
const clipPlane=new T.Plane(new V(0,0,-1),6.5)
let mode='stack',parentMode='stack',gap=0,wing='',section=false,oldSize=true,person=true,anchor='fountain',near=false,diagram=true
$('human').innerHTML=ico('M12 3a2 2 0 1 1 0 4 2 2 0 1 1 0-4 M5 9h14 M12 8v7 M8 22l4-7 4 7')+' 1.75 m'
const grid={
 '00':[-1,1],'H+2':[0,1],'M2':[1,1],
 'N+1':[-1,0],'L0':[0,0],'M1':[1,0],
 'P−1':[-1,-1],'B−2':[0,-1],'M−1':[1,-1]}
let base=.41,tilt=.74,cx=0,cy=0,stage=0,focus='',demo='',showTags=true,showLinks=false,scale=1,zoom=1,yaw=base,pitch=tilt,w,h,top=false
const target=new V()
const states=Object.fromEntries(numbers.map(id=>[id,0]))
const chase=chaseBoard({scene,refresh:panelContent,draw:redraw,launch:showChase,above:()=>home(true),resetView:()=>home(),lights:shadows})
function showChase(id){
 person=true;showTags=true
 selectFloor(id,'',0,'chase')
}
const moves={},current={},reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
const fx=foley()
let silent=false,missionLines=true
const enable=()=>{if(!silent)fx.enable(true)}
const controls={commit:k=>story.step(k),canFlood:()=>story.state.at==='abyss'&&story.state.flags.power&&story.state.flags.drain,scene,renderer,fx,refresh:panelContent,draw:redraw,reduce,enable}
const film=director(controls),mission=board(controls)
const screening=()=>['hall','depth','night','tide'].includes(mode)
function showMission(id='L0',pending=''){
 person=showTags=true
 selectFloor(id,'',0,'mission',pending)
}
function showFilm(k,pending=''){
 enable()
 selectFloor(k==='hall'||k==='night'?'L0':'P−1','',0,k,pending)
}
const isSmall=()=>w<615
let paired='',lastSection='CD'
function stairView(k){
 lastSection=k
 selectFloor('','',0,'junction',k)
}
function position(){
 let spreadY=clamp(70*h/w,49,71)
 const v=chapters[stage][3]
 const stack=mode==='stack'
 renderer.clippingPlanes=stack&&section?[clipPlane]:[]
 if(mode==='junction'){
   sectionView.position();structure(false,0,sectionView.id);scene.updateMatrixWorld(true);return
 }
 for(const f of all){
  f.group.scale.set(1,1,1)
  f.group.visible=focus?focus===f.id:(!v||v.includes(f.id))&&(!stack||!wing||f.id.startsWith('M')===(wing==='mall'))
  f.underlay.visible=!stack&&mode!=='depth'
  if(stack){place(f,gap);continue}
  place(f,0)
  if(focus){f.group.position.set(0,0,0);continue}
  const [i,j]=grid[f.id]
  const dx=i*76+(i>0?6:0)+(f.id==='00'?6:f.id==='P−1'?-10:0)
  const dy=j*spreadY+(f.id==='M−1'?3:f.id==='00'?-1:f.id==='P−1'?-4.5:0)
  const y=j*15
  const depth=(y*Math.cos(tilt)-dy)/Math.sin(tilt)
  f.group.position.set(dx*Math.cos(base)+Math.sin(base)*depth,y,-dx*Math.sin(base)+Math.cos(base)*depth)
 }
 human.align(floors[focus])
 if(mode==='chase'&&chase.detail)floors[focus].group.visible=false
 structure(stack,gap,'',(mode==='single'||mode==='story')&&!demo?focus:'',mode==='atlas');scene.updateMatrixWorld(true)
}
function fit(){
 const f=floors[focus],a=demos[demo]
 const pad=isSmall()?16:44
 let iw,ih
 target.set(0,0,0)
 if(mallOpen()&&shop.detail){
   const [,center,u,v]=shop.detail
   target.set(...center);iw=u;ih=v
 }else if(mallOpen()&&shop.route){
   // Keep the surrounding rooms visible while making short detours legible.
   const xs=shop.route.map(p=>p[0]),zs=shop.route.map(p=>p[1])
   const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs)
   target.set((x0+x1)/2,1.2,(z0+z1)/2)
   iw=x1-x0+14;ih=z1-z0+12
 }else if(anomaly()&&!wide){
   if(focus==='L0'){target.set(13,1.2,-1.65);iw=24;ih=17}
   else{target.set(-2,1,1.2);iw=36;ih=26}
 }else if(mode==='chase'&&chase.detail){
    target.set(0,1,0);iw=6.75;ih=top?5.3:4.6
 }else if(mode==='junction'){
   const rx=new V(Math.cos(yaw),0,-Math.sin(yaw)),ry=new V(-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch))
   const pts=sectionView.sectionPoints()
   const span=v=>{const a=pts.map(p=>p.dot(v));return [Math.min(...a),Math.max(...a)]}
   const [l,r]=span(rx),[t,b]=span(ry)
   target.copy(pts.reduce((s,p)=>s.add(p),new V()).multiplyScalar(1/pts.length))
   target.addScaledVector(rx,(l+r)/2-target.dot(rx)).addScaledVector(ry,(t+b)/2+.26-target.dot(ry))
   iw=(r-l+2.1)*(isSmall()?1.17:1.1);ih=(b-t+2.5)*1.11
 }else if(mode==='court'){
   if(near&&anchor==='bridge'){
    iw=33;ih=21;target.set(foam.x+.2,3.4,foam.z)
   }else if(near){
    iw=11.1;ih=7.45;target.copy(human.node.position);target.y+=1.03
   }else{
    iw=top?41:46.8;ih=top?35:36;target.set(foam.x,2.2,foam.z)
   }
 }else if(a){
  iw=a.view[2];ih=a.view[3];target.copy(f.group.localToWorld(new V(...a.target)))
  if(top&&demo==='drain')ih=23
 }else{
  const min=new V(1e4,1e4),max=new V(-1e4,-1e4)
  let rx=new V(Math.cos(yaw),0,-Math.sin(yaw)),ry=new V(-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch))
  if(mode==='stack'||mode==='single'){
   structure.parts&&Object.values(structure.parts).forEach(part=>{
    for(const group of [part.full,...part.ends.map(x=>x.stub)]){
     if(!group.visible)continue
     const box=new T.Box3().setFromObject(group)
     if(box.isEmpty())continue
     for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
      const v=new V(x,y,z),p=new V(rx.dot(v),ry.dot(v),0);min.min(p);max.max(p)
     }
    }
   })
  }
  for(let g of all)if(g.group.visible){
   for(const r of g.list)for(let x of [r.l,r.right])for(let z of [r.t,r.id==='front'?r.b+4.5:r.b])for(let y of [r.id==='abyss'?-24.5:r.id==='well'||r.id==='lane'?-2.6:-.9,r.id==='foam'?9.6:r.h]){
    const v=g.group.localToWorld(new V(x,y,z)),p=new V(rx.dot(v),ry.dot(v),0)
    min.min(p);max.max(p)
   }
  }
  const center=min.clone().add(max).multiplyScalar(.5)
  target.copy(rx).multiplyScalar(center.x).addScaledVector(ry,center.y)
  iw=(max.x-min.x)*(f?1.09:1.02);ih=(max.y-min.y)*(f?1.12:1.05)
 }
 if(mode==='stack'){iw*=isSmall()?1.38:1.32;ih*=1.12}
 scale=Math.min((w-pad)/iw,(h-(isSmall()?95:132))/ih)
 cy=isSmall()?3:4;cx=0;zoom=1
 if(demo||mode==='court')cy+=9
}
function shadows(){
 const nearHide=mode==='chase'&&chase.detail
 const junction=mode==='junction'
 const size=nearHide?4.5:junction?Math.max(12,...sectionView.sectionPoints().map(p=>p.distanceTo(target)+3)):focus?Math.max(23,floors[focus].w*.77):154
 const c=key.shadow.camera
 key.target.position.set(0,0,0)
 if(junction)key.target.position.copy(target)
 key.position.set(-.52,1,.47).multiplyScalar(310).add(key.target.position)
 Object.assign(c,{left:-size,right:size,bottom:-size,top:size,near:1,far:720})
 c.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true
}
function home(above=false){
 const f=floors[focus],a=demos[demo]
 top=above
 yaw=a?a.view[0]:f?.48:base;pitch=a?a.view[1]:f?.88:tilt
 if(a&&(f.id==='H+2'||f.id==='P−1'))yaw=-yaw
 if(mallOpen()){
    yaw=shop.detail?.[4]??-.28;pitch=shop.detail?.[5]??1.055
    if(shop.moving){yaw=.035;pitch=1.31}
 }
 if(mode==='story'){yaw=anomaly()&&!wide?-.36:.24;pitch=anomaly()&&!wide?.91:1.03}
 if(mode==='mission'){yaw=.1;pitch=1.18}
 if(mode==='chase'){yaw=chase.detail?.58:focus==='L0'?.22:-.19;pitch=chase.detail?.4:1.058}
 if(mode==='junction'){
   yaw=({CD:.64,A:.62,B:-.5,C:.44,D:.94,E:-.28,F:.64,H:.68,J:.32,K:-.44,L:-.88,M:.58,N:1.06})[sectionView.id]
   pitch=({CD:.32,C:.34,D:.32,H:.21,K:.85,N:sectionView.roomsOn?.78:.39})[sectionView.id]||.56
 }
 if(mode==='stack'){yaw=wing==='mall'?-.47:-.34;pitch=section?.19:wing?.55:.405}
 if(mode==='court'){yaw=near?(anchor==='stairs'?1.16:-.59):-.31;pitch=near?(anchor==='entry'?.56:anchor==='stairs'?.67:.77):.91}
 if(mode==='court'&&near&&anchor==='bridge'){yaw=.06;pitch=.94}
 if(above){pitch=Math.PI/2-.0001;yaw=focus||mode==='junction'?0:base}
 position();fit()
 $('top').textContent=above?'斜视':'俯视'
 shadows();redraw()
}
function draw(){
 const p=scale*zoom
 camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(450).add(target)
 camera.lookAt(target)
 camera.left=(-w/2-cx)/p;camera.right=(w/2-cx)/p;camera.top=(h/2+cy)/p;camera.bottom=(-h/2+cy)/p
 camera.near=near&&anchor==='custom'?444:.1;camera.updateProjectionMatrix()
 light(focus,mode==='mission'?mission.state:mode==='story'?story.lights:mode==='chase'?{}:current,mode,view,mode==='stack')
 if(demo==='phase'||demo==='weight'){
   const step=current.walk||0
   if(demo==='phase'){
     const start=states.phase===3?5.1:8.1
     human.node.position.x=start+(14-start)*clamp(step/.35,0,1)-3.1*clamp((step-.8)/.2,0,1)
     human.node.position.z=1.15-8*clamp((step-.35)/.45,0,1)
     human.figure.rotation.y=step<.35?1.57:step<.8?3.14:-1.57
   }else human.node.position.x=11-9*step
 }
 if(mode==='chase'){chase.frame(person);if(chase.detail)renderer.shadowMap.needsUpdate=true}
 human.node.visible=!!focus&&person&&mode!=='chase'&&mode!=='mission'
 if(human.node.visible)human.node.children[1].visible=showTags;human.node.children[1].position.y=focus==='L0'&&current.phase>.3?.093:.01
 renderer.render(scene,camera)
 overlay();document.body.dataset.ready='true'
}
let scheduled=0
function redraw(){if(!scheduled)scheduled=requestAnimationFrame(tick)}
function tick(time){
 scheduled=0
 if(screening()){film.frame(time,w,h);document.body.dataset.ready='true';return}
 if(mallOpen())shop.advance(time)
 if(mode==='mission')mission.tick(time)
 if(mode==='junction'){
   if(sectionView.preview(time))redraw()
   if(sectionView.id==='H')renderer.shadowMap.needsUpdate=true
 }
 if(mode==='chase')chase.tick(time)
 if(mode==='story'&&story.tick(time)){renderer.shadowMap.needsUpdate=true;redraw()}
 for(const k in moves){
  let m=moves[k],t=clamp((time-m.time)/m.ms,0,1)
  let v=m.start+(m.end-m.start)*t*t*(3-2*t)
  current[k]=v;motion(k,v)
  if(k==='room')$('veil').style.opacity=demo===k?.77*Math.sin(t*Math.PI)**3:0
  if(t===1){delete moves[k];renderer.shadowMap.needsUpdate=true}else redraw()
 }
 draw()
}
function move(k,value,delay=0){
 if((current[k]||0)===value){delete moves[k];return}
 moves[k]={start:current[k]||0,end:value,time:performance.now()+(reduce?0:delay),ms:reduce?1:k==='walk'?1280:k==='phase'?1100:k==='weight'?1350:k==='drain'?920:590}
 redraw()
}
function finishMoves(){
 for(const k in moves){current[k]=moves[k].end;motion(k,current[k]);delete moves[k]}
 $('veil').style.opacity=0
}
function toScreen(v){
 const p=(mode==='single'||mode==='story'?floors[focus].group.localToWorld(v.clone()):v.clone()).project(camera)
 return [(.5+p.x*.5)*w,(.5-p.y*.5)*h]
}
const xyz=(x,y,z)=>toScreen(new V(x,y,z))
function portal(d){
   const r=routes[d.tag]
   if((d.tag==='K'||d.tag==='N')&&r.a===d){
     const p=r.path[0],base=datum[d.f]
     return new V(p[0]-base[0],.11,p[2]-base[2])
   }
   return new V(d.x,.16+(d.up||0),d.z)
 }
const gatePoint=d=>toScreen(mode==='single'?portal(d):floors[d.f].group.localToWorld(portal(d)))
const linePath=(points,color,weight=2.2,dash='',end=false)=>{
 const pts=points.map(p=>p.map(n=>n.toFixed(1)).join(',')).join(' ')
 return `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline points="${pts}" stroke="#fff" stroke-opacity=".85" stroke-width="${weight+2}"/><polyline points="${pts}" stroke="${color}" stroke-width="${weight}" stroke-dasharray="${dash}" ${end?'marker-end="url(#tip)"':''}/></g>`
}
const green='#176956',ember='#c95721',red='#b13927'
const dot=([x,y],color=green,r=4)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="white" stroke-width="1.5"/>`
let markCount=0,buffer=''
function marker(x,y,text,cls='',f=''){
 let node=marks.children[markCount++]
 if(!node){node=document.createElement('button');marks.appendChild(node)}
 if(node.innerHTML!==text)node.innerHTML=text
 node.className='tag '+cls;node.dataset.level=f;delete node.dataset.jump;delete node.dataset.pair;delete node.dataset.take;delete node.dataset.move;delete node.dataset.shot;node.tabIndex=f?0:-1
 node.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-50%)`
 node.hidden=false
}
function pin(v,text,dx,dy,warm=false){
 if(!showTags)return
 const p=toScreen(v),c=warm?ember:green
 if(floors[focus]?.group.scale.x<0)dx=-dx
 const edge=12+text.length*(isSmall()?5:6.8)
 const x=clamp(p[0]+dx*(isSmall()?.64:1),edge,w-edge),y=clamp(p[1]+dy*(isSmall()?.67:1),56,h-51)
 if(p[0]<-12||p[0]>w+12||p[1]<-12||p[1]>h+12)return
 buffer+=linePath([p,[x,y]],c,1.2)+dot(p,c)
 marker(x,y,text,'pin'+(warm?' warm':''))
}
function route(list,y=.25,color=ember,arr=true){
 const pp=list.map(([x,z,h])=>xyz(x,h??y,z))
 buffer+=linePath(pp,color,isSmall()?2.5:3.5,'',arr)+dot(pp[0],color)
}
function mechanism(){
 const state=states[demo],k=features
 if(!showTags)return
 if(demo==='phase'){
  const active=state===1,escaped=state===2
  if(active){
   if(diagram)route([[8.7,1.2],[14,1.2],[14,-5.78]])
   if(diagram)buffer+=linePath([xyz(14.8,.08,1.2),xyz(18,.08,1.2)],red,2,'5 4')
   pin(new V(17.8,2.5,1.2),'瘦影',73,-66,true)
  }
  if(diagram&&escaped)route([[14,-5.8],[10,-6.88],[3.66,-6.88]])
  if(diagram&&state===3)route([[12,1.2],[5.2,1.2]])
  pin(new V(14,active?.14:2.53,-3.6),active?'临时入口':escaped?'入口消失':'完整墙面',110,-52,active)
  pin(new V(5.7,1.53,-6.9),escaped?'推门回布草间':'单向出口',-43,-47)
  if(!escaped&&!active)pin(new V(8.7,.11,1.2),state===3?'退回第三盏灯':'东侧长廊',-30,67,true)
 }else if(demo==='weight'){
  const x=rooms.foam.x,z=rooms.foam.z,active=state===1
  const s=current.weight||0
  const v=new V(x+11.3,3.61,z-6.7+s*8.95)
  pin(v,'滚轮巨人',-131,-81,true)
  pin(new V(x+17.4,active?.43:2.1,z),active?'货门开启':'百货货门',101,6,active)
  if(active){if(diagram)route([[11,z],[2,z]])}
  else if(state===2){if(diagram)route([[2,z],[x+7,z+1.4],[x+4,z+5.7]])}
  else if(diagram)buffer+=linePath([xyz(x+11.3,.075,z-6.7),xyz(x+11.3,.075,z+2.25)],ember,2.6,'6 5',true)
  pin(new V(x+11.3,.11,z+2.25),active?'车轮压下铜板':'下陷的铜板',-63,68)
 }else if(demo==='room'){
  let x=rooms.copy.l,z=rooms.copy.z
  if(state)route([[x+1.35,z+3.26],[x+1.35,z],[x-2.5,z]])
  pin(new V(x+1.2+3.57*state,2.25,z),state?'昨天的柜位':'档案柜',77,-70,true)
  pin(new V(x-3.1,.15,z+.5),'浸水档案室',-72,47)
 }else if(demo==='drain'){
  pin(k.drain,state?'露出低拱':'低拱淹没',-89,-62,true)
  pin(k.valve,'04 排水手轮',48,-57)
  if(state)route([[k.drain.x+6,k.drain.z],[k.drain.x-4.1,k.drain.z]],-1.90)
 }else if(demo==='shutter'){
  let a=k.switch,b=k.shutter
  buffer+=linePath([toScreen(a),xyz(a.x,2.9,b.z),toScreen(b)],green,2,'6 6')
  pin(a,'配电箱',-42,-51);pin(b,state?'卸货道开放':'卷帘关闭',68,-70,true)
  if(state)route([[b.x-4,b.z],[b.x+4,b.z]])
 }else if(demo==='trace'){
  const {x,z}=k.trace
  if(state)route([[x-5,z],[x-1.14,z],[x-1.14,z+4.06],[x+1.2,z+4.06],[x+1.2,z],[x+5,z]].reverse())
  pin(k.trace,'标识墙',-64,-61);pin(new V(x+3.1,.16,z),'02 管道间',-1,-65,true)
 }else if(demo==='rear'){
  const {x,z}=k.rear
  pin(k.rear,state?'通往月池':'镜墙',-63,-60,true)
  pin(new V(x+1.6,1.1,z-.75),'背侧开门键',-82,29)
  if(state)route([[x,z-3.1],[x,z+1.24]])
 }
}
const shortName=id=>({'M−1':'地下商街',M2:'商场二层',M1:'商场首层','H+2':'旅馆','N+1':'北楼','L0':'办公室','B−2':'车库','P−1':'池核','00':'月池'}[id])
function overlay(){
 markCount=0;buffer=`<defs><marker id="tip" markerWidth="5.1" markerHeight="5.1" refX="4.3" refY="2.5" orient="auto"><path d="M0 0L5 2.5 0 5 .8 2.5z" fill="${ember}"/></marker></defs>`
 if(mode==='junction')buffer+=sectionView.marks(xyz,isSmall(),showTags,linePath,dot,(x,y,t,c)=>marker(clamp(x,60,w-60),clamp(y,55,h-53),t,c))
 else if(mode==='story')buffer+=story.overlay(xyz,w,h,showTags,storyLines,linePath,dot,(x,y,t,c,k)=>{
   marker(x,y,t,c)
   if(k){const n=marks.children[markCount-1];n.dataset.take=k;n.tabIndex=0}
 })
 else if(mode==='mission')buffer+=mission.overlay(xyz,w,h,showTags,missionLines,linePath,dot,(x,y,t,c,k)=>{
   marker(x,y,t,c)
   if(k){const n=marks.children[markCount-1];n.dataset.move=k;n.tabIndex=0}
 })
 else if(mode==='chase')buffer+=chase.overlay(xyz,w,h,showTags,person)
 else if(mallOpen())buffer+=shop.overlay({xyz,w,h,paired,gatePoint,labels:showTags,links:showLinks,line:linePath,dot,mark:(x,y,text,cls,k)=>{
   marker(x,y,text,cls)
   if(k){const n=marks.children[markCount-1];n.dataset.pair=k;n.dataset.level=rooms[floors[focus].doors.find(d=>d.tag===k).o].f;n.tabIndex=0}
 }})
 else if(mode==='court')dimensions()
 else if(demo)mechanism()
 else if(!focus){
  if(rift)drawRift()
  if(!rift&&showLinks)for(const e of links){
   if(!floors[e.a.f].group.visible||!floors[e.b.f].group.visible)continue
   const a=gatePoint(e.a),b=gatePoint(e.b)
   const len=Math.hypot(b[0]-a[0],b[1]-a[1])
   const ratio=({E:.38,F:.32,B:.63})[e.tag]||.5,mid=[a[0]*(1-ratio)+b[0]*ratio,a[1]*(1-ratio)+b[1]*ratio]
   const tint=e.tag==='J'||['M','K','N','L'].includes(e.tag)?'#a4532d':'#20645a'
   const joined=mode==='stack'&&!gap
   const route=joined?routes[e.tag].path.map(([x,y,z])=>xyz(x,y+.13,z)):[a,b]
   if(joined&&route.length>2)mid.splice(0,2,...route[Math.floor(route.length/2)])
   buffer+=linePath(route,tint,1.5,'5 4')+dot(a,tint,3)+dot(b,tint,3)
   if(len>66&&showTags&&!isSmall())buffer+=`<g transform="translate(${mid[0]} ${mid[1]})"><circle r="9" fill="${tint}" stroke="white"/><text font-size="11px" font-family="monospace" text-anchor="middle" fill="#fff" y="4">${e.tag}</text></g>`
  }
  if(mode==='stack'&&showTags&&!rift)buildingTags()
  if(mode!=='stack'&&stage===1&&showTags)for(const r of floors.L0.list.filter(r=>['desk','west','copy','hall'].includes(r.id))){
    const p=xyz(r.x,1,r.z);marker(...p,r.title,'tag','L0')
  }
  if(mode!=='stack'&&showTags&&!rift)for(const f of all)if(f.group.visible){
    const [x,y]=toScreen(f.group.localToWorld(new V(f.cx,0,f.cz)))
    const dy=Math.min(120,(f.d*.5*Math.abs(Math.cos(yaw))+f.w*.23*Math.abs(Math.sin(yaw)))*Math.sin(pitch)*scale*zoom)
    if(stage===1)continue
    const label=(w<900?shortName(f.id):f.name)
    marker(x,y+Math.abs(dy)+(isSmall()?8:15),`<i>${f.id}</i>${label}`,f.id==='L0'?'hub':'',f.id)
  }
 }else{
  const f=floors[focus]
  if(showTags)for(const r of f.list){
    let text=r.title
    if(w<530&&r.w*scale*zoom<73)text=({desk:'登记处',wet:'档案室',ghost:'分拣室',cloth:'布草间',gate:'检修梯',hall:'东廊',meet:'会议室',camera:'04 机',clock:'停钟',phone:'西门',sun:'日光厅',lane:'训练池',north:'培训室'})[r.id]||text
    const [x,y]=xyz(r.x,.95,r.z)
    const k=({ghost:'phase',hall:'phase',copy:'room',well:'drain',lock:'drain',switch:'shutter',ramp:'shutter',pipe:'trace',front:'rear',foam:'weight'})[r.id]
    marker(x,y,k&&!isSmall()?'<i>0'+(numbers.indexOf(k)+1)+'</i>'+text:text,'room'+(k?' anomaly':''))
    if(k){const node=marks.children[markCount-1];node.dataset.jump=k;node.tabIndex=0}
    if(r.id==='abyss'){const n=marks.children[markCount-1];n.dataset.shot='depth';n.tabIndex=0}
  }
  if(showLinks)for(const d of f.doors)if(d.tag){
    const o=rooms[d.o], [x,y]=gatePoint(d)
    const p=portal(d)
    const [tx,ty]=xyz(p.x+(d.s==='W'?-3:d.s==='E'?3:0),p.y+3,p.z+(d.s==='N'?-3:d.s==='S'?3:0))
    const ix=clamp(tx,32,w-32),iy=clamp(ty,52,h-52)
    const active=d.tag===paired
    buffer+=linePath([[x,y],[ix,iy]],active?ember:green,active?2.6:1.35)+dot([x,y],active?ember:green,active?6:4)
    marker(ix,iy,`<i>${d.tag}</i>${o.f}`,'cross'+(active?' selected':' '),o.f)
    marks.children[markCount-1].dataset.pair=d.tag
  }
 }
 for(let i=markCount;i<marks.children.length;i++)marks.children[i].hidden=true
 paths.innerHTML=buffer
}
function buildingTags(){
 const items=[[],[]]
 for(const f of all)if(f.group.visible){
  const mall=f.id.startsWith('M')
  const edgePoint=f.group.localToWorld(new V((mall?1:-1)*f.group.scale.x*(f.w*.5-.3),.65,section?0:Math.min(5.4,f.d*.31)))
  if(f.id==='00')edgePoint.z=section?7:22.46
  if(section&&clipPlane.constant<f.group.position.z-f.d*.5)continue
  if(section)edgePoint.z=Math.min(clipPlane.constant,edgePoint.z)
  const pos=toScreen(edgePoint)
  items[Number(mall)].push({f,pos})
 }
 for(let side=0;side<2;side++){
   const a=items[side].sort((a,b)=>a.pos[1]-b.pos[1])
   const compact=w<810,small=isSmall()
   const pitch=Math.min(small?25:38,(h-115)/Math.max(1,a.length-1))
   let last=small?39:48
   for(const [i,{f,pos}] of a.entries()){
     const x=side?w-(small?25:compact?48:84):small?25:compact?48:84
     const y=clamp(pos[1],last+pitch,h-56-(a.length-i-1)*pitch)
     last=y
     const color=side?'#a36339':f.id==='L0'?'#b17a15':'#467569'
     buffer+=linePath([pos,[x+(side?-1:1)*(small?17:65),y],[x,y]],color,1.25)+dot(pos,color,3)
     const label=small?'':compact?shortName(f.id):f.name
     marker(x,y,`<i>${f.id}</i>${label}`,'building'+(f.id==='L0'?' hub':''),f.id)
   }
 }
}
function measure(v,u,text,old=false){
 const a=toScreen(v),b=toScreen(u)
 const d=Math.max(1,Math.hypot(b[0]-a[0],b[1]-a[1]))
 const dx=6*(b[1]-a[1])/d,dy=6*(a[0]-b[0])/d,color=old?'#b46227':green
 buffer+=linePath([a,b],color,1.25)
 for(const [x,y] of [a,b])buffer+=linePath([[x-dx,y-dy],[x+dx,y+dy]],color,1.5)
 marker((a[0]+b[0])/2,(a[1]+b[1])/2,text,old?'measure legacy':'measure')
}
function dimensions(){
 if(!showTags)return
 let {x,z}=foam
 if(anchor==='bridge'){
  const eye=new V(x-9.37,7.4,z-2.65),plate=new V(x+10.4,.061,z+2.25)
  buffer+=linePath([toScreen(eye),toScreen(plate)],ember,2,'6 4')
  pin(eye,'回桥视线',-37,-48,true);pin(plate,'铜板',24,52)
  if(near)return
 }
 if(!near){
  const local=(a,b)=>new V(x+a,.18,z+b)
  measure(local(-17.5,14.65),local(17.5,14.65),'35 m')
  measure(local(-18.16,-14),local(-18.16,14),'28 m')
  if(oldSize){
    const corners=[[-9.8,-8.75],[9.8,-8.75],[9.8,8.75],[-9.8,8.75],[-9.8,-8.75]].map(([a,b])=>toScreen(local(a,b)))
    buffer+=linePath(corners,'#bc5d24',2,'6 5')
    let [a,b]=toScreen(local(-2.3,-8.75))
    marker(a,b,isSmall()?'旧边界':'旧 19.6 × 17.5 m','measure legacy')
  }
  if(person){
    const v=human.node.position.clone();v.y+=1.75
    pin(v,'1.75 m',isSmall()?18:32,61,true)
  }
 }else if(person){
  const v=human.node.position.clone().add(new V(-.78*Math.cos(yaw),0,.78*Math.sin(yaw)))
  measure(v,v.clone().add(new V(0,1.75,0)),'1.75 m')
 }
}
function stackPanel(v,count,desc,title){
 const active=all.filter(f=>f.group.visible)
 v=active;count=active.reduce((n,f)=>n+f.list.length,0)
 if(wing==='mall')title='潮汐广场 · 三层'
 if(wing==='west')title='主楼 · 六层'
 return `<div class="mono">${v?.length||9} 层　/　${count} 个空间</div><h2>${stage||wing?title:'从办公室到潮汐广场'}</h2><p>${wing?wing==='mall'?'扶梯上方的公共廊连着独立影厅和东梯。首层内街与北街隔店相通，地下卷帘后留有两条退路。':'办公室向上通往北楼和旅馆，向下连着池核与车库。检修梯上下两段共用办公平台，北楼后梯接通后可抄近路。':stage?desc:'左侧以办公室为中心，向下经车库接入右侧商场。总台后方的专梯直达最下层月池。'}</p>
 <div class="controls"><button data-wing="" class="${!wing?'on':''}">全馆</button><button data-wing="west" class="${wing==='west'?'on':''}">主楼</button><button data-wing="mall" class="${wing==='mall'?'on':''}">商场</button></div>
 <div class="controls"><button data-space="0" class="${!gap?'on':''}">合楼</button><button data-space="15" class="${gap===15?'on':''}">拉开</button><button id="cut" class="${section?'on':''}">${section?'还原剖面':'纵剖面'}</button></div>
 <label class="slider">拉开距离<input id="spacing" type="range" min="0" max="20" value="${gap}" step=".5"/><output id="gap">${gap} m</output></label>
 ${section?`<label class="slider">切面位置<input id="clip" type="range" min="-10" max="28" value="${clipPlane.constant}" step=".25"><output id="cutDepth">${clipPlane.constant} m</output></label>`:''}
 <div class="small" style="margin:15px 0 7px">按调查顺序看地图</div><div id="strip" class="story">${chapters.map(([name],i)=>`<button class="${stage===i?'on':''}" data-section="${i}">${name}</button>`).join('')}</div>`
}
function courtPanel(){
 const ruined=states.weight===1
 return `<span class="badge">M1 · 共享中庭</span><h2>35 × 28 米</h2>
 <p>面积从 343 增至 <b>980 ㎡</b>，喷泉外径保持 7.52 米。二层回廊高 5.8 米，扶梯下方留出连续视线。</p>
 <div class="controls"><button class="${oldSize&&!near?'on':''}" id="baseline">${oldSize&&!near?'隐藏旧边界':'对照旧边界'}</button><button id="closeup">${near?'看整个广场':'走近调查员'}</button></div>
 <p class="secondary">橙衣调查员身高 1.75 米。点地面移动，或切换参照位置。</p>
 <div class="controls">${[['fountain','喷泉边'],['stairs','扶梯口'],['entry','百货门前'],['bridge','上回桥']].map(([k,t])=>`<button data-pos="${k}" class="${anchor===k?'on':''}">${t}</button>`).join('')}</div>
 <button id="action" data-atmos="yes">${ruined?'回到营业日':'切换到闭店多年后'} ${arrow}</button>
 <p class="observation">${ruined?'积灰、空柜和锈蚀的卷帘都回来了。只有压板前的两道轮迹崭新。':'观察巨人经过时，喷泉、店面和地砖上出现的变化。'}</p>`
}
function showCourt(){selectFloor('M1','',0,'court');person=true;showTags=true;panelContent();redraw()}
function handleControls(btn){
 const {view:layout,space,pos,atmos}=btn.dataset
 if(layout==='court')showCourt()
 if(layout==='bridge'){showCourt();handleControls({dataset:{pos:'bridge'}})}
 if(btn.dataset.wing!=null){wing=btn.dataset.wing;selectFloor('','',0,'stack')}
 if(btn.id==='cut'||space!=null){
   if(space!=null)gap=+space
   else {section=!section;rift=''}
   if(btn.id==='cut')home();else {position();fit();shadows();redraw()}
   panelContent()
 }
 if(btn.id==='unmarked'){showTags=!showTags;diagram=showTags;panelContent();redraw()}
 if(btn.id==='baseline'){
   oldSize=near||!showTags||!oldSize
   near=false;showTags=true;home();panelContent()
 }
 if(btn.id==='closeup'||pos){
   if(pos){if(pos==='bridge'||anchor==='bridge')near=pos==='bridge';anchor=pos;human.preset('M1','',pos)}
   else near=!near
   person=showTags=true;home();panelContent()
 }
 if(atmos)goState('weight',states.weight===1?0:1)
}
document.addEventListener('input',e=>{
 const input=e.target
 if(input.id==='spacing'){
   gap=+input.value;$('gap').value=gap+' m'
   document.querySelectorAll('[data-space]').forEach(b=>b.classList.toggle('on',+b.dataset.space===gap))
   $('title').textContent=section?'全馆纵剖面':gap?'组合轴测 · 拉开楼层':'组合轴测 · 设计层距'
   position();fit();shadows();redraw()
 }
 if(input.id==='clip'){
   clipPlane.constant=+input.value;$('cutDepth').value=input.value+' m';shadows();redraw()
 }
})


let timer=0,expires=0
function stopClock(){
 clearInterval(timer);timer=0;expires=0;$('info').hidden=true
}
function tryClock(){
 stopClock()
 motion('departure',0);current.phase=0;motion('phase',0)
 expires=performance.now()+(reduce?0:1100)+8000
 timer=setInterval(()=>{
  const seconds=clamp((expires-performance.now())/1000,0,8)
  if(seconds<=0){goState('phase',3);return}
  $('info').hidden=false
  $('info').textContent=seconds===8?'脚步接近…':'入口剩余　'+seconds.toFixed(1)+' s'
  const text=$('action')
  if(text&&demo==='phase'){text.disabled=seconds===8}
 },50)
 goState('phase',1,true);$('action').disabled=!reduce
}
function selectFloor(id='',problem='',index=0,variant='',linkID=''){
 rift=''
 shop.clear()
 if(screening())film.leave()
 if(mode==='story'&&variant!=='story'){fx.stop();story.leave(current)}
 const fromSection=mode==='junction'&&id&&!problem&&!variant&&[sectionView.spec.a.f,sectionView.spec.b.f].includes(id)
 paired=mode==='junction'&&sectionView.id==='CD'&&id&&!problem&&!variant&&['B−2','L0','N+1'].includes(id)?id==='B−2'?'C':'D':fromSection?sectionView.id:id&&!variant&&!problem?linkID:''
 if(paired){showLinks=true;lastSection=paired}
 if(mode==='junction'){const restore=sectionView.id==='H';sectionView.leave();if(restore)motion('rear',current.rear||0)}
 if(variant==='junction')sectionView.enter(linkID||'N')
 if(mode==='chase'||mode==='mission'){
   if(mode==='mission')mission.leave();else chase.leave()
   // The study runs in the unpowered state. Restore all seven mechanisms
   // exactly as the visitor left them when they return to the floor viewer.
   for(const k of ['room','phase','departure','escape','residue','weight'])motion(k,current[k]||0)
 }
 if(!focus&&id&&mode!=='junction')parentMode=mode
 mode=variant||(id?'single':parentMode)
 near=false;anchor='fountain';human.preset(id,problem,anchor)
 if(problem)diagram=showTags
 stopClock()
 finishMoves();current.walk=states[problem]===2?1:0;stage=index;focus=id;demo=problem
 if(window.innerWidth<=860)window.scrollTo(0,0)
 document.querySelector('aside').scrollTop=0
 if(mode==='chase'||mode==='mission')for(const k of ['room','phase','departure','escape','residue','weight'])motion(k,0)
 if(mallOpen())shop.set(id)
 if(mode==='chase'){position();chase.enter(id)}
 if(mode==='story')story.enter(reduce)
 updateWindow()
 if(mode==='mission'){position();mission.enter(id,linkID,story.state)}
 if(screening()){position();film.enter(mode,linkID)}
 home()
 panelContent()
}
function goState(k,s,timed=false){
 if(!timed)stopClock()
 const pass=s===2&&states[k]===1&&demo===k
 if(k==='phase'||k==='weight'){
   if(pass)move('walk',1)
   else {delete moves.walk;current.walk=s===2?1:0}
 }
 states[k]=s
 if(k==='phase'){
  move('residue',s===2?1:0,pass?1475:0)
  motion('departure',s===1?0:1);move('phase',s===1?1:0,pass?825:0);move('escape',s===2?1:0,pass?860:0)
 }else if(k==='weight')move(k,s===1?1:0,pass?875:0)
 else if(k!=='trace')move(k,s)
 panelContent();redraw()
}
function panelContent(){
 for(const [k,b] of [['mall',mallOpen()||mode==='stack'&&wing==='mall'],['case',mode==='story'],['junction',mode==='junction'],['chase',mode==='chase'||mode==='mission'],['hall',mode==='hall'],['depth',mode==='depth'],['doors',mode==='night'||mode==='tide'],['overview',mode==='atlas'],['stack',mode==='stack'],['court',mode==='court'],['human',person]]){
  $(k).classList.toggle('sel',b);$(k).setAttribute('aria-pressed',b)
 }
 const study=mode==='chase',reading=mode==='story'
 const live=mode==='mission',movie=screening()
 document.querySelector('.switches').hidden=reading||live||movie||mallOpen()
 view.classList.toggle('film',movie)
 view.classList.toggle('live',live)
 $('tags').disabled=movie
 view.classList.toggle('reading',reading)
 $('human').hidden=$('split').hidden=live||movie||!focus||study&&chase.tab==='loops'
 view.classList.toggle('chasing',study)
 view.classList.toggle('editing',study&&chase.tab==='edit')
 $('help').textContent=live?'点击改道　拖动旋转　滚轮缩放':study?chase.help():'拖动旋转　滚轮缩放　右键平移'
 $('lines').title=study||reading||live?'显示或隐藏路线':'层间连接'
 $('lines').querySelector('.name').textContent=study||reading||live?'路线':'层间连接'
 for(const [id,checked] of [['lines',rift?false:live?missionLines:study?chase.showPaths:reading?storyLines:showLinks],['tags',showTags]]){
  $(id).classList.toggle('sel',checked);$(id).setAttribute('aria-pressed',checked)
 }
 view.classList.toggle('detail',!!demo||mode==='court')
 $('levels').value=focus
 $('back').hidden=reading&&!anomaly()||!focus&&mode!=='junction'
 $('back').textContent=mallOpen()&&(shop.detail||shop.moving)?'← 返回本层':live||movie?'← 返回主线':reading?(wide?'看异常现场':'看整个楼层'):study&&chase.detail?'← 返回藏点':study||demo||mode==='court'?'← 返回本层':'← 返回全馆'
 $('lines').disabled=movie||!!demo||mode==='court'||mode==='junction'||study&&['hide','loops'].includes(chase.tab)
 let html=''
 const f=floors[focus],a=demos[demo],setLabel=(sub,title)=>{$('super').textContent=sub;$('title').textContent=title}
 if(live){
   setLabel(f.id+'   /   LIVE',f.name+' · 任务追逐')
   html=mission.panel()
 }else if(movie){
   setLabel(f.id+'  /  PREVIEW',({night:'夜班背门',tide:'旧水位门',hall:'东廊',depth:'深潜大厅'})[mode])
   html=film.panel()
 }else if(reading){
   setLabel('POOL–03   /   CASE 041',f.id+'　'+f.name)
   html=story.panel(reduce)
 }else if(mode==='junction'){
  const q=sectionView.spec
  setLabel('SECTION  /  '+q.tag,q.tag==='CD'?'车库 ↔ 办公室 ↔ 北楼':rooms[q.a.id].title+' ↔ '+rooms[q.b.id].title)
  html=sectionView.panel()
 }else if(study){
  setLabel(...chase.caption())
  html=chase.panel()+'<div class="controls"><button data-live="'+focus+'">试玩任务追逐 →</button></div>'
 }else if(mode==='court'){
  setLabel('M1  /  1 UNIT = 1 m','潮汐广场 · 喷泉大厅')
  html=courtPanel()
 }else if(a){
  const st=states[demo],phase=demo==='phase',title=`${f.id}　${f.name}`
  setLabel(`DETAIL / 0${numbers.indexOf(demo)+1}`,title)
  html=`<span class="badge">${a.kind}</span><h2>${a.name}</h2>`
  if(a.tabs)html+=`<div id="strip">${(phase?[...a.tabs,'错过']:a.tabs).map((b,i)=>`<button class="${i===st?'on':''}" data-state="${i}">${b}</button>`).join('')}</div>`
  html+=`<p style="margin-top:10px">${phase&&timer?'跟在瘦影后面。等脚步离开第五格，在入口复原前进入分拣室。':a.details[st]}</p><button id="action" data-state="${a.tabs?(st===3?1:(st+1)%3):1-st}">${st===3?'退回第三盏灯，重新引出':a.buttons[st]} ${arrow}</button>${phase&&!timer?'<button id="trial">试一次 8 秒限时通过 ↗</button>':''}<p class="observation">${a.clues?.[st]||a.clue}</p>`
  if(phase&&st===2)html+='<div class="controls"><button data-shot="night">从背门进入商场地下 ↗</button></div>'
  if(['phase','weight'].includes(demo))html+=`<div class="controls"><button id="unmarked">${showTags?'隐藏解法看现场':'显示通行线索'}</button>${demo==='weight'?'<button data-view="court">看整座广场</button>':''}</div>`
  }else if(mallOpen()){
  setLabel('V7H  /  '+focus+'   ·   TIDELINE',shop.detail?.[0]||f.name)
  html=shop.panel(paired,showLinks)
 }else if(f){
  setLabel(`${f.id}  /  ${f.list.length} ROOMS`,f.name)
  html=`<div class="mono">${f.id}　/　楼层剖视</div><h2>${f.name}</h2><p>${plans[focus]}</p><div class="links">`
  if(paired)html+='<button class="back-section" data-core="'+paired+'">← 回到 '+paired+' 剖面</button>'
  for(const d of f.doors)if(d.tag)html+=`<button class="link ${paired===d.tag?'on':''}" data-pair="${d.tag}" data-link="${rooms[d.o].f}" title="${rooms[d.id].title} → ${rooms[d.o].title}"><b>${d.tag}</b>　${rooms[d.id].title} → ${rooms[d.o].f}</button>`
  html+='</div><div class="controls">'+f.doors.filter(d=>d.tag).map(d=>'<button data-core="'+d.tag+'">'+d.tag+' · 看通路</button>').join('')+'</div>'
  if(f.id==='P−1')html+='<button id="action" data-shot="depth">查看 08 深潜大厅 '+arrow+'</button>'
  if(f.id==='L0'||f.id==='M−1')html+='<button id="action" data-live="'+f.id+'">推演本层追逐 '+arrow+'</button>'
  html+=`<p class="secondary">点空地可移动调查员，右下角可切换人形显示。</p>${f.id==='M1'?'<div class="controls"><button data-view="court">对照广场尺寸</button></div>':''}`
 }else{
  const [_,title,desc,v]=chapters[stage]
  const count=all.filter(f=>!v||v.includes(f.id)).reduce((n,f)=>n+f.list.length,0)
  setLabel('POOL–03   /   AXONOMETRIC',stage?title+' · 可见区域':'全馆分层轴测')
  html=`<div class="mono">${v?.length||9} 层　/　${count} 个空间</div><h2>${stage?title:'以办公室为中心'}</h2><p>${desc}</p><div class="small" style="margin:15px 0 7px">按调查顺序看地图</div><div id="strip" class="story">${chapters.map(([name],i)=>`<button class="${stage===i?'on':''}" data-section="${i}">${name}</button>`).join('')}</div>`
  if(mode==='stack'){
   setLabel('POOL–03   /   SECTION',section?'全馆纵剖面':gap?'组合轴测 · 拉开楼层':'组合轴测 · 设计层距')
   html=stackPanel(v,count,desc,title)
  }
  if(!stage&&(mode==='atlas'||!section&&!wing))html+=riftPanel()
 }
 panel.innerHTML=html
 $('problems').innerHTML=numbers.map((k,i)=>{
  const a=demos[k]
  return `<button class="pair${k===demo?' active':''}" data-demo="${k}"><span>0${i+1}</span><div><b>${a.name}</b><small>${a.f} · ${a.kind}</small></div>${arrow}</button>`
 }).join('')
 $('status').textContent=reading?'点地图编号或行动选项推进。绿线表示过门顺序。切换视图后点「主线」继续，刷新会重置进度。':study?'L0 复印间保持原状，M−1 归还门常开。追逐无需触发异常。':mode==='junction'?'按字母切换通路。展示的是同一套楼梯和楼板，端部门框辅助辨认方向。':mode==='stack'?'合楼时采用设计标高。拉开后虚线表示楼层移开的距离，梯段保持原尺寸。':mode==='court'?'旧轮廓按喷泉中心重合。调查员、门与喷泉保持原尺寸。':demo?'橙线表示可走的方向。状态可随时切换。':focus?'层间连接以相同字母配对。点击字母可跳转。':'楼板为拆分展示，间距不代表层高。调查顺序仅示意线索揭露，不限制提前发现。'
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('button,[data-hide],[data-usehide]')
 if(!btn)return
 const {level,link,section:chapter,demo:k,state}=btn.dataset
 const d=btn.dataset
 if(d.mall){openMall(d.mall);return}
 if(d.detail!=null){openMall(focus,+d.detail);return}
 if(d.cinema){shop.show(d.cinema);panelContent();shadows();redraw();return}
 if(d.tour!=null){openMall(focus,-1,+d.tour);return}
 if(d.practice){showChase(focus);chase.handle({dataset:{study:d.practice}});return}
 if(d.assembly){wing='mall';section=false;gap=18;showTags=true;showLinks=false;selectFloor('','',0,'stack');return}
 if(btn.id==='tourPlay'){shop.play();return}
 if(btn.dataset.rift!=null){
    rift=btn.dataset.rift;panelContent();redraw();return
 }
 if(btn.dataset.map){
   const id=btn.dataset.map
   wing='';section=false;gap=15;selectFloor('','',0,'stack')
   rift=id;panelContent();redraw();return
 }
 if(btn.dataset.live){
    const live=btn.dataset.live
    showMission(live,mode==='mission'&&live===focus?mission.pending:'');return
 }
 if(btn.dataset.shot){
    const k=btn.dataset.shot
    showFilm(k,mode==='mission'&&k==='hall'?mission.pending:screening()&&mode===k?film.pending:'');return
 }
 const cmd=btn.dataset.move||btn.dataset.clip
 if(cmd==='sound'){
    silent=fx.enabled;fx.enable(!silent);panelContent();redraw();return
 }
 if(mode==='mission'&&btn.dataset.move){
    if(cmd==='continue'){
       if(mission.state.phase==='won'&&mission.pending){story.step(mission.pending);showStory()}
    }else mission.handle(cmd)
    return
 }
 if(screening()&&btn.dataset.clip){
    if(cmd==='enterTide'&&film.waterOpen)showFilm('tide','waterdoor')
    else if(cmd==='pursue')showMission('L0',film.pending==='garage'?'garage':'')
    else if(cmd==='return'){if(mode==='depth'&&!film.pending)selectFloor('P−1');else showStory()}
    else film.handle(cmd)
    return
 }
 if(btn.dataset.take&&mode==='story'){
    const k=btn.dataset.take
    if(k==='shadow'){crossing=null;enable();fx.play('switch')}
    if(k==='garage'&&!story.state.visited.includes('pipe')){showFilm('hall','garage');return}
    if(k==='repair'&&!story.state.flags.repair){showMission('M−1','repair');return}
    if(k==='dispatch'){showFilm('night',k);return}
    if(k==='waterdoor'){showFilm('depth','waterdoor');return}
    const cue=({film:'thirdBell',call:'pickup',listen:'testHeadset',roller:'gate'})[k]||
      (['downE','downK','through','bypass'].includes(k)&&story.state.flags.film&&!story.state.flags.call?'westPhone':'')
    if(cue){enable();fx.stop();fx.play(cue)}
    else if(['restart','undo','redial'].includes(k))fx.stop()
    story.step(k)
    if(k==='deep')showFilm('depth','deep');else showStory()
    return
 }
 if(btn.dataset.replay){const k=btn.dataset.replay;selectFloor(demos[k].f,k);goState(k,1);return}
 if(btn.dataset.core){stairView(btn.dataset.core);return}
 if(btn.id==='cross-chain'){stairView(sectionView.id==='CD'?'D':'CD');return}
 if(btn.id==='cross-play'){sectionView.toggle();redraw();return}
 if(btn.id==='cross-room'){sectionView.rooms();home();panelContent();return}
 if(btn.dataset.site||mode==='chase'&&(btn.dataset.hide!=null||btn.dataset.usehide!=null||btn.dataset.command||btn.dataset.study||btn.dataset.run!=null||btn.dataset.ring!=null||btn.dataset.pace)){
   chase.handle(btn);return
 }
 if(link||level)selectFloor(link||level,'',0,'',btn.dataset.pair||'')
 handleControls(btn)
 if(btn.dataset.jump)selectFloor(focus,btn.dataset.jump)
 if(btn.id==='trial')tryClock()
 if(k)selectFloor(demos[k].f,k)
 if(chapter!=null){wing='';selectFloor('','',Number(chapter),mode)}
 if(state!=null&&demo)goState(demo,Number(state))
})
$('mall').onclick=()=>openMall()
$('case').onclick=showStory
document.addEventListener('input',e=>{if(e.target.id==='tourProgress')shop.seek(+e.target.value)})
 for(const type of ['pointerover','focusin','pointerout','focusout'])panel.addEventListener(type,e=>{
    if(mode!=='story'||!e.target.closest('[data-take]'))return
    story.preview=type==='pointerover'||type==='focusin'?e.target.closest('[data-take]').dataset.take:''
    redraw()
 })
$('junction').onclick=()=>stairView(lastSection)
document.addEventListener('input',e=>{if(e.target.id==='cross-time'){sectionView.seek(+e.target.value/1000);redraw()}})
$('chase').onclick=()=>focus==='M1'||focus==='M2'?showChase(focus):showMission(focus==='M−1'?'M−1':'L0')
$('hall').onclick=()=>showFilm('hall')
$('depth').onclick=()=>showFilm('depth')
$('doors').onclick=()=>showFilm('night')
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
   if(mode==='mission')mission.pause()
   if(screening())film.pause()
 }
})
document.addEventListener('input',e=>{
 if(e.target.id==='filmTime'){film.seek(+e.target.value);$('panel').querySelector('[data-clip=run]').textContent='播放'}
})
document.addEventListener('change',e=>{if(e.target.id==='filmTime'&&screening()){panelContent();redraw()}})
document.addEventListener('input',e=>{if(e.target.id==='scrub')chase.seek(+e.target.value)})
$('levels').onchange=e=>selectFloor(e.target.value)
$('stack').onclick=()=>{wing='';selectFloor('','',0,'stack')}
$('overview').onclick=()=>selectFloor('','',0,'atlas')
$('court').onclick=showCourt
$('human').onclick=()=>{person=!person;panelContent();shadows();redraw()}
$('back').onclick=()=>mallOpen()&&(shop.detail||shop.moving)?openMall(focus):screening()||mode==='mission'?showStory():anomaly()?(wide=!wide,home(),panelContent()):mode==='story'?selectFloor('','',0,'stack'):mode==='chase'&&chase.detail?chase.handle({dataset:{study:'hide'}}):selectFloor(demo||mode==='court'||mode==='chase'?focus:'')
$('lines').onclick=()=>{if(rift){rift='';showLinks=true;panelContent();redraw();return}if(mode==='mission'){missionLines=!missionLines;panelContent();redraw();return}if(mode==='story'){storyLines=!storyLines;panelContent();redraw();return}if(mode==='chase'){chase.handle({dataset:{command:'routes'}});return}showLinks=!showLinks;panelContent();redraw()}
$('tags').onclick=()=>{if(rift){rift='';showTags=true}showTags=!showTags;diagram=showTags;panelContent();redraw()}
$('top').onclick=()=>home(!top)
$('reset').onclick=()=>home()
$('zero').onclick=()=>{
 stopClock();finishMoves();for(const k of [...numbers,'departure','escape','walk','residue']){motion(k,0);current[k]=0;if(k in states)states[k]=0}
 if(mode==='junction')sectionView.seek(0)
 shadows();panelContent();redraw()
}
function magnify(factor,x=w*.5,y=h*.5){
 const before=zoom;zoom=clamp(zoom*factor,.44,7)
 const k=zoom/before
 cx=(cx+w/2-x)*k+x-w/2;cy=(cy+h/2-y)*k+y-h/2
 redraw()
}
$('plus').onclick=()=>magnify(1.22);$('minus').onclick=()=>magnify(1/1.22)
function pick(x,y){
 if(focus||mode==='junction')return
 const rc=new T.Raycaster()
 rc.setFromCamera({x:x/w*2-1,y:1-y/h*2},camera)
 let picked,min=Infinity
 for(const f of all)if(f.group.visible){
  const v=new V(),o=f.group.position
  if(!rc.ray.intersectPlane(new T.Plane(new V(0,1,0),-o.y-1),v))continue
  if(mode==='stack'&&section&&v.z>clipPlane.constant)continue
  const d=v.distanceTo(camera.position)
  f.group.worldToLocal(v)
  if(d<min&&f.list.some(r=>r.l<v.x&&r.right>v.x&&r.t<v.z&&r.b>v.z)){picked=f.id;min=d}
 }
 return picked
}
const touch=new Map()
let drag
const loc=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.x,e.clientY-r.y]}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onwheel=e=>{if(screening())return;e.preventDefault();magnify(Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-130,130)*.002),...loc(e))}
canvas.onpointerdown=e=>{
 if(screening())return
 canvas.setPointerCapture(e.pointerId)
 let point=loc(e);touch.set(e.pointerId,point)
 drag={x:point[0],y:point[1],pan:e.button!==0||e.shiftKey,moved:touch.size>1}
}
const distance=([a,b])=>Math.hypot(a[0]-b[0],a[1]-b[1])
canvas.onpointermove=e=>{
 const [x,y]=loc(e),old=touch.get(e.pointerId)
 if(!old){canvas.style.cursor=pick(x,y)?'pointer':'grab';return}
 let dist=touch.size===2?distance([...touch.values()]):0
 touch.set(e.pointerId,[x,y])
 let dx=x-old[0],dy=y-old[1]
 if(!drag.moved&&Math.hypot(x-drag.x,y-drag.y)<4)return
 drag.moved=true
 if(dist){magnify(distance([...touch.values()])/dist,x,y);return}
 if(drag.pan){cx+=dx;cy+=dy}
 else{
  yaw-=dx*.0062;pitch=clamp(pitch+dy*.006,.19,1.5699);top=false;$('top').textContent='俯视'
 }
 redraw()
}
function release(e){
 if(mode!=='story'&&touch.has(e.pointerId)&&e.type==='pointerup'&&!drag.moved&&!drag.pan){
   if(mode==='chase'||mode==='mission'){
    const [x,y]=loc(e),ray=new T.Raycaster(),p=new V()
    ray.setFromCamera({x:x/w*2-1,y:1-y/h*2},camera)
    if(ray.ray.intersectPlane(new T.Plane(new V(0,1,0),-.06),p)){if(mode==='mission')mission.handle([p.x,p.z]);else chase.place([p.x,p.z])}
   }else if(focus&&!demo&&person&&!(mallOpen()&&shop.moving)){
    const [x,y]=loc(e),ray=new T.Raycaster()
    ray.setFromCamera({x:x/w*2-1,y:1-y/h*2},camera)
    if(human.place(ray,focus)){anchor='custom';if(near)fit();panelContent();shadows();redraw()}
   }else{let f=pick(...loc(e));if(f)selectFloor(f)}
 }
 touch.delete(e.pointerId)
}
canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=release
document.addEventListener('keydown',e=>{
 if(e.target.tagName==='SELECT')return
 if(mode==='mission'&&e.key==='Escape'&&mission.state.phase==='running'){mission.pause();return}
 if(e.key==='Escape')$('back').click()
 if(screening())return
 if(mode==='mission'&&e.code==='Space'&&!e.repeat&&!['BUTTON','INPUT'].includes(e.target.tagName)){e.preventDefault();mission.handle('pause')}
 if(mode==='chase'&&e.target.tagName!=='INPUT'){
  if(e.code==='Space'&&!e.repeat&&e.target.tagName!=='BUTTON'){e.preventDefault();chase.playPause()}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();chase.seek(chase.time+(e.key==='ArrowRight'?.25:-.25))}
 }
 if(e.key==='0')home()
 if(e.key==='+'||e.key==='=')magnify(1.22)
 if(e.key==='-')magnify(1/1.22)
})
canvas.addEventListener('webglcontextrestored',()=>{shadows();redraw()})
function resize(){
 w=canvas.clientWidth;h=canvas.clientHeight
 if(!w||!h)return
 renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(3300000/(w*h))))
 renderer.setSize(w,h,false)
 position();fit();shadows();redraw()
}
resize()
const hash=location.hash.slice(1)
if(!hash||hash==='mall')openMall()
else if(hash==='cinema')openMall('M2',0)
else if(hash==='upper')openMall('M2')
else if(hash==='shops')openMall('M1',0)
else if(hash==='basement')openMall('M−1')
else if(hash==='retail')showChase('M1')
else if(hash==='preview')showChase('M2')
else if(hash==='case')showStory()
else if(['hall','depth','night','tide'].includes(hash))showFilm(hash)
else if(hash==='mission'||hash==='market')showMission(hash==='market'?'M−1':'L0')
else if(hash==='building')selectFloor('','',0,'stack')
else if(hash.startsWith('stair'))stairView(/^[ABCDEFHJKLMN]$/.test(hash.slice(-1))?hash.slice(-1):'N')
else {showChase(hash.includes('market')?'M−1':'L0');if(hash.startsWith('hide'))chase.handle({dataset:{study:'hide'}})}
new ResizeObserver(resize).observe(view)
