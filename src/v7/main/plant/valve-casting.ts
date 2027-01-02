import * as T from 'three'
import type {Kit} from '../../shared/kit'
import {graphic,type,fill,circle,line,stain} from '../../../print'
import {api,pi,rng,small,paint,turned,out,label} from '../craft/shop'

// The foundry mark is on the front of the actual cover. Bolt seats have
// a darker contact annulus and leave a short ferric stain below the rim.
// One impression serves all six castings. Keep the per-valve IDs distinct.
const face=graphic('B1:bonnet',216,216,(g,w,h)=>{
  const r=rng(4479),u=w/.366,m=w*.5
  fill(g,'#6c7165',0,0,w,h)
  circle(g,'#414238',m,m,.18*u)
  circle(g,'#738075',m,m,.178*u)
  circle(g,'#4b5144',m,m,.129*u)
  circle(g,'#858e7c',m,m-.83,.126*u)
  circle(g,'#676f60',m,m,.124*u)
  for(let i=0;i<8;i++){
    const x=m+u*.1537*Math.cos(i*pi/4),y=m-u*.1537*Math.sin(i*pi/4)
    const dark=g.createRadialGradient(x,y,10,x,y,21)
    dark.addColorStop(0,'#1e1712');dark.addColorStop(.35,'#42281bdc');dark.addColorStop(1,'#72371900')
    g.fillStyle=dark;g.fillRect(x-21,y-21,42,42)
    for(let j=0;j<52;j++){
      const t=r()*pi*2,d=12.6+r()**2*5.5
      circle(g,j%3?'#3c291b87':'#b0815487',x+d*Math.cos(t),y+d*Math.sin(t),.3+r()**2*1.2)
    }
    for(let j=0;j<11;j++){
      const a=x+(r()-.5)*17,d=y+11+r()*2
      line(g,j%3?'#64321947':'#9f59312a',r()*2+.3,a,d,a+r()-.5,d+1+21*r()**3)
    }
  }
  for(const [name,y] of [['MERCER',-55],['1984',65]] as const){
    for(const [dy,c] of [[1.6,'#252c23'],[-.8,'#b5af95'],[0,'#6e7b6c']] as const){
      type(g,name,m,m+y+dy,12,c,65,'bold serif')
    }
  }
  // Casting pits and the exposed, turned outer lip.
  for(let i=0;i<1243;i++){
    const x=w*r(),y=h*r()
    circle(g,i%3?'#3b302346':'#bbb1908c',x,y,.31+r()**3*.71)
  }
  for(let i=0;i<252;i++){
    const t=r()*pi*2,d=104+r()**2*3.6
    g.beginPath();g.arc(m,m,d,t,t+.003+r()**3*.15)
    g.lineWidth=.41+r();g.strokeStyle=i%3?'#b6aaa183':'#5346349e';g.stroke()
  }
  stain(g,w,h,.126)
})
const stamp=graphic('B1:fastener',72,72,(g,w,h)=>{
  fill(g,'#bcbab0',0,0,w,h)
  const r=rng(31503)
  for(let i=0;i<182;i++)circle(g,i%4?'#7d573c4b':'#52361574',r()*w,r()*h,r()**3*2.51+.31)
  type(g,'8.8',36,38.3,21,'#e7d9b9',44,'bold monospace')
  type(g,'8.8',36,36.2,21,'#413623',44,'bold monospace')
  stain(g,w,h,.176)
})

// Profiles run from the back seat towards +Z, in metres. Split normals
// across the flats and chamfer of a forged head. The front uses the same
// planar projection as its outer turn. Do not leave a decal above the die.
function die(n:number,profile:number[][]){
  const pos:number[]=[],uv:number[]=[],rgb:number[]=[],ix:number[]=[]
  const width=Math.max(...profile.map(row=>row[0]))*2
  const put=(i:number,j:number)=>{
    const [r,z,k]=profile[j],t=2*pi*i/n,x=r*Math.cos(t),y=r*Math.sin(t)
    pos.push(x,y,z);uv.push(.5+x/width,.5+y/width);rgb.push(k,k,k)
  }
  for(let i=0;i<n;i++){
    for(let j=0;j<profile.length-1;j++){
      const k=pos.length/3
      put(i,j);put(i+1,j);put(i,j+1)
      ix.push(k,k+1,k+2)
      if(profile[j+1][0]!==0){
        put(i+1,j+1)
        ix.push(k+2,k+1,k+3)
      }
    }
    // Close the back even where the cover overhangs the valve body.
    if(i>0&&i+1<n){
      const k=pos.length/3
      put(0,0);put(i+1,0);put(i,0)
      ix.push(k,k+1,k+2)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(ix);g.computeVertexNormals()
  return g
}
const cover=die(32,[[.178,0,.39],[.183,.004,.71],[.183,.025,.73],[.1785,.029,1],[0,.029,.89]])
const screw=die(6,[[.017,0,.34],[.017,.0184,.82],[.014,.022,1],[0,.022,.86]])
const keeper=die(6,[[.035,0,.39],[.035,.017,.73],[.03,.022,1],[0,.022,.97]])

// A continuous thread starts above the gland and ends below the yoke.
// Its root cuts into the twelve flats of the 52 mm spindle by 0.6 mm.
function helix(){
  const p:number[]=[],uv:number[]=[],ix:number[]=[],rgb:number[]=[]
  const steps=12,turns=12
  for(let i=0;i<=turns*steps;i++){
    const t=2*pi*i/steps,z=.367+.014*i/steps
    for(const [r,d,k] of [[.0245,-.005,.34],[.0298,0,1],[.0245,.005,.46]]){
      p.push(r*Math.cos(t),r*Math.sin(t),z+d)
      uv.push(i/steps/turns,.5+100*d);rgb.push(k,k,k)
    }
    if(!i)continue
    for(const j of [i*3-3,i*3-2])ix.push(j,j+3,j+1,j+1,j+3,j+4)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix);g.computeVertexNormals()
  return g
}
const thread=helix()

// The cut is 3.1 mm across and reaches the dark root of the stud.
// Form the two halves once and reuse them on all six slotted heads.
function driver(){
  const face=new T.Shape(),r=.0166,a=Math.asin(.00194/r)
  face.absarc(0,0,r,a,pi-a,false);face.closePath()
  const g=new T.ExtrudeGeometry(face,{depth:.0034,bevelEnabled:true,
    bevelSize:.00038,bevelThickness:.00038,bevelSegments:1,curveSegments:6})
  return g
}
const slot=driver()
const plate={...paint('enamel',0xbec2ba,.429),mark:face,density:28}
const iron=small(api.iron),nickel=small(api.nickel),bronze=small(api.brass)
export function castValve(b:Kit,index:number){
  const r=rng(713476+index*1421)
  b.mesh(cover,0,0,.3125,plate)
  for(let j=0;j<8;j++){
    const t=j*pi/4,x=.1537*Math.cos(t),y=.1537*Math.sin(t)
    const tint=r()<.24?0x9b6336:r()<.61?0x8e8c78:0xb49f80
    b.cyl(x,y,.34325,.022,.0035,iron,12,out)
    b.mesh(screw,x,y,.345,{...small(paint('enamel',tint,.371)),mark:stamp},[0,0,r()*pi/3])
  }
  b.box(0,-.076,.3423,.108,.035,.0017,bronze)
  b.print(0,-.076,.34346,.1,.031,label('OPEN  ↺','','#985438','#e3d5bb',104,37))
  turned(b,[0,0,0],[[.048,.3412],[.056,.344],[.056,.351],[.048,.355],
    [.036,.355],[.033,.361],[.024,.361]],small(paint('enamel',0x725d44,.44)),16,out)
  b.cyl(0,0,.554,.026,.434,api.brass,12,out)
  b.mesh(thread,0,0,0,nickel)
  // The handwheel boss is one turned casting, with a 52 mm bore and
  // an annular seat for the front washer. Keep the face out of the
  // low resolution, occluded sample at the middle of the spindle.
  turned(b,[0,0,0],[[.026,.6585],[.061,.6585],[.068,.664],[.068,.68],
    [.071,.684],[.071,.731],[.068,.735],[.068,.744],[.064,.7495],
    [.048,.7495],[.026,.7495]],{...api.red,density:42},20,out)
  // The spindle stops inside the nut. The driver remains visible.
  b.mesh(keeper,0,0,.757,api.brass,[0,0,.216+.743*index])
  b.cyl(0,0,.783,.017,.009,small(api.rim),14,out)
  for(const i of [0,1])b.mesh(slot,0,0,.78772,iron,[0,0,.377+index+i*pi])
}
