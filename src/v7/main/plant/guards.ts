import * as T from 'three'
import type {Kit} from '../../shared/kit'
import {circle,fill,graphic,line} from '../../../print'
import {api as a,along,out,paint,pi,rng,round,side,small} from '../craft/shop'
import {dust,rub,scour,seep,spall,spray} from './wear'

// Reusable cut-steel stencils. A 9 mm bridge holds the centres of the
// stencil in place. The letters are painted onto the pier, not a placard.
const character=(c:string)=>graphic('B1:letter:'+c,80,124,(g,w,h)=>{
  const rand=rng(c.charCodeAt(0)*67)
  const chalk='#ece6d2'
  g.save()
  g.lineJoin='bevel';g.lineCap='butt'
  g.strokeStyle=chalk;g.lineWidth=16
  const bar=(...points:number[])=>line(g,chalk,16,...points)
  if(c==='A'){
    bar(10,115,33,11,47,11,70,115)
    bar(23,78,57,78)
  }else if(c==='B'){
    bar(16,117,16,8)
    g.beginPath();g.moveTo(16,16);g.lineTo(44,16)
    g.bezierCurveTo(71,16,71,60,43,60);g.lineTo(16,60)
    g.moveTo(43,60);g.bezierCurveTo(74,60,73,109,43,109)
    g.lineTo(16,109);g.stroke()
  }else if(c==='C'){
    g.beginPath();g.moveTo(64,41)
    g.bezierCurveTo(64,6,16,5,16,41);g.lineTo(16,84)
    g.bezierCurveTo(16,119,64,118,64,83);g.stroke()
  }else if(c==='D'){
    g.beginPath();g.moveTo(16,116);g.lineTo(16,16);g.lineTo(40,16)
    g.bezierCurveTo(66,16,64,42,64,59);g.lineTo(64,68)
    g.bezierCurveTo(64,96,60,108,40,108);g.lineTo(16,108);g.stroke()
  }else if(c==='L'){
    bar(16,8,16,108,71,108)
  }else if(c==='1'){
    bar(15,39,42,16,45,16,45,114)
    bar(17,108,70,108)
  }else if(c==='2'){
    g.beginPath();g.moveTo(15,43);g.bezierCurveTo(15,1,65,11,65,37)
    g.bezierCurveTo(65,62,16,78,16,108);g.lineTo(72,108);g.stroke()
  }else if(c==='3'){
    g.beginPath();g.moveTo(9,16);g.lineTo(61,16);g.lineTo(61,22)
    g.lineTo(34,56);g.lineTo(34,59);g.bezierCurveTo(77,56,72,109,39,109)
    g.bezierCurveTo(24,109,15,102,15,87);g.stroke()
  }else if(c==='4'){
    bar(55,116,55,13,52,13,12,81,73,81)
  }
  g.globalCompositeOperation='destination-out'
  if('ABD4'.includes(c))fill(g,'black',c==='4'?26:36,0,4,124)
  for(let i=0;i<490;i++){
    g.globalAlpha=rand()**2*.84
    const x=rand()*w,y=rand()*h
    line(g,'black',.28+rand()*1.15,x,y,x+rand()*3,y+rand()**2*2)
  }
  g.restore()
})

// A moulded corner is one continuous extrusion. The reflector follows
// the same round nose with an extra 1.3 mm clearance. Its unwrapped
// length is also the UV coordinate, so scuffs continue around the fold.
function angle(tape:boolean){
  const pos:number[]=[],nrm:number[]=[],st:number[]=[],ix:number[]=[]
  const r=tape?.0421:.0408,start=tape?-.116:-.124
  const path:[number,number,number,number][]=[[start,r-.016,0,1]]
  for(let i=0;i<=5;i++){
    const a=(5-i)*pi/10,c=Math.cos(a),s=Math.sin(a)
    path.push([r*c-.016,r*s-.016,c,s])
  }
  path.push([r-.016,start,1,0])
  const span=-2*(start+.016)+r*pi*.5
  const ymin=tape?-.036:.011,ymax=tape?.036:.903
  for(let i=0;i<path.length;i++){
    const [x,z,nx,nz]=path[i]
    const t=i===0?0:i===path.length-1?1:(-start-.016+r*pi*(i-1)/10)/span
    pos.push(x,ymin,z,x,ymax,z)
    nrm.push(nx,0,nz,nx,0,nz);st.push(t,0,t,1)
    const j=i*2
    if(i>0)ix.push(j-2,j,j+1,j-2,j+1,j-1)
  }
  // Both returns are flush with the 7.5 mm steel liner. The triangular
  // fan closes the horizontal cut faces against the inner corner.
  if(!tape){
    const [x0,z0]=path[0]
    const h=.0075
    const outline=[[x0,h],...path,[h,x0]]
    for(const s of side){
      const top=s===1,y=top?ymax:ymin,k=pos.length/3
      pos.push(h,y,h);nrm.push(0,s,0);st.push(.5,top?1:0)
      for(let i=0;i<outline.length;i++){
        const [x,z]=outline[i]
        pos.push(x,y,z);nrm.push(0,s,0);st.push(i/(outline.length-1),top?1:0)
        if(i)top?ix.push(k,k+i,k+i+1):ix.push(k,k+i+1,k+i)
      }
      const j=pos.length/3
      for(const t of [h,z0])for(const v of [ymin,ymax]){
        pos.push(top?x0:t,v,top?t:x0)
        nrm.push(top?-1:0,0,top?0:-1);st.push(top?0:1,v===ymax?1:0)
      }
      if(top)ix.push(j,j+2,j+3,j,j+3,j+1)
      else ix.push(j,j+3,j+2,j,j+1,j+3)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(nrm,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(st,2))
  g.setIndex(ix)
  return g
}
const guard=angle(false),stripe=angle(true)
const pad=(variant:number)=>graphic('B1:rubber:'+variant,119,345,(g,w,h)=>{
  const r=rng(9001+variant*3408)
  fill(g,variant===1?'#3c3b35':'#393733',0,0,w,h)
  const grad=g.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,'#1c191586');grad.addColorStop(.12,'#2d2b2600')
  grad.addColorStop(.71,'#a99d8000');grad.addColorStop(1,'#a28a6b5c')
  g.fillStyle=grad;g.fillRect(0,0,w,h)
  for(let i=0;i<1438;i++){
    const x=r()*w,y=r()*h
    g.globalAlpha=r()*.19
    line(g,i%4?'#161717':'#ada180',.36+r()**3*1.74,x,y,x+r(),y+1+r()**6*14)
  }
  // Compression ring and rust dribbles from each fastener.
  for(const x of [25,w-25])for(const y of [42,h-47]){
    g.globalAlpha=.68
    circle(g,'#28261f',x,y+2,9);circle(g,'#151615',x,y,8)
    for(let i=0;i<20;i++){
      g.globalAlpha=r()*.33
      const u=x+(r()-.5)*11
      line(g,'#8e5932',.43+2*r(),u,y+4,u+r()*.55,y+5+r()**3*18)
    }
  }
  // Bumper height. Wear is strongest at the nose, with one broad pale
  // transfer from a vehicle and the lower, finer edge of a trolley.
  if(variant!==0)for(let i=0;i<85;i++){
    const u=w*(.5+(r()-.5)*.34),v=(variant===1?.478:.29)*h+r()**2*42
    const len=2+r()**3*w*.78,x=u-len*.5,y=v+(r()-.5)*13
    g.globalAlpha=.16+r()*.49
    line(g,i%4?'#c0ac83':'#191812',.36+r()**4*3.61,x,y,x+len*.45,y+2,x+len,y+1+len*.044)
  }
})

export const reflector=(v:number)=>graphic('B1:tape:'+v,148,41,(g,w,h)=>{
  const r=rng(73014+v*181)
  fill(g,['#cd9b3d','#bf9747','#d4a745'][v],0,0,w,h)
  // A pressed prismatic surface catches grime at the adhesive edges.
  for(let i=-3;i<17;i++)for(const s of side){
    g.globalAlpha=.081
    line(g,'#695233',.8,i*10,0,i*10+23*s,h)
  }
  for(let i=0;i<271;i++){
    g.globalAlpha=.053+r()*.24
    const y=i%2?r()**2*6:h-r()**2*6,x=r()*w
    line(g,'#4a4134',.32+r()*2.1,x,y,x+r()**3*7,y-.41)
  }
  if(v===1)for(let i=0;i<39;i++){
    const x=22+r()*59,y=6+r()*17
    g.globalAlpha=.17+r()*.39
    line(g,i%3?'#44352a':'#e1c89e',.44+r()**3*5,x,y,x+6+r()**2*55,y+(r()-.37)*6)
  }
  scour(g,w,h,r,v===1?269:111,1.5)
})

const splash=(n:number)=>graphic('B1:primer:'+n,132,276,(g,w,h)=>{
  const r=rng(34781+n*158)
  const flood=g.createLinearGradient(0,0,0,h)
  flood.addColorStop(0,'#42332596');flood.addColorStop(.17,'#49382900')
  flood.addColorStop(.53,'#6e563718');flood.addColorStop(.92,'#3d312d61')
  flood.addColorStop(1,'#493a2bcb')
  g.fillStyle=flood;g.fillRect(0,0,w,h)
  for(let i=0;i<1972;i++){
    const x=w*r(),y=h*r()
    g.globalAlpha=.036+r()*.361
    line(g,i%4?'#473d33':'#e4cc98',.38+r()**4*2.34,x,y,x+r()**2*4,y+r()**6*36)
  }
  // Small chips and exposed red oxide primer adjacent to the bolted strips.
  for(let i=0;i<162;i++){
    const x=i%2?w-r()**2*15:r()**2*15,y=h*r()
    g.globalAlpha=.4+r()*.49
    const d=.36+r()**4*3.9
    circle(g,'#dec482',x,y+1,d)
    circle(g,i%4?'#65412a':'#373a36',x,y,d)
  }
  scour(g,w,h,r,861,.75)
})

// Wash water carries aggregate toward the heel of a post. The scrubber
// clears the aisle and leaves a widening crescent at the four corners.
const foot=graphic('B1:guard foot',157,157,(g,w,h)=>{
  const r=rng(7812)
  for(let i=0;i<4;i++){
    g.save();g.translate(w*.5,h*.5);g.rotate(i*pi*.5)
    const fade=g.createLinearGradient(0,42,0,72)
    fade.addColorStop(0,'#28231e77');fade.addColorStop(.29,'#41332677')
    fade.addColorStop(.57,'#82604125');fade.addColorStop(1,'#83604100')
    g.fillStyle=fade;g.fillRect(-46,42,92,30)
    for(let j=0;j<496;j++){
      const x=(r()-.5)*105,y=44+r()**3*(j%2?32:21)
      g.globalAlpha=.14+r()*.53
      circle(g,j%9?'#443020':'#cfbf9b',x,y,.3+r()**4*.95)
    }
    g.restore()
  }
  scour(g,w,h,r,810,.66)
})

const chalk=paint('trace',0xfffef8,.91)
const housing=round(paint('concrete',0xaba897,.69),.006)
const lip=round(paint('rubber',0x353530,.65),.008)
const bolt=small(a.steel),oxide=small(a.oxide)
const cover=paint('rubber',0xffffff,.67)
const foil=small(paint('vinyl',0xffffff,.51))
export function post(k:Kit,x:number,z:number,i:number,j:number,ramp=false){
  const w=ramp?.61:.66,d=ramp?.64:.66
  const label=(ramp?'L':String.fromCharCode(65+j))+(i+1)
  const r=rng(3041+i*1027+j*597+(ramp?51743:0))
  const traffic=ramp?j===0?1:-1:j<2?1:-1
  const recent=!ramp&&i===2&&j===2||ramp&&j===0&&i===2
  const cuff=paint('concrete',recent?0xba8d45:0xb68642,.66)
  const band=paint('concrete',ramp?0x626e64:recent?0x5b6e65:0x59685e,.73)
  k.group(x,0,z,0,b=>{
    b.print(0,.00078,0,1.71*w,1.71*d,foot,[-pi/2,0,((i+j)%2)*pi],dust)
    b.box(0,1.442,0,w,2.884,d,housing)
    b.block(0,1.515,0,w+.061,3.03,d+.061,'pier:'+label)
    b.box(0,2.959,0,w+.21,.15,d+.19,paint('concrete',0x89897d,.74))
    b.box(0,.465,0,w+.015,.93,d+.015,cuff)
    b.box(0,.945,0,w+.039,.079,d+.039,lip)
    b.box(0,1.747,0,w+.0024,.556,d+.0024,band)
    // A4–D4 are closer to the turning apron. Their guards have worn
    // differently from the two replaced after a collision at C3 and L3.
    for(const sx of side)for(const sz of side){
      const angle=sx>0?(sz>0?0:pi/2):(sz>0?-pi/2:pi)
      const inside=sz===traffic
      const hit=inside&&!recent&&(sx===1||i===3)&&r()>.236
      const variant=hit?1+(i+j+(sx===1?1:0))%2:0
      b.group(sx*w*.5,0,sz*d*.5,angle,g=>{
        g.mesh(guard,0,0,0,{...cover,mark:pad(variant)})
        for(const [n,y] of [.224,.572].entries()){
          const torn=hit&&n===1
          if(torn&&((i===3&&j===1&&sx===1)||r()<.11))continue
          const kind=recent?2:torn?1:0
          g.mesh(stripe,0,y+(r()-.5)*.012,0,{...foil,mark:reflector(kind)})
        }
        for(const y of [.134,.795]){
          const metal=hit&&r()>.57?oxide:bolt
          g.cyl(-.064,y,.0275,.014,.0058,metal,6,out)
          g.cyl(.0275,y,-.064,.014,.0058,metal,6,along)
        }
      })
    }
    for(const yaw of [0,pi,pi/2,-pi/2]){
      const face=yaw===0?1:yaw===pi?-1:0
      const alignment=face===traffic||yaw===pi/2
      const width=face?w:d,depth=face?d:w
      b.group(0,0,0,yaw,g=>{
        const n=(r()-.5)*.013
        for(let j=0;j<2;j++)g.print((j-.5)*.203+n,1.747+(r()-.5)*.009,depth*.5+.0028,
          .185,.294,character(label[j]),0,chalk)
        g.print(0,.455,depth*.5+.0091,width-.248,.889,splash(r()>.5?1:0),0,dust)
        if(alignment){
          const knee=.39+r()*.29
          g.print(0,.119,depth*.5+.0101,width-.251,.227,spray(r()>.5?1:0),0,dust)
          if(!recent&&r()>.32)g.print((r()-.5)*.033,knee,depth*.5+.0104,
            width-.295,.12+r()**2*.19,rub,0,dust)
          if(r()>.74)g.print(.03,1.154,depth*.5+.0017,.386,.217,spall,0,dust)
          if(r()>.68)seep(g,(r()-.5)*.173,2.885,depth*.5+.0014,0,.262,.781,r()>.5?1:0)
        }
      })
    }
  })
}
