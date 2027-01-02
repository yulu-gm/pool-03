import { graphic, line, type } from '../../../print'
import type {Kit,Surface} from '../../shared/kit'
import {rng,small} from '../craft/shop'
import {black,dull,ink,ladder,ladderSpan,pi,sides,steel,trim,up} from './construction'

const mortar:Surface={mat:'grout',color:0x98988b,density:5,rough:.82}
const stone:Surface={mat:'stone',color:0xdcdccf,density:6,rough:.44,bevel:.004}
const seat:Surface={...steel,rough:.43,color:0x98a099,bevel:.0025,contact:54}
const tread=small({mat:'grout',color:0xbdbbad,rough:.64,bevel:.0008})
const bar=small({...dull,color:0xa4a69e})
const dye=small({...ink,color:0x425f61})

// Pressed stainless sections. The recessed edge, unperforated ends and
// slotted retainers stay visible without an individual mesh for each of
// the 11,000 narrow slots along the four pools.
const grids=[14,28,56].map(n=>graphic('pool:overflow:'+n,n*15,90,(g,w,h)=>{
  const r=rng(823+n)
  const brushing=g.createLinearGradient(0,0,0,h)
  brushing.addColorStop(0,'#838681');brushing.addColorStop(.07,'#b9bcb3')
  brushing.addColorStop(.23,'#abad9f');brushing.addColorStop(.77,'#a9ada3')
  brushing.addColorStop(.94,'#a0a193');brushing.addColorStop(1,'#777971')
  g.fillStyle=brushing;g.fillRect(0,0,w,h)
  for(let i=0;i<n;i++){
    const x=(i+.5)*15
    if(!i||i===n-1){
      for(const y of [14,h-14]){
        g.beginPath();g.arc(x,y,4.45,0,2*pi);g.fillStyle='#68685e';g.fill()
        g.beginPath();g.arc(x,y,3.86,0,2*pi);g.fillStyle='#babaae';g.fill()
        const a=r()*pi
        line(g,'#4b5049',1.6,x-3*Math.cos(a),y-3*Math.sin(a),x+3*Math.cos(a),y+3*Math.sin(a))
      }
      continue
    }
    line(g,'#dbd9cd',7.3,x-.9,9,x-.9,h-8)
    line(g,'#76776b',6.8,x,8,x,h-8)
    line(g,'#353935',5.7,x+.25,8.5,x+.25,h-8.5)
    // Cut through the folded top to the dark tray below. Retain a
    // shaded shoulder, keeping the slot legible in distant mip levels.
    g.clearRect(x-1.5,10+r(),3,h-21-r())
  }
  for(let j=0;j<n*24;j++){
    g.fillStyle=j%7===0?'rgba(88,69,43,.19)':'rgba(112,102,90,.12)'
    g.fillRect(r()*w,r()**2*h,r()*4+.3,.5+r())
  }
}))

function channel(b:Kit,a:number,z:number){
  const w=z-a
  if(w<.115)return
  const x=(a+z)*.5
  b.box(x,.0015,.398,w,.003,.168,dull)
  b.box(x,.0034,.398,w-.006,.0008,.149,black)
  for(const side of sides)b.box(x,.0039,.398+.079*side,w,.003,.008,bar)
  const n=Math.max(1,Math.ceil(w/1.43)),length=w/n
  const art=grids[length<.515?0:length<.94?1:2]
  for(let i=0;i<n;i++)b.print(a+(i+.5)*length,.0058,.398,length-.004,.144,art,up,
    {mat:'enamel',color:0xf8fbf8,rough:.55,density:6})
}

// Old calcium remains in the sheltered part of a joint. Keep the centre
// clear under the foot and feather the outer boundary of the deposit.
const lime=graphic('pool:seat',107,107,(g,w)=>{
  const r=rng(8435)
  for(let i=0;i<1430;i++){
    const a=2*pi*r(),l=w*(.337+.034*Math.sin(a+.6)**2+.12*r()**3)
    g.fillStyle=r()<.4?'rgba(94,77,36,.24)':'rgba(223,213,177,.33)'
    g.fillRect(w/2+l*Math.sin(a),w/2+l*Math.cos(a),r()*2+.46,r()+.8)
  }
})

// The anchor plate spans the gutter and bears on both shoulders. A leg
// must never land on the removable slotted cover. The saddle has four
// flat socket screws and a narrow isolation gasket underneath.
function anchorage(b:Kit,x:number){
  b.box(x,.002,.398,.192,.004,.208,black)
  b.box(x,.008,.398,.189,.008,.206,seat)
  for(const side of sides)for(const end of sides){
    const u=x+side*.075,v=.398+end*.089
    b.cyl(u,.0133,v,.009,.0026,bar,9)
    b.box(u,.0149,v,.012,.0007,.002,black,.38*side+.619*end)
  }
}

type Bank={
  grip?:number
  rungs?:number
  lip?:boolean
  blocks?:number[]
  closed?:boolean
  joint?:'left'|'right'|'both'
}
export const copingHeight=.016

// +Z looks away from the water. A module is two feet long with a bed of
// exposed grout, a rounded nosing and three shallow anti-slip flutes.
// Interrupt both rails of the overflow channel at plinths and sockets.
export function edge(b:Kit,x:number,z:number,yaw:number,w:number,o:Bank={}){
  b.group(x,0,z,yaw,f=>{
    // Stop only the vertical returns against the adjoining apron. Running
    // the shorter length across the whole profile leaves a notch in the deck.
    const l=o.joint&&o.joint!=='right'?1:0,r=o.joint&&o.joint!=='left'?1:0
    f.box((l-r)*.008,-.0875,-.008,w-(l+r)*.016,.187,.016,trim)
    f.box((l-r)*.009,-.189,-.009,w-(l+r)*.018,.016,.018,ink)
    f.box(0,.003,.103,w,.006,.206,mortar)
    const n=Math.max(1,Math.round(w/.6096)),pitch=w/n
    const colors=[0xd6d6c9,0xd9dacd,0xd4d6c9,0xd9d8cf,0xd7d9ce]
    const seed=Math.round(Math.abs(x*71+z*511))
    for(let i=0;i<n;i++){
      const u=(i+.5)*pitch-w/2
      const color=colors[(seed+Math.imul(i+13,1397))%colors.length]
      f.box(u,.011,.103,pitch-.003,.01,.206,{...stone,color})
    }
    for(let j=0;j<3;j++)f.box(0,.0162,.0365+j*.011,w-.005,.001,.004,tread)
    f.box(0,.006,.251,w,.012,.085,trim)
    if(o.closed)return
    const gaps=(o.blocks||[]).map(u=>[u-.417,u+.417])
    if(o.grip!==undefined){
      const u=o.grip
      if(!o.lip)for(const side of sides){
        const v=u+side*ladderSpan/2
        gaps.push([v-.097,v+.097])
        anchorage(f,v)
        f.print(v,.0126,.39,.158,.158,lime,up,{mat:'trace',color:0xf8f8ec,density:22,rough:.75})
      }
      ladder(f,u,0,pi,o.rungs??5,o.lip?.142:.39,o.lip?copingHeight:.012)
    }
    let a=-w/2
    for(const [l,r] of gaps.sort((a,b)=>a[0]-b[0])){
      channel(f,a,l)
      a=r
    }
    channel(f,a,w/2)
  })
}

// Solid nosing at an outside corner. The two stop ends of the drain
// remain independent and can be lifted out from either side.
export function corner(b:Kit,x:number,z:number,sx:number,sz:number){
  b.box(x+sx*.103,.003,z+sz*.103,.206,.006,.206,mortar)
  b.box(x+sx*.103,.011,z+sz*.103,.203,.010,.203,stone)
  b.box(x+sx*.251,.006,z+sz*.14675,.085,.012,.2935,trim)
  b.box(x+sx*.103,.006,z+sz*.251,.206,.012,.085,trim)
}

function depthTiles(level:number){
  const key=level.toFixed(2)
  return graphic('pool:bank:'+key,444,148,(g,w,h)=>{
    const r=rng(Math.round(level*1000))
    const ink='#203b43'
    g.fillStyle='#c9c7b8';g.fillRect(0,0,w,h)
    for(let i=0;i<3;i++){
      g.fillStyle=i===0?'#e0e0cf':'#e8e7d8';g.fillRect(i*h+1.2,1.2,h-2.4,h-2.4)
    }
    type(g,key.slice(0,2),99,78,111,ink,84)
    type(g,key.slice(2),201,78,111,ink,92)
    type(g,'m',271,100,48,ink,34)
    g.fillStyle=ink;g.strokeStyle=ink
    g.beginPath();g.arc(384,73,9,0,2*pi);g.fill()
    g.lineCap='round';g.lineJoin='round'
    line(g,ink,10,338,66,351,49,375,70)
    line(g,ink,6,365,67,386,86,400,90)
    for(let j=0;j<2;j++){
      g.beginPath();g.strokeStyle=ink;g.lineWidth=3.6
      for(let i=0;i<=68;i++)g.lineTo(336+i,97+7*j+Math.sin(i*.38)*2)
      g.stroke()
    }
    g.beginPath();g.arc(370,74,55,0,2*pi);g.strokeStyle='#9c3a2e';g.lineWidth=8;g.stroke()
    line(g,'#9c3a2e',8,332,112,408,36)
    for(let i=0;i<1650;i++){
      g.fillStyle=r()>.5?'rgba(91,91,72,.13)':'rgba(170,173,161,.17)'
      g.fillRect(w*r(),h*r(),.3+1.8*r(),.3+1.7*r())
    }
  })
}

export function depth(b:Kit,x:number,z:number,yaw:number,level:number){
  // Align the inset to the actual deck grid, including scale quantization
  // in the vertex buffer. Three replacement tiles carry the full depth and warning.
  const pitch=.3048*Math.round(.67*1024)/1024
  const center=(u:number)=>pitch*(Math.floor(u/pitch)+.5)
  b.group(center(x),0,center(z),yaw,f=>{
    f.box(0,.0008,0,3*pitch-.002,.0016,pitch-.002,dye)
    f.print(0,.00235,0,3*pitch-.004,pitch-.004,depthTiles(level),up)
  })
}
