import {hides,fronts} from './shelters.js'
export const yard={
 L0:{start:[6.3,1.2],enemy:[-22,1.2],bell:[-29,1.2],
 tasks:[
  {id:'fuse',p:[10.56,10.8],name:'打字室电闸',verb:'合闸送电',secs:1.35},
  {id:'copy',p:[-12.3,-9.6],name:'复印间',verb:'查复印机托盘',secs:1.7},
  {id:'wait',p:[-24,8],name:'等候区',verb:'翻检取号盒',secs:1.85},
  {id:'exit',p:[29.5,1.2],name:'C 检修梯',verb:'开锁下楼',secs:1.25}
 ]},
 'M−1':{start:[-24,0],enemy:[21.8,.1],bell:[6.65,1.6],
 tasks:[
  {id:'mains',p:[-20.8,11.25],name:'卸货口',verb:'接通广播电源',secs:1.45},
  {id:'deck',p:[-8.15,9.8],name:'分拣台',verb:'接入试音带',secs:1.65},
  {id:'hatch',p:[15.9,12.2],name:'寄存处',verb:'抽出维修单',secs:1.54}
 ]}
}
// A second way of powering the same pressure plate. All thresholds remain
// open. The tape deck in the salvage shop can be triggered remotely.
const workshops={
 ...yard['M−1'],
 tasks:[
   {id:'feed',p:[-7.2,-11.2],name:'电器维修',verb:'接临时电源',secs:1.45},
   {id:'reel',p:[18.55,-12.85],name:'拆机库',verb:'倒回试音带',secs:1.85},
   yard['M−1'].tasks.at(-1)
 ]
}
const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const lerp=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t)
const length=q=>q.slice(1).reduce((n,p,i)=>n+dist(q[i],p),0)
function walk(actor,amount){
  const q=actor.path
  while(q.length&&amount>0){
    const d=dist(actor.at,q[0])
    if(d>.001)actor.angle=Math.atan2(q[0][0]-actor.at[0],q[0][1]-actor.at[1])
    if(d>amount){actor.at=lerp(actor.at,q[0],amount/d);return}
    amount-=d;actor.at=q.shift()
  }
}
// Shared by the real-time map and the automated runs. All walking, listening
// and occlusion queries use the measured room geometry of the whitebox.
export function pursuit(id,nav,variant=0,emit=()=>{},entry=''){
 const office=id==='L0',annex=id==='M−1'&&variant===1,plan=annex?workshops:yard[id],tasks=plan.tasks
 const key=variant%2?'wait':'copy'
 const bell=office&&key==='wait'?[0,-9.6]:plan.bell
 const actor=at=>({at,path:[],angle:0})
 const spawn=office?plan.start:entry==='serviceLab'?workshops.tasks[0].p:entry==='sorting'?[-8.15,9.8]:entry==='escalator'?[7.28,.28]:plan.start
 // From the south landing the switch is across the entire hall. The motor
 // first has to roll off its dock, audible before it can start pursuing.
 const wake=annex?2:office?1.4:['escalator','serviceLab'].includes(entry)?9.1:4.75
 const player=actor(spawn),hunter=actor(annex?(entry==='sorting'||entry==='escalator'||entry==='serviceLab'?[-20.8,11.25]:[-29.18,.1]):plan.enemy)
 const state={player,hunter,office,annex,id,key,t:0,phase:'ready',step:0,power:false,item:false,signal:false,latched:false,holding:0,noise:0,bell:0,job:null,work:0,hide:null,exposed:false,distance:dist(player.at,hunter.at),memo:'',serial:0,checked:'',bellAt:bell,bellName:office?(key==='wait'?'布草间':'西梯'):'南扶梯'}
 let next=0,target=spawn,alert=0,lure=0,check=null,search=0,trail=[],lastSeen=0,hidden=false
 const tell=msg=>{state.memo=msg;state.serial++}
 function start(){if(['ready','paused'].includes(state.phase)){state.phase='running';state.serial++}}
 function pause(){if(state.phase==='running'){state.phase='paused';state.serial++}}
 function active(){
   if(!state.power)return [tasks[0]]
   if(state.item)return [tasks.at(-1)]
   return office?tasks.slice(1,3).filter(t=>t.id!==state.checked):[tasks[1]]
 }
 // Suggestions only apply to the first action from the landmark. A click
 // on the floor interrupts a job, and ordering it again resumes from
 // the new position rather than forcing a trip back to the shop entrance.
 function taskRoute(task){
   const from=player.at
   let via=[]
   if(annex&&task.id==='feed'&&dist(from,plan.start)<.1)
      via=[[-23.95,-7.55],[-27.6,-18.8],[-10.15,-18.8]]
   if(annex&&task.id==='hatch'&&dist(from,tasks[1].p)<.1)
      via=[[19.85,-18.78],[24.65,-18.78],[28.77,-6.65]]
   const q=[from]
   for(const waypoint of [...via,task.p]){
      const leg=nav.route(q.at(-1),waypoint,false)
      if(!leg)return null
      q.push(...leg.slice(1))
   }
   return q
 }
 function choose(cmd){
   if(state.phase!=='running')return false
   if(cmd==='bell'){
     if(office?!state.power:!state.item)return false
     if(state.signal||state.bell>0||state.latched)return false
     state.signal=true;state.bell=office?13:5
     lure=office?state.t+(key==='copy'?8:10.4):Infinity
     next=0;target=bell;hunter.path=[];emit('alarm')
     tell(office?state.bellName+'的试铃响了。趁它转身，绕另一侧。':'广播已接通。等轮子压稳铜板，寄存窗才会升起。')
     return true
   }
   if(state.hide)return false
   let job=null,q
   if(Array.isArray(cmd))q=nav.route(player.at,cmd)
   else if(cmd.startsWith('hide-')){
     const h=hides[id][Number(cmd.slice(5))]
     if(!h)return false
     const v=fronts(h).map((p,i,list)=>({p,other:list[list.length-1-i],route:nav.route(player.at,p,false)}))
       .filter(p=>p.route).sort((a,b)=>length(a.route)-length(b.route))[0]
     if(!v)return false
     q=v.route;job={...v,h,id:cmd,verb:h.kind==='locker'?'进柜躲避':'伏低穿桌'}
   }else{
     const t=active().find(a=>a.id===cmd)
     if(!t){tell(office?'门锁还扣着。先找检修钥匙。':'回执还压在寄存窗里面。');return false}
     if(state.job?.id===cmd)return true
     q=taskRoute(t);job=t
   }
   if(!q){tell('这里过不去。点门洞或旁边的走道。');return false}
   state.work=0;state.job=job;player.path=q.slice(1)
   tell(job?'前往'+(job.name||job.h.name):'已改道，避开正面。')
   return true
 }
 function finishJob(job){
   state.work=0;state.job=null
   if(job.id==='fuse'||job.id==='mains'||job.id==='feed'){
     state.power=true;state.step=1;emit('switch')
     tell(office?'灯光穿透借用单。背面印着'+(key==='wait'?'一张取号小票。':'复印机的墨粉手印。'):annex?'拨号音消失了。听筒里传来拆机库的磁带倒转声。':'电源已接通。监听器里传来一声试音，去分拣台。')
   }else if(job.id==='copy'||job.id==='wait'){
     if(job.id!==key){state.checked=job.id;emit('wrong');alert=state.t+2;next=0;tell('空的！金属抽屉碰响了，快去另一处。');return}
     state.item=true;state.step=2;emit('key');tell('钥匙上刻着 C。回检修梯，别让它堵在门边。')
   }else if(job.id==='deck'||job.id==='reel'){
     state.item=true;state.step=2;emit('key');tell(annex?'试音带已经回到开头。播音后，沿拆件后场从回收区走。':'试音带就位。按下播音，把它引上南扶梯前的铜板。')
   }else{
     state.step=3;state.phase='won';emit('win');tell(office?'锁舌弹开。铁门在你身后合上。':'回执上印着 1994 年。滚轮声还在帘子另一侧。')
   }
 }
 function lose(reason){state.phase='lost';emit('caught');tell(reason)}
 function updatePlayer(dt){
   if(state.hide){
      const v=state.hide,d=state.t-v.at,end=v.h.kind==='desk'?2.26:4.55,mid=[v.h.x,v.h.z]
      player.at=d<.65?lerp(v.p,mid,d/.65):lerp(mid,v.other,Math.max(0,Math.min(1,(d-end+.65)/.65)))
      hidden=d>.46&&d<end-.46
      if(d>=end){state.hide=null;hidden=false;check=null;tell('已离开遮挡。')}
      return
   }
   const job=state.job
   if(player.path.length){walk(player,dt*4.3);return}
   if(!job)return
   if(job.h){
     state.hide={...job,at:state.t};state.job=null
     check=nav.visible(player.at,hunter.at)&&state.distance<17?job.p:null
     tell(check?'它看见你躲进去了！':'压低呼吸，听它经过。')
     next=0;return
   }
   if(job.id==='hatch'&&!state.latched)return
   if(!state.work)emit('search')
   state.work+=dt
   if(state.work>=job.secs)finishJob(job)
 }
 function tick(dt){
   if(state.phase!=='running'||!(dt>0))return
   state.t+=dt
   state.bell=Math.max(0,state.bell-dt)
   if(office&&state.t>=lure)state.signal=false
   updatePlayer(dt)
   if(state.phase==='won')return
   if(!state.hide){
      trail.push([state.t,player.at])
      while(trail.length>1&&trail[1][0]<state.t-1.25)trail.shift()
   }
   const d=dist(player.at,hunter.at)
   const clear=!hidden&&nav.visible(player.at,hunter.at)
   const diverted=state.t<lure
   if(clear)lastSeen=state.t
   if(!diverted&&state.t>=next){
     if(check)target=check
     else if(clear||state.t<alert)target=player.at
     else if(!state.hide&&trail[0]?.[0]>lastSeen)target=trail[0][1]
     else if(!check&&hidden&&dist(target,hunter.at)<1.2)target=tasks[0].p
   }
   if(state.t>=next){
     const q=nav.route(hunter.at,target,false)
     if(q)hunter.path=q.slice(1)
     next=state.t+(diverted?1:clear?.24:.62)
   }
   const speed=office?(clear&&!diverted?3.48:2.95):(diverted?3.86:clear?3.08:2.48)
   if(state.t>wake)walk(hunter,dt*speed)
   if(!office&&diverted){
     if(dist(hunter.at,plan.bell)<.74){
       if(!state.holding){state.holding=state.t;emit('switch');tell('铜板下沉，寄存窗正在上升。')}
       if(!state.latched&&state.t-state.holding>=1.25){
         state.latched=true;state.bell=0;emit('gate');tell('窗锁已卡住。拿走维修单，追兵即将离开铜板。')
       }
       if(state.t-state.holding>=4.85){lure=0;state.signal=false;next=0}
     }
   }
   state.hidden=hidden;state.distance=dist(player.at,hunter.at)
   state.exposed=!hidden&&nav.visible(hunter.at,player.at)
   state.pressure=Math.max(0,1-state.distance/20)*(state.exposed?1:.65)
   if(!state.hide&&!hidden&&state.exposed&&state.distance<.8)lose('在走道内被截住。先绕过高柜，别在长廊上和它迎面相遇。')
   else if(state.hide&&!hidden&&state.exposed&&state.distance<.72)lose('还没完全躲好，它已经追到了门口。')
   else if(check&&hidden&&!diverted&&dist(hunter.at,check)<.55){
     search+=dt
     if(search>.38)lose('它看见你钻进去，回头搜了这处藏点。先切断视线再躲。')
   }else search=0
 }
 return {state,active,choose,tick,pause,start,plan}
}
