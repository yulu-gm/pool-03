// Inspect 08 from the threshold down to the readable side of the staff.
// All coordinates are P−1 floor-local metres. --target can replay the same
// photographs in an older export, without changing the control points.
import {mkdirSync,writeFileSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {launch,errors,local as localUrl} from '../browser.mjs'
import {prepareTake} from '../reel.mjs'
import {groups} from '../cameras.mjs'
import {modules} from '../import.mjs'
import {installMeter} from './linear.mjs'
const args=process.argv.slice(2),names=args.filter(n=>!n.startsWith('--'))
const opt=n=>args.includes('--'+n)
const arg=n=>args.find(v=>v.startsWith('--'+n+'='))?.slice(n.length+3)
const low=opt('low'),win=opt('win'),file=arg('target')||'dist/POOL-03-V7.html'
const folder=arg('out')||'abyss'+(win?'-win':'')+(low?'-low':'')
assert(/^[\w-]+$/.test(folder))
const dir='checks/v7/'+folder
const floor='P−1',group=groups[floor]
const unlocked={power:1,drain:1}
const light=(...q)=>[...q,0,unlocked]
const swim=(x,y,z,u,v,w)=>[x,y,z,u,v,w,y-1.58,{diving:1}]
// Keep the positions of V7H's north entry, waterline, diving inspection
// and drowned sculpture. Capture the same state before and after power.
const shots={
  abyss:group.abyss,dive:group.dive,gauge:group.gauge,rift:group.rift,gsign:group.gsign,egress08:group.egress08,
  entry08:[-20,1.58,-17.85,-20.9,1.61,-40],
  gallery08:[-6.671,1.58,-25.871,-7.0,1.356,-36.7],
  hook08:[-6.87,.941,-26.41,-7.752,.109,-26.78],
  line08:[-7.493,1.126,-26.892,-14.71,-.154,-31.628],
  loop08:swim(-14.62,.098,-33.892,-15.89,-.133,-36.114),
  tip08:swim(-17.11,.10,-38.31,-15.63,.12,-36.14),
  tail08:swim(-16.411,-2.234,-39.986,-16.27,-2.621,-38.67),
  hitch08:swim(-16.034,-.927,-38.619,-16.09,-.581,-36.575),
  restraint08:swim(-14.06,-1.818,-35.48,-15.52,-1.72,-37.27),
  stone08:swim(-22.53,-5.208,-30.37,-23.15,-5.87,-40.181),
  hand08:swim(-15.15,-4.29,-31.275,-15.93,-3.092,-37.054),
  collar08:swim(-20.411,-10.823,-36.142,-22.213,-9.471,-39.237),
  base08:swim(-21.932,-21.779,-33.627,-23.411,-22.134,-42.22),
  bed08:swim(-20.856,-22.418,-29.814,-21.118,-22.961,-37.106),
  shaft08:swim(-30.89,-17.1,-31.74,-21.234,-10.481,-40.382),
  staff08:swim(-10.367,-1.44,-39.332,-8.26,-.921,-39.363),
  metre08:swim(-9.859,-6.28,-39.637,-8.292,-6.36,-39.363),
  mid08:swim(-13.072,-10.343,-38.239,-8.403,-11.913,-39.562),
  deep08:swim(-10.412,-22.398,-39.532,-8.441,-23.113,-39.326),
  lamp08:swim(-11.172,-7.937,-37.223,-8.145,-8.245,-37.071),
  over08:[-6.891,1.572,-40.573,-7.745,1.352,-39.462],
  behind08:[-7.428,1.58,-41.269,-7.597,1.21,-39.278],
  card08:[-6.834,1.314,-39.13,-7.333,1.34,-39.363],
  socket08:[-6.91,.943,-39.084,-7.315,.176,-38.956],
  idle08:group.rift.slice(0,6),
  handle08:[-6.016,1.237,-40.298,-5.47,1.067,-40.212],
  circuit08:[-6.105,1.574,-40.723,-5.397,1.544,-40.688],
  knob08:light(-6.016,1.237,-40.298,-5.47,1.067,-40.212),
  brass08:light(-5.93,1.223,-40.592,-5.463,1.065,-40.225),
  reveal08:light(-6.046,1.529,-39.177,-5.412,1.381,-40.368),
  side08:light(-5.873,1.592,-41.745,-5.305,1.738,-40.576),
  hinge08:light(-5.861,1.769,-41.495,-5.381,1.911,-41.328),
  skirt08:[-6.582,.931,-40.461,-5.653,.154,-40.69],
  sill08:light(-6.582,.931,-40.461,-5.653,.154,-40.69),
  guard08:light(-7.307,.943,-40.74,-6.823,0,-40.74),
  beam08:light(-6.803,1.301,-42.8,-5.636,.141,-40.327),
  across08:light(-35.123,1.58,-38.371,-7.04,.871,-40.2),
  escape08:light(-6.624,1.548,-42.799,-6.578,1.384,-39.9),
  away08:[-6.732,1.58,-52.417,-32.843,1.345,-19.704]
}
if(opt('camera-list')){console.log(JSON.stringify(shots));process.exit()}

const {build,measure,frame,physics,poolActions,diveLadders,waters,layout,charts,gap,markerPath,segments,clearRungs}=await modules(`
  export {gap08 as gap} from './src/v7/main/pools/return-light'
  export {markerPath,segments} from './src/v7/main/pools/marker-path'
  export {clearRungs} from './src/v7/main/pools/climb'
  export {measure} from './src/v7/shared/survey'
  export {frame} from './src/v7/shared/world'
  export {physics} from './src/v7/shared/physics'
  export {build,poolActions,diveLadders,waters} from './src/v7/main/pools'
  export {layout} from './src/v7/shared/print-layout'
  export {charts} from './src/v7/shared/charts'
`)
const f=frame(floor),survey=measure(build),metric=charts(survey)
const marks=[...new Map(survey.parts.filter(p=>p.mat.mark).map(p=>[p.mat.mark.key,p.mat.mark])).values()]
const sheet=layout(marks,low)
const pixelCount=marks.reduce((s,p)=>s+p.w*p.h,0)
const toWorld=([x,y,z])=>f.pose({x,y,z,yaw:0,pitch:0})
const rig=await physics()
const near=(a,b)=>Math.abs(a-b)<1e-5
const path=markerPath()
const links=segments(path)
const basin=waters.abyss
function construction(){
  const {parts,solids,joints}=survey
  const pose=f.world(-20.9,0,-37.08)
  assert(pose.every((n,i)=>near(n,[-22.1,-5.45,-51.48][i])))
  assert.equal(basin.level-basin.bottom,24)
  const boxes=parts.map(p=>{
    const m=p.matrix.elements,[x,y,z]=m.slice(12,15)
    const [w,h,d]=[0,4,8].map(i=>Math.hypot(m[i],m[i+1],m[i+2]))
    return {p,x,y,z,w,h,d}
  })
  const scale=boxes.filter(b=>near(Math.abs(b.x+8.25),.095)&&near(b.d,.012))
  assert.equal(scale.length,2*(26+25*4))
  for(let i=-5;i<=120;i++){
    const major=i%5===0,y=basin.level-.2*i
    const ticks=scale.filter(b=>near(b.y,y+(major?.026:0))&&near(b.h,major?.052:.038))
    assert.equal(ticks.length,2,'graduation '+i)
    if(major)assert(ticks.every(v=>near(v.w,1.063)))
  }
  const labels=boxes.filter(b=>near(b.w,.534)&&near(b.h,.36)&&near(Math.abs(b.x+8.25),.092))
  assert.equal(labels.length,18)
  for(let i=0;i<=24;i+=3){
    const name='pool:wall:'+String(i).padStart(2,'0')+'#'
    const pair=labels.filter(b=>b.p.mat.mark.key.startsWith(name)&&near(b.y,basin.level-i+(i===24?.34:-.293)))
    assert.equal(pair.length,2)
    assert.notEqual(pair[0].x,pair[1].x)
  }
  const slots=boxes.filter(b=>joints[b.p.moving]?.key==='waterdoor')
  assert.equal(slots.length,4)
  for(const [i,{p,x,z,w,h,d}] of slots.entries()){
    assert(p.mat.emit===gap.output&&p.mat.color===gap.tint)
    assert(near(x-d*.5,gap.x-gap.reveal))
    if(i<2)assert(near(w,.012)&&near(Math.abs(z-gap.z),.659)&&near(h,2.342))
    else assert(near(w,1.33)&&near(h,i===2?.011:.027))
  }
  const spalls=boxes.filter(b=>b.p.geometry?.type==='DodecahedronGeometry'&&b.y< -22)
  assert.equal(spalls.length,36)
  for(const b of spalls)assert(near(b.y-b.h/2,basin.bottom-.037))
  const drums=boxes.filter(b=>b.p.geometry?.type==='CylinderGeometry'&&b.y< -22&&b.w>4.7)
  for(const n of [-23.42,-17.9]){
    const beds=drums.filter(b=>near(b.x,n)).sort((a,b)=>a.y-b.y)
    assert.equal(beds.length,n===-23.42?7:5)
    for(let i=1;i<beds.length;i++){
      const p=beds[i-1],q=beds[i]
      assert(near(p.y+p.h/2,q.y-q.h/2),'floating joint')
    }
  }
  assert.equal(solids.filter(b=>b.id==='08-float').length,links.length)
  const buoys=boxes.filter(b=>b.p.geometry?.type==='LatheGeometry'&&b.y<0&&near(b.p.geometry.parameters.points.at(-1).y,-.114))
  assert.equal(buoys.length,36)
  return {scale:scale.length,labels:labels.length,slots:slots.length,spalls:spalls.length,buoys:buoys.length}
}

// Probe the exact chords rendered by TubeGeometry against the actual hand
// triangles. A chord through a finger is not a rope falling into the pool.
function clearance(){
  const hand=survey.parts.find(p=>p.geometry?.userData.lightFace===4&&p.geometry.type==='BufferGeometry'&&p.geometry.boundingBox.min.y< -22)
  const cord=survey.parts.find(p=>p.geometry?.type==='TubeGeometry'&&p.geometry.parameters.tubularSegments===170)
  const {path,radius,tubularSegments}=cord.geometry.parameters
  const skin=hand.geometry,p=skin.attributes.position,ix=skin.index.array
  const transform=hand.original.clone().invert().multiply(cord.original)
  const v=()=>new T.Vector3(),a=v(),b=v(),c=v(),u=v(),q=v(),n=v(),pt=v()
  const triangle=new T.Triangle(a,b,c)
  let min=100,at
  for(let i=0;i<tubularSegments;i++){
    const left=path.getPointAt(i/tubularSegments),right=path.getPointAt((i+1)/tubularSegments)
    for(let j=0;j<5;j++){
      pt.lerpVectors(left,right,j/5).applyMatrix4(transform)
      if(pt.x>8.9)continue
      let distance=1,signed=1
      for(let k=0;k<ix.length;k+=3){
        a.fromBufferAttribute(p,ix[k])
        if(Math.abs(a.y-pt.y)>.81||Math.abs(a.z-pt.z)>.81||Math.abs(a.x-pt.x)>.81)continue
        b.fromBufferAttribute(p,ix[k+1]);c.fromBufferAttribute(p,ix[k+2])
        triangle.closestPointToPoint(pt,u)
        const d=pt.distanceTo(u)
        if(d<distance){
          distance=d
          signed=d*Math.sign(q.copy(pt).sub(u).dot(triangle.getNormal(n)))
        }
      }
      if(signed<min){min=signed;at=(i+j/5)/tubularSegments}
    }
  }
  assert(min>radius&&min<radius+.013,'rope to hand: '+min)
  return {at,distance:min,radius,gap:min-radius}
}

const pose=(x,z,y=-1.48)=>toWorld([x-20.9,y,z-37.08])
const local=p=>f.pose(p,true)
const rounded=p=>p.map(v=>+v.toFixed(5))
const room=p=>[p.x-20.9,p.y,p.z-37.08]
// Compare the exact same world twice, excluding only the new rope links
// in one copy. No blanket offset is permitted in a valid swimming save.
async function migrated(){
  const old=await physics()
  const result={valid:0,restored:0,unchanged:0,min:1,max:0,positions:[]}
  try{
    old.add(floor,{...survey,solids:survey.solids.filter(b=>b.id!=='08-float')})
    old.sync({})
    for(const [i,r]of links.entries()){
      const q={section:i,centre:rounded(room(r)),valid:0,moved:0}
      result.positions.push(q)
      for(const v of [-.43,-.35,-.26,-.2,-.11,-.08,0,.06,.13,.245,.3,.37,.425])
        for(const u of [-.29,-.15,0,.15,.27])
          for(const y of [-1.48,-1.53,-1.64,-1.78,-1.89,-1.93,-1.98,-2.03,-2.08,-2.12]){
            const x=r.x+Math.cos(r.yaw)*u+Math.sin(r.yaw)*v,z=r.z+Math.cos(r.yaw)*v-Math.sin(r.yaw)*u
            if(x-20.9>basin.r-.36)continue
            const world=pose(x,z,y)
            world.yaw=.967;world.pitch=-.812
            if(!old.canStand(world))continue
            result.valid++;q.valid++
            const p=local(world),save={...p}
            const blocked=!rig.canStand(world)
            assert(!clearRungs(p,false))
            assert.deepEqual(p,save)
            assert.equal(clearRungs(p,true),blocked,'incorrect migration '+[i,u,v,y])
            if(!blocked){
              result.unchanged++
              assert.deepEqual(save,p)
              continue
            }
            const gap=save.y-p.y
            assert(gap>.0&&gap<.65)
            assert.deepEqual({...save,y:p.y},p)
            assert(rig.canStand(f.pose(p)),'stuck after restore')
            assert(!clearRungs(p,true),'changed on second load')
            q.moved++
            if(i===9&&u===0&&v===0&&y===-1.48)result.example={from:save,to:p}
            if(gap<result.min){result.min=gap;result.shortest={from:save,to:p}}
            if(gap>result.max){result.max=gap;result.longest={from:save,to:p}}
            result.restored++
          }
    }
    assert(result.restored>5000&&result.unchanged>5000)
    return result
  }finally{old.dispose()}
}

function manoeuvre(){
  const swim=(q,x,y,z)=>rig.swim(q,-x,y,z)
  const result={stops:0,slides:0,crossings:0,minimum:1,maximum:0,points:[]}
  const valid=q=>{
    assert(rig.canStand(q))
    assert(!clearRungs(local(q),true),'valid swimming save moved')
  }
  // The last two pairs abut the submerged fingers. Do not try to swim
  // through the stone. Test the open spans from both sides and slide in
  // both directions with a simultaneous input into the float.
  for(let i=0;i<16;i++){
    const r=links[i+2]
    const tx=Math.cos(r.yaw),tz=-Math.sin(r.yaw)
    for(const sign of [1,-1]){
      const x=sign*tz,z=-sign*tx
      const q=pose(r.x+x,r.z+z)
      const start=local(q),cx=r.x-20.9,cz=r.z-37.08
      const dist=p=>(local(p).x-cx)*x+(local(p).z-cz)*z
      valid(q)
      swim(q,-1.19*x,0,-1.19*z)
      const stop=dist(q)
      valid(q)
      assert(stop>.399&&stop<.44,'float stop '+[i,sign,stop])
      result.stops++
      result.minimum=Math.min(stop,result.minimum)
      result.maximum=Math.max(stop,result.maximum)
      for(const side of [-1,1]){
        const v={...q}
        swim(v,side*tx*.204-.06*x,0,side*tz*.204-.06*z)
        const slide=(local(v).x-local(q).x)*tx+(local(v).z-local(q).z)*tz
        assert(slide*side>.165&&dist(v)>.397,'slip '+[i,side,sign,slide,dist(v)])
        valid(v);result.slides++
      }
      swim(q,0,-.98,0)
      assert(local(q).y< -2.409,'dive')
      swim(q,-.42*x,0,-.42*z)
      const mid={...q}
      swim(mid,0,.98,0)
      valid(mid)
      assert(local(mid).y< -1.94,'pass through underside')
      swim(mid,0,-.466,0)
      assert(local(mid).y< -2.37,'stuck beneath float')
      swim(q,-1.01*x,0,-1.01*z)
      assert(dist(q)<-.89,'trapped below')
      swim(q,0,.98,0)
      valid(q)
      assert(Math.abs(local(q).y+1.48)<.002,'resurface '+[i,sign,local(q).y])
      result.crossings++
      result.points.push({i,sign,start,end:local(q)})
    }
  }
  // Press into the two re-entrant corners where the last floats meet
  // the stone, then sink and back out around the same side. A player can
  // reverse out even when pressing diagonally against both colliders.
  result.corners=[]
  for(const x of [4.641,4.751,5.76,5.84,6.134]){
    const q=pose(x,3.3),side=x>5?1:-1
    valid(q)
    swim(q,0,0,-2.25)
    swim(q,-side*1.27,0,-1.34)
    valid(q)
    const contact=local(q)
    swim(q,0,-1.25,0)
    assert(local(q).y< -2.72)
    swim(q,side*1.22,0,1.86)
    swim(q,0,1.25,0)
    valid(q)
    assert(Math.abs(local(q).y+1.48)<.002)
    result.corners.push({x,contact,end:local(q)})
  }
  for(const x of [13,13.05,13.19,13.3,13.5]){
    const p=pose(x,11,0)
    for(const dz of [-2,2]){
      const z=p.z
      rig.move(p,0,dz)
      assert(Math.abs(p.z-z-dz)<.041,'coping blocked')
      assert(Math.abs(local(p).y)<.01)
    }
  }
  return result
}

const checks={build:construction(),rope:clearance()}
console.log(checks)
try{
  rig.add(floor,survey);rig.sync({})
  checks.saves=await migrated()
  checks.swim=manoeuvre()
  console.log('restores',checks.saves.restored,checks.saves.valid,checks.saves.min,checks.saves.max,'crossings',checks.swim.crossings)
  for(const [name,q] of Object.entries(shots)){
    const v=toWorld([q[0],q[6]||0,q[2]])
    assert(rig.canStand(v),name+' camera in collider')
    if(!q[7]?.diving)assert(rig.support(v.x,v.y,v.z),name+' unsupported')
    else assert(q[6]>=waters.abyss.bottom&&q[6]<=-1.48,name+' depth')
  }
}finally{rig.dispose()}
console.log(Object.keys(shots).length,'poses',survey.parts.length,'parts',metric.width,metric.height,metric.checksum,'sheet',sheet.w,sheet.h,sheet.scale,pixelCount)
if(!['images','play','loss','profile','measure','compile','cull'].some(opt))process.exit()
mkdirSync(dir,{recursive:true})
writeFileSync(dir+'/cameras.json',JSON.stringify(shots))
const report={file,checks,bytes:statSync(file).size,shots:{},light:[metric.width,metric.height,metric.checksum],print:[sheet.w,sheet.h,sheet.scale]}
// E, walk, swim and save/load all go through the shipped controller.
// Only the initial placements and the deliberately old pose are injected.
async function play({points,example,targets,ladder}){
  const a=window.poolQA
  let s,ticks=0,frames=0,metres=0
  const verify=(ok,msg)=>{
    if(!ok)throw Error(msg+' '+JSON.stringify([s.room,s.local,s.prompt,s.caption]))
  }
  async function step(count=1,input={},draw=false){
    const p=s.local,f=s.floor
    s=await a.step(count,input,draw)
    if(f===s.floor)metres+=Math.hypot(s.local.x-p.x,s.local.y-p.y,s.local.z-p.z)
    verify(!s.lost,'lost WebGL')
    ticks+=count
    if(draw)frames+=count
  }
  async function start(q,flags={}){
    await a.place('P−1',q,flags,5)
    s=await a.wait();a.draw('dv')
    await step(4)
  }
  async function aim(x,y,z){
    const u=x-s.local.x,v=z-s.local.z
    await step(1,{dx:s.pose.yaw-Math.atan2(u,-v),dy:s.pose.pitch-Math.atan2(y-s.local.y-s.y,Math.hypot(u,v))})
    await step(1,{},true)
  }
  async function use(at,label,n){
    await step(2);await aim(...at)
    verify(s.prompt.includes(label)||s.caption.includes(label),label+' missing')
    await step(n,{use:true});await step(2)
  }
  async function walk(...points){
    for(const [x,z] of points){
      let previous=Infinity,bad=0
      for(;;){
        const u=x-s.local.x,v=z-s.local.z,d=Math.hypot(u,v)
        if(d<.078)break
        if(previous-d>.003)bad=0
        else if(++bad>52)verify(false,'stuck walking')
        previous=d
        await step(1,{sprint:true,forward:Math.min(1,d*1.88),dx:s.pose.yaw-Math.atan2(u,-v),dy:s.pose.pitch},ticks%41===0)
      }
    }
    await step(14)
  }
  async function saveRoundtrip(){
    const save=a.save(),before=s.pose
    verify(save,'save unavailable')
    await a.load(save)
    s=await a.wait()
    verify(['x','y','z','pitch','yaw'].every(k=>Math.abs(s.pose[k]-before[k])<.00001),'new save was changed')
    verify(s.flags.diving,'swim flag missing')
    return s.local
  }
  const tours=[]
  for(const flags of [{},{power:1},{drain:1},{power:1,drain:1}]){
    const open=!!(flags.power&&flags.drain)
    await start([-20.019,1.58,-11.52,-20,1.58,-17.9],flags)
    await walk([-20,-19.203],[-6.77,-19.284],[-6.77,-39.36])
    await use(targets.gauge,'08 号',32)
    verify(s.flags.deep,'inspection not recorded')
    await walk([-6.77,-40.44])
    await aim(...targets.waterdoor)
    const action=s.prompt,motion=s.motion.waterdoor||0
    verify(action.includes(open?'门缝':'泵房'),action+' wrong action')
    verify(open===!!motion,'slot/state mismatch')
    await step(62,{use:true});await step(18)
    s=await a.wait();a.draw('clean')
    verify(s.room===(open?'linen':'abyss'),'wrong destination')
    verify(s.flags.deep,'log lost during transition')
    tours.push({flags,action,motion,room:s.room})
  }
  const [x,y,z]=ladder.deck,at=[x,-.08,-20.94]
  await start([x,y+1.58,z,...at])
  await use(at,'下水',35);await step(115)
  verify(s.flags.diving,'ladder failed')
  await step(92,{crouch:true,sprint:true})
  verify(s.under&&s.local.y< -6,'failed dive')
  const submerged=await saveRoundtrip()
  await step(120,{rise:true,sprint:true})
  verify(!s.under,'failed ascent')
  await use(at,'上岸',34);await step(115)
  verify(!s.flags.diving&&s.ground,'failed exit')
  const from=example.from
  await start([from.x,from.y+1.58,from.z,from.x,from.y+1.58,from.z-1],{diving:1})
  verify(Math.abs(s.local.y-example.to.y)<.0001,'legacy depth')
  const rescued=await saveRoundtrip()
  const crossings=[]
  for(const {i,sign,start:p,end:q} of points){
    await start([p.x,p.y+1.58,p.z,q.x,p.y+1.58,q.z],{diving:1})
    const len=Math.hypot(p.x-q.x,p.z-q.z)
    const u=(q.x-p.x)/len,v=(q.z-p.z)/len
    const travel=()=>u*(s.local.x-p.x)+v*(s.local.z-p.z)
    await step(45,{forward:1})
    const stop=travel()
    verify(stop>.45&&stop<.68,'surface collision')
    await saveRoundtrip()
    // Slip along the line while keeping pressure against the floats.
    await step(10,{forward:.42,right:sign})
    const slip=Math.abs(v*(s.local.x-p.x)-u*(s.local.z-p.z))
    verify(slip>.076,'failed to slide')
    await step(24,{crouch:true})
    verify(s.local.y< -2.35&&s.under,'cannot submerge')
    await step(13,{forward:1})
    await step(32,{rise:true})
    verify(s.local.y< -1.91,'crossed upward through rope')
    await saveRoundtrip()
    await step(20,{crouch:true})
    await step(27,{forward:1})
    await step(41,{rise:true})
    verify(!s.under&&s.local.y> -1.481&&travel()>1.48,'trapped by float')
    await saveRoundtrip()
    a.draw('dv')
    crossings.push({i,sign,stop,slip,end:travel()})
  }
  return {ticks,frames,metres,tours,submerged,rescued,crossings}
}

async function leakage({q,guard}){
  const a=window.poolQA
  const patches={
    slot:[470,409,493,420],near:[470,422,493,429],mid:[470,452,493,469],
    far:[470,705,493,759],wall:[938,114,1080,171],leaf:[328,105,639,264]
  }
  const readings={}
  for(const [id,flags]of Object.entries({off:{},power:{power:1},drain:{drain:1},on:{power:1,drain:1}})){
    await a.place('P−1',q.slice(0,6),flags,5,q[1])
    await a.wait()
    const s=a.draw('clean')
    const light=window.inspectLight(patches)
    readings[id]={...light,calls:s.gpu.calls,triangles:s.gpu.triangles,programs:s.programs}
  }
  for(const [id,flags]of Object.entries({outsideOff:{},outsideOn:{power:1,drain:1}})){
    await a.place('P−1',guard.slice(0,6),flags,5,guard[1])
    await a.wait();a.draw('clean')
    readings[id]=window.inspectLight({boundary:[118,617,1032,814]})
  }
  return readings
}

function compare(){
  const a=window.poolQA,screen=document.getElementById('screen')
  const gl=screen.getContext('webgl2'),n=screen.width*screen.height
  const sample=enabled=>{
    a.culling(enabled)
    const state=a.draw('clean'),pixels=new Uint8Array(4*n)
    gl.readPixels(0,0,screen.width,screen.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    return {pixels,triangles:state.gpu.triangles,samples:state.samples}
  }
  const x=sample(false),y=sample(true)
  let strong=0,mass=0,max=0
  for(let i=0;i<4*n;i+=4){
    let d=0
    for(let k=0;k<3;k++)d=Math.max(d,Math.abs(x.pixels[i+k]-y.pixels[i+k]))
    if(d>1)strong++
    mass+=d
    max=Math.max(d,max)
  }
  return {strong,mass,max,n,samples:x.samples,before:x.triangles,after:y.triangles}
}

async function profile(q){
  const a=window.poolQA
  await a.place('P−1',q.slice(0,6),q[7]||{},5,q[1]-(q[6]||0))
  await a.wait()
  const yaw=a.draw('dv').pose.yaw
  let previous,calls=0,triangles=0,programs=0,planes=0
  const intervals=[],submissions=[],views={}
  for(let i=0;i<112;i++){
    const frame=await new Promise(requestAnimationFrame),t=performance.now()
    a.point({yaw:yaw+.466*Math.sin(i*Math.PI/32)})
    const s=await a.step(1,{},true)
    if(s.lost||s.passCount>1)throw Error('invalid pan')
    if(i>=16){
      intervals.push(frame-previous);submissions.push(performance.now()-t)
      calls=Math.max(calls,s.gpu.calls);triangles=Math.max(triangles,s.gpu.triangles)
      programs=Math.max(programs,s.programs)
      planes+=s.passCount
      if(s.passCount)views[s.lastPlane]=(views[s.lastPlane]||0)+1
    }
    previous=frame
  }
  function stats(a){
    a.sort((x,y)=>x-y)
    return [a[48],a[91],a[95]].map(n=>+n.toFixed(2))
  }
  return {frames:intervals.length,calls,triangles,planes,views,programs,frameMs:stats(intervals),submitMs:stats(submissions)}
}

async function loss(q){
  const a=window.poolQA,gl=document.querySelector('#screen').getContext('webgl2')
  const ext=gl.getExtension('WEBGL_lose_context')
  if(!ext)throw Error('context loss extension unavailable')
  await a.place('P−1',q.slice(0,6),q[7]||{},5,q[1]-(q[6]||0))
  await a.wait()
  const initial=a.draw('clean'),before=a.image(),start=performance.now()
  gl.canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),157),{once:true})
  ext.loseContext()
  while(a.state().recoveries===initial.recoveries||gl.isContextLost()||a.state().lost){
    if(performance.now()-start>36000)throw Error('restore timeout')
    await new Promise(requestAnimationFrame)
  }
  const s=a.draw('clean')
  return {same:before===a.image(),local:s.local,before:initial.local,room:s.room,flags:s.flags,
    count:s.recoveries-initial.recoveries,programs:s.programs,ms:Math.round(performance.now()-start)}
}

// Time only synchronous portions of the public WebGL calls. Do not
// introduce gl.finish or extra status reads that would stall the GPU.
function compileMeter(){
  const gl=WebGL2RenderingContext.prototype
  const times=window.programTimes={}
  for(const key of ['compileShader','linkProgram','getProgramParameter','getShaderParameter']){
    const original=gl[key],entry=times[key]={calls:0,sum:0,peak:0}
    gl[key]=function(...args){
      const t=performance.now(),value=original.apply(this,args),dt=performance.now()-t
      entry.calls++
      entry.sum+=dt;entry.peak=Math.max(entry.peak,dt)
      return value
    }
  }
}

const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true,deviceScaleFactor:1})
  const faults=errors(page)
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{value:'Win32'}))
  if(opt('compile'))await page.addInitScript(compileMeter)
  const t=Date.now()
  await page.goto(localUrl(file)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:30000})
  report.browser=browser.version()
  report.launch=Date.now()-t
  await page.evaluate(installMeter)
  if(opt('compile')){
    report.compilation=await page.evaluate(async q=>{
      const a=poolQA,start=performance.now(),gl=document.querySelector('#screen').getContext('webgl2')
      const parallel=!!gl.getExtension('KHR_parallel_shader_compile')
      const multi=!!gl.getExtension('WEBGL_multi_draw')
      const initial=a.state().programs
      const before=structuredClone(window.programTimes)
      await a.place('P−1',q.slice(0,6),q[7],5,q[1]);await a.wait()
      const s=a.draw('dv')
      return {parallel,multi,initial,final:s.programs,toPoolMs:performance.now()-start,before,after:window.programTimes}
    },shots.sill08)
    console.log('bridge',report.launch,'ms, compile',JSON.stringify(report.compilation))
  }
  for(const n of names)assert(shots[n],n+' missing shot')
  if(opt('images')||opt('cull'))for(const [name,q] of Object.entries(shots)){
    if(names.length&&!names.includes(name))continue
    const sample=await page.evaluate(prepareTake,{floor,name,q})
    if(!arg('target'))assert.equal(sample.stats.find(l=>l.checksum===metric.checksum)?.checksum,metric.checksum,'stale bake')
    assert.equal(sample.room,'abyss')
    report.shots[name]=sample
    if(opt('cull')){
      const r=sample.cull=await page.evaluate(compare)
      assert(r.max<=1||r.samples>1&&r.strong<=.0001*r.n&&r.max<=48&&r.mass<=.00035*r.n,
        'clipping '+name+' '+JSON.stringify(r))
    }
    if(opt('images'))for(const mode of opt('one')?['clean']:['clean','dv','clay']){
      const {pose,time,png}=await page.evaluate(mode=>{
        const s=poolQA.draw(mode)
        return {pose:s.pose,time:s.time,png:mode==='dv'?null:poolQA.image()}
      },mode)
      assert.deepEqual([pose,time],[sample.pose,sample.at])
      const data=png?Buffer.from(png.split(',')[1],'base64'):await page.screenshot()
      writeFileSync(dir+'/'+name+'-'+mode+'.png',data)
    }
    console.log(name,sample.calls,sample.triangles,sample.programs)
    assert.deepEqual(faults,[])
  }
  if(opt('measure')){
    report.measure=await page.evaluate(leakage,{q:shots.sill08,guard:shots.guard08})
    const {off,power,drain,on}=report.measure
    const delta=k=>on.patch[k].rgb.map((n,i)=>+(n-off.patch[k].rgb[i]).toFixed(5))
    report.gain=Object.fromEntries(Object.keys(on.patch).map(k=>[k,delta(k)]))
    console.log('gain',report.gain,'programs',off.programs,on.programs)
    if(!arg('target')){
      for(const m of [power,drain])assert.deepEqual(m.patch,off.patch)
      assert.equal(on.programs,off.programs)
      assert.equal(on.hot,0)
      const {slot,near,mid,far,leaf,wall}=report.gain
      assert(slot[0]>.02)
      assert(near[0]>.006&&near[0]>near[1]&&near[1]>near[2])
      assert(near[0]>mid[0]&&mid[0]>far[0])
      assert(far.every(x=>Math.abs(x)<.012))
      assert.deepEqual(report.measure.outsideOff.patch,report.measure.outsideOn.patch)
      assert(leaf.concat(wall).every(x=>Math.abs(x)<.00001))
    }
  }
  if(opt('profile')){
    report.profile={}
    for(const id of ['sill08','gsign','tip08','stone08','deep08','away08']){
      const result=await page.evaluate(profile,shots[id])
      report.profile[id]=result
      console.log('profile',id,JSON.stringify(result))
      if(!arg('target')){
        assert(result.triangles<378000,id)
        assert(result.programs<=18,id)
        if(id==='sill08'||id==='deep08')assert.equal(result.planes,0)
      }
    }
  }
  if(opt('loss')){
    report.recovery={}
    for(const name of ['sill08','loop08']){
      const r=await page.evaluate(loss,shots[name])
      report.recovery[name]=r
      console.log('restore',name,r.same,r.ms)
      assert.deepEqual(r.local,r.before)
      assert.equal(r.room,'abyss')
      assert.equal(r.count,1)
      assert(r.same)
      for(const key in shots[name][7])assert(r.flags[key])
    }
  }
  if(opt('play')){
    report.play=await page.evaluate(play,{
      points:checks.swim.points.filter(p=>[2,7,12].includes(p.i)),
      example:checks.saves.example,targets:poolActions,ladder:diveLadders[0]
    })
    console.log('play',report.play.ticks,report.play.metres,report.play.crossings.length)
  }
  assert.deepEqual(faults,[])
}finally{
  writeFileSync(dir+'/report.json',JSON.stringify(report,null,2))
  await browser.close()
}
