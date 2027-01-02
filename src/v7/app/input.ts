import {mouseLook} from '../../mouse'
export type Intent={forward:number;right:number;use:boolean;bell:boolean;crouch:boolean;sprint:boolean;rise:boolean;dx:number;dy:number;zoom:number}
export const neutral=():Intent=>({forward:0,right:0,use:false,bell:false,crouch:false,sprint:false,rise:false,dx:0,dy:0,zoom:1})
export function controls(canvas:HTMLCanvasElement,command:(key:string)=>void){
  const mouse=mouseLook(),pressed=new Set<string>(),pulse=new Set<string>()
  let active=false,locked=false,startX=0,startY=0,lastX=0,lastY=0,zoom=1,drag=-1,joy=-1,tx=0,ty=0
  let second=-1,sx=0,sy=0,span=0,zoomStart=1,radius=50,stickSprint=false
  const stage=canvas.closest('main')!
  const run=document.querySelector('#run')!
  const touchKeys=new Map<string,number>()
  const has=(k:string)=>pressed.has(k)||pulse.has(k)
  function key(k:string,down:boolean){
    if(!down){pressed.delete(k);return}
    if(pressed.has(k))return
    if(['KeyE','KeyR'].includes(k))pulse.add(k)
    if(['Escape','KeyF','KeyV','KeyG','KeyB','KeyJ','KeyP','KeyM','KeyH','Enter','Tab'].includes(k)){
      command(k);return
    }
    if(active)pressed.add(k)
  }
  function clear(){
    pulse.clear();pressed.clear();touchKeys.clear();mouse.reset();drag=second=joy=-1;tx=ty=0;stickSprint=false
    run.classList.remove('sprint')
    document.querySelectorAll('.held').forEach(el=>el.classList.remove('held'))
    document.querySelector<HTMLElement>('#stick')!.style.transform=''
  }
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||(e.ctrlKey&&e.code!=='ControlLeft'&&!active))return
    if(!active&&(e.code==='Tab'||e.target instanceof HTMLButtonElement&&['Enter','Space'].includes(e.code)))return
    if(active||['Escape','KeyJ','KeyP','Enter'].includes(e.code))e.preventDefault()
    if(!e.repeat)key(e.code,true)
  })
  window.addEventListener('keyup',e=>key(e.code,false))
  window.addEventListener('blur',clear)
  document.addEventListener('pointerlockchange',()=>{
    const had=locked
    locked=document.pointerLockElement===canvas
    if(locked&&!active){locked=false;document.exitPointerLock()}
    if(had&&!locked&&active)command('Escape')
    mouse.reset();drag=second=-1
  })
  function lock(){
    if(!active||locked||!canvas.requestPointerLock)return
    try{const result=canvas.requestPointerLock();result?.catch(()=>{})}catch{}
  }
  // Touch players can use the letterbox as a trackpad. Pointer identities
  // keep steering, the controls and a second finger for zoom independent.
  stage.addEventListener('pointerdown',e=>{
    if(!active||locked||!(e.target===canvas||e.target===stage&&e.pointerType==='touch'))return
    if(drag>=0){
      if(e.pointerType!=='touch'||second>=0)return
      second=e.pointerId;sx=e.clientX;sy=e.clientY
      span=Math.max(14,Math.hypot(sx-lastX,sy-lastY));zoomStart=zoom
      stage.setPointerCapture(second);mouse.reset();return
    }
    if(e.pointerType==='mouse'&&e.button===0)lock()
    drag=e.pointerId;lastX=e.clientX;lastY=e.clientY;stage.setPointerCapture(drag)
  })
  document.addEventListener('pointermove',e=>{
    if(!active)return
    if(locked){mouse.observe(e);return}
    if(second>=0){
      if(e.pointerId===second){sx=e.clientX;sy=e.clientY}
      else if(e.pointerId===drag){lastX=e.clientX;lastY=e.clientY}
      else return
      zoom=Math.max(1,Math.min(3.8,zoomStart*Math.hypot(sx-lastX,sy-lastY)/span))
      return
    }
    if(e.pointerId!==drag)return
    const k=e.pointerType==='touch'?1.97:1.2
    mouse.sample(k*(e.clientX-lastX),k*(e.clientY-lastY),e.timeStamp);lastX=e.clientX;lastY=e.clientY
  })
  document.addEventListener('mousemove',e=>{if(locked&&active)mouse.locked(e)})
  for(const event of ['lostpointercapture','pointerup','pointercancel'] as const)
    stage.addEventListener(event,e=>{
      if(e.pointerId===second)second=-1
      else if(e.pointerId===drag){drag=second;second=-1;lastX=sx;lastY=sy}
    })
  canvas.addEventListener('wheel',e=>{
    if(!active)return
    e.preventDefault()
    zoom=Math.max(1,Math.min(3.8,zoom*Math.exp(-.00265*e.deltaY*(e.deltaMode?15:1))))
  },{passive:false})
  for(const b of document.querySelectorAll<HTMLButtonElement>('[data-key]')){
    const k=b.dataset.key!
    b.addEventListener('pointerdown',e=>{
      if(!active||touchKeys.has(k))return
      e.stopPropagation();e.preventDefault();b.setPointerCapture(e.pointerId)
      touchKeys.set(k,e.pointerId)
      b.classList.add('held');key(k,true)
    })
    const release=(e:PointerEvent)=>{
      if(touchKeys.get(k)!==e.pointerId)return
      touchKeys.delete(k);b.classList.remove('held');key(k,false)
    }
    for(const event of ['lostpointercapture','pointerup','pointercancel'] as const)b.addEventListener(event,release)
  }
  const ring=document.querySelector<HTMLElement>('#ring')!,stick=document.querySelector<HTMLElement>('#stick')!
  function steer(e:PointerEvent){
    if(e.pointerId!==joy)return
    const x=e.clientX-startX,y=e.clientY-startY,d=Math.hypot(x,y),l=Math.max(27,d)
    stickSprint=d>radius*(stickSprint ? .97 : 1.09);run.classList.toggle('sprint',stickSprint)
    tx=x/l;ty=y/l;stick.style.transform='translate('+tx*22+'px,'+ty*22+'px)'
  }
  ring.addEventListener('pointerdown',e=>{
    if(!active||joy>=0)return
    joy=e.pointerId;ring.setPointerCapture(joy)
    const r=ring.getBoundingClientRect()
    radius=r.width*.5
    startX=r.left+r.width/2;startY=r.top+r.height/2;steer(e)
  })
  ring.addEventListener('pointermove',steer)
  for(const event of ['lostpointercapture','pointerup','pointercancel'] as const)
    ring.addEventListener(event,e=>{
      if(e.pointerId!==joy)return
      joy=-1;tx=ty=0;stick.style.transform='';stickSprint=false;run.classList.remove('sprint')
    })
  function read(dt:number):Intent{
    const i=neutral()
    const k=.00208/Math.pow(zoom,.88)
    mouse.apply(dt,k,(x,y)=>{i.dx+=x*k;i.dy+=y*k})
    i.dx+=(+has('ArrowRight')-+has('ArrowLeft'))*dt*1.94/zoom
    i.dy+=(+has('ArrowDown')-+has('ArrowUp'))*dt*1.36/zoom
    i.forward=+has('KeyW')-+has('KeyS')-ty;i.right=+has('KeyD')-+has('KeyA')+tx
    i.use=has('KeyE');i.bell=has('KeyR');i.crouch=has('ControlLeft')||has('KeyC');i.sprint=stickSprint||has('ShiftLeft')||has('ShiftRight')
    i.rise=has('Space')
    zoom=Math.min(3.8,Math.max(1,zoom+(+has('KeyZ')-+has('KeyX'))*dt*1.85));i.zoom=zoom
    pulse.clear()
    return i
  }
  return {read,clear,lock,get locked(){return locked},set(v:boolean){
    active=v;clear()
    // The browser dispatches pointerlockchange asynchronously. A very quick
    // resume must not interpret our own pending unlock as the next Escape.
    if(!v){
      locked=false
      if(document.pointerLockElement===canvas)document.exitPointerLock()
    }
  },resetZoom(){zoom=1}}
}
