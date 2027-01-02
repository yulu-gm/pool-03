// All paths, sight rays and concealment use the finished M2 fixtures.
import assert from 'node:assert/strict'
import { BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Joinery } from '../../../src/galleria/kit.ts'
import { prep } from '../../../src/v7/mall/upper/foyer/prep.ts'
import { lockerLeaf } from '../../../src/v7/mall/upper/foyer/shelters.ts'
import { upperGeometry } from '../../../src/v7/mall/upper/geometry.ts'
import { upperSite } from '../../../src/v7/mall/upper/solids.ts'
import { upperGame } from '../../../src/v7/mall/upper/game.ts'
import { duration } from '../../../src/v7/mall/upper/show.ts'
import { upperViews, lens } from '../../../src/v7/mall/upper/views.ts'
import { rooms, roomAt, chases, hides, anchors } from '../../../src/v7/mall/upper/plan.ts'
import { staticSurvey } from '../../../src/v7/mall/solids.ts'
import { WALKER } from '../../../src/v7/shared/space.ts'
import { fresh, deserialize } from '../../../src/v7/shared/save.ts'

const data=staticSurvey()
for(const _ of upperGeometry(new Joinery(()=>{}),data.survey)){}
const pos=p=>[p.x,p.z],gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const door=(a,b)=>pos(rooms.find(r=>r.id===a).doors.find(d=>d.o===b))
const frames={total:0,stalking:0,inside:0,treads:0,walked:0}
function visit(pose,dt=1/30,flags={},via,progress={}){
  const save=fresh(pose,flags), p=save.pose, map=upperSite(data)
  Object.assign(save.areas.mall,progress)
  const sounds=[], messages=[]
  const ctx={save,emit:x=>sounds.push({...x,time:frame.time,film:!!save.flags.film}),
    message:x=>messages.push(x)}
  const game=upperGame(ctx,map,map.set), {state:s,gate}=game
  const frame={pose:p,dt,time:0,eye:WALKER.eye,active:true,flash:0,clay:false,speed:0}
  game.entered(via)
  function tick(speed=0) {
    const was=s.hunter.visible,before=pos(s.hunter),old=map.height(...before)
    frame.speed=speed
    frame.time+=dt
    frame.eye=WALKER.eye
    game.update(frame)
    frames.total++
    for(const v of [s.pressure,s.loss,s.blackout,s.angle,s.circuit.drop,gate.dim,gate.shutter])
      assert(v>=0&&v<=1.001,'invalid envelope '+v)
    const hit=map.ground.hit(p.x,p.z,p.y,frame.eye<.93?.80:WALKER.height)
    assert(!hit,'operator at '+pos(p)+' contacts '+hit?.id+' at '+frame.time+' eye '+frame.eye)
    assert(Number.isFinite(map.ground.floor(p.x,p.z,p.y)))
    if(s.cover)frames.inside++
    if(s.cover || s.phase!=='idle' || gate.time>=0)assert(!game.canSave())
    const h=s.hunter
    if(h.visible){
      frames.stalking++
      const point=pos(h),y=map.height(...point)
      const blocked=map.ground.hit(...point,y,2.1,.316)
      assert(!blocked,'hunter at '+point+' contacts '+blocked?.id+' at '+frame.time)
      assert.equal(map.ground.floor(...point,y),y)
      if(was){
        assert(gap(point,before)<=3.601*dt,'actor teleported')
        let step=old
        const n=Math.ceil(gap(point,before)/.025)
        for(let i=1;i<=n;i++){
          const x=before[0]+(point[0]-before[0])*i/n,z=before[1]+(point[1]-before[1])*i/n
          const next=map.ground.floor(x,z,step)
          assert(Number.isFinite(next)&&Math.abs(next-step)<=WALKER.step+.0001)
          if(next!==step)frames.treads++
          assert(!map.ground.hit(x,z,next,2.1,.316))
          step=next
        }
      }
      assert(Number.isFinite(h.yaw))
      if(process.argv.includes('--trace') && frames.total%20===0)
        console.log(frame.time.toFixed(2),s.phase,'player',pos(p),'hunter',point.map(x=>x.toFixed(2)),roomAt(...point)?.id)
    }
  }
  const until=(test,limit)=>{
    const end=frame.time+limit
    while(!test()&&frame.time<end)tick()
    assert(test(),'timeout at '+frame.time+' '+JSON.stringify(s))
  }
  const wait=t=>{for(let i=0;i<Math.ceil(t/dt);i++)tick()}
  const use=expected=>{
    const a=game.action(p)
    assert.match(a?.label??'',expected,'wrong interaction at '+pos(p)+' got '+a?.label)
    a.run()
  }
  function go(points,speed=4.3){
    for(const end of points){
      const path=map.nav.route(pos(p),end)
      assert(path,'missing path '+[pos(p),end])
      for(const to of path.slice(1)){
        while(gap(pos(p),to)>.0001){
          assert(!game.locked(),'caught on approach to '+to+' operator '+pos(p)+' hunter '+pos(s.hunter))
          const start=pos(p),k=Math.min(1,dt*speed/gap(start,to))
          map.ground.move(p,(to[0]-p.x)*k,(to[1]-p.z)*k)
          const d=gap(start,pos(p))
          assert(d>1e-6,'blocked at '+pos(p))
          frames.walked+=d
          tick(d/dt)
        }
      }
    }
  }
  return {game,s,p,save,map,gate,frame,tick,wait,until,use,go,sounds,messages}
}

for(const [key,p] of Object.entries(upperViews)){
  const map=upperSite(data)
  assert(!map.ground.hit(p.x,p.z,p.y),key)
  assert(Math.abs(map.ground.floor(p.x,p.z,p.y)-p.y)<.001,key)
}
// Test the stamped metal from the inside using the actual single-sided
// triangles. The collision strips alone cannot prove that a player sees
// out, or reject a gap above the uppermost vent.
const ray=new Raycaster(), metal=new MeshBasicMaterial()
// The same bench is a crawl route and a prop close-up. Check the actual
// pressed pan cavity, slots (wood beneath) and rivets from the camera side.
{
  const fixtures=[]
  const kit=new Joinery(({pos,ix})=>{
    const geo=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(pos,3)).setIndex(ix)
    fixtures.push(new Mesh(geo,metal))
  })
  prep(kit)
  kit.group('end')
  function surface(x,z){
    ray.set(new Vector3(x,2.1,z),new Vector3(0,-1,0))
    return ray.intersectObjects(fixtures)[0]?.point.y
  }
  const depth=surface(1.053,.086)-surface(.72,.086)
  assert(depth>.035&&depth<.041,'upper tray has no pressed well')
  kit.place(-.06,1.134,-.051,Math.PI-.48,()=>{
    const over=(x,z)=>{
      const [a,y,c]=kit.here(x,0,z)
      return surface(a,c)-y
    }
    for(let i=0;i<5;i++)for(const z of [.059,.109,.154]){
      const x=(i-2)*.022
      assert(Math.abs(over(x,z))<1e-5,'slot closed or board out of place')
      for(const sign of [-1,1])assert(Math.abs(over(x+sign*.007,z)-.0026)<1e-5,'blade lifted')
    }
    for(const z of [-.08,-.138,-.196])assert(over(.001,z)>over(.011,z)+.0005,'missing rivet')
  })
}
const doors=new Map()
for(const h of hides)if(h.kind==='locker'){
  const leaves=[]
  for(const t of [-1,1]){
    const kit=new Joinery(({pos,ix})=>{
      const geo=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(pos,3)).setIndex(ix)
      const mesh=new Mesh(geo,metal)
      mesh.position.set(.546*t,0,.422)
      mesh.updateMatrixWorld()
      leaves.push(mesh)
    })
    kit.dynamic=true
    lockerLeaf(kit,t,h.id)
    kit.group('end')
  }
  function blocked(x,y,yaw=0,pitch=0){
    ray.set(new Vector3(x,y,0),new Vector3(Math.sin(yaw),Math.tan(pitch),Math.cos(yaw)).normalize())
    return ray.intersectObjects(leaves).length>0
  }
  for(const x of [-.274,.274]){
    for(const offset of [-.084,0,.084]){
      ray.set(new Vector3(x+offset,1.484,0),new Vector3(0,0,1))
      const inside=ray.intersectObjects(leaves)[0]?.distance
      assert(Math.abs(inside-(.422+.0165))<1e-6,'number plate through door '+h.id)
    }
    for(const [low,high] of [[.331,.514],[1.61,1.801]]){
      const pitch=(high-low)/6
      for(let i=0;i<6;i++){
        assert(!blocked(x,low+(i+.23)*pitch),'sealed vent '+h.id)
        assert(blocked(x,low+(i+.82)*pitch),'missing metal '+h.id)
      }
      assert(blocked(x,low-.012)&&blocked(x,high+.012),'hole at edge of vent')
    }
  }
  doors.set(h.id,blocked)
}
for(const h of hides)for(const [i,entrance] of h.fronts.entries()){
  for(const dt of [1/60,.08]){
    const a=visit(lens(...entrance,h.x,h.z,1.52),dt)
    assert(a.game.canSave())
    a.use(/躲进|钻进/)
    assert(a.game.locked() && !a.game.action(a.p))
    a.until(()=>a.game.action(a.p),2.5)
    assert(a.s.hidden && !a.s.angle && !a.s.witnessed)
    const locker=h.kind==='locker'
    if(locker){
      assert(Math.abs(a.frame.eye+a.p.y-1.681)<1e-5)
      assert(Math.cos(a.p.yaw-h.a)<-.99)
      const x=(a.p.x-h.x)*Math.cos(h.a)-(a.p.z-h.z)*Math.sin(h.a)
      for(const tilt of [-.012,0,.012]){
        assert(!doors.get(h.id)(x,a.p.y+a.frame.eye,a.p.yaw-h.a-Math.PI,a.p.pitch+tilt),
          'Sight obstructed at the hidden eye in '+h.id)
      }
    } else {
      assert(a.frame.eye<.68&&a.map.ground.hit(...pos(a.p)))
    }
    a.wait(.38)
    const reverse=dt>.07&&!locker
    if(reverse)a.p.yaw+=Math.PI
    a.use(locker?/出柜/:reverse?/退回/:/另一侧/)
    a.until(()=>!a.game.locked(),2.1)
    assert(gap(pos(a.p),reverse?entrance:h.fronts.at(-1-i))<.0001)
    assert(!a.s.hidden && a.game.canSave() && a.frame.eye===WALKER.eye)
  }
}
console.log('M2 clean entry for '+Object.keys(upperViews).length+' views, 6 shelter fronts × 2 frame rates, both table exits')

for(const dt of [1/60,.08]){
  const a=visit(upperViews.cinema,dt)
  a.tick(2)
  assert.equal(a.s.phase,'idle')
  for(const repeat of [false,true]){
    const start=a.frame.time
    a.use(repeat?/重放第三声铃/:/放映试片/)
    const old=a.gate.turn[repeat?0:1]
    assert.equal(a.gate.take,repeat?'repeat':'first')
    assert(!a.game.action(a.p))
    a.wait(1.7)
    assert.equal(a.gate.bells,1)
    assert.equal(!!a.save.flags.film,repeat)
    a.wait(.87)
    assert.equal(a.gate.bells,2)
    assert.equal(!!a.save.flags.film,repeat)
    const frozen=JSON.stringify(a.gate)
    a.game.update({...a.frame,dt:1.1,active:false})
    assert.equal(JSON.stringify(a.gate),frozen)
    a.wait(.65)
    assert.equal(a.gate.bells,3)
    assert(a.save.flags.film && a.gate.dim>.92 && a.gate.light>.60)
    assert.equal(a.gate.turn[repeat?0:1],old)
    assert(a.gate.turn[repeat?1:0]>2.8)
    a.until(()=>a.gate.time<0,duration)
    const sounds=a.sounds.filter(x=>x.sound==='bell' && x.time>start)
    assert.deepEqual(sounds.map(x=>x.film),[repeat,repeat,true])
    for(const [i,v] of sounds.entries())assert(Math.abs(v.time-start-.44-i*1.34)<dt+.0001)
    assert(a.game.canSave()&&a.save.areas.mall.projection)
  }
  assert(a.save.areas.mall.replay)
  assert.equal(a.sounds.filter(x=>x.sound==='projector').length,2)
  assert.equal(a.sounds.filter(x=>x.sound==='pickup').length,2)
  assert.equal(a.s.phase,'idle')
  a.tick(.53)
  assert.equal(a.s.phase,'warning')
  const b=visit(upperViews.cinema,dt)
  b.use(/放映试片/)
  b.wait(2.91)
  b.game.leave()
  assert(!b.save.flags.film && !b.save.areas.mall.projection && b.gate.time<0)
  const c=visit(upperViews.samples,dt)
  c.use(/翻看试拍样片/)
  assert(c.gate.sample>3 && c.save.areas.mall.portrait && !c.save.flags.film)
}
console.log('M2 two 24 fps prints, 3 bells at 0.44 / 1.78 / 3.12, pause, cancellation and wedding print OK')

for(const dt of [1/60,.08]){
  // Reproduce an eight-pixel deflection at the east exit, and watching
  // the film so close to the door that one full stride changes rooms.
  for(const [x,speed] of [[8.7,2.05*8/57],[8.999,4.3]]){
    const a=visit(lens(x,-11.2,0,-23.8,3.45),dt)
    a.use(/放映试片/)
    a.wait(duration+.12)
    assert.equal(a.s.phase,'idle')
    assert(a.game.canSave())
    a.map.ground.move(a.p,speed*dt,0)
    a.tick(speed)
    if(x>8.99)assert.equal(roomAt(a.p.x,a.p.z).id,'filmExit')
    assert.equal(a.s.phase,'warning')
    assert(!a.game.canSave())
  }
  const a=visit(lens(19.25,-6.98,19.25,-1),dt,{film:1},'L')
  a.until(()=>a.s.phase==='caught',32)
  a.until(()=>a.s.phase==='idle',2)
  assert(a.game.canSave())
  assert.equal(a.save.areas.mall.upperGraceMs,7000)
  a.wait(2.35)
  const slot=deserialize(JSON.stringify(a.save))
  assert.equal(slot.areas.mall.eastRetry,1)
  assert(slot.areas.mall.upperGraceMs>4500 && slot.areas.mall.upperGraceMs<4700)
  const b=visit(slot.pose,dt,slot.flags,undefined,slot.areas.mall)
  for(const game of [a,b]){
    game.tick(.18)
    assert.equal(game.s.phase,'idle')
    game.wait(4.8)
    assert.equal(game.save.areas.mall.upperGraceMs,undefined)
    game.tick(.18)
    assert.equal(game.s.phase,'warning')
    assert(!game.game.canSave())
    game.game.leave()
    assert.equal(game.save.areas.mall.eastRetry,undefined)
    assert.equal(game.save.areas.mall['chase.upper.1'],undefined)
  }
  // A legacy pose alone cannot distinguish a stair ascent from a descent.
  const legacy=visit(slot.pose,dt,slot.flags)
  legacy.tick(2.05)
  assert.equal(legacy.s.phase,'idle')
}
console.log('Slow and one-step cinema exits, L capture, remaining grace and old saves at two tick rates')

for(const [i,c] of chases.entries()){
  const start=lens(...c.start,...c.dest)
  const a=visit(start,1/30,{film:1},i===1?'L':'K',{projection:1,portrait:1})
  a.tick(2)
  assert.equal(a.s.phase,'warning')
  assert(gap(pos(a.s.hunter),c.hunter)<.0001)
  a.until(()=>a.s.phase==='caught',32)
  assert(a.game.locked())
  if(i===0)assert(a.gate.dowser===1 && Math.abs(a.gate.dim-.57)<.001 && a.gate.light<.03 && a.gate.shutter<.01)
  else assert.equal(a.gate.dowser,0,'East gallery interrupted the projection room')
  assert(a.sounds.filter(v=>v.sound==='switch').length===6)
  assert(a.sounds.some(v=>v.sound==='heavy'))
  a.until(()=>a.s.phase==='idle',2)
  assert(gap(pos(a.p),c.start)<.0001 && !a.s.hunter.visible)
  assert(a.game.canSave())
  console.log(c.label,'standing capture and recovery',a.frame.time.toFixed(2),'s')
  a.wait(.66)
  assert(!a.gate.dowser&&!a.gate.dim && a.gate.shutter===.24)
}
{
  const a=visit(upperViews.cinema,1/30,{film:1},undefined,{projection:1})
  a.tick(1)
  a.until(()=>a.s.phase==='caught',32)
  assert(frames.treads>=8,'pursuer failed to climb rake')
  assert(a.sounds.filter(x=>x.sound==='heavy'&&x.at[1]>.4).length>=2)
  a.until(()=>a.s.phase==='idle',2)
  assert.equal(a.p.y,1.65)
  console.log('Raised rear row, capture at booth doors, sounds follow actual treads')
}

for(const [i,via] of [
  [0,['film','filmExit','eastLink']],
  [1,['eastLink','promenade','filmExit','film','lightTrap','boxOffice','food','promenade']],
  [2,['bride','promenade','boxOffice','food','promenade']]
]){
  const c=chases[i]
  const a=visit(lens(...c.start,...c.dest),1/30,{film:1},i===1?'L':'K',{projection:1,portrait:1})
  a.tick(3.6)
  const path=via.slice(1).map((r,j)=>door(via[j],r))
  a.go([...path,c.dest])
  assert.notEqual(a.s.phase,'caught')
  a.game.leave()
  assert(!a.s.hunter.visible && a.game.canSave())
  const res=deserialize(JSON.stringify(a.save))
  assert(res?.areas.mall['chase.upper.'+i] && !res.areas.mall['chase.'+i])
  console.log(c.label,via.join(' → '),a.frame.time.toFixed(2),'s')
}
console.log(frames)
