import * as T from 'three'
import type { Frame, Pose, Services, Action } from '../shared/contract'
import type { buildDeck } from './adjacent'

// Deliberately a study print, inside the actual 9.6 m x 4 m auditorium
// screen. The projection aperture (5 1/3 m) is independent of the DV lens.
export function screening(ctx:Services, deck:ReturnType<typeof buildDeck>) {
  const buffer=document.createElement('canvas')
  buffer.width=1008
  buffer.height=420
  const c=buffer.getContext('2d')!
  const map=new T.CanvasTexture(buffer)
  map.colorSpace=T.SRGBColorSpace
  const screen=new T.Mesh(new T.PlaneGeometry(9.6,4),new T.MeshBasicMaterial({map,toneMapped:false}))
  screen.name='M2/film/screen'
  screen.position.set(0,3.45,-23.792)
  deck.root.add(screen)
  let time=-1,bells=0
  // Frame -1 is the idle countdown leader, including on first entry.
  let image:number|undefined
  const {flags,areas:{mall}}=ctx.save
  function print(frame:number) {
    if(image===frame)return
    image=frame
    c.fillStyle='#1b1d1b'
    c.fillRect(0,0,1008,420)
    c.save()
    c.translate(224,0)
    c.beginPath()
    c.rect(0,0,560,420)
    c.clip()
    const gradient=c.createLinearGradient(0,0,0,420)
    gradient.addColorStop(0,'#b6b7aa')
    gradient.addColorStop(.68,'#ecebd5')
    gradient.addColorStop(1,'#777869')
    c.fillStyle=gradient
    c.fillRect(0,0,560,420)
    if(frame<0) {
      c.strokeStyle='#383937'
      c.lineWidth=1.8
      c.beginPath();c.arc(280,210,141,0,Math.PI*2);c.stroke()
      c.beginPath();c.arc(280,210,153,0,Math.PI*2);c.stroke()
      c.fillStyle='#343a35'
      c.fillRect(0,209,560,2)
      c.fillRect(279,0,2,420)
      c.textBaseline='middle';c.textAlign='center'
      c.font='bold 150px Arial'
      c.fillText('3',280,218)
    } else {
      const t=frame/16,u=Math.min(1,Math.max(0,(t-.88)/1.41))
      const disk=(x:number,y:number,r:number)=>{
        c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
      }
      c.fillStyle='#767967'
      c.fillRect(0,11,560,73)
      c.fillStyle='#e0e2d3'
      c.font='bold 32px Georgia';c.textAlign='center'
      c.fillText('T I C K E T S',280,59)
      c.fillStyle='#2e332f'
      c.fillRect(0,319,560,101)
      for(const x of [7,103,465,542])c.fillRect(x,82,12,238)
      c.fillStyle='#5a5e53'
      c.fillRect(347,281,86,38)
      c.fillStyle='#29312c'
      c.fillRect(216,238,79,31)
      disk(257,205,52)
      disk(230,162,25)
      c.beginPath()
      c.moveTo(167,320);c.quadraticCurveTo(162,232,243,249)
      c.quadraticCurveTo(333,238,340,320);c.fill()
      const x=390-77*u,y=275-63*u
      c.strokeStyle='#3f443d';c.lineCap='round';c.lineWidth=21
      c.beginPath();c.moveTo(292,267);c.lineTo(331,304);c.lineTo(x,y);c.stroke()
      c.strokeStyle='#191c17';c.lineWidth=4
      c.beginPath();c.moveTo(x+27,y);c.bezierCurveTo(x+40,336,455,335,432,306);c.stroke()
      c.save();c.translate(x,y);c.rotate(u*1.34)
      c.fillStyle='#242927'
      c.fillRect(-34,-8,68,15);disk(-34,4,14);disk(34,4,14)
      c.restore()
      c.fillStyle='#e9e9da21'
      c.fillRect(112,84,351,237)
      if(mall.projection && t>1.5){
        c.fillStyle='#292e305e'
        disk(390,177,41);c.fillRect(356,214,81,122);c.fillRect(317,159,76,34)
      }
      c.fillStyle='#ffffff2a'
      c.fillRect(73+Math.floor(Math.sin(frame*1.5)*2),0,2,420)
      c.fillStyle='rgba(0,0,0,'+(.02+.036*Math.sin(frame*2.2))+')'
      c.fillRect(0,0,560,420)
    }
    c.restore()
    map.needsUpdate=true
  }
  function action(p:Pose):Action|undefined {
    if(time>=0)return
    const [x,z]=deck.anchors.bride
    if(Math.hypot(p.x-x,p.z-z)<1.66)return {label:'翻看试拍样片',run(){
      ctx.emit({sound:'cloth',at:[x,1,z]})
      mall.portrait=1
      ctx.message('售票窗里空无一人，玻璃上却映着拿起听筒的人。',4)
    }}
    if(p.z< -7.16 && p.z> -23.75 && Math.abs(p.x)<8.9 && Math.cos(p.yaw)>.22) {
      return {label:flags.film?'重放第三声铃':'放映试片',run(){
        time=bells=0
        ctx.emit({sound:'switch',at:[0,2.51,-8.4]})
      }}
    }
  }
  function update(f:Frame){
    if(time<0 || !f.active)return
    time+=f.dt
    if(time>=bells*1.34+.44 && bells<3) {
      ctx.emit({sound:'bell',at:[bells%2?-4.8:4.8,2,-22.2]})
      if(++bells===3) {
        flags.film=1
        ctx.message(mall.projection?'玻璃里的人比我早动了半拍。':'第三声。楼下西门也响了。',3.4)
      }
    }
    print(Math.floor(time*16))
    if(time>4.62){mall.projection=1;time=-1;print(-1)}
  }
  print(-1)
  function dispose(){screen.geometry.dispose();screen.material.dispose();map.dispose();buffer.width=buffer.height=1}
  return {action,update,leave:()=>{time=-1;print(-1)},dispose}
}
