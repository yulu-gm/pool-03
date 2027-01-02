import type { Kit } from '../../shared/kit'
import { api as a, side, pi, paint, small, label, screw, out, round } from '../craft/shop'
import { bronze, gold, pendant } from './lamps'
import {eastBank} from './collector'
import {eastSash,gallerySteel} from './gallery-glass'

export const bridgeHeight=6.57
const stairStart=-6.08,count=16,step=.334,Y=2.4,rise=Y/count
const top=stairStart+count*step
const pale=paint('enamel',0xc2c7b8,.43)
const frame=paint('enamel',0x52625f,.45)
const wood=paint('wood',0x8c694f,.43)
const stone=paint('stone',0xc4bfa6,.56)

// Each slab carries a single dowelled post at a turn. Extend the
// wood balustrade only within the top of a tread or a landing.
function rail(b:Kit,posts:Set<string>,x:number,z:number,u:number,v:number,h=Y,end=h){
  const span=Math.hypot(x-u,z-v),n=Math.ceil(span/1.248)
  const nx=(u-x)/span,nz=(v-z)/span
  for(let j=0;j<=n;j++){
    const t=j/n,y=h+(end-h)*t,X=x+(u-x)*t,Z=z+(v-z)*t
    // The descending rails anchor at the next lower tread.
    const base=h!==end?Math.min(Y,rise*(1+Math.floor((X-stairStart)/step+.0001))):y
    const key=X.toFixed(4)+' '+Z.toFixed(4)
    if(!posts.has(key)){
      posts.add(key)
      b.cyl(X,base+.005,Z,.066,.01,frame,12)
      b.cyl(X,base+.021,Z,.057,.022,pale,12)
      b.cyl(X,base+.039,Z,.036,.014,frame,10)
      b.cyl(X,(base+y+1.004)*.5,Z,.026,y+.912-base,pale,10)
      b.cyl(X,y+.977,Z,.035,.038,bronze,12)
      // Felt-lined saddle and cast cap. The outer gallery, stair ends
      // and landing share a joint instead of superposing two cylinders.
      b.cyl(X,y+.997,Z,.041,.018,frame,12)
      if(!j||j===n)b.ball(X,y+1.037,Z,.041,bronze,12)
      if(base>2&&Z>2){
        for(const s of side)for(const t of side){
          b.cyl(X+.034*s,base+.035,Z+.034*t,.0068,.007,small(a.steel),6)
          b.cyl(X+.034*s,base+.040,Z+.034*t,.004,.004,small(a.iron),8)
        }
      }
    }
    if(j===0)continue
    const L=span/n,D=(end-h)/n
    // A low obstacle prevents a lateral step through the risers as well
    // as a fall from the outer edge of either raised viewing platform.
    const y0=h===end?y-.234:0
    b.block(X-L*nx/2,(y+1.067+y0)/2,Z-L*nz/2,.102,y+1.067-y0,L+.003,
      'bridge-guard',Math.atan2(nx,nz))
    for(let k=1;k<Math.ceil(L/.119);k++){
      const f=k/Math.ceil(L/.119),low=y-f*D+.115
      b.cyl(X-f*L*nx,low+.39,Z-f*L*nz,.008,.782,frame,6)
    }
  }
  for(const y of [.108,.904,1.037])b.rod(x,h+y,z,u,end+y,v,y>1?.036:.017,y>1?wood:pale,y>1?18:9)
  // The two collars fit over the timber and butt into the corner casting.
  // Keep them out of the central run where the brass over-sleeve is fixed.
  for(const s of side){
    const A=s<0?0:1
    const point=(d:number):[number,number,number]=>{
      const t=A-s*d/span
      return [x+(u-x)*t,h+1.037+(end-h)*t,z+(v-z)*t]
    }
    b.rod(...point(.012),...point(.077),.0385,bronze,16)
    b.rod(...point(.069),...point(.08),.0397,small(gold),16)
  }
}
function landing(b:Kit,x:number,z:number,w:number,d:number){
  // The gallery is finished in 12-inch quarry tiles bedded into the
  // concrete. Give the upper face enough irradiance samples to resolve
  // a low sun passing the hopper bars, without enlarging the soffit.
  b.box(x,Y-.121,z,w,.242,d,{...paint('tile',0xb4b19f,.52),contact:d>10?22:44})
  b.walk(x,Y,z,w,d,'bridge-landing')
  b.block(x,Y-.121,z,w,.232,d,'bridge-deck')
}
// A skim over the return wall stops at the edge of the inspection
// window. Under the raking sun the hopper shadows span several metres.
// Aim the dense (+Y) side at the light and leave the buried face coarse.
function eastLining(b:Kit){
  const head=6.39,sill=1.239,x=3.084
  b.box(x,(head+sill)*.5,7.942,8.9,.016,head-sill,
    {...paint('plaster',0xc3bfa9),contact:45,density:4},[-pi/2,0,0])
  b.box(x,sill-.017,7.938,8.906,.034,.024,pale)
  b.box(x,sill-.038,7.934,8.908,.008,.032,frame)
  b.box(-1.369,(head+sill)*.5,7.939,.006,head-sill,.022,pale)
}
function sideLights(b:Kit){
  // The window head and sill sit above the lower gallery. The eastern
  // exterior wall has real cutouts, with a sheet of opal safety glass.
  b.group(7.7,0,0,-pi/2,k=>{
    const H=bridgeHeight
    k.box(0,1.543,0,16.1,3.086,.30,stone)
    k.box(0,H-.327,0,16.1,.654,.30,stone)
    k.block(0,H/2,0,16.1,H,.30,'bridge-east')
    eastSash(k)
  })
  b.light({x:7.787,y:4.501,z:0,w:15.5,d:2.79,normal:[-1,0,0],fixedSun:true,sun:eastBank.aim,sunPower:eastBank.power,
    power:5.88,circuit:8,color:0xc6e3ff,id:'07 east glass'})
}
// The fixed sash looks across the linen shelves into 05. The warm
// inspection light and the rubbed brass facing distinguish this end of
// the gallery from the empty return. Keep rays clear below the head.
function surveyWindow(b:Kit){
  b.group(-4.175,0,7.95,pi,k=>{
    // Three timber beads and the metal drip under a 100 mm reveal.
    k.box(0,3.672,.02,5.57,.096,.04,frame)
    k.box(0,3.626,.045,5.60,.019,.05,bronze)
    k.box(0,2.706,.02,5.573,.048,.04,frame)
    for(const s of side){
      k.box(2.749*s,3.172,.017,.086,.885,.043,pale)
      k.box(2.711*s,3.172,.039,.016,.885,.012,frame)
    }
    // Wired picture light. The twin tubes and their enamel trough
    // sit on two spacers screwed into the lintel, with a concealed feed.
    k.group(1.506,3.989,0,0,q=>{
      for(const s of side){
        q.box(.412*s,0,.011,.081,.164,.022,round(frame,.006))
        for(const t of side)screw(q,.412*s,.058*t,.022,.0065,bronze)
        q.rod(.412*s,0,.023,.412*s,0,.156,.016,bronze,12)
        q.rod(.412*s,0,.022,.412*s,0,.06,.024,frame,12)
        q.cyl(.412*s,0,.041,.024,.011,bronze,12,out)
        q.box(.605*s,-.04,.219,.038,.094,.155,round(frame,.009))
      }
      q.box(0,0,.218,1.174,.034,.148,round(frame,.006))
      q.box(0,-.039,.156,1.176,.063,.024,bronze)
      q.box(0,-.039,.285,1.176,.061,.02,frame)
      for(const z of [.191,.242])q.rod(-.588,-.058,z,.588,-.058,z,.017,{mat:'lamp',emit:1.46,color:0xffe6b4},9)
      q.light({x:0,y:-.084,z:.217,w:1.148,d:.115,power:.197,color:0xffdb9d,id:'linen inspection'})
    })
    // Staff code on the reveal, facing the observer rather than sitting
    // on the glass. A reflected porter passes below it.
    k.box(1.519,3.794,.012,1.065,.132,.024,bronze)
    k.print(1.519,3.794,.0248,1.046,.114,label('LINEN SERVICE','','#253f37','#e6d7ae',280,30))
  })
  // A steam-worn brass sleeve protects the 590 mm grip beside the glass.
  const y=Y+1.037,z=6.045,x=-5.025
  b.rod(x-.284,y,z,x+.284,y,z,.0378,bronze,16)
  for(const s of side){
    const u=x+.29*s
    b.rod(u-.012,y,z,u+.012,y,z,.0395,a.brass,16)
    b.cyl(x+.259*s,y+.0376,z,.0055,.002,small(a.iron),9)
  }
}
export function bridge(b:Kit){
  sideLights(b)
  for(let j=0;j<count;j++){
    const h=(j+1)*rise,x=stairStart+(j+.5)*step
    b.box(x,(h-.038)/2,0,step,h-.038,2.74,stone)
    b.box(x,h-.019,0,step,.038,2.74,round(paint('wood',0x9a7853,.53),.002))
    const toe=x-step/2
    // Extruded stair nosing with a folded return, two pressed-in ribbed
    // strips and three countersunk screws. Stop before the post feet.
    b.box(toe+.024,h+.001,0,.052,.004,2.366,bronze)
    b.box(toe-.002,h-.011,0,.004,.028,2.366,bronze)
    for(const t of [.017,.037])b.box(toe+t,h+.0036,0,.013,.0014,2.36,small(a.rim))
    for(const z of [-1.095,0,1.095])b.cyl(toe+.0059,h+.0031,z,.004,.0009,small(a.steel),8)
    b.walk(x,h,0,step,2.74,'07-step-'+(j+1))
  }
  for(const d of side){
    // Stringer trim runs entirely below the nosing. The sill of the
    // landing is carried on a supported slab in the middle of the flight.
    const length=step*(count-1)-.06,dy=length*rise/step
    b.box(stairStart+(count+1)*step/2,(Y+rise)/2-.087,d*1.377,
      Math.hypot(length,dy),.094,.022,frame,[0,0,Math.atan2(dy,length)])
    b.box(top+1.5,Y-.076,d*6.149,3,.107,.018,frame)
    b.box(-3.76,Y-.076,d*6.151,2*(top+3.76),.107,.018,frame)
    b.box(-3.76,Y-.076,d*3.429,2*(top+3.76),.107,.019,frame)
    b.box(-6.793,Y-.076,d*4.79,.019,.107,2.704,frame)
  }
  b.box(top+3.009,Y-.076,0,.02,.107,12.28,frame)
  const posts=new Set<string>()
  const inside=top+.096,far=top+2.904,turn=-6.684
  // Five three-tread spans put the four interior posts exactly 89 mm
  // behind a nosing. A short level return ends over the upper slab.
  for(const s of side){
    rail(b,posts,stairStart+.089,s*1.270,top-step+.089,s*1.270,rise,Y)
    rail(b,posts,top-step+.089,s*1.270,inside,s*1.270)
  }
  // Close the undercroft at the back of the solid stair, without
  // obstructing the last riser or the route under the two side galleries.
  b.block(top-.06,1.079,0,.12,2.158,2.74,'bridge-riser')
  landing(b,top+1.5,0,3,12.282)
  for(const s of side){
    landing(b,-3.76,4.79*s,2*(top+3.76),2.704)
    rail(b,posts,inside,1.27*s,inside,3.534*s)
    rail(b,posts,turn,3.534*s,inside,3.534*s)
    rail(b,posts,turn,3.534*s,turn,6.045*s)
    rail(b,posts,turn,6.045*s,far,6.045*s)
    for(const x of [top+.295,top+2.705,-6.31]){
      const z=s*4.736
      b.box(x,1.079,z,.37,2.158,.37,stone)
      b.block(x,1.079,z,.37,2.158,.37,'bridge-column')
      b.box(x,.089,z,.416,.178,.416,frame)
      b.box(x,2.112,z,.519,.092,.519,pale)
    }
    b.box(-2.071,2.065,4.736*s,8.484,.186,.222,frame)
    b.box(top+1.411,2.061,s*5.984,2.838,.194,.081,frame)
    b.box(top+1.511,2.039,s*5.985,.643,.117,.09,small(bronze))
    b.print(top+1.511,2.039,s*6.033,.558,.092,label('07   BRIDGE','','#38504c','#f0dcad',143,32),s>0?0:pi)
  }
  rail(b,posts,far,-6.045,far,6.045)
  surveyWindow(b)
  eastLining(b)
  gallerySteel(b)
  for(let i=-2;i<=2;i++){
    const z=3.238*i
    b.box(-.032,6.43,z,15.211,.307,.191,pale)
    b.box(-.032,6.256,z,15.211,.052,.241,frame)
    b.box(-.032,6.513,z,15.211,.121,.264,frame)
    for(const x of [-5.676,.079])if(i%2)pendant(b,x,z,6.23,.396,x<0?.154:.066,0xffddab,true)
  }
  for(const s of side){
    b.box(0,6.481,7.879*s,15.21,.179,.16,frame)
    b.box(7.514*s,6.481,0,.191,.179,15.638,frame)
    b.box(-7.501,3.243,7.858*s,.115,6.486,.179,frame)
  }
}
