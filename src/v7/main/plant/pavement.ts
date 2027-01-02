import * as T from 'three'
import type {Kit} from '../../shared/kit'
import {graphic,line,fill,circle} from '../../../print'
import {api as a,pi,up,side,paint,rng,small} from '../craft/shop'
import {dust,scour,spall,rub} from './wear'
import {reflector} from './guards'
import {trolleyGauge} from '../continuity'

// A thin curved receiver, laid along the front axle path. Twin tracks are
// sampled at constant arc length. The outer tyre travels farther during the
// turn. Nothing is drawn beneath posts, closed stalls or through the wall.
const tread=(i:number)=>graphic('B1:tyre:'+i,74,522,(g,w,h)=>{
  const r=rng(7364+i),ink='#302c26'
  for(let j=0;j<6;j++){
    const x=5+j*10.85
    const grad=g.createLinearGradient(0,0,0,h)
    grad.addColorStop(0,ink+'00')
    grad.addColorStop(.216,ink+'1f');grad.addColorStop(.523,ink+'35')
    grad.addColorStop(.678,ink+'34');grad.addColorStop(1,ink+'00')
    g.fillStyle=grad;g.fillRect(x,0,11,h)
    for(let k=0;k<5;k++){
      const u=x+r()*8
      g.beginPath();g.moveTo(u,0)
      g.bezierCurveTo(u+3,118,u-4,390,u,h)
      g.strokeStyle=grad;g.lineWidth=1.19+r()**3*4.25;g.stroke()
    }
  }
  for(let j=0;j<62;j++){
    const y=4+j*8.29
    g.globalAlpha=.2*Math.sin(y*pi/h)**2
    for(let k=0;k<5;k++){
      if(r()<.31)continue
      const x=9+k*11.4
      line(g,ink,1+r()*6,x,y,x+7,y+(2-k)*.62)
    }
  }
  // Rubber skips on dry aggregate, especially along the straight run.
  scour(g,w,h,r,2150,.93)
  g.globalCompositeOperation='destination-out'
  for(let j=0;j<37;j++){
    const x=r()*w,y=r()*h,d=14+r()*42
    const gap=g.createRadialGradient(x,y,0,x,y,d)
    gap.addColorStop(0,'#000000ea');gap.addColorStop(1,'#00000000')
    g.globalAlpha=.49+r()*.46;g.fillStyle=gap
    g.fillRect(x-d,y-d,d*2,d*2)
  }
  g.globalAlpha=1
  const wall=g.createLinearGradient(0,0,w,0)
  for(const t of [0,.13,.87,1])wall.addColorStop(t,t===0||t===1?'black':'#00000000')
  g.fillStyle=wall;g.fillRect(0,0,w,h)
})
function run(b:Kit,points:number[][],offset:number,seed:number,subdued=false,cart=false){
  const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,cart?.004:.0032,z)))
  const n=Math.max(7,Math.ceil(curve.getLength()/(cart?.094:.25)))
  for(const s of side){
    const pos:number[]=[],st:number[]=[],index:number[]=[]
    const direction=(seed+s*.5+.5)%2
    for(let i=0;i<=n;i++){
      const f=i/n,p=curve.getPointAt(f),v=curve.getTangentAt(f)
      for(const t of side){
        const d=s*offset+t*(cart?.037:subdued?.102:.148)
        pos.push(p.x-v.z*d,p.y,p.z+v.x*d)
        st.push(.5+t*s*.5,direction?f:1-f)
      }
      const j=i*2
      if(i)index.push(j-2,j-1,j,j,j-1,j+1)
    }
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geom.setAttribute('uv',new T.Float32BufferAttribute(st,2))
    geom.setIndex(index);geom.computeVertexNormals()
    geom.userData.lightFace=2
    b.mesh(geom,0,0,0,{...dust,density:8,color:subdued?0xc1bdb1:0xffffff,mark:tread(seed%2)})
  }
}

// A loaded maintenance trolley turns around the return wall. Use the
// same gauge as at J and let both tyres follow the actual corner.
export function cartTrace(b:Kit){
  run(b,[[-6.979,.341],[-4.681,.308],[-3.883,.664],[-3.573,1.619],[-3.592,3.326],
    [-3.264,4.117],[-2.671,4.439],[-1.186,4.384]],trolleyGauge*.5,2,true,true)
}

const stripe=(short:boolean)=>graphic('B1:stripe:'+short,short?27:31,short?277:516,(g,w,h)=>{
  const r=rng(short?98:77)
  fill(g,short?'#d1caad':'#cec9b2',1,0,w-2,h)
  for(let i=0;i<16;i++){
    const x=i<8?r()*4:w-4*r(),y=r()*h
    g.globalAlpha=r()*.38;line(g,'#4a4942',1+r()*3,x,y,x+r(),y+r()*23)
  }
  scour(g,w,h,r,short?240:504,1.8)
})
const arrow=graphic('B1:road arrow',304,213,(g,w,h)=>{
  g.beginPath()
  g.moveTo(2,87);g.lineTo(225,87);g.lineTo(162,33);g.lineTo(191,4);g.lineTo(302,104)
  g.lineTo(191,209);g.lineTo(162,180);g.lineTo(225,125);g.lineTo(2,125);g.closePath()
  g.fillStyle='#c68b2c';g.fill()
  const r=rng(226)
  g.clip()
  for(let i=0;i<281;i++){
    const y=h*r(),x=w*r()
    g.globalAlpha=r()*.61
    line(g,'#67442c',r()**3*6+.25,x,y,x+8+r()**3*52,y+(r()-.5)*3)
  }
  scour(g,w,h,r,1531,1.45)
})
const worn=paint('concrete',0xffffff,.63)
export function rule(b:Kit,x:number){
  b.print(x,.00183,11.33,.104,4.82,stripe(false),up,worn)
}
export function dash(b:Kit,x:number,z:number,i:number){
  b.print(x,.00112,z,.091,.95,stripe(true),[-pi/2,0,(i%2?1:-1)*pi/2],worn)
}

const blush=graphic('B1:tire dust',154,210,(g,w,h)=>{
  const r=rng(314)
  g.translate(w*.5,h*.56)
  for(let i=0;i<64;i++){
    g.save()
    g.rotate((r()-.5)*.66)
    const x=(r()-.5)*69,y=(r()-.5)*h*.26
    g.globalAlpha=.04+r()*.16
    line(g,'#302e29',4+r()**3*12,x,y+16,x+(r()-.5)*6,y-11-r()**3*87)
    g.restore()
  }
  scour(g,w,h,r,792)
})
const fracture=graphic('B1:shrinkage',401,121,(g,w,h)=>{
  const r=rng(724);g.lineJoin='round'
  function crack(x:number,y:number,length:number,k:number){
    const points=[x,y]
    for(let j=0;j<length;j++){
      x+=r()*6;y+=k+(r()-.5)*6
      points.push(x,y)
      if(k===0&&j%36===14)crack(x,y,12,j%2?1.24:-1.24)
    }
    g.globalAlpha=.2;line(g,'#512e1c',k?2.4:4.3,...points)
    g.globalAlpha=.69;line(g,'#211d17',k?.71:1.44,...points)
    for(let j=1;j<points.length;j+=2)points[j]+=1
    g.globalAlpha=.38;line(g,'#dad2b6',.77,...points)
  }
  crack(5,h*.62,121,0)
  scour(g,w,h,r,1047)
})
const patch=graphic('B1:patch',195,141,(g,w,h)=>{
  const r=rng(83)
  // Asphalt primer remains at the corners of the saw cut. The mortar has
  // a hand-trowelled edge and occasional exposed chips along the old slab.
  fill(g,'#514c42a9',8,7,w-16,h-14)
  fill(g,'#75736ed8',9,8,w-18,h-16)
  for(const t of side){
    const y=t<0?7:h-7,x=t<0?8:w-8
    line(g,'#34332b99',.77,3,y,w-4,y)
    line(g,'#60544191',.65,x,2,x,h-3)
    for(let i=0;i<77;i++){
      const v=(r()-.5)*3,d=.24+r()**4*2
      circle(g,i%3?'#766c5d97':'#5b584866',7+r()*(w-14),y+v,d)
      circle(g,i%3?'#92806f8e':'#4e4b4066',x+v,7+r()*(h-14),d)
    }
  }
  g.save();g.globalCompositeOperation='source-atop'
  for(let i=0;i<1661;i++){
    g.globalAlpha=r()*.28
    const y=r()*h,x=r()*w
    const col=i%3?'#423627':'#b8b8a5'
    if(i<244)line(g,col,r()**3*3+.3,x,y,x+6+r()**3*41,y+1+(r()-.56)*5)
    circle(g,col,x,y,.24+r()**4*1.09)
  }
  g.restore();scour(g,w,h,r,964,.48)
})

// The moulded stop is a tapered section with real counterbores. A tyre
// rolls onto the 20° face. The fasteners sit below the rubber crown.
function stopShape(){
  const a=.895,hi=.134,rad=.032,toe=.044
  const profile=[[-.082,0],[-.082,.032],[-.051,.119],[-toe,hi],
    [toe,hi],[.051,.119],[.082,.032],[.082,0]]
  const pos:number[]=[]
  // Split normals at the arrises of the extrusion and its two end caps.
  for(let i=0;i<profile.length-1;i++){
    const [z,y]=profile[i],[t,h]=profile[i+1]
    if(i!==3)pos.push(-a,y,z,-a,h,t,a,h,t,-a,y,z,a,h,t,a,y,z)
    if(i)for(const s of side){
      const x=a*s
      if(s===1)pos.push(x,y,z,x,h,t,x,0,-.082)
      else pos.push(x,h,t,x,y,z,x,0,-.082)
    }
  }
  const crown=new T.Shape()
  crown.moveTo(-a,-toe);crown.lineTo(a,-toe)
  crown.lineTo(a,toe);crown.lineTo(-a,toe);crown.closePath()
  for(const s of side){
    const hole=new T.Path()
    hole.absarc(s*.707,0,rad,0,2*pi,true)
    crown.holes.push(hole)
    for(let j=0;j<12;j++){
      const u=j*pi/6,v=(j+1)*pi/6
      const x=s*.707+rad*Math.cos(u),z=rad*Math.sin(u)
      const p=s*.707+rad*Math.cos(v),t=rad*Math.sin(v)
      pos.push(x,hi,z,p,.1,t,p,hi,t,x,hi,z,x,.1,z,p,.1,t)
    }
  }
  const cut=new T.ShapeGeometry(crown,6).rotateX(-pi/2).translate(0,hi,0).toNonIndexed()
  pos.push(...cut.getAttribute('position').array)
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  shape.computeVertexNormals()
  return shape
}
const stop=stopShape()
const stopRubber=paint('rubber',0x41403a,.76)
const dirt=graphic('B1:kick-up',262,82,(g,w,h)=>{
  const r=rng(6241)
  for(let i=0;i<2205;i++){
    const u=(r()-.5)*w*.927,v=(r()-.5)
    const x=w*.5+u,y=h*.53+Math.sign(v)*v**2*123
    g.globalAlpha=r()*.61*(1-Math.abs(v)*1.29)
    circle(g,i%7?'#3e362c':'#c6b991',x,y,.23+r()**4*1.26)
  }
  for(const x of [40,w-40]){
    for(let i=0;i<52;i++){
      const u=x+(r()-.5)*13,y=17+r()*52
      g.globalAlpha=r()*.29
      line(g,i%3?'#7b4828':'#8e7459',.48+r()*2,u,y,u+1.5,y+r()*13)
    }
  }
})

export function chock(b:Kit,x:number,z:number,i:number){
  b.group(x,0,z,0,k=>{
    k.mesh(stop,0,0,0,stopRubber)
    k.block(0,.068,0,1.79,.136,.166,'wheel-stop')
    k.print(0,.00142,0,2.316,.721,dirt,up,dust)
    for(const s of side){
      k.cyl(s*.707,.098,0,.032,.004,small(a.ink),12)
      k.cyl(s*.707,.105,0,.026,.006,small(a.steel),10)
      k.cyl(s*.707,.116,0,.015,.016,i===4?small(a.steel):small(a.oxide),6)
      const v=(i+(s===1?1:0))%3
      const pigment=paint('vinyl',v===1?0xe2d4b5:0xfff9e9,.6)
      k.group(s*.51,0,0,pi,f=>{
        f.print(0,.07597,.0678,.287,.091,reflector(v),[-Math.atan2(.031,.087),0,0],pigment)
      })
      k.print(s*.51,.13536,0,.287,.083,reflector(v===1?1:0),up,pigment)
    }
  })
}

export function driveway(b:Kit){
  for(const x of [4.983,12.815,20.614])b.print(x,.00132,11.2,1.62,1.12,arrow,up,worn)
  // Bays 21 and 26 lost most of their clear width to two retrofitted
  // piers. The old numbers remain legible beneath exclusion stripes.
  for(const x of [-21.91,-7.51]){
    for(let i=0;i<8;i++){
      const z=10.289+i*.473
      b.print(x,.00167,z,.09,2.601,stripe(true),[-pi/2,0,1.37],paint('trace',0xebbc55,.92))
    }
  }
  for(const x of [-19.03,-16.15,-13.27,-10.39]){
    for(const s of side){
      b.print(x+s*.731,.0021,13.591,.703,.621,blush,[-pi/2,0,s*.08],dust)
      b.print(x+s*.532,.1367,13.955,.327,.081,rub,up,dust)
    }
  }
  run(b,[[-6.07,5.655],[-10.862,5.689],[-15.66,5.43],[-18.45,6.642],[-19.16,8.93],[-19.07,13.73]],.75,1)
  run(b,[[-4.341,4.965],[-10.22,5.27],[-13.89,5.652],[-15.818,8.511],[-16.02,11.154],[-16.045,13.68]],.717,2,true)
  // The near wheel clears the slot in the maintenance-side catch pit.
  run(b,[[-4.41,5.851],[-7.92,6.071],[-9.99,8.84],[-10.314,11.519],[-10.41,13.718]],.8,0)
  run(b,[[-5.47,6.694],[-5.279,8.505],[-4.529,10.153],[-2.394,11.102],[1.343,11.211],[6.511,11.152]],.751,3)
  run(b,[[-.135,11.33],[4.221,11.164],[9.684,11.042],[16.038,11.281],[24.72,11.193]],.781,2)
  run(b,[[4.826,11.423],[8.493,11.401],[13.72,11.536],[19.06,11.22],[23.396,11.022]],.743,1,true)

  b.print(-3.686,.0021,6.746,1.446,1.093,patch,up,dust)
  b.print(-4.619,.00245,6.839,1.925,.46,fracture,[-pi/2,0,.13],dust)
  b.print(-7.853,.00215,7.722,2.12,.618,fracture,[-pi/2,0,-.48],dust)
  b.print(-14.71,.00176,5.681,3.46,.743,fracture,[-pi/2,0,2.12],dust)
  b.print(-16.951,.00148,8.634,.916,.491,spall,up,dust)
  b.print(-8.027,.00141,4.817,1.682,.818,patch,up,dust)
  b.print(6.484,.00175,10.534,2.426,.659,fracture,[-pi/2,0,-1.24],dust)
  b.print(13.742,.00153,8.592,2.02,1.128,patch,up,dust)
  b.print(18.408,.00156,12.488,3.269,.951,fracture,[-pi/2,0,.91],dust)
}
