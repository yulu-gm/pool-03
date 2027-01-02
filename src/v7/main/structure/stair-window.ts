import {sunDir} from '../pools/data'
import {rooms} from '../../shared/world'
import {BufferGeometry,Float32BufferAttribute} from 'three'
import {graphic,fill,line,circle} from '../../../print'
import type {Kit,Surface,XYZ} from '../../shared/kit'
import {trim,ink,pi,sides,bronze,nickel,reveal} from './finish'
import {catchBow,condensationTray,glareScreen,hinge,sillFastener} from './stair-sash'
import {wirePitch,wireScale} from './stair-optics'

// World axes in this module are those of L0. Outside A and B the pool
// side of the building faces south-west. D sits above the north wing.
// These are the local, inward-looking frames of the four exposed walls.
type LightWell={x:number;y:number;w:number;h:number;n:number;flux:number;sun?:XYZ;hood?:boolean;screen?:boolean}
const [u,h,v]=sunDir
const south:XYZ=[u,h,-v],west:XYZ=[-v,h,-u]
const north:XYZ=[-.248,.344,-1]
const westStair:LightWell[]=[{x:3.86,y:1.782,w:2.087,h:1.302,n:3,flux:1.26,sun:south}]
// The records wing is loaded independently. Cap direct rays at its
// roof, leaving the full wire glass and diffuse sky in the light well.
const wing=rooms.wet
const recordsBlock:[number,number,number,number,number,number]=[
  wing.l-.30,-.30,wing.t-.30,wing.right+.30,wing.h+.30,wing.b+.30
]
const clerestory:LightWell[]=[2.73,4.116,5.502].map(x=>({
  x,y:1.824,w:1.164,h:1.571,n:2,flux:.765,sun:west
}))
// The service corridor sits under the banquet hall slab. Only the
// diffuse sky of its narrow light well reaches these three louvres.
const service:LightWell[]=[{x:8.12,y:2.25,w:1.94,h:.63,n:3,flux:.762,hood:true}]
const east:LightWell[]=[{x:1.09,y:1.79,w:1.791,h:1.496,n:3,flux:1.286}]
const returnWell:LightWell[]=[
  {x:33.515,y:6.412,w:.898,h:.615,n:3,flux:.32,sun:north,hood:true},
  {x:35.954,y:4.679,w:3.784,h:2.117,n:5,flux:3.62,sun:north,screen:true}
]

const sash={...ink('enamel',0x777963,.48),density:7}
const seal=trim('rubber',0x302f28,.72)
const mortar=ink('concrete',0x96927e,.71)
const zinc=trim('steel',0x959688,.55)
const bead=trim('enamel',0x757561,.651)
const lockbar=trim('brass',0x978468,.49)
const glass:Surface={mat:'glass',color:0xc4d8cf,rough:.21,shadow:false}
// Silver wire embedded at 12.7 mm pitch. Keep it in the luminous pane
// so it is filtered by the UV atlas at a distance, not a sheet of rods.
const resolution=3/wirePitch
const woven=graphic('stairs:wired',759,333,(g,w,h)=>{
  let s=4381627
  const rand=()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296
  fill(g,'#fffffb',0,0,w,h)
  // Rolled glass, wire shadows and the light-catching side of the steel.
  for(let i=0;i<9600;i++){
    const x=w*rand(),y=h*rand(),r=.26+rand()*1.25
    circle(g,'#776b5c21',x,y,r)
    circle(g,'#fffefb64',x-.37,y-.53,r*.78)
  }
  for(let i=0;i<w;i+=3){
    line(g,'#3c39395d',.67,i,0,i+.37,h)
    line(g,'#fffbf250',.48,i+.61,0,i+.98,h)
  }
  for(let i=0;i<h;i+=3)line(g,'#4743375c',.67,0,i,w,i-.41)
  for(let i=0;i<w*h*.0061;i++){
    const u=rand()*w,v=rand()*h
    circle(g,'#61502125',u,v,.92*rand()+.11)
    if(i<30)line(g,'#a99b8520',.39+rand(),u,0,u+1.5,rand()**1.63*h)
  }
  // Condensation leaves a thin mineral boundary and deposits by the
  // lower setting blocks. The hopper above the meeting rail stays dry.
  for(let i=0;i<w*.108;i++){
    const x=w*rand(),a=5+rand()**1.8*h*.519
    const fog=g.createLinearGradient(0,h,0,h-a)
    fog.addColorStop(0,'#67563150');fog.addColorStop(.28,'#967a4934')
    fog.addColorStop(1,'#86663d00')
    g.fillStyle=fog;g.fillRect(x,h-a,rand()*7+1,a)
    g.beginPath()
    g.moveTo(x,h-2)
    g.bezierCurveTo(x+1,h-.33*a,x-rand()*2,h-.62*a,x+rand(),h-a)
    g.lineWidth=.29+rand()*.73
    g.strokeStyle='#68552d28';g.stroke()
    circle(g,'#51462e75',x,h-.072*rand()*h,rand()*1.53)
  }
  for(let j=0;j<368;j++){
    const x=w*rand(),y=h-2-rand()**2*h*.126
    circle(g,rand()<.74?'#6c5e405d':'#fffbf2bb',x,y,rand()**2*1.21+.17)
  }
})
// Cut each lite from a different part of one sheet. Offsetting the UVs
// in whole wire steps maintains the pitch and avoids repeated drip paths
// across the adjacent sashes. Hopper lites use the dry top of the sheet.
function cut(width:number,height:number,bay:number,transom:boolean){
  const W=woven.w-1.2,H=woven.h-1.2
  const left=3*(bay*47%Math.floor((W-width*resolution)/3))
  const bottom=transom?H-height*resolution:0
  // The 19 mm air space darkens the gasket, especially along the lower
  // rebate. The asymmetric scatter is baked into the aperture vertices;
  // no extra transparent sheet, render target or shadow caster.
  const u=[0,.024,.079,.5*width,width-.079,width-.024,width]
  const v=[0,.026,.086,height*.42,height*.73,height-.038,height]
  const positions:number[]=[],uv:number[]=[],colour:number[]=[],index:number[]=[]
  function node(i:number,j:number){
    const x=u[i],y=v[j]
    positions.push(x-width*.5,y-height*.5,0)
    uv.push((left+x*resolution)/W,(bottom+y*resolution)/H)
    const dx=Math.min(x,width-x),dy=Math.min(y,height-y)
    const recess=(1-.52*Math.exp(-dx/.029))*(1-.47*Math.exp(-dy/.032))
    const lower=(transom?.13:.45)*Math.exp(-y/.134)
    const shade=.952+.036*Math.sin(.41*bay+x*17+y*11)
    const light=shade*recess*(1-lower)
    const stain=(1-recess)*.166+lower*.6
    colour.push(light,light*(1-.38*stain),light*(1-.91*stain))
    return positions.length/3-1
  }
  // Keep the four measured corners first in TL, TR, BL, BR order.
  const W1=u.length-1,H1=v.length-1
  const corners=[node(0,H1),node(W1,H1),node(0,0),node(W1,0)]
  const grid:number[][]=[]
  for(let j=0;j<=H1;j++){
    grid[j]=[]
    for(let i=0;i<=W1;i++){
      grid[j][i]=(!i||i===W1)&&(!j||j===H1)?corners[(j?0:2)+(i?1:0)]:node(i,j)
      if(i&&j)index.push(grid[j-1][i-1],grid[j-1][i],grid[j][i-1],grid[j][i-1],grid[j-1][i],grid[j][i])
    }
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setAttribute('color',new Float32BufferAttribute(colour,3))
  g.setIndex(index)
  g.computeVertexNormals()
  g.name='stair-wire'
  return g
}
const weep=graphic('stairs:weep',78,127,(g,w,h)=>{
  let s=193703
  const rand=()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296
  for(let i=0;i<48;i++){
    const x=w*(.14+rand()*.578),y=8+rand()**2.89*(h-8)
    const drip=g.createLinearGradient(x,0,x+1,y)
    drip.addColorStop(0,'#63442138');drip.addColorStop(1,'#77593100')
    g.fillStyle=drip;g.fillRect(x,0,1+rand()*5,y)
    if(i%3===0)line(g,'#71543326',.56,x,0,x-1,y*.73)
    if(i%5===0)circle(g,'#6c553747',x,2+rand()**2.45*29,1+rand())
  }
})

// +Z faces inside, 0 is the face of the wall. A deep pressed subframe
// encloses 8 mm obscured glass. The sill stops 12 mm clear of the grip.
function windowBay(b:Kit,id:string,p:LightWell){
  const {w,h,n,sun,flux,hood}=p
  const L=w/2,T=h/2
  const a=L-.055,v=T-.052,head=hood?v:v*.345
  // Rear returns behind the wall. Side strikes and the tilt-in hopper
  // never protrude past the sill on the passenger side.
  for(const f of sides){
    b.box(f*(L-.0275),0,-.103,.055,h,.202,sash)
    b.box(f*(L-.02),0,.002,.049,h+.026,.008,zinc)
    b.box(0,f*(T-.026),-.103,2*a,.052,.202,sash)
    b.box(0,f*(T-.017),.002,w-.089,.04,.008,zinc)
    b.box(f*(L-.048),0,-.035,.018,h-.099,.051,bronze)
    b.box(0,f*(T-.049),-.035,w-.114,.016,.051,bronze)
    for(const t of sides)b.rod(f*(L-.026),t*(T-.083),.006,f*(L-.026),t*(T-.083),.011,.005,nickel,7)
  }
  b.box(0,-T-.016,-.068,w+.048,.032,.177,mortar)
  b.box(0,-T-.015,.021,w+.049,.031,.006,zinc)
  // Drainage paths end below the meeting rail stays.
  for(const s of sides){
    sillFastener(b,s*(L-.051),-T-.015,s)
    b.box(s*(L-.114),-T-.016,.0245,.066,.006,.001,reveal)
    if(!hood&&(s<0||n===2)){
      const h=s<0?.483:.298
      b.print(s*(L-.109),-T-.032-h/2,.0013,.19,h,weep,0,trim('trace',0x77613f,.94))
    }
  }
  // Each joint is stopped between the stiles; there is no full sheet
  // crossing an opaque central post.
  const step=(2*a+.052)/n
  for(let i=1;i<n;i++){
    const x=-a-.026+step*i
    b.box(x,0,-.112,.052,2*v,.16,sash)
    b.box(x,0,-.029,.027,2*v,.006,zinc)
  }
  const rows=hood?[[-v,v]]:[[-v,head-.024],[head+.024,v]]
  for(let i=0;i<n;i++){
    const span=step-.052,x=(i+.5)*step-a-.026
    condensationTray(b,x,-v,span)
    if(!hood){
      b.box(x,head,-.111,span,.048,.139,sash)
      b.box(x,head,-.038,span,.019,.007,zinc)
    }
    for(const [lo,hi] of rows){
      const y=(lo+hi)/2,height=hi-lo
      const tint=id==='F'?0xe1edf7:0xe6f2ff
      const sky=id==='A'?2.52:id==='B'?2.32:id==='F'?1.87:hood?(sun?1.72:1.57):1.77
      const output=sky*(i%3===1?.924:1)*(lo>0?.93:1)
      const lite=cut(span+.001,height+.001,Math.round(p.x*14)+i,lo>0||!!hood)
      b.mesh(lite,x,y,-.172,{mat:'sky',color:tint,circuit:8,emit:output,scale:wireScale,mark:woven,shadow:false})
      b.box(x,y,-.153,span-.0006,height-.0006,.008,glass)
      for(const side of sides){
        b.box(x+side*(span/2-.008),y,-.144,.016,height,.01,seal)
        b.box(x,side>0?hi-.008:lo+.008,-.144,span-.032,.016,.01,seal)
        b.box(x+side*(span/2-.006),y,-.126,.012,height,.026,zinc)
        b.box(x,side>0?hi-.006:lo+.006,-.126,span-.024,.012,.026,side<0?bead:zinc)
      }
    }
    if(hood){
      for(let i=-1;i<=1;i++)
        b.box(x,i*.132,-.07,span,.015,.131,sash,[.593,0,0])
    }else{
      // Spring catch above the hopper, and two pairs of pin hinges on
      // the meeting rail. No handles on the fixed lower pane.
      if(p.screen&&i===0)glareScreen(b,x,span,-v,head)
      for(const s of sides)hinge(b,x+span*.298*s,head)
      b.box(x,head+.047,-.089,span,.029,.087,sash)
      b.box(x,v-.014,-.097,.071,.061,.106,reveal)
      b.box(x,v-.011,-.033,.039,.024,.022,zinc)
      catchBow(b,x,v)
      b.rod(x,v-.014,-.026,x,v-.076,-.011,.007,bronze,7)
      b.rod(x-.017,v-.076,-.011,x+.017,v-.076,-.011,.008,lockbar,7)
    }
  }
  // Switch-independent light is integrated by the transport solver,
  // including the angular solar disk, frames, louvers and rail shadows.
  b.light({x:0,y:0,z:-.168,w:2*a,d:2*v,normal:[0,0,1],color:0xd3e8ff,
    power:flux,circuit:8,sun,sunBlock:id==='B'?recordsBlock:undefined,id:'daylight:'+id})
}

export function inwardWall(b:Kit,id:string,side:number,x0:number,x1:number,depth:number,bottom:number,top:number,mat:Surface,tower=false){
  const list=tower?returnWell:
    id==='A'&&side<0&&x0>.12&&x1>7?westStair:
    id==='B'&&side>0&&x1>11?clerestory:
    id==='D'&&side>0&&x1>11?service:
    id==='F'&&side<0&&Math.abs(x1-2.18)<.001?east:[]
  const thickness=tower?.112:.11
  function band(l:number,r:number,lo=bottom,hi=top){
    const receiver=id==='A'&&x1>7||id==='B'&&x1>11||id==='D'&&x1>11||tower
    if(r>l)b.box((l+r)/2,(lo+hi)/2,side*(depth+thickness/2),r-l,hi-lo,thickness,
      receiver?{...mat,density:tower?16:19}:mat)
  }
  let l=x0
  for(const p of list){
    const left=p.x-p.w/2,right=p.x+p.w/2
    if(left<=l||right>=x1)throw Error('Bad stair wall '+id)
    if(tower&&l===x0){
      // The 180 mm reveal on the common landing already carries the
      // first 258 mm below the threshold. Seat its underside on the wall.
      band(l,l+.18,bottom,-.258)
      band(l,l+.18,0)
      band(l+.18,left)
    }else band(l,left)
    band(left,right,bottom,p.y-p.h/2)
    band(left,right,p.y+p.h/2)
    b.group(p.x,p.y,side*depth,side>0?pi:0,k=>windowBay(k,id,p))
    l=right
  }
  band(l,x1)
}
