import R from '@dimforge/rapier3d-compat'
import type {Walk,Block} from './kit'
import {jointShape,type MeasuredBlock,type Joint} from './survey'
import {frame,type Zone,type Pose} from './world'
export type Geometry={walks:Walk[];solids:MeasuredBlock[];joints:Joint[]}
type Surface=Walk&{zone:Zone;c:number;s:number}
type Dynamic={b:MeasuredBlock;value:number;level:number;body:R.Collider}
type Registration={surfaces:Surface[];moving:Dynamic[];bodies:R.Collider[];joints:Joint[];boxes:Block[]}
const radius=.301
const turn=(yaw:number)=>({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)})
let init:Promise<void>|undefined
export async function physics(){
  await (init??=R.init())
  const scene=new R.World({x:0,y:0,z:0})
  const motor=scene.createCharacterController(.009)
  motor.setSlideEnabled(true)
  const feet=scene.createCollider(R.ColliderDesc.capsule(.553,radius).setTranslation(0,100,0))
  const zones=new Map<Zone,Registration>()
  const glazing=new Set<number>()
  const opaque=(body:R.Collider)=>!glazing.has(body.handle)
  // Guard tubes are drawn separately. Their continuous collision envelope
  // must not hide the water seen through the openings below the rails.
  const guards=new Set<number>()
  const waterScreen=(body:R.Collider)=>opaque(body)&&!guards.has(body.handle)
  let dirty=false,short=false
  const bodyHeight=()=>short?1.12:1.746
  function remove(id:Zone){
    const data=zones.get(id)
    if(!data)return
    for(const col of data.bodies){glazing.delete(col.handle);guards.delete(col.handle);scene.removeCollider(col,false)}
    zones.delete(id);dirty=true
  }
  function add(id:Zone,data:Geometry){
    if(zones.has(id))throw Error('Already registered '+id)
    const f=frame(id)
    const record:Registration={surfaces:[],moving:[],bodies:[],joints:data.joints,boxes:[]}
    for(const w of data.walks){
      const v=f.shape(w)
      record.surfaces.push({...v,zone:id,c:Math.cos(v.yaw),s:Math.sin(v.yaw)})
    }
    for(const b of data.solids){
      const v=f.shape(b)
      const body=scene.createCollider(R.ColliderDesc.cuboid(.5*v.w,.5*v.h,.5*v.d).setTranslation(v.x,v.y,v.z).setRotation(turn(v.yaw)))
      record.bodies.push(body)
      if(b.id==='transom:glass')glazing.add(body.handle)
      if(id==='P−1'&&(b.id==='balustrade'||b.id==='stair-rail'||b.id==='01-additional-rail'))guards.add(body.handle)
      if(b.joint>=0)record.moving.push({b,body,value:NaN,level:NaN})
      else record.boxes.push(v)
    }
    zones.set(id,record)
    dirty=true
  }
  function sync(values:Record<string,number>){
    for(const [id,data] of zones){
      for(const move of data.moving){
        const {b,body}=move
        const t=values[b.motion!]??0
        const ride=data.joints[b.joint].carrier,level=ride?values[ride.key]??0:0
        if(Math.abs(t-move.value)<1.e-5&&Math.abs(level-move.level)<1.e-6)continue
        move.value=t;move.level=level
        const local=jointShape(b,data.joints,values)
        if(body.isEnabled()!==!!local)body.setEnabled(!!local)
        if(local){
          const v=frame(id).shape(local)
          body.setTranslation({x:v.x,y:v.y,z:v.z});body.setRotation(turn(v.yaw))
        }
        dirty=true
      }
    }
    flush()
  }
  function flush(){if(dirty){scene.step();dirty=false}}
  // Slabs are never picked by XZ alone. A 221 mm search envelope keeps the
  // player on the current flight even at stacked landings and flooded stairs.
  function support(x:number,y:number,z:number,span=.221){
    let best:Surface|undefined
    for(const zone of zones.values()){
      for(const w of zone.surfaces){
        if(Math.abs(w.y-y)>span||(best&&best.y>=w.y))continue
        const dx=x-w.x,dz=z-w.z
        if(Math.abs(dx*w.c-dz*w.s)<=w.w*.5+.0001&&Math.abs(dx*w.s+dz*w.c)<=w.d*.5+.0001)best=w
      }
    }
    return best
  }
  // File transfers may restore a low arch, a swim or a tread. Ignore
  // sub-centimetre solver contact, but reject a capsule inside a wall.
  function fits(p:Pose){
    flush()
    const shape=new R.Capsule(short?.24:.553,radius-.009)
    return scene.intersectionWithShape({x:p.x,y:p.y+bodyHeight()/2,z:p.z},turn(0),shape,undefined,undefined,feet)===null
  }
  function canStand(p:Pose){
    flush()
    return scene.intersectionWithShape({x:p.x,y:p.y+.873,z:p.z},turn(0),new R.Capsule(.551,radius),undefined,undefined,feet)===null
  }
  // Reset the capsule at a cut without sending a zero movement through the
  // slide solver. Otherwise a fresh standing body pushes a crouched save out
  // of the springing of a low arch before the first input is sampled.
  function posture(crouch:boolean){
    if(crouch!==short){
      short=crouch
      feet.setShape(new R.Capsule(short?.24:.553,radius))
    }
  }
  function move(p:Pose,dx:number,dz:number,crouch=false){
    flush()
    if(crouch!==short&&(crouch||canStand(p)))posture(crouch)
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.065))
    let ground=support(p.x,p.y,p.z)
    for(let i=0;i<steps;i++){
      feet.setTranslation({x:p.x,y:p.y+bodyHeight()/2,z:p.z})
      motor.computeColliderMovement(feet,{x:dx/steps,y:0,z:dz/steps})
      const d=motor.computedMovement()
      let x=p.x+d.x,z=p.z+d.z
      let next=support(x,p.y,z)
      if(!next){
        if((next=support(x,p.y,p.z)))z=p.z
        else if((next=support(p.x,p.y,z)))x=p.x
        else break
      }
      p.x=x;p.y=next.y;p.z=z;ground=next
    }
    return ground
  }
  // Open water uses a swept capsule as well. Its base is independent of the
  // stair support envelope. Water-side bounds are supplied by the basin.
  function swim(p:Pose,dx:number,dy:number,dz:number){
    flush()
    posture(false)
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy,dz)/.065))
    for(let i=0;i<steps;i++){
      feet.setTranslation({x:p.x,y:p.y+.873,z:p.z})
      motor.computeColliderMovement(feet,{x:dx/steps,y:dy/steps,z:dz/steps})
      const v=motor.computedMovement()
      p.x+=v.x;p.y+=v.y;p.z+=v.z
    }
  }
  function line(x:number,y:number,z:number,u:number,v:number,t:number,endMargin=.02,optical:boolean|'water'=false){
    flush()
    const len=Math.hypot(u-x,v-y,t-z)
    if(len<=endMargin)return true
    const ray=new R.Ray({x,y,z},{x:(u-x)/len,y:(v-y)/len,z:(t-z)/len})
    return !scene.castRay(ray,len-endMargin,true,undefined,undefined,feet,undefined,optical==='water'?waterScreen:optical?opaque:undefined)
  }
  return {move,swim,fits,support,add,remove,sync,line,canStand,posture,zones,get crouched(){return short},
    get count(){return scene.colliders.len()-1},dispose(){zones.clear();scene.free()}}
}
export type Physics=Awaited<ReturnType<typeof physics>>
