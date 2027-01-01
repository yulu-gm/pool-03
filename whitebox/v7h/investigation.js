import * as T from 'three'
import {anomalies,initial,choices,advance,evidence,levelOf,nameOf} from './caseflow.js'
import {floors,rooms,motion} from './model.js'
import {standAt,storyWalk,goalFor} from './mallRoutes.js'
import {routes} from './assembly.js'

const V=T.Vector3, ink='#136454', rust='#b85024'
const hints={prints:'连拍底片',listen:'试听台',portrait:'试拍样片',account:'维修簿',downE:'东梯',downK:'回桥',dispatch:'背门',waterdoor:'水痕',redial:'回拨',deep:'深潜大厅',pool:'西梯',shadow:'脚步声',garage:'检修梯',fold:'后梯',drain:'手轮',tape:'17 号柜',call:'来电',slip:'水印',miss:'等灯亮',through:'货门',bypass:'侧门',cinema:'回桥',tracks:'轮印',north:'上行卷帘',copy:'照明开关',mirror:'镜门',ledger:'值班簿',market:'电话西梯',belts:'南扶梯',record:'录像机',power:'配电箱',post:'收发室',atrium:'中庭连桥',clinic:'医务室',banquet:'宴会厅',linen:'布草车',paper:'总机',roller:'铜板',repair:'维修单',finish:'拔线',badge:'红绳',master:'原带',returnN:'归还门'}
function shutter(group,x,z,turn,width){
 const node=new T.Group();group.add(node);node.position.set(x,0,z);node.rotation.y=turn
 const shape=new T.BoxGeometry()
 function slat(y,h,d,c){
  const m=new T.Mesh(shape,new T.MeshStandardMaterial({color:c,roughness:.85}))
  m.scale.set(width,h,d);m.position.y=y;m.receiveShadow=m.castShadow=true;node.add(m)
 }
 slat(1.145,2.29,.065,0x8c9794)
 for(let i=0;i<12;i++)slat(i*.19+.08,.027,.091,0x657273)
 slat(.085,.13,.104,0xe09845)
 return node
}
const atDoor=(d,dist=.95)=>new V(d.x+(d.s==='E'?-dist:d.s==='W'?dist:0),.06+(d.up||0),d.z+(d.s==='S'?-dist:d.s==='N'?dist:0))
const center=id=>new V(rooms[id].x,.14,rooms[id].z)
function visual(f){
 return {dvMask:+!!f.film,departure:+(f.shadow>1),room:+!!f.copy,phase:+(f.shadow===1),escape:+!!f.night,residue:+!!f.night,drain:+!!f.drain,shutter:+!!f.power,weight:+(f.roller===1),rear:+!!f.mirror}
}
export function investigation({scene,human,portal}){
 let s=initial(),options=choices(s),preview='',progress,active=false
 const undo=[],lights={},g=new T.Group();scene.add(g);g.visible=false
 const east=shutter(g,32.77,-1.9,Math.PI/2,1.72)
 // The office landing stays accessible. Its upper exit loops until the line is restored.
 const id=()=>levelOf[s.at]
 function step(key){
    preview=''
    if(key==='undo'){if(undo.length)s=undo.pop()}
    else if(key==='restart'){undo.length=0;s=initial()}
    else{
      if(!options.some(a=>a.key===key))return
      const prev=s;s=advance(s,key);undo.push(prev)
    }
    options=choices(s)
 }
 function stand(){
   const r=rooms[s.at],prev=s.via.at(-2),door=r.doors.find(d=>d.o===prev)
   const fixed={sorting:[-8.15,.05,9.8],abyss:[-20,.05,-19.15],hall:[9,.1,1.1],stair:[0,.05,13.82],ghost:[14,.05,-4.1],gate:[29,.05,.74],bridge:[19.58,2.45,-7.4],post:[-23.7,.05,-5.5],med:[.85,.05,-5.54],lock:[10.2,.05,10.24],lane:[-7.34,-2.04,.08],camera:[-6.78,.05,-7.8],cord:[7.56,.05,12.82],foam:s.last==='downK'?[-17.83,.04,-1.95]:[-2.96,.05,5.08],phone:[-36.95,.05,5.95],front:[2.35,.05,12.45]}
   if(s.at==='desk')return
   const v=fixed[s.at]?new V(...fixed[s.at]):door?atDoor(door):center(r.id)
   if(door?.tag==='N'&&s.at==='store')v.set(r.x,.06,-6.95)
   if(door?.tag==='N'&&s.at==='escalator')v.copy(portal(door)).add(new V(0,0,1))
   if(s.last==='power')v.set(-7.9,.05,-10.87)
   if(s.last==='record')v.set(18.14,.05,-9.15)
   if(s.last==='archive'||s.at==='wet')v.set(-21.2,.08,-10)
   if(s.last==='tape')v.set(3.85,.05,13.28)
   if(s.last==='call')v.set(-35.45,.05,-3.93)
   const stop=standAt(s)
   if(stop)v.set(stop[0],.06,stop[1])
   human.node.position.copy(v);human.figure.rotation.y=Math.atan2(r.x-v.x,r.z-v.z)
 }
 function enter(reduce){
   const f=s.flags,next=visual(f)
   g.visible=id()==='L0';east.visible=!f.power
   const start=active?{...lights}:next
   active=true
   stand()
   progress={start,next,time:performance.now(),ms:reduce?0:920}
   tick(progress.time)
 }
 function tick(t){
   if(!progress)return false
   const {start,next,time,ms}=progress
   const u=ms?T.MathUtils.clamp((t-time)/ms,0,1):1
   for(const k in next)if(lights[k]!==next[k]){
    lights[k]=start[k]+(next[k]-start[k])*u*u*(3-2*u)
    motion(k,lights[k])
   }
   if(u===1)progress=null
   return true
 }
 function leave(current){
   active=false;g.visible=false;progress=null;preview=''
   for(const k in lights){motion(k,current[k]||0);delete lights[k]}
 }
 function panel(reduce=false){
   const seen=evidence.filter(([k])=>s.flags[k])
   for(const [key,title] of [['prints','暗房连拍'],['listen','试听台的底噪'],['portrait','空窗样片'],['account','旧账本']]){
     const record=[...undo,s].find(a=>a.last===key)
     if(record)seen.push([key,title,record.text])
   }
   const levels=[...new Set(s.visited.map(k=>levelOf[k]))]
   const log=undo.map((st,i)=>{
     const next=undo[i+1]||s
     if(levelOf[st.at]===levelOf[next.at])return
     return {dest:next.at,link:anomalies[next.last]?.tag||rooms[next.at].doors.find(d=>d.o===next.via.at(-2)).tag}
   }).filter(Boolean)
   const jump=({shadow:'phase',roller:'weight',tracks:'drain',drain:'drain',copy:'room',garage:'trace',power:'shutter',mirror:'rear'})[s.last]
   const site=['L0','M−1'].includes(id())?id():''
   return `<div class="caseHead"><b>调查推演 · ${String(undo.length+1).padStart(2,'0')}</b><span>已到访 ${levels.length} 层</span></div>
   <h2>${s.flags.done?'呼救线已断开':nameOf[s.at]}</h2>
   <p aria-live="polite">${s.text}</p>
   ${s.flags.shadow===1&&!reduce?'<div class="footWindow"><span>第五格正在合拢</span><b id="footSeconds">8.0 s</b><progress id="footTime" aria-label="临时入口剩余时间" max="8" value="8"></progress></div>':''}
   <div class="decisions">${options.map((a,i)=>`<button data-take="${a.key}" class="${i===0?'first':''}"><b>${i+1}</b><span>${a.key==='garage'&&s.visited.includes('pipe')?'从已打开的检修梯下楼':a.label}</span><small>${(a.key==='garage'&&!s.visited.includes('pipe'))||a.key==='repair'?'追逐':a.key==='redial'?'回线':a.rift?'异门':a.link||'›'}</small></button>`).join('')}</div>
   <div class="caseActions"><button data-take="undo" ${!undo.length?'disabled':''}>← 上一步</button><button data-take="restart" ${!undo.length?'disabled':''}>重新推演</button></div>
   <details class="notebook" ${s.flags.done?'open':''}><summary>调查笔记　${seen.length}</summary>
    ${seen.map(([,title,text])=>`<h4>${title}</h4><p>${text}</p>`).join('')||'<p>从门卫的转存单开始，找到 04 机。</p>'}
    <h4>跨层记录</h4><p>L0 ${log.map(a=>' → '+a.link+' · '+levelOf[a.dest]).join('')}</p>
   </details>
   <div class="controls">${site?`<button data-live="${site}">本层追逐 ↗</button>`:''}${jump?'<button data-replay="'+jump+'">拆看机关 ↗</button>':''}${s.last==='up'||s.last==='north'?'<button data-core="CD">上下段联看 ↗</button>':''}${id()==='M1'?'<button data-view="bridge">上回桥观察 ↗</button>':''}${id()==='P−1'?'<button data-shot="depth">08 号池特写 ↗</button>':''}<button data-level="${id()}">查本层结构 ↗</button></div>`
 }
 function overlay(xyz,w,h,tags,lines,line,dot,mark){
    const p=v=>xyz(v.x,v.y,v.z),self=human.node.position,origin=p(self)
    const choice=options.find(a=>a.key===preview)||options[0]
    const small=w<590
    const target=a=>{
      if(id().startsWith('M')){
        const pt=goalFor(id(),a)
        if(pt)return new V(pt[0],.13,pt[1])
      }
      if(a.link){const spec=routes[a.link];return portal(spec.a.f===id()?spec.a:spec.b)}
      const fixed={dispatch:[13.95,1.3,-9.12],waterdoor:[-5.5,.2,-40.66],redial:[-35.45,1.5,-5],deep:[-20,.1,-19.15],shadow:[14,.1,1.2],slip:[14,.1,-4.8],miss:[9,.1,1.2],drain:[8.77,1.9,9.52],tape:[3.7,1.2,14.34],tracks:[-7.36,-1.98,0],atrium:[19.58,2.45,-7.4],power:[-7.9,1.55,-11.62],record:[18.15,1.54,-10.5],call:[-35.45,1.5,-5],badge:[7.56,.45,14],roller:[1.14,.12,8.2],mirror:[1.75,1,18.95],through:[7.35,.3,5.95],bypass:[-10.15,.1,-8.05],fold:[0,.1,15.6]}
      if(fixed[a.key])return new V(...fixed[a.key])
      return center(a.anchor)
    }
    let out=''
    if(lines&&choice&&id().startsWith('M')){
       const walk=storyWalk(id(),[self.x,self.z],choice)
       if(walk&&walk.length>1){
         const pts=walk.map(([x,z])=>xyz(x,.16,z))
         out+=line(pts,ink,2.55,'5 4')
         for(const pt of pts.slice(1,-1))out+=dot(pt,ink,1.7)
       }
    }else if(lines&&choice){
      const pts=[origin]
      // Use the deck, not the centre of the water, and show the dogleg
      // behind the garage sign. These are room guides, not a nav mesh.
      function corridor(r,entry,exit){
         const points={
           sun:[[35.93,7.2],[35.93,-1.75],[15.74,-1.75],[15.74,11.52]],
           bay:[[-1.12,.36],[-1.12,4.48],[-3.61,4.48],[-3.61,.36],[-12.9,.36]],
           foam:[[-23.3,5.95],[-21.15,.48],[-15.64,.48],[-4.3,.48],[-3,5.95]],
           deck:[[-.1,-13.15],[6.73,-13.15,2.77],[10.4,-13.15,2.77]],
         }
         const add=arr=>{for(const [x,z,y=.12] of arr)pts.push(p(new V(x,y,z)))}
         if(r==='abyss'){add([[-20,-19.15]])}
         else if(r==='sun'){
           if(entry==='west'||exit==='west') {
             const a=points.sun.slice(0,entry==='lock'||exit==='lock'?4:3)
             if(exit==='west')a.reverse()
             add(a)
           }else add([[15.8,entry==='lock'?11.52:1.44],[15.8,exit==='lock'?11.52:1.44]])
         }else if(r==='bay'&&(entry==='pipe'||exit==='pipe')){
           const a=points.bay
           if(entry==='ramp'||exit==='ramp')a.splice(-2,2,[-3.61,11.2])
           if(exit==='pipe')a.reverse()
           add(a)
         }else if(r==='foam'){
           const a=points.foam
           if(entry==='lab')add([[-10.15,.48]])
           else if(exit==='lab')add([[-10.15,.48]])
           else if(entry==='phone')add(a)
           else if(exit==='phone')add(a.slice(0,3).reverse())
           else add([[-4.3,.48]])
         }else if(r==='deck'&&(exit==='wet'||entry==='wet')){
           if(entry==='wet')points.deck.reverse()
           add(points.deck)
         }else if(r==='well'){
           if(entry==='deck'||exit==='deck'){
             const a=[[13.31,-4.77],[4.4,-4.77]]
             if(entry==='deck')a.reverse()
             add(a)
           }
           else add([[13,0],[8.04,0,-1.91]])
         }else pts.push(p(center(r)))
      }
      for(let i=1;i<choice.path.length;i++){
        const u=choice.path[i-1],v=choice.path[i]
        if(levelOf[v]!==id())break
        const d=rooms[u].doors.find(d=>d.o===v)
        pts.push(p(portal(d)))
        if(v!==choice.anchor)corridor(v,u,choice.path[i+1])
      }
      if(choice.key==='waterdoor')pts.push(p(new V(-6.85,.16,-19.38)),p(new V(-6.85,.16,-40.66)))
      if(choice.key!=='bypass')pts.push(p(target(choice)))
      out+=line(pts,ink,2.4,'5 5')
      for(const t of pts.slice(1,-1))out+=dot(t,ink,3.2)
    }
    out+=dot(origin,rust,5.5)
    if(!tags)return out
    const boxes=[]
    function label(pt,t,cls,key='',width=66,dy=-31,optional=false){
      const [x,y]=pt
      if(x<0||x>w||y<0||y>h)return
      for(const dz of [dy,dy-33,dy+62,dy+95,dy-66,dy-99,dy+128]){
        let a=T.MathUtils.clamp(x,width/2+4,w-width/2-4),b=y+dz
        if(b<59||b>h-60||boxes.some(([u,v,r])=>Math.abs(u-a)<(r+width)/2+4&&Math.abs(v-b)<31))continue
        boxes.push([a,b,width])
        mark(a,b,t,cls,key)
        if(!optional)out+=line([pt,[a,b]],key?ink:rust,1.2)
        return
      }
    }
    label(origin,small?'此处':'你在这里','pin warm','',small?52:83,32)
    options.forEach((a,i)=>{
      const pt=p(target(a)),n=hints[a.key]||nameOf[a.anchor]
      const title=small?'':n
      const lit=choice===a
      out+=dot(pt,ink,lit?4.8:3.5)
      label(pt,`<i>${i+1}</i>${title}`,'decision'+(lit?' lead':'')+(small?' compact':''),a.key,small?30:41+title.length*13)
    })
    if(!small&&!s.flags.done&&s.flags.shadow!==1&&s.flags.roller!==1)for(const r of floors[id()].list){
       if(r.id===s.at||options.some(a=>a.anchor===r.id)||!s.visited.includes(r.id))continue
       label(p(center(r.id)),r.title,'room past','',24+13*r.title.length,0,true)
    }
    return out
 }
 return {get id(){return id()},get state(){return s},step,enter,leave,tick,panel,overlay,lights,set preview(k){preview=k}}
}
