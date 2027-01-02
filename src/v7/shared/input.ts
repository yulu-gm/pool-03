import { handheld } from '../../handheld'
import { world, type Floor } from './world'
import type { Pose } from './contract'
import type { PerspectiveCamera } from 'three'

export type Button = 'action'|'light'|'view'|'pause'|'start'|'mute'|'save'
export function input(canvas:HTMLCanvasElement, invoke:(button:Button)=>void) {
  const keys=new Set<string>(), cameraBody=handheld()
  cameraBody.setIntensity(.68)
  let dx=0,dz=0,turnX=0,turnY=0,zoom=1,wantedZoom=1,pace=0,leg=1
  let yawImpulse=0,pitchImpulse=0,started=false
  let drag=-1,move=-1,px=0,py=0,mx=0,my=0,tx=0,ty=0
  const listeners=new AbortController(), opts={signal:listeners.signal}
  const bind=(event: string,fn:(e:Event)=>void)=>window.addEventListener(event,fn,opts)
  const bindings:Record<string,Button>={KeyE:'action',KeyX:'action',KeyF:'light',KeyV:'view',
    Escape:'pause',Enter:'start',KeyM:'mute'}
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    if(e.code.startsWith('Arrow')||e.code==='Space') e.preventDefault()
    keys.add(e.code)
    if (!e.repeat && bindings[e.code])invoke(bindings[e.code])
  },opts)
  window.addEventListener('keyup',e=>keys.delete(e.code),opts)
  bind('blur',()=>{if(started)invoke('pause')})
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&started)invoke('pause')},opts)
  document.addEventListener('pointerlockchange',()=>{
    if(!document.pointerLockElement && started) invoke('pause')
  },opts)
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return
    if(!started)invoke('start')
    if(!started || document.pointerLockElement)return
    // Each thumb owns its gesture until release. A stray finger on the
    // same side must not steal the stick and inherit its previous speed.
    const stick=e.pointerType==='touch' && e.offsetX<canvas.clientWidth*.44
    if((stick?move:drag)!==-1)return
    canvas.setPointerCapture(e.pointerId)
    if(stick){
      move=e.pointerId
      mx=e.clientX
      my=e.clientY
    }else{
      drag=e.pointerId
      px=e.clientX
      py=e.clientY
    }
  },opts)
  canvas.addEventListener('pointermove',e=>{
    if(!started || document.pointerLockElement)return
    if(e.pointerId===move) {
      tx=(e.clientX-mx)/57
      ty=(my-e.clientY)/57
    } else if(e.pointerId===drag){
      turnX+=(e.clientX-px)*1.5
      turnY+=(e.clientY-py)*1.5
      px=e.clientX;py=e.clientY
    }
  },opts)
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement===canvas&&started){
      turnX+=e.movementX
      turnY+=e.movementY
    }
  },opts)
  const release=(e:PointerEvent)=>{
    if(e.pointerId===move){tx=ty=0;move=-1}
    if(e.pointerId===drag)drag=-1
  }
  canvas.addEventListener('pointerup',release,opts)
  canvas.addEventListener('pointercancel',release,opts)
  canvas.addEventListener('lostpointercapture',release,opts)
  const range=(value:number)=>Math.min(4.4,Math.max(1,value))
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    wantedZoom=range(wantedZoom*Math.exp(-e.deltaY*.0015))
  },{...opts,passive:false})
  function reset(power=1){
    // A blur, pause or rift may interrupt either thumb before pointerup.
    // Ignore that contact until the player begins a fresh gesture.
    drag=move=-1
    dx=dz=tx=ty=turnX=turnY=pace=yawImpulse=pitchImpulse=0
    keys.clear()
    zoom=wantedZoom=range(power)
    cameraBody.reset()
  }
  function live(value:boolean,pointer=true){
    started=value
    reset()
    if(started && pointer && !matchMedia('(pointer: coarse)').matches && document.pointerLockElement!==canvas) {
      try{void canvas.requestPointerLock()?.catch(()=>{})}catch{}
    } else if(!started && document.pointerLockElement) document.exitPointerLock()
  }
  const down=(k:string)=>Number(keys.has(k))
  function tick(p:Pose,dt:number,locked:boolean) {
    const yaw=-turnX*.00214/zoom+1.84*dt*(down('ArrowLeft')-down('ArrowRight'))/zoom
    const pitch=-turnY*.00214/zoom+1.36*dt*(down('ArrowUp')-down('ArrowDown'))/zoom
    p.yaw+=yaw
    p.pitch=Math.min(1.39,Math.max(-1.42,p.pitch+pitch))
    yawImpulse=yaw/Math.max(.002,dt)
    pitchImpulse=pitch/Math.max(.002,dt)
    turnX=turnY=0
    zoom+=(wantedZoom-zoom)*(1-Math.exp(-11*dt))
    const x=down('KeyD')-down('KeyA')+tx,z=down('KeyW')-down('KeyS')+ty
    const run=keys.has('ShiftLeft')||keys.has('ShiftRight')||Math.hypot(tx,ty)>1.41
    const v=(run?4.3:2.05)/Math.max(1,Math.hypot(x,z))
    const blend=1-Math.exp(-dt*(x||z?12:20))
    dx+=((x*Math.cos(p.yaw)-z*Math.sin(p.yaw))*v-dx)*blend
    dz+=((-x*Math.sin(p.yaw)-z*Math.cos(p.yaw))*v-dz)*blend
    if(locked)dx=dz=0
    return [dx*dt,dz*dt]
  }
  function aim(camera:PerspectiveCamera,p:Pose,eye:number,speed:number,dy:number,dt:number,time:number,steady:boolean) {
    const zoomFov=360/Math.PI*Math.atan(.63707/zoom)
    if(Math.abs(camera.fov-zoomFov)>.002){camera.fov=zoomFov;camera.updateProjectionMatrix()}
    const run=Math.max(0,Math.min(1,(speed-2)/2.3))
    const before=pace
    pace+=speed*dt/(.688+.239*run)
    const step=Math.floor(pace)>Math.floor(before)
    if(step) {
      leg*=-1
      cameraBody.plant(leg,.72+.22*run,0,+!!dy,false)
    }
    cameraBody.tick({phase:pace*Math.PI,walk:Math.min(1,speed/1.75),water:0,pace:speed,step:+!!dy,
      strafe:dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw),run,yawSpeed:yawImpulse,pitchSpeed:pitchImpulse,
      fore:-dz*Math.cos(p.yaw)-dx*Math.sin(p.yaw),side:dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw),
      vy:dy/Math.max(.005,dt),low:+(eye<1),zoom,rack:0},Math.min(dt,.05))
    const a=cameraBody.pose(time,zoom)
    const t=steady?0:1
    const [x,y,z]=world(p.floor,[p.x,p.y,p.z])
    camera.position.set(x+(a.right*Math.cos(p.yaw)-a.fore*Math.sin(p.yaw))*t,y+eye+a.rise*t,
      z-(a.right*Math.sin(p.yaw)+a.fore*Math.cos(p.yaw))*t)
    camera.rotation.set(p.pitch+a.pitch*t,p.yaw+a.yaw*t,a.roll*t,'YXZ')
    camera.updateMatrixWorld()
    return step?leg:0
  }
  return {tick,aim,live,reset,dispose:()=>listeners.abort()}
}
