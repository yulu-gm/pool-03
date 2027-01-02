// Extra camera stations used by the offline review book. Distances are
// floor-local metres. Dynamic takes actually use the devices and the game
// clock, then freeze that tick for all three sensor outputs.
import {readFileSync} from 'node:fs'
import {details} from './details.mjs'
import {groups} from './cameras.mjs'
import {takes} from './main/shelter-shots.mjs'
import {landingRecords} from './main/transfer-shots.mjs'
const interiors={
  linenLocker:"handle shutter cam rack search pass",
  meetingLocker:"hinge hook cam near",
  registryDesk:"move shoe under pass",
  typingDesk:"reverse rail repair anchor near"
}
const plan=JSON.parse(readFileSync('src/v7/shared/plan.json','utf8'))
const shared={l0C:1,l0Key:1,l0Fuse:1,copy:1,power:1,paper:1,record:1,tape:1}
const stairs={
  latchE:['E','L0',-4.29,3.55,17.14,-4.941,3.066,17.72,1.9708333333],
  footF:['F','N+1',31.37,1.58,7.093,31.515,.13,5.064,0],
  railF:['F','N+1',30.99,6.13,8.76,31.70,5.56,8.21,4.55],
  treadA:['A','L0',-41.19,-.4335,1.53,-40.49,-1.05,1.99,-1.3625],
  lampA:['A','L0',-42.18,-.46375,1.54,-40.96,1.25,1.2,-2.04375],
  poolFeed:['A','L0',-44.41,-3.87,-7.19,-37.31,-4.1,-7.18,-5.45],
  stackB:['B','P−1',21.29,7.03,-18.51,21.2,6.85,-1.6,5.45],
  archiveB:['B','P−1',21.02,7.03,-4.67,21.2,6.81,-.51,5.45],
  switchbackC:['C','L0',34.96,1.58,3.7,35.62,-.18,10.48,0],
  underC:['C','L0',34.98,-5.2729411765,6.94,37,-3.8,9.6,-6.8529411765],
  voidD:['D','L0',37.38,3.73,-1.72,32.3,2.06,.73,2.15],
  deviceE:['E','L0',-4.29,2.8998333333,17.14,-6.4,3.21,17.01,1.9708333333],
  repairedE:['E','L0',-2.98,2.8341666667,16.87,-6.407,3.44,17.041,1.2541666667],
  hotelF:['F','N+1',34.49,5.08,9.22,30.19,5.58,9.07,3.5],
  reverseF:['F','N+1',30.74,6.13,8.86,36.68,3.46,9.07,4.55]
}
const service={
  vergeJ:[26.281,1.55,11.117,25.913,1.013,10.254],
  serviceJ:[24.932,1.582,11.42,34.56,1.307,11.28],
  airJ:[27.619,1.562,10.812,26.93,2.248,10.36],
  crossJ:[27.634,1.559,11.354,38.064,1.071,10.879],
  returnJ:[40.556,1.594,10.841,31.21,1.136,11.36],
  railJ:[39.701,1.216,11.293,40.711,.85,12.067],
  guideJ:[32.527,1.582,11.565,33.561,1.61,10.265],
  lineJ:[34.842,1.564,10.899,35.9,2.256,11.649],
  sealedJ:[36.937,1.582,11.599,40.958,1.531,11.147],
  postJ:[28.287,1.515,10.884,29.299,1.5,12.148],
  drainJ:[30.701,.931,11.594,31.68,.017,10.687],
  endJ:[40.472,1.569,11.366,41.012,1.509,10.286],
  hingeJ:[26.597,1.531,11.485,25.919,1.503,10.253]
}
const terminal={
  arrival00:[-14.94,1.58,1.23,-1.2,1.65,1.23],
  queue00:[-7.9,1.58,5.826,-7.9,2.19,-3.821],
  wait00:[-7.9,1.58,.88,-7.9,1.47,-4.04],
  second32:[-7.9,1.58,-2.481,-7.9,2.19,-3.84],
  hub00:[-8.59,1.58,-2.578,-7.94,2.125,-3.857],
  elbow00:[-9.315,.927,-2.607,-9.571,.709,-3.158],
  bench00:[-5.398,.93,-3.069,-8.094,.59,-3.196],
  cage00:[-14.852,1.581,3.363,-15.443,1.94,3.34],
  hClosed00:[-11.027,1.58,1.2375,-15.48,1.446,1.2375],
  sill00:[-14.753,.925,.798,-15.48,.041,1.307]
}
const bed=(x,z,u,y,v,drain=1,h=1.58)=>[x,h-2.105,z,u,y,v,-2.105,{drain}]
const basins={
  lantern02:[9.266,1.58,-4.547,2.667,4.56,-.35],
  arch02:bed(-3.517,.17,-5.72,-.835,-.134),
  scale02:bed(-4.396,2.624,-5.36,-.86,2.159),
  nozzle02:bed(3.118,-3.007,3.5,-1.306,-3.812,1,.958),
  sealed25:bed(-8.311,-.201,-5.72,-.85,.092,0),
  open25:bed(-8.311,-.201,-5.72,-.85,.092),
  through25:bed(-6.392,-.047,-22.11,-1.041,1.405),
  coil25:[-35.084,1.402,-3.217,-35.944,.863,-1.522,0,{drain:1}],
  touch25:[-34.571,.95,12.003,-35.037,.244,13.243,0,{drain:1}],
  south25:[-8.518,1.58,15.766,-30.149,-.807,1.556,0,{drain:1}],
  weir25:bed(-27.017,13.475,-27.382,-.126,14.187)
}
export function reel(extended=false){
  const list=[]
  for(const [floor,cameras] of Object.entries(groups)){
    for(const [name,q] of Object.entries(cameras))list.push({name,floor,q})
    if(!extended)continue
    list.push(...details.filter(t=>t.floor===floor))
    if(floor==='L0'){
      const {atDoor,atPipe}=landingRecords(plan.links)
      for(const [name,connector,resume] of [['landingD','D',atDoor],['landingC','C',atPipe]])
        list.push({name,floor,connector,resume})
      for(const [id,which] of Object.entries(interiors)){
        for(const angle of which.split(' ')){
          const {q,steps,flags,clock}=takes[id+'-'+angle]
          list.push({name:id+'_'+angle,floor,q:[...q,0,flags],time:clock,seated:id,steps})
        }
      }
      for(const [name,t] of Object.entries({echo:1,trips:3.31,out:6.08,reveal:6.8,lunge:9.07,snap:9.25,afterimage:9.52,returnOfLight:10.26,window:10.9}))
        list.push({name,floor,q:[5.26,1.58,1.2,19.5,1.4,1.2,0,{tape:1,copy:1}],tick:Math.round(t*60),time:9})
      for(const h of plan.hides){
        const [[x,z]]=h.fronts
        list.push({name:h.id+'In',floor,q:[x,1.58,z,h.x,1.58,h.z],hide:h.id,time:9})
      }
    }
    if(floor==='N+1')list.push({name:'interlockE',floor,connector:'E',
      q:[-7.97035,.3258333,17.04003,-6.492,-.214,17.04003,-1.2541667,{power:1,l0C:1}],time:861})
    if(floor==='P−1')for(const [name,q] of Object.entries(basins))list.push({name,floor,q})
    if(floor==='00')for(const [name,view] of Object.entries(terminal))
      list.push({name,floor,q:[...view,0,{mirror:1,liftDown:+(name!=='hClosed00')}]})
    for(const [name,[tag,origin,...position]] of Object.entries(stairs))
      if(origin===floor)list.push({name,floor,q:[...position,shared],connector:tag})
    if(floor==='B−2')for(const [name,view] of Object.entries(service))
      list.push({name,floor,q:[...view,0,{power:+(name!=='sealedJ')}],connector:'J'})
    if(floor==='H+2'){
      const q=[1.75,1.58,17.63,1.75,1.424,21,0,{mirror:1,liftDown:0}]
      for(const [name,ride,yaw,pitch] of [['carH',0,Math.PI,0],['sillH',33,0,-.54],['roofH',239,1.17,1.16],['panelH',326,-1.018,-.17],['returnH',565,0,-.12]])
        list.push({name,floor,q,connector:'H',ride,yaw,pitch,time:4})
    }
  }
  const names=new Set()
  for(const {name,zoom} of list){
    if(zoom!==undefined&&!(zoom>=1&&zoom<=3.8))throw Error('Unreachable magnification '+name)
    if(names.has(name)||!/^\w+$/.test(name))throw Error('Invalid take '+name)
    names.add(name)
  }
  return list
}
// Serializable, also used by the contact sheet test. Never advances time
// between modes. The clock intentionally matches the incident fixtures.
export async function prepareTake({name,floor,q,connector,tick,hide,ride,yaw,pitch,time=5,zoom,settle=84,trip,resume,seated,steps}){
  const a=window.poolQA
  if(resume)await a.load(resume)
  else await a.place(floor,q.slice(0,6),q[7]||{},time,q[1]-(q[6]||0))
  await a.wait()
  if(seated){
    await a.step(2)
    for(const [n,keys] of steps)await a.step(n,keys)
  }
  if(zoom)await a.step(settle,{zoom,crouch:q[1]-(q[6]||0)<1.1})
  if(tick||hide||ride!==undefined||trip){
    await a.step(2)
    await a.step(1,{use:true})
    if(trip){await a.wait();await a.step(trip)}
    if(tick)await a.step(tick)
    if(hide)await a.step(150,{use:true})
    if(ride!==undefined){await a.wait();await a.step(ride);a.point({yaw,pitch});await a.step(1)}
    await a.wait()
  }
  const s=a.draw('clean')
  if(seated){
    const clip=s.clip
    if((steps.length?clip.hide:clip.action)!==seated)throw Error(name+' seat')
    if(q[7].l0Chase&&(!clip.hidden||!clip.porter?.visible||clip.stage!=='chase'))throw Error(name+' pursuit')
  }
  if(resume&&(s.time!==resume.elapsed||s.floor!=='L0'||Object.keys(resume.pose).some(k=>Math.abs(resume.pose[k]-s.pose[k])>1e-8)))throw Error(name+' stair resume')
  if(tick&&s.clip?.stage!==(tick<641?'blackout':'window'))throw Error(name+' blackout sequence '+s.clip?.stage)
  if(hide&&(!s.clip?.hidden||s.clip.hide!==hide))throw Error(name+' shelter missed')
  if((trip||ride!==undefined)&&!s.ride)throw Error(name+' car not in motion')
  if(connector&&s.tag!==connector&&name!=='serviceJ')throw Error(name+' missing landing '+s.tag)
  return {programs:s.programs,pass:s.lastPlane,room:s.room,triangles:s.gpu.triangles,calls:s.gpu.calls,active:s.active,stats:s.stats,
    optic:s.optic,pose:s.pose,local:s.local,eye:s.y,tag:s.tag,ground:s.ground,at:s.time,stage:s.clip?.stage??'',samples:s.samples,base:[s.w,s.h]}
}
