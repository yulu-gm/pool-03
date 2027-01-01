import * as T from 'three'
import {floors,rooms} from './model.js'
import {survey,track} from './navigation.js'

// Snapshot the settled geometry in floor coordinates, before the slabs move.
// Never plan a permanent escape via an open pressure door.
const navs={},cache=new Map()
export function prepareMall(){
  for(const code of ['M1','M2','M−1']){
    const f=floors[code]
    f.group.updateWorldMatrix(true,true)
    navs[code]=survey(f,T)
  }
}
export const mallNav=id=>navs[id]
export function joins(ids){
 return ids.slice(1).map((id,i)=>{
   const d=rooms[ids[i]].doors.find(d=>d.o===id)
   if(!d)throw Error('Missing doorway '+ids[i]+' → '+id)
   return [d.x,d.z]
 })
}
export function walkVia(nav,points){
 const path=[points[0]]
 for(const p of points.slice(1)){
    const a=path.at(-1)
    if(Math.hypot(a[0]-p[0],a[1]-p[1])<.001)continue
    const leg=nav.route(a,p,false)
    if(!leg)return null
    path.push(...leg.slice(1))
 }
 return path
}
export function trace(id,points){
 const key=id+JSON.stringify(points)
 if(!cache.has(key))cache.set(key,walkVia(navs[id],points))
 return cache.get(key)
}
export const anchors={
  // Interior feet points, offset from the actual threshold/handrail.
  phone:[-36.95,5.95],call:[-35.45,-3.93],foam:[2,5.95],store:[11,5.95],east:[31.85,-6.96],
  promenade:[-19.25,5.25],eastLink:[19.25,-2],film:[0,-20],bride:[23.95,-2],
  lab:[-23.65,-15.95],disc:[2.35,-15.95],serviceLab:[-7.2,-11.2],
  market:[-29.45,0],escalator:[7.28,.28],sorting:[-8.15,9.8],parcel:[15.9,12.2]
}
export const landings={
 'M1':{J:[-39.95,5.95],K:[-17.827,-1.95],L:anchors.east,M:[-39.2,1.3],N:[15.05,-6.95]},
 M2:{K:anchors.promenade,L:[19.25,-6.1]},
 'M−1':{M:anchors.market,N:anchors.escalator}
}
export const westTrack=[[11,5.95],[2,5.95]]
export const attraction={
 M1:[
  ['内街绕行','从百货去喷泉厅。关门时，沿北侧内街绕过货门。',['store','prom','foam'],anchors.store,anchors.foam],
  ['穿店折返','先钻进冲印店，经过送货巷，从唱片行出来。',['prom','lab','alley','disc','prom'],[-10.15,-10],[-10.15,-10]],
  ['库房后路','沿游艺机背面进库房通廊，从家电行绕回北街。',['northWalk','arcade','stockRun','electro','northWalk'],[-5,-25.45],[-5,-25.45]]
 ],
 M2:[
  ['公共廊','从喷泉厅扶梯转往东梯，沿街经过售票窗，全程无须进入影厅。',['promenade','eastLink'],anchors.promenade,landings.M2.L],
  ['检票入场','从售票前厅折进检票暗廊，沿西侧过道走到幕前。',['promenade','boxOffice','lightTrap','film'],anchors.promenade,anchors.film],
  ['散场回程','从东侧边门离场，经散场廊到东梯，再下楼回百货。',['film','filmExit','eastLink'],anchors.film,landings.M2.L]
 ],
 'M−1':[
  ['修表巷','卷帘背后有相通的后巷。拐过货架再躲，避免被看见。',['market','watchFix','supplyLane','serviceLab','market'],[-19.5,0],[-19.5,0]],
  ['拆机库','旧货摊的两扇门通往同一处后场，可以从另一边绕出来。',['second','salvage','rearBay','sortingBay','second'],[21.8,2.1],[21.8,2.1]],
  ['归还门','寄存柜挡住商街视线。走归还门去扶梯，也能从旧货市场折返。',['parcel','escalator','second','parcel'],anchors.parcel,anchors.parcel]
 ]
}
export function trail(id,index){
 const [,,rooms,a,b]=attraction[id][index]
 const path=trace(id,[a,...joins(rooms),b])
 if(!path)throw Error('Obstructed tour '+id+' '+rooms)
 return track(path,1)
}
export const shopTests=[
 {label:'内街回撤',title:'退回喷泉厅',start:[2.35,-10],hunter:[14.9,-10],dest:[-10.15,-6.5],exit:'喷泉厅',tip:'内街无遮拦。可以从唱片行的店员门进后巷，穿冲印店再往回走。'},
 {label:'取道后场',title:'去北街东口',start:[-19.25,-25.45],hunter:[-25,-25.45],dest:[20.55,-10],exit:'东巷口',tip:'家电行与书店共用库房通廊，试着从包书台下通过。'},
 {label:'西门来电',title:'从百货折回西门',start:anchors.store,hunter:[21.55,-10],dest:anchors.phone,exit:'西门',tip:'货门关闭时不能横穿。经后巷和冲印台旁的员工门穿回电话厅。'}
]
export function shopRuns(nav){
 const create=(name,note,rooms1,points1,rooms2,points2)=>{
    const path=(ids,pts)=>walkVia(nav,[pts[0],...joins(ids.split(' ')),pts[1]])
    const player=path(rooms1,points1),enemy=path(rooms2,points2)
    if(!player||!enemy)throw Error('Broken shop run '+name+' '+(!player?'player':'enemy'))
    return {name,note,player,enemy,marks:[]}
 }
 return [
  create('穿过冲印店','从唱片行穿到送货巷。追兵在内街抄近路，转角处可以看见它擦肩而过。',
   'prom disc alley lab prom foam',[[2.35,-10],[-10.15,-6.5]],
   'store prom optics alley disc prom',[anchors.store,[2.35,-10]]),
  create('货架另一边','从游艺厅后门进库房，穿过家电行。追兵在书店失去视线，转而搜索后场。',
   'northWalk arcade stockRun electro northWalk eastCut prom',[[-19.25,-25.45],[20.55,-10]],
   'northWalk books stockRun arcade northWalk',[[-25,-25.45],[-19.25,-25.45]]),
  create('抢接西门来电','趁追兵去北街搜查，从冲印店侧门切回电话厅，绕过喷泉。',
   'store prom lab phoneLink phone',[anchors.store,anchors.phone],
   'northWalk westCut prom lab phoneLink phone',[[4,-25.45],anchors.phone])
 ]
}

export const upperTests=[
 {label:'散场门',title:'穿过暗廊',start:[0,-20],dest:[19.25,-6.25],hunter:[-19.25,5.25],exit:'东梯',tip:'散场廊最短，出口容易被堵。检票口也能原路退回。'},
 {label:'绕过票房',title:'折回扶梯',start:[19.25,-6.25],dest:[-19.25,5.25],hunter:[0,5.3],exit:'回桥',tip:'公共廊是直路，也能借影厅的两道暗门绕过中段。'},
 {label:'避开东梯',title:'找到正门',start:[23.95,-2],dest:[-19.25,5.25],hunter:[19.25,-6.25],exit:'回桥',tip:'从影楼南侧出门，穿过前厅。别让追兵猜到你最后一次转向。'}
]
export function upperRuns(nav){
 const travel=(p,names,q)=>walkVia(nav,[p,...joins(names.split(' ')),q])
 const a=upperTests[0],b=upperTests[2]
 return [
  {name:'从银幕边撤离',note:'追兵正从票房进场。利用侧门暗廊绕开座位区，沿散场廊退到东梯。',
    player:travel(a.start,'film filmExit eastLink',a.dest),enemy:travel(a.hunter,'promenade boxOffice lightTrap film',a.start),marks:[]},
  {name:'影楼的另一扇门',note:'东梯响起脚步。从影楼南门撤到商廊，借售票台短暂消失，再从美食庭院回到回桥。',
    player:travel(b.start,'bride promenade boxOffice food promenade',b.dest),enemy:travel(b.hunter,'eastLink bride promenade',b.dest),marks:[]}
 ]
}

// Keep the point at the player's feet identical to the endpoint of a guide.
// Only a just-opened pressure door may use the measured 9 m east–west span.
export function standAt(state){
  const {at,last,via}=state
  const r=rooms[at]
  if(!r||!landings[r.f])return
  const approach=r.doors.find(d=>d.o===via.at(-2))
  if(approach?.tag)return landings[r.f][approach.tag]
  if(last==='call')return anchors.call
  return anchors[at]
}
export function goalFor(id,choice){
  if(choice.link)return landings[id][choice.link]
  if(['call','redial'].includes(choice.key))return anchors.call
  return anchors[choice.dest]
}
export function storyWalk(id,source,choice){
  const goal=goalFor(id,choice)
  if(!goal)return null
  if(choice.key==='through')return [source,goal]
  const path=choice.link||choice.rift?choice.path.slice(0,-1):choice.path
  return trace(id,[source,...joins(path),goal])
}
