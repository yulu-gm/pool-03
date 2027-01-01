import * as T from 'three'
import {shopRuns,shopTests,mallNav,upperTests,upperRuns} from './mallRoutes.js'
import {hideDetail} from './hideDetail.js'
import {hides,fronts,toFloor} from './shelters.js'
import {floors,rooms,motion} from './model.js'
import {revisions,circulation} from './revision.js'
import {circuits,ring} from './circuits.js'
import {survey,rehearsal,track} from './navigation.js'
import {planRoute,throughName} from './chasePlan.js'
import {createFigure} from './figure.js'

const ink='#007567',blood='#bc4027',colors=['#177775','#ae5326','#4f638b','#99731a','#366989','#b64859','#6b5b96','#8b582f','#29675c','#b55225','#4a538d']
const $=id=>document.getElementById(id)
const clamp=(n,a,b)=>Math.min(Math.max(a,n),b)
const m=x=>x.toFixed(1)
const player=4.3
const text=(id,t)=>{const node=$(id);if(node&&node.textContent!==t)node.textContent=t}
const keyframes={M2:['影厅撤离','影楼南门'],'L0':['北线截击','南线脱身','引回东廊'],'M−1':['近路','东侧包抄','西侧折返','归还门到西梯','修表铺后巷','拆机库折返'],M1:['穿冲印店','库房绕行','西门来电']}
const titles={'L0':'办公室',M1:'首层',M2:'影院','M−1':'地下'}
const endNames={M2:['东梯','回桥'],'L0':['西梯','西梯','检修梯'],'M−1':['南扶梯','南扶梯','南扶梯','商街西梯','南扶梯','寄存处'],M1:['喷泉厅','东巷口','西门']}
const points=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])

function pawn(scene,isEnemy){
 const g=createFigure(),body=g.children[0]
 body.material=new T.MeshStandardMaterial({color:isEnemy?0x6b1817:0x008776,roughness:.79})
 body.scale.set(1.07,isEnemy?2.1/1.75:1,1.06)
 body.castShadow=false
 const base=new T.Mesh(new T.CylinderGeometry(.485,.51,.057,32),new T.MeshBasicMaterial({color:isEnemy?blood:ink}))
 base.position.y=.034;g.add(base)
 const outline=new T.Mesh(new T.RingGeometry(.53,.63,32),new T.MeshBasicMaterial({color:0xfffcf5}))
 outline.rotation.x=-Math.PI/2;outline.position.y=.028;g.add(outline)
 scene.add(g);g.visible=false;return g
}
function setPose(g,path,t){
 const [x,z]=path.at(t)
 g.position.set(x,.054,z);g.rotation.y=path.heading(Math.min(path.end,t))
}
function button(k,val,name,active=false){
 return `<button type="button" data-${k}="${val}" aria-pressed="${active}" class="${active?'on':''}">${name}</button>`
}
const distanceBar=(test,end)=>{
 let lines=''
 for(const [i,seg] of test.seen.entries()){
   if(seg.t>=end)break
   const width=(Math.min(end,test.seen[i+1]?.t??end)-seg.t)/end*100
   lines+=`<i style="width:${width}%;background:${seg.clear?'#d8896b':'#79afa1'}"></i>`
 }
 return lines
}

export function chaseBoard({scene,refresh,draw,launch,above,resetView,lights}){
 const booth=hideDetail(scene)
 let detail=null,inspect=false
 const keys=()=>hides[floor]
 const investigator=pawn(scene,false),hunter=pawn(scene,true)
 let floor='L0',selected=0,tab='watch',loop=0,nav,run,test,elapsed=0,last=0,play=false,speed=3.6,rate=1,editing=[],error='',paths=[],showPaths=true
 const cache={}
 let shops,upper
 const current=()=>floor==='M1'?shops:floor==='M2'?upper:revisions[floor],end=()=>detail?7:test.duration
 let scenario=0,fresh=true
 const exercise=()=>current().scenarios[scenario]
 const atEnd=()=>elapsed>=end()-.001
 function enter(id){
   if(floor!==id){scenario=0;fresh=true;speed=3.6;selected=0;loop=0;editing=[]}
   floor=id
   const f=floors[id]
   f.group.updateWorldMatrix(true,true)
   nav=mallNav(id)||(cache[id]??=survey(f,{Matrix4:T.Matrix4,Vector3:T.Vector3}))
   if(id==='M2')upper??={runs:upperRuns(nav),scenarios:upperTests}
   if(id==='M1')shops??={runs:shopRuns(nav),scenarios:shopTests}
   paths=circuits[id].map(c=>ring(f,nav,c[2]))
   compute()
 }
 function stopDemo(){
   booth.leave()
   for(const h of keys())motion('hide-'+h.id,0)
   detail=null;inspect=false
 }
 function leave(){stopDemo();play=false;hunter.visible=investigator.visible=false}
 function compute(){
   for(const h of keys())motion('hide-'+h.id,0)
   elapsed=last=0;play=false;error=''
   if(tab==='edit'){
    const plan=planRoute(nav,exercise(),editing)
    if(!plan)return false
    run=plan
   }else run=current().runs[selected]
   test=rehearsal(run,nav,speedForRun(),tab==='edit')
   return true
 }
 function switchTo(k){
   const reset=!!detail
   stopDemo();tab=k;compute()
   if(k==='edit')above()
   else if(reset)resetView()
   refresh();draw()
 }
 function seek(t){play=false;elapsed=clamp(t,0,end());last=0;draw()}
 function playPause(){
  if(tab==='loops'||tab==='hide'&&!detail)return
  if(atEnd())elapsed=0
  play=!play;last=0;draw()
 }
 function tick(t){
  if(play){
    if(last)elapsed+=Math.min(.15,(t-last)/1000)*rate
    last=t
    if(atEnd()){play=false;elapsed=end()}else draw()
  }
 }
 function place(p){
  if(play||tab!=='edit')return
  if(editing.length>=12){error='已放置 12 个途经点。可以撤回上一个点。';refresh();return}
  const q=nav.route(run.anchor,p)
  if(!q||points(q.at(-1),q[0])<.35){error='这里被挡住了，试试旁边的过道。';refresh();return}
  editing.push(q.at(-1))
  if(!compute()){editing.pop();compute();error='这一段不通，试试换个落点。'}
  refresh();draw()
 }
 function handle(btn){
  const {site,study,run:idx,ring,pace,command:cmd,hide,usehide}=btn.dataset
  if(hide!=null){
    stopDemo();tab='hide'
    detail=keys()[+hide];elapsed=last=0;play=false
    booth.show(detail)
    resetView();refresh();draw();return
  }
  if(usehide!=null){
    fresh=false
    if(tab!=='edit'){editing=[];switchTo('edit')}
    if(editing.length<12){
      editing.push({site:keys()[+usehide]})
      if(!compute()){editing.pop();compute();error='入口被挡住，换一条路。'}
    }else error='最多放置 12 个途经点。'
    refresh();draw();return
  }
  if(cmd==='inspect'){inspect=!inspect;refresh();draw();return}
  if(cmd==='scenario'&&tab==='edit'){
    const n=+btn.dataset.choice
    if(n===scenario||!current().scenarios[n])return
    const old=scenario
    scenario=n
    if(!compute()){scenario=old;compute();error='这条线路无法串起现有途经点。'}
    refresh();draw();return
  }
  if((cmd==='reverse'||cmd==='automatic')&&tab==='edit'){
    const i=+btn.dataset.step,visit=editing[i],old=visit?.side
    if(visit?.site?.kind!=='desk')return
    visit.side=cmd==='reverse'?1-run.steps[i].side:undefined
    if(!compute()){visit.side=old;compute();error='这一侧被挡住，保留原来的入口。'}
    refresh();draw();return
  }
  if(cmd==='inside'){inspect=true;seek(7*.515);refresh();draw();return}
  if(site){launch(site);return}
  if(study){
    if(study==='edit'&&fresh){
      scenario=2;speed=floor==='L0'?4.8:3.6;fresh=false
    }
    switchTo(study);return
  }
  if(idx!=null){selected=+idx;switchTo('watch');return}
  if(ring!=null){loop=+ring;refresh();draw();return}
  if(pace){speed=+pace;switchTo('edit');return}
  if(cmd==='play')playPause()
  if(cmd==='rewind')seek(0)
  if(cmd==='closest')seek(test.minAt)
  if(cmd==='speed'){rate=rate===1?.5:rate===.5?2:1;refresh();draw()}
  if(cmd==='routes'){showPaths=!showPaths;refresh();draw()}
  if(cmd==='undo'||cmd==='clear'){
    if(cmd==='undo')editing.pop();else editing=[]
    compute();refresh();draw()
  }
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&play)seek(elapsed)})
 function panel(){
   const total=circulation(floor).loops,old=circulation(floor,false).loops,free=tab==='edit'
   const main=`<div class="sites">${Object.entries(titles).map(([k,v])=>button('site',k,'<i>'+k+'</i> '+v,floor===k)).join('')}</div>
   <div class="studies">${[['watch','追逐预演'],['loops','常开回环'],['hide','藏身点'],['edit','自己选路']].map(([k,v])=>button('study',k,v,tab===k)).join('')}</div>`
   if(tab==='hide'){
     const locker=detail?.kind==='locker'
     const list='<div class="loops shelters">'+keys().map((h,i)=>button('hide',i,`<i>0${i+1}</i>${h.name}<span>${h.kind==='desk'?'桌下穿行':'柜内藏身'}</span>`,h===detail)).join('')+'</div>'
     if(!detail)return main+`<h2>脚步过去以后</h2><p>点选地图上的柜子或桌子，查看藏身动作。柜子只能原路出来，桌下可以通到另一边。</p>${list}<p class="observation">如果被看见钻进去，追兵会回头检查。先绕过视线，再找地方躲。</p>`
     return main+`<h2>${detail.name}</h2><p>${detail.note}</p>
      <div class="readout"><span id="clock"></span><span id="see"></span></div>
      <div class="rail"><div class="track"><i style="width:42%;background:#a5bbb5"></i><i style="width:22%;background:#17685a"></i><i style="width:36%;background:#a5bbb5"></i></div>
       <input id="scrub" type="range" min="0" max="7" value="${elapsed}" step=".01" aria-label="躲藏动作"></div>
      <div class="transport"><button data-command="rewind" aria-label="回到起点">↤</button><button id="play" data-command="play">播放躲藏</button><button data-command="speed">${rate}×</button></div>
      <div class="controls"><button data-command="inside">看藏身姿势</button><button class="${inspect?'on':''}" data-command="inspect">${inspect?'还原外观':'剖开看'}</button></div>
      <button class="go-circuits" style="margin-top:12px" data-usehide="${keys().indexOf(detail)}">带入自己选路<span>↗</span></button>
      <p class="method">${locker?'宽 1.22 米，深 0.92 米，高 2.24 米。柜门朝外开，先留出退步的位置。':'宽 2.48 米，深 1.26 米，高 1.10 米。进出桌下需压低身体，两侧挡板遮住侧向视线。'} 此处单独展示动作。</p>${list}`
   }
   if(tab==='loops'){
    const [name,note,ids]=circuits[floor][loop]
    return main+`<h2>${name}</h2><p>${note}</p><div class="loops">
     ${circuits[floor].map(([s,,a],i)=>button('ring',i,`<i style="background:${colors[i]}">${i+1}</i>${s}<span>${Math.round(track(paths[i],1).end)} m</span>`,loop===i)).join('')}
     </div><p class="observation">${ids.concat(ids[0]).map(k=>rooms[k].title).join(' → ')}</p>
     <p class="secondary">原始布局有 ${old} 条常开回环，这一层现在有 ${total} 条。只算同层双向常开门。路线长度按门心之间的可走路径估算。</p>`
   }
   const routeTitle=free?exercise().title:run.name.replace(/^.* · /,'')
   const desc=free?exercise().tip+' 点地面加途经点，终点为'+exercise().exit+'。':run.note
   const presets=free&&current().scenarios.length>1?`<div class="runlist scenarios">${current().scenarios.map((s,i)=>
     `<button data-command="scenario" data-choice="${i}" aria-pressed="${scenario===i}" class="${scenario===i?'on':''}">${s.label}</button>`).join('')}</div>`:''
   const tables=free?run.steps.filter(s=>s.site?.kind==='desk').map(s=>{
     const auto=editing[s.index].side==null
     return `<div class="crossing"><span>${s.index+1} · ${s.site.name}<b>${throughName(s)}${auto?' · 就近':''}</b></span>
       <button data-command="reverse" data-step="${s.index}">换向</button>
       ${auto?'':`<button data-command="automatic" data-step="${s.index}">就近</button>`}</div>`
   }).join(''):''
   const result=free?`<div class="pick-hide">${keys().map((h,i)=>button('usehide',i,('0'+(i+1)+'　'+h.name),editing.some(p=>p.site===h))).join('')}</div>
    ${tables}<div class="flex editbuttons"><button data-command="undo" ${editing.length?'':'disabled'}>撤回一点</button><button data-command="clear" ${editing.length?'':'disabled'}>清空</button><span>${editing.length} / 12</span></div>
     <div class="editresult ${test.caught!=null?'blocked':''}" aria-live="polite">${error||(test.caught!=null?(test.caught>=test.player.arrival?'出口转身时，':test.stats(test.caught).stop?.checkAt===test.caught?'入内被看见，':'')+m(test.caught)+' 秒被截住':'预计可以抵达'+exercise().exit)}</div>`:
     `<div class="runlist${keyframes[floor].length>=4?' four':''}">${keyframes[floor].map((s,i)=>button('run',i,s,i===selected)).join('')}</div>`
   return main+`<h2>${routeTitle}</h2>${presets}<p class="why">${desc}</p>${result}
   <div class="chasekey"><span><i></i>调查员 4.3</span><span><i></i>实体 ${speedForRun().toFixed(1)}</span><small>m/s</small></div>
   <div class="readout"><span id="clock"></span><span id="see"></span></div>
   <div class="rail"><div class="track">${distanceBar(test,end())}</div><input id="scrub" type="range" min="0" max="${end()}" step=".01" value="${elapsed}" aria-label="追逐时间"></div>
   <div class="transport"><button data-command="rewind" title="回到起点" aria-label="回到起点">↤</button><button id="play" data-command="play">播放追逐</button><button data-command="speed" aria-label="播放速度 ${rate} 倍">${rate}×</button></div>
   <div class="teststats">
    <div><b>${m(test.distance)} <small>m</small></b>奔跑距离</div>
    <div><b>${m(Math.min(test.hidden,end()))} <small>s</small></b>遮挡累计</div>
    <button data-command="closest" title="跳到最近一刻"><b>${m(test.closest)} <small>m</small></b>最近一刻 ↗</button>
   </div>
   ${free?`<div class="pace">实体速度 ${[3.6,4.3,4.8].map(v=>button('pace',v,v.toFixed(1),v===speed)).join('')}</div>`:`<button class="go-circuits" data-study="loops">查看全部 ${total} 条常开回环<span>↗</span></button>`}
   <p class="method">${free?'失去视线后，实体跟随约一秒前的脚步。看见你躲藏会搜查入口。出口多计 0.8 秒转身，追兵仍能追上。':'双方沿预设路线匀速移动。色条中，绿段表示有遮挡，橙段表示视线相通。'}</p>`
 }
 function speedForRun(){return tab==='edit'?speed:3.6}
 function frame(show){
   investigator.visible=hunter.visible=show&&tab!=='loops'&&tab!=='hide'
   if(tab==='loops')return
   if(tab==='hide'){
    if(!detail)return
    const t=elapsed/7,locker=detail.kind==='locker'
    booth.frame(t,inspect,show)
    text('clock',m(elapsed)+' / 7.0 s')
    text('see',t<.42?(locker?'拉开柜门，退入':'伏低，钻入') : t<.64?'追兵经过':locker?'原路退出':'从另一侧出来')
    text('play',play?'Ⅱ　暂停':atEnd()?'↻　重新播放':elapsed?'▶　继续':'▶　播放躲藏')
    if($('scrub'))$('scrub').value=elapsed
    return
   }
   setPose(investigator,test.player,elapsed);setPose(hunter,test.enemy,elapsed)
   const {d,clear,hiding,stop,witnessed}=test.stats(elapsed)
   if(tab==='edit'){
     if(hiding)investigator.visible=false
     for(const h of keys())if(h.kind==='locker'){
       const u=stop&&stop.id===h.id?Math.min(elapsed-stop.start,stop.end-elapsed):0
       motion('hide-'+h.id,clamp(Math.min(u*5,(1.22-u)*5),0,1))
     }
   }
   text('clock',m(elapsed)+' / '+m(end())+' s')
   text('see',atEnd()?(test.caught!==null?'被截住':'到达'+(tab==='edit'?exercise().exit:endNames[floor][selected])):(elapsed>=test.player.arrival?'出口转身':hiding?(witnessed?'入内时被看见':hiding==='desk'?'藏在桌下':'藏在柜内'):clear?'可见':'有遮挡')+'  ·  '+m(d)+' m')
   text('play',play?'Ⅱ　暂停':atEnd()?'↻　重新播放':elapsed?'▶　继续':'▶　播放追逐')
   if($('scrub'))$('scrub').value=elapsed
 }
 function caption(){
  if(tab==='hide')return [floor+'  /  COVER',detail?detail.name:titles[floor]+' · 藏身点']
  return [floor+'   /   '+(tab==='loops'?'CIRCULATION':tab==='edit'?'ROUTE TEST':'PURSUIT STUDY'),titles[floor]+(tab==='loops'?' · 常开回环':tab==='edit'?' · 路线测试':' · 追逐推演')]
 }
 function help(){return tab==='edit'?'点击地面加途经点　拖动旋转':'拖动旋转　滚轮缩放　右键平移'}


 // Screen-space ribbons retain their width as the user orbits the model.
 function overlay(project,w,h,tags,person){
   const small=w<620,k=small?.73:1
   const pt=([x,z],y=.17)=>project(x,y,z)
   const poly=path=>path.map(p=>pt(p))
   let svg=''
   const circle=(x,y,r,c,border='#fffff9')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${border}" stroke-width="1.75"/>`
   function line(ps,c,width,dash='',opacity=1,halo=true){
     if(ps.length<2)return
     const p=ps.map(q=>q.map(a=>a.toFixed(1)).join(',')).join(' ')
     svg+=`<g fill="none" stroke-linejoin="round" stroke-linecap="round" opacity="${opacity}">${halo?`<polyline points="${p}" stroke="#fffff6" stroke-width="${(width+3)*k}"/>`:''}<polyline points="${p}" stroke="${c}" stroke-width="${width*k}" stroke-dasharray="${dash}"/></g>`
   }
   function heads(ps,c,spaces=108){
    let at=spaces*.57
    for(let i=1;i<ps.length;i++){
     const [x,y]=ps[i-1],dx=ps[i][0]-x,dy=ps[i][1]-y,len=Math.hypot(dx,dy)
     while(at<len){
      if(at>5&&len-at>5)svg+=`<path d="M-5 -6 L5 0 -5 6 -2 0Z" fill="${c}" stroke="#fff" stroke-width="1.2" transform="translate(${x+at*dx/len} ${y+at*dy/len}) rotate(${Math.atan2(dy,dx)*180/Math.PI}) scale(${k})"/>`
      at+=spaces
     }
     at-=len
    }
   }
   const occupied=[],trace=[]
   const keep=(x,y,r,t)=>occupied.push([x,y,r,t])
   keep(90,31,96,38);keep(w-56,29,60,31);keep(w-134,h-28,137,30)
   function avoid(ps){
     for(let i=1;i<ps.length;i++){
      const a=ps[i-1],b=ps[i],n=points(a,b)/10
      for(let j=0;j<n;j++)trace.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n])
     }
   }
   function tag(p,s,c='#254841',priority=1){
     const [x,y]=pt(p),size=small?10.7:13,r=(s.length+1.55)*size/2,sy=small?10:13
     if(x<0||x>w||y<0||y>h||!tags)return
     let best=Infinity,bx,by
     const q=small?21:36
     for(const [a,b] of [[0,-q],[0,q],[r+q*.55,0],[-r-q*.55,0],[-r,-q],[r,-q],[r,q],[-r,q],[0,-q*1.85],[0,q*1.85]]){
      const u=clamp(x+a,r+5,w-r-5),v=clamp(y+b,sy+5,h-sy-5)
      let cost=Math.hypot(u-x,v-y)
      if(Math.abs(u-x)<r+3&&Math.abs(v-y)<sy+7)cost+=220
      for(const [x1,y1,r1,t1] of occupied)if(Math.abs(x1-u)<r1+r+3&&Math.abs(y1-v)<t1+sy+4)cost+=400
      for(const [x1,y1] of trace)if(Math.abs(x1-u)<r+3&&Math.abs(y1-v)<sy+3)cost+=75
      if(cost<best){best=cost;bx=u;by=v}
     }
     if(best>=400||(!priority&&best>=160))return
     keep(bx,by,r,sy)
     svg+=`<path d="M${x} ${y}L${bx} ${by}" stroke="#fff" stroke-width="3"/><path d="M${x} ${y}L${bx} ${by}" stroke="${c}" stroke-width="1.35"/>`+circle(x,y,3.3*k,c)
     svg+=`<g transform="translate(${bx} ${by})"><rect x="${-r}" y="${-sy}" width="${2*r}" height="${2*sy}" rx="4" fill="${c}" stroke="#ffffff" stroke-width="1"/><text text-anchor="middle" fill="#fff" y="${size*.365}" font-size="${size}" font-weight="600">${s}</text></g>`
   }
   if(tab==='loops'){
     const ps=poly(paths[loop]),ids=circuits[floor][loop][2]
     for(let i=0;i<paths.length;i++)if(i!==loop)line(poly(paths[i]),colors[i],3,'4 5',.54)
     line(ps,colors[loop],4.6);heads(ps,colors[loop],80);avoid(ps)
     for(const id of ids){
       const r=rooms[id]
       tag([r.x,r.z],r.title,colors[loop])
     }
     return svg
   }
   if(tab==='hide'||tab==='edit'){
     if(detail)return ''
     for(const [i,h] of keys().entries()){
       const table=h.kind==='desk',compact=tab==='edit'
       const [x,y]=pt([h.x,h.z],table?1.12:2.33)
       const c=table?'#075c59':'#97491d'
       if(tags){
        if(!compact)line(poly([...fronts(h).slice(0,1),[h.x,h.z],...fronts(h).slice(1)]),c,3,'3 3')
        const dx=compact?0:(x>w*.55?-1:1)*(small?19:24)
        const dy=compact?0:(y>window.innerHeight*.4?1:-1)*(small?17:24)
        const label=compact||small?'0'+(i+1):'0'+(i+1)+'  '+h.name
        const len=compact||small?11:label.length*6.4+3
        const tx=clamp(x+dx,len+4,w-len-4),ty=y+dy
        svg+=`<g style="pointer-events:all;cursor:pointer" data-${compact?'usehide':'hide'}="${i}"><title>${h.name}</title><path d="M${x} ${y}L${tx} ${ty}" stroke="${c}" stroke-width="1.5"/>${circle(x,y,3.5,c)}<rect x="${tx-len}" y="${ty-12}" width="${len*2}" height="24" rx="5" fill="${c}" stroke="white" stroke-width="1.5"/><text x="${tx}" y="${ty+4}" font-weight="600" font-size="12" text-anchor="middle" fill="white">${label}</text></g>`
       }
     }
     if(tab==='hide')return svg
   }
   const free=tab==='edit',start=elapsed<.001
   const playPath=poly(test.player.path),t=elapsed
   const trackEnemy=poly(test.enemy.slice(test.duration))
   function offset(ps){
    return ps.map(([x,y],i)=>{
      const a=ps[Math.max(0,i-1)],b=ps[Math.min(ps.length-1,i+1)],l=points(a,b)||1
      return [x+(b[1]-a[1])*6*k/l,y-(b[0]-a[0])*6*k/l]
    })
   }
   const alt=offset(trackEnemy)
   const {a,b,clear,d}=test.stats(t)
   const pa=pt(a),pb=pt(b)
   const ghost=start?.97:.35
   if(showPaths){
    line(playPath,ink,4.1,'',ghost)
    heads(playPath,ink,small?70:106)
    line(alt,blood,3,'5 5',ghost)
    if(!start){
     line(poly(test.player.slice(t)),ink,4.4)
     line(offset(poly(test.enemy.slice(t))),blood,3.4,'6 4')
    }
    avoid(playPath);avoid(alt)
    const [x,y]=playPath.at(-1)
    svg+=circle(x,y,7*k,ink)+circle(x,y,2.5*k,'#fff',ink)
   }
   keep(...pt(run.player[0]),10,13);keep(...pt(run.enemy[0]),10,13)
   if(free){
    tag(run.player.at(-1),exercise().exit,ink)
    if(!editing.length)tag(run.player[0],'起点',ink)
    if(floor==='M−1'&&(scenario===1||scenario===2))tag([12.61,6.65],'归还门',ink,0)
    run.steps.forEach((p,i)=>{
     const [x,y]=pt(p.front)
     if(p.site?.kind==='desk'&&showPaths){
       const [bx,by]=pt(p.back),a=Math.atan2(by-y,bx-x)
       line([[x,y],[bx,by]],ink,3)
       svg+=`<path d="M-7 -5 L1 0 -7 5 Z" fill="${ink}" stroke="white" transform="translate(${bx} ${by}) rotate(${a*180/Math.PI})" />`
     }
     svg+=circle(x,y,10,ink)+`<text x="${x}" y="${y+4}" font-size="11" fill="#fff" font-weight="700" text-anchor="middle">${i+1}</text>`
    })
   }else{
    const dest=run.player.at(-1),goal=endNames[floor][selected]
    if(!run.marks.some(p=>points(dest,p)<1.3))tag(dest,goal,ink)
    for(const p of run.marks)tag(p,p[2],/抄近|堵截|抢|二次/.test(p[2])?'#a4462a':'#214842',0)
   }
   if(person){
    if(clear&&d>.9&&d<18&&!start)line([pa,pb],'#9b2b17',1.7,'2 5',.8)
    function locator(p,c){
      const [x,y]=p
      svg+=`<circle cx="${x}" cy="${y}" r="${10*k}" fill="none" stroke="#fff" stroke-width="${4*k}"/><circle cx="${x}" cy="${y}" r="${10*k}" fill="none" stroke="${c}" stroke-width="${2.4*k}"/>`
      svg+=circle(x,y,5*k,c)
    }
    locator(pb,blood);locator(pa,ink)
   }
   return svg
 }
 return {enter,leave,place,panel,handle,tick,seek,playPause,frame,overlay,help,caption,
   get detail(){return detail},get floor(){return floor},get tab(){return tab},get playing(){return play},get time(){return elapsed},get duration(){return end()},get showPaths(){return showPaths}}
}
