import type { Kit } from '../../shared/kit'
import { graphic, fill, line } from '../../../print'
import { api as a, side, pi, up, along, label, small, screw, rng } from './shop'
import { files } from './storage'
import { glaze, rub } from './occupation/wear'

// Roller pitch and stop positions are also used in the return-path test.
// Local +Z points down the rail. The fully open run is 3.57 m.
const start=-17.67,travel=3.57,axles=[-.245,.143]
const radius=.025
const rails=Array.from({length:4},(_,i)=>-11.81+i*1.471)
const score=graphic('L0:archive-rail-edge',278,29,(g,w,h)=>{
  const r=rng(660)
  for(let j=0;j<260;j++){
    const x=r()*w,y=(1-r()**3)*h
    line(g,j%4?'#4f422749':'#82643c63',r()*2+.6,x,y,x+r()*11,y+r())
  }
  for(let j=0;j<91;j++)fill(g,'#241c0f6d',w-22*r(),r()*h,1+r()*5,1+r()*3)
})

// A travelling cabinet does not cast into the static bake. Integrate its
// cosine-weighted view factor on the floor, using the actual lift under
// the frame and the two side faces visible outside the footprint. Screen
// space AO still catches the narrow rims and wheel contact on each rail.
const width=6.39,depth=2.29
const returnShade=graphic('L0:archive-return',196,72,(g,w,h)=>{
  const image=g.createImageData(w,h),lo=.076,hi=2.28
  const corner=(x:number,z:number)=>{
    const a=Math.sqrt(x*x+lo*lo),b=Math.sqrt(z*z+lo*lo)
    return (x/a*Math.atan(z/a)+z/b*Math.atan(x/b))/(2*pi)
  }
  const sideView=(d:number,a:number,b:number)=>{
    if(d<=0)return 0
    const integral=(y:number)=>{
      const r=Math.sqrt(d*d+y*y)
      return (Math.atan(a/r)+Math.atan(b/r))/r
    }
    return d*(integral(lo)-integral(hi))/(2*pi)
  }
  for(let i=0;i<w*h;i++){
    const x=width*Math.abs((i%w+.5)/w-.5),z=depth*Math.abs((Math.floor(i/w)+.5)/h-.5)
    const left=2.38+x,right=2.38-x,front=.337+z,back=.337-z
    const under=corner(left,front)+corner(left,back)+corner(right,front)+corner(right,back)
    const sides=sideView(-back,left,right)+sideView(-right,front,back)
    // Diffuse return from the painted vertical panels is brighter than
    // the underside. Restrict this local contact term to the first 78 cm.
    const d=Math.hypot(Math.max(-back,0),Math.max(-right,0))
    const t=Math.max(0,Math.min(1,(.78-d)/.68))
    image.data[4*i+3]=Math.round(255*(.86*under+.63*sides)*t*t*(3-2*t))
  }
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  c.getContext('2d')!.putImageData(image,0,0)
  g.drawImage(c,0,0)
  c.width=c.height=0
})

function track(b:Kit,z:number,i:number){
  b.box(-15.996,.011,z,4.19,.022,.054,a.iron)
  b.box(-15.996,.024,z,4.18,.004,.019,a.nickel)
  for(const s of side){
    const x=s<0?start+axles[0]:start+travel+axles[1]
    b.box(x+s*(radius+.011),.047,z,.022,.042,.048,a.rim)
    b.print(-15.996+.012*Math.sin(i),.0008,z+s*.061,4.17,.064,score,
      s===-1?up:[-pi/2,0,pi],glaze)
    // The old return left a short dark patch beside the polished rail.
    if(s>0)b.print(x-.023,.0011,z-.121,.255,.054,rub[i%2],up,glaze)
  }
}
function rack(k:Kit){
  k.print(0,.0018,0,width,depth,returnShade,up,{...glaze,rough:.97})
  files(k,0,0,4,2.28,0,{w:1.193,d:.673,simple:true,paint:a.sage,seed:13,mobile:true})
  for(const z of rails)for(const d of axles){
    const u=-9.6-z,y=.026+radius
    // Keep vertices at all four tangent points on the rail and stops.
    k.cyl(u,y,d,radius,.028,a.steel,12,along)
    k.cyl(u,y,d,.009,.057,small(a.nickel),8,along)
    for(const s of side)k.box(u+s*.02,.061,d,.006,.036,.044,small(a.iron))
  }
  k.box(-1.45,1.768,.352,.429,.157,.03,a.iron)
  k.print(-1.45,1.768,.3678,.416,.141,label('ARCHIVE','ROLLING FILES'))
  k.group(0,0,-.3365,pi,b=>{
    for(let j=0;j<4;j++){
      const u=(j-1.5)*1.193
      for(const s of side){
        b.box(u+s*.478,1.166,.006,.041,2.094,.013,a.iron)
        for(const y of [.176,1.16,2.161])screw(b,u+s*.478,y,.0128,.006)
      }
      if(j%2)b.print(u,.228,.0008,.711,.116,rub[j===1?1:0],0,glaze)
    }
    b.box(.5965,1.59,.004,.391,.134,.008,a.iron)
    b.print(.5965,1.59,.0089,.378,.122,label('CAUTION','KEEP TRACKS CLEAR','#c7a354','#362819',164,58))
  })
}
export function rollingFile(b:Kit){
  rails.forEach((z,i)=>track(b,z,i))
  b.group(start,0,-9.6,pi/2,k=>k.motion({key:'copywet',move:[0,0,travel]},rack))
}
