import {approachBeat,approachTime,approachTrack,brace,chaseBeat,soleOffset,stance,stepLength,sway,toeOut,track} from './stride'
import * as T from 'three'
import type {Porter} from '../story'
import {ankle,count,elbow,headY,headZ,hip,knee,left,leftDart,right,rightDart,shoulder,smooth,wrist} from './pattern'
const {sin,cos,PI,min,max,sqrt,exp,atan2}=Math
const V=T.Vector3
const up=new V(0,1,0)
const clamp=(v:number)=>min(1,max(0,v))

export function gait(){
  const palette=Array.from({length:count},()=>new T.Matrix4())
  const root=new V(),neck=new V(),crown=new V(),centre=new V()
  const a=new V(),b=new V(),c=new V(),pointer=new V(),dir=new V(),shift=new V(),pivot=new V()
  const euler=new T.Euler(),q=new T.Quaternion(),mid=new T.Quaternion()
  let last=-1,yaw=0,spin=0,gaitSpeed=0,pivotAngle=0,lastStride=0
  const soles=[-1,1].map(s=>({
    s,id:s<0?left:right,anchor:new V(),bearing:0,step:-1,rest:false,direction:0,grounded:false,foot:{at:new T.Vector4(),grade:new T.Vector2()}
  }))
  function bind(i:number,x:number,y:number,z:number,at:T.Vector3,pitch:number,turn:number,lean:number){
    const m=palette[i].makeRotationFromEuler(euler.set(pitch,turn,lean,'YXZ'))
    return m.setPosition(shift.set(x,y,z).applyMatrix4(m).negate().add(at))
  }
  function beam(id:number,x:number,y:number,d:number,v:T.Vector3,u:T.Vector3){
    dir.copy(u).sub(v)
    const length=dir.length()
    q.setFromUnitVectors(up,dir.multiplyScalar(1/length))
    const m=palette[id].makeRotationFromQuaternion(q).scale(shift.set(1,length/d,1))
    m.setPosition(shift.set(x,y,0).applyMatrix4(m).negate().add(v))
  }
  // Two-link solution with a knee or elbow pole projected perpendicular to
  // the target vector. Both skinned sections share the same solved end.
  function joint(A:number,B:number,x:number,forward:number,rise=0){
    dir.copy(b).sub(a)
    const length=dir.length()
    dir.multiplyScalar(1/length)
    const t=(A*A-B*B+length*length)/(2*length)
    pointer.set(x,rise,forward)
    pointer.addScaledVector(dir,-pointer.dot(dir)).normalize()
    c.copy(a).addScaledVector(dir,t).addScaledVector(pointer,sqrt(max(0,A*A-t*t)))
  }
  function reset(){last=-1}
  function pose(v:Porter,time:number,red:number,range=0,lateral=0,eye=1.58){
    const dt=time-last,cut=last<0||dt<0||dt>.185||v.stride<lastStride-.001
    if(cut){spin=pivotAngle=0;gaitSpeed=v.speed}
    else if(dt>0){
      const angle=atan2(sin(v.yaw-yaw),cos(v.yaw-yaw))
      spin+=(angle/dt-spin)*(1-exp(-dt*10.5))
      if(v.speed<1.54&&gaitSpeed<1.54)pivotAngle+=Math.abs(angle)
      else pivotAngle=0
      gaitSpeed+=(v.speed-gaitSpeed)*(1-exp(-dt*13))
    }
    yaw=v.yaw;last=time;lastStride=v.stride
    const run=smooth((gaitSpeed-1.1)/2.4)
    const bank=max(-1,min(1,spin*.196))
    // The relight ramps through several frames. Keep the foot phase continuous
    // across its fading edges, including the frame before the cut.
    const apparition=red>0?1:0
    // Preload before the low sign on a westward sightline. The clearance
    // duck should never start the reach or snap the hand down at the jamb.
    const preload=apparition&&v.yaw<0?.67*smooth((v.x-1.76)/1.29):0
    const stoop=apparition?max(preload,min(.69,clamp(v.bend-.13))):clamp(v.bend)
    const lunge=apparition*min(smooth((v.bend-.167)/.547),smooth((2.39-range)/.805))
    const snatch=apparition*min(smooth((v.bend-.487)/.249),smooth((1.772-range)/.267))
    const at=apparition?approachTime(v.stride):0
    const step=apparition?approachBeat(at):chaseBeat(v.stride)
    const walk=apparition?(.68+.32*smooth(v.speed/1.1))*(1-.84*snatch):smooth(gaitSpeed/.97)
    const beat=step*PI,rock=sin(beat)*walk
    const breath=.009*sin(time*2.83)
    root.set(-.024*rock,.008+hip-(.508-.057*apparition)*stoop-.142*lunge-.089*apparition*sin(PI*clamp(stoop/.63))-.023*cos(beat*2)*walk,(.274-.144*apparition)*stoop+.122*lunge)
    bind(0,0,hip,0,root,-.032-.147*stoop,.115*cos(beat)*walk-bank*.103,.04*rock)
    const nod=-.098-(.356+.071*apparition)*stoop-.143*lunge-.036*run+breath
    const azimuth=-.149*cos(beat-.43)*walk+bank*.117
    const chest=bind(1,0,hip,0,root,nod,azimuth,-.024-.02*rock+.012*lunge-.027*bank)
    neck.set(0,headY,headZ).applyMatrix4(chest)
    const twitch=sin(time*10.738)*.0064
    const pitch=-.148-.123*stoop+.152*lunge+.046*cos(beat+.55)*walk+twitch
    const swivel=.036*sin(time*1.72)+.03*azimuth+bank*.212-.156*lunge+.249*snatch
    const tilt=.183+.052*sin(time*2.13)+.311*lunge-.13*snatch+.018*rock-.1*bank
    const head=bind(2,0,headY,headZ,neck,pitch,swivel,tilt)
    centre.set(0,headY+.091,headZ-.051).applyMatrix4(head)
    crown.set(0,2.53,-.14).applyMatrix4(head)
    bind(3,0,2.53,-.14,crown,pitch*.37-.024*cos(beat-1.08)*walk,swivel-.114*bank,tilt*.36-.036*rock)
    const cy=cos(yaw),sy=sin(yaw)
    const shuffle=sin(pivotAngle*PI/1.02)*smooth(Math.abs(spin)/3)*(1-smooth((max(v.speed,gaitSpeed)-.52)/1.02))
    for(const leg of soles){
      const {id,s,anchor,foot}=leg
      const first=s>0?1:0
      const index=2*Math.floor((step-first+1e-10)*.5)+first
      const cycle=(step-index)*.5
      let toe=0,bearing=-s*toeOut
      if(apparition){
        // Fixed footprints in the aisle. Each transfer starts after the
        // opposite heel has taken the load. Keep both boots down at the cut.
        const from=brace[index]??-.435,to=brace[index+2]??from
        const swing=clamp((cycle-.553)/.447)
        const lift=sin(PI*swing)**2*min(1,(to-from)*1.43)
        b.set(s*approachTrack+sy*sway(at),ankle+.132*lift,v.stride-from-(to-from)*smooth(swing))
        toe=.342*lift*sin(2*PI*swing)
        leg.grounded=cycle<.553
      }else{
        const swing=clamp((cycle-stance)/(1-stance))
        const pivot=max(0,s*shuffle)*smooth((min(cycle,1-cycle)-.037)/.062)
        const lift=sin(PI*swing)*walk
        const fx=track*s
        // Ease the world swing between the two tracks. The stance leg
        // stays planted when the porter stops halfway through a stride.
        const fz=stepLength*(2*(cycle-smooth(swing))-stance)*walk
        // Aim through the bend before the heel lands. A planted foot
        // otherwise ends up across the next leg when the pelvis turns.
        const advance=max(-.53,min(.53,spin*.229))*walk*(cycle<stance?1:smooth((swing-.39)/.49))
        const lateralLead=-.108*advance,shorten=.127*advance*advance
        const reachX=fx+lateralLead,reachZ=fz+shorten
        const x=v.x+cy*reachX+sy*reachZ,z=v.z-sy*reachX+cy*reachZ
        if(cut||leg.step!==index){
          anchor.set(x,0,z)
          const err=yaw+advance+bearing-leg.direction
          leg.bearing=cut?yaw+advance:leg.direction-bearing+max(-11.8*dt,min(11.8*dt,atan2(sin(err),cos(err))))
          leg.step=index
        }else if(!leg.rest&&v.speed===0&&swing>.27){
          anchor.set(v.x+cy*fx,0,v.z-sy*fx);leg.bearing=yaw
        }else if(pivot>0&&dt>0){
          // Peel up one shoe at a time during a turn in place. Replant
          // during flight and let the opposite ankle carry the weight.
          const reset=1-exp(-dt*45*smooth(pivot*1.44))
          const ahead=.145*spin
          const px=fx*cos(ahead),pz=fz*.28-fx*sin(ahead)
          anchor.x+=(v.x+cy*px+sy*pz-anchor.x)*reset
          anchor.z+=(v.z-sy*px+cy*pz-anchor.z)*reset
          const aim=yaw+ahead-leg.bearing
          leg.bearing+=atan2(sin(aim),cos(aim))*reset
        }
        leg.rest=v.speed===0
        const dx=anchor.x-v.x,dz=anchor.z-v.z
        const rx=cy*dx-sy*dz-fx,rz=sy*dx+cy*dz-fz-2*stepLength*smooth(swing)*walk*smooth(walk/.72)
        const swivel=atan2(sin(leg.bearing-yaw),cos(leg.bearing-yaw))
        const k=max(1-smooth(swing/.43),1-walk)
        const reach=.437-.232*walk
        // Once the ankle reaches the limit of its twist, roll onto the
        // ball of the foot. Rotate around the toe instead of hovering.
        const twist=max(Math.abs(rx)/.078,Math.abs(swivel)/.61,Math.abs(rz)/reach)
        const roll=max(.20*smooth((twist-.55)/.77),.073*smooth((Math.abs(spin)-1.9)/1.1))*k
        toe=sin(swing*2*PI)*lift*.34+roll
        const rise=lift*(.136+.075*run)+pivot*.065
        // The tread is 205 mm ahead and 102 mm below the ankle.
        const toeLift=.205*sin(roll)+.102*(cos(roll)-1)
        const target=bearing+max(-1.16,min(1.16,swivel))*k+advance*(1-k)
        const tx=fx+max(-.27,min(.27,rx))*k-.205*sin(target)+lateralLead*(1-k)
        const tz=fz+max(-reach,min(reach,rz))*k-.205*cos(target)+shorten*(1-k)
        const aim=fx+max(-.076,min(.076,rx))*k+lateralLead*(1-k)
        const radius=.205*cos(roll)-.102*sin(roll)
        const fit=Math.asin(max(-.91,min(.91,(aim-tx)/radius)))
        bearing+=max(-.90,min(.90,fit-bearing))
        if(!cut){
          const turn=yaw+bearing-leg.direction
          bearing=leg.direction-yaw+max(-dt*11.8,min(dt*11.8,atan2(sin(turn),cos(turn))))
        }
        leg.direction=yaw+bearing
        const needed=tx+radius*sin(bearing),bx=max(fx-.078,min(fx+.078,needed))
        const unload=.026*smooth((Math.abs(needed-bx)-.002)/.048)*smooth((v.speed-2.29)/.52)*smooth((cycle-.265)/.076)
        b.set(bx,ankle+rise+toeLift+unload,tz+radius*cos(bearing))
        leg.grounded=cycle<stance&&rise+unload<.0001
      }
      // Clear the supporting shin on the inside of a turn without widening
      // the shoulders or rotating the entire sleeve.
      const outside=clamp((s*b.x-track)/.078)*(1-lunge)
      const boot=bind(id+2,.101*s,ankle,0,b,-toe,bearing,0)
      pivot.set(.101*s,.001,-soleOffset).applyMatrix4(boot)
      foot.at.set(pivot.x,pivot.z,pivot.y,bearing)
      foot.grade.set(cos(toe),sin(toe))
      a.set(.101*s,hip,0).applyMatrix4(palette[0])
      joint(.627,.603,s*(-.004+.014*stoop),-1)
      beam(id,.101*s,knee,hip-knee,c,a)
      beam(id+1,.101*s,ankle,knee-ankle,b,c)

      const sweep=-s*cos(beat-.51)*walk,reach=lunge*(s>0?.93:.26)
      a.set((.265-.014*stoop)*s,shoulder,0).applyMatrix4(chest)
      // When stooping, the hands move outside the knees. The reaching side
      // draws its elbow back and opens, while the other still trails a step.
      const grab=s>0?snatch:0
      const target=.141+max(-.51,min(.30,lateral))*.91
      const dx=s*(.328+.011*stoop+.008*outside+.054*reach)*(1-grab)+target*grab
      const dz=-.097-.126*stoop+sweep*(.241+.093*run)*(1-.86*lunge-.336*stoop)-reach*.668-.163*grab
      const armDrop=1.169-.057*run-.178*reach-.047*sweep
      b.set(dx,max(.452,a.y-armDrop)*(1-grab)+(max(1.26,min(1.63,eye))-.144)*grab,dz)
      // Open the elbow outside the forearm silhouette. Tuck it back in
      // when reaching down the wall side of the narrow aisle.
      const room=smooth((sy*(v.z-1.20)+.505)/.478)
      joint(.629,.612,(.024+(.073+.660*room)*grab)*s,1,(-.569+.483*room)*grab)
      beam(id+3,.265*s,elbow,shoulder-elbow,c,a)
      mid.copy(q)
      beam(id+4,.265*s,wrist,elbow-wrist,b,c)
      // Halfway between arm rotations can miss the elbow bisector by over
      // 20 degrees as the hand pronates. Keep the cloth section square to
      // that bisector, then take up the inner fold towards the arm.
      dir.subVectors(a,c).normalize()
      pointer.subVectors(c,b).normalize()
      shift.copy(dir).sub(pointer)
      const flex=shift.lengthSq()*.25
      dir.add(pointer).normalize()
      mid.slerp(q,.548)
      q.setFromUnitVectors(pointer.copy(up).applyQuaternion(mid),dir)
      const dart=palette[s<0?leftDart:rightDart].makeRotationFromQuaternion(mid.premultiply(q))
      dart.scale(pointer.set(1+.066*flex,1-.122*flex,1+.066*flex))
      pointer.set(.265*s,elbow,0).applyMatrix4(dart).negate().add(c)
      dart.setPosition(pointer.addScaledVector(shift,.016*sqrt(flex)))
      const curl=.159-.163*sweep+.466*reach+1.462*grab+.022*sin(4.3*time+s)
      const palm=bind(id+5,.265*s,wrist,0,b,curl,-(.464-.653*grab)*s,(.035+.089*grab+.086*outside)*s)
      pivot.set(.265*s,.731,-.017).applyMatrix4(palm)
      bind(id+6,.265*s,.731,-.017,pivot,curl+.066*sweep-.096*grab,-(.411-.671*grab)*s,-s*(.088+.057*sin(time*3+s)-.148*stoop-.057*reach-.104*grab-.181*outside))
    }
  }
  return {palette,soles,centre,pose,reset}
}
