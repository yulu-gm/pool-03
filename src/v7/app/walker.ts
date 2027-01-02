import {fileLeak} from '../main/continuity'
import {rooms} from '../shared/world'
import * as T from 'three'
import {handheld} from '../../handheld'
import {type Floor,type Flags,type Pose,frame} from '../shared/world'
import {type Physics} from '../shared/physics'
import {waters,waterAt} from '../main/pools/data'
import type {Intent} from './input'
import type {Soundscape} from './audio'
const {sin,cos,hypot,PI,exp,min,max}=Math
const clamp=(v:number,a:number,b:number)=>min(b,max(v,a))
export function walker(p:Pose,rig:Physics,sound:Soundscape){
  const body=handheld()
  let x=0,z=0,vy=0,leg=0,phase=0,walk=0,low=0,step=0,wet=0,run=0,y=p.y,zoom=1
  let eye=1.58,level=-100,lock=false,under=false,dive=0,mm=false,lastPulse=-10
  let nextStroke=.95,leftHand=false
  let steady=matchMedia('(prefers-reduced-motion: reduce)').matches
  const ripple=new T.Vector4(0,0,-10,0)
  function reset(){
    nextStroke=.95;leftHand=false
    x=z=vy=phase=walk=low=step=wet=run=dive=0;leg=0;y=p.y;zoom=1
    eye=1.58;body.reset();under=false;lock=false;mm=false;level=-100;ripple.z=-10;lastPulse=-10
  }
  function posture(crouched:boolean){
    rig.posture(crouched)
    low=crouched?1:0
  }
  const strideLength=()=>.876+.271*run-.286*low-.12*step
  function move(dt:number,k:Intent,hold:boolean,floor:Floor,flags:Flags,motion:Flags){
    const yaw=p.yaw-k.dx
    p.yaw=Math.atan2(sin(yaw),cos(yaw))
    p.pitch=clamp(p.pitch-k.dy,-1.498,1.484)
    const c=cos(p.yaw),s=sin(p.yaw),mag=max(1,hypot(k.forward,k.right))
    const swimming=floor==='P−1'&&!!flags.diving
    dive=swimming?clamp(dive+dt*4,0,1):0
    const speed=hold?0:swimming?(k.sprint?2.95:1.9):k.crouch?1.36:(k.sprint?5.2:2.68)*(1-.47*wet)
    const desiredX=(c*k.right-s*k.forward)*speed/mag,desiredZ=(-s*k.right-c*k.forward)*speed/mag
    const tau=1-exp(-dt*(hold?120:swimming?4.9:mag>1?19:14.6))
    x+=(desiredX-x)*tau;z+=(desiredZ-z)*tau
    const ox=p.x,oz=p.z,oy=p.y
    if(hold){x=z=0;mm=false}
    else if(swimming){
      const pool=waters.abyss
      const f=frame('P−1'),[lx,ly,lz]=f.local(p.x,p.y,p.z)
      const extra=(k.rise?1.25:k.crouch?-1.21:sin(p.pitch)*k.forward)
      const bottom=pool.bottom+.13,surface=pool.level-1.29
      const ny=clamp(ly+extra*speed*dt,bottom,surface)
      const cx=clamp(lx-x*dt,pool.l+.36,pool.r-.36),cz=clamp(lz+z*dt,pool.t+.36,pool.b-.36)
      const [wx,wy,wz]=f.world(cx,ny,cz)
      rig.swim(p,wx-p.x,wy-p.y,wz-p.z)
    }else rig.move(p,x*dt,z*dt,k.crouch)
    const dx=p.x-ox,dz=p.z-oz,d=hypot(dx,dz)
    mm=!hold&&(d>dt*.062||swimming&&Math.abs(p.y-oy)>dt*.08)
    if(!mm&&!hold&&hypot(x,z)>.46)x=z=0
    const [a,b]=[1-exp(-dt*11),1-exp(-dt*7)]
    const vertical=(p.y-oy)/dt
    vy+=a*(clamp(vertical,-3.2,3.2)-vy)
    walk+=a*(min(1,d/(dt*2.1))-walk)
    low+=a*((rig.crouched&&!swimming?1:0)-low)
    step+=b*(min(1,Math.abs(vy)*1.22)-step)
    run+=b*((k.sprint&&!k.crouch&&mm?1:0)-run)
    zoom+=(k.zoom-zoom)*b
    // Vertical swimming does not advance horizontal foot phase. Integrate
    // actual displacement, never key time, so both stops stay silent.
    const stroking=swimming&&under&&Math.abs(vertical)>.41
    if(!swimming||!under)nextStroke=.95
    else if(stroking&&!hold){
      nextStroke-=hypot(d,p.y-oy)
      if(nextStroke<=0){
        leftHand=!leftHand
        nextStroke+=leftHand?2.48:2.84
        if(vertical<0||level-p.y>2.21)
          sound.cue(vertical>0?'upstroke':'downstroke',undefined,(leftHand?.43:.54)+.061*Math.abs(vertical))
      }
    }
    if(!hold){
      const phase0=phase
      phase+=d*PI/(swimming?1.62:strideLength())
      if(Math.floor(phase0/PI)!==Math.floor(phase/PI)){
        leg=leg>0?-1:1
        const carpet=floor==='L0'||floor==='H+2'||floor==='N+1'
        const k=.84+.34*run-.45*low
        body.plant(leg,k,wet,step,carpet)
        if(!stroking)sound.step(carpet&&step<.1,wet>.04,k*(swimming?.63:1))
        lastPulse=0
      }
    }
    body.tick({phase,walk,water:wet,pace:d/dt,step,strafe:clamp((-dz*s+dx*c)/(dt*2.6),-1,1),run,
      yawSpeed:-k.dx/dt,pitchSpeed:-k.dy/dt,fore:(-dz*c-dx*s)/dt,side:(-dz*s+dx*c)/dt,vy,low,zoom,rack:k.zoom-zoom},dt)
  }
  function settle(dt:number,floor:Floor,m:Flags,now:number,override:number|null=null,snap=false){
    if(Math.abs(y-p.y)>.55||snap)y=p.y
    y+=(p.y-y)*(1-exp(-dt*(lock?28:17)))
    lock=override!=null
    eye=override??1.58-.651*low
    const f=frame(floor),[lx,ly,lz]=f.local(p.x,p.y,p.z)
    const surface=floor==='P−1'?waterAt(lx,lz,m.drain):floor==='00'&&lx>=1.5&&lx<=12.9&&lz>=-12.9025&&lz<=4.3775?{level:-.055}:
      floor==='L0'&&lx>rooms.wet.l+.057&&lx<rooms.wet.right-.057&&lz>rooms.wet.t+.057&&lz<rooms.wet.b-.057?{level:fileLeak.level}:undefined
    level=surface?surface.level+f.oy:-100
    under=y+eye<level
    const was=wet
    wet=clamp((level-p.y)*1.45,level>p.y?.122:0,1)
    if(lastPulse===0||wet>0&&was===0){
      if(wet>0)ripple.set(p.x,p.z,now,wet)
      lastPulse=now||.001
    }
  }
  function orient(cam:T.PerspectiveCamera,t:number,fixed=false){
    const c=cos(p.yaw),s=sin(p.yaw)
    body.setIntensity(steady||fixed?0:lock?.26:dive?.48:1)
    const a=body.pose(0,zoom)
    cam.position.set(p.x+c*a.right-s*a.fore,y+eye+a.rise+(fixed?0:.022*dive*sin(t*2.27)),p.z-s*a.right-c*a.fore)
    cam.rotation.set(p.pitch+a.pitch,p.yaw+a.yaw,a.roll,'YXZ')
    if(Math.abs(cam.zoom-zoom)>.0001){cam.zoom=zoom;cam.updateProjectionMatrix()}
    cam.updateMatrixWorld(true)
  }
  function operator(){
    return {x:p.x,z:p.z,floor:p.y,angle:p.yaw,stride:walk,phase,crouch:low,step,vx:x,vz:z,distancePerStep:strideLength()}
  }
  return {move,reset,posture,orient,operator,settle,ripple,get eye(){return eye},get zoom(){return zoom},get wet(){return wet},get under(){return under},
    get moving(){return mm},get steady(){return steady},stabilize(){return steady=!steady}}
}
