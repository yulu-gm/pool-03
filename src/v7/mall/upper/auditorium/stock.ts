import { type Joinery, type V, TAU, k } from '../../../../galleria/kit.ts'
import { sides, brass, oxide, iron } from './terraces.ts'

export const axle=3.679
export const pack=(feed:boolean)=>feed?.208:.145
const gate=-8.155, pitch=.00475, width=.0175, hole=.00099
const frame=4*pitch, frames=28
const steel=0x989792, lacquer=0x45514f

// In this section u runs outwards from the centre of the gate towards
// either reel. A negative radius means the web wraps the opposite side
// of that guide. Both packs turn in the same direction in world space.
type Wheel={u:number,y:number,r:number}
const idler={u:.053,y:3.434,r:-.0232}, drum={u:.051,y:3.36,r:.0312}
const entry=drum.u-drum.r
function tangent(a:Wheel,b:Wheel) {
  const x=b.u-a.u, drop=a.y-b.y
  return Math.atan2(x,drop)+Math.asin((a.r-b.r)/Math.hypot(x,drop))
}
export function threading(feed:boolean) {
  const sign=feed?-1:1
  const reel={u:.317,y:axle,r:pack(feed)}
  const path:{y:number,z:number,s:number}[]=[]
  let s=0
  const push=(u:number,y:number)=>{
    const z=gate+sign*u,p=path.at(-1)
    if(p)s+=Math.hypot(z-p.z,y-p.y)
    path.push({y,z,s})
  }
  const at=(wheel:Wheel,a:number)=>push(wheel.u-wheel.r*Math.cos(a),wheel.y-wheel.r*Math.sin(a))
  const wrap=(wheel:Wheel,from:number,to:number)=>{
    const n=Math.ceil(Math.abs(to-from)/.12)
    for(let j=0;j<=n;j++) at(wheel,from+(to-from)*j/n)
  }
  const first=tangent(reel,idler),second=tangent(idler,drum)
  at(reel,first)
  wrap(idler,first,second)
  wrap(drum,second,0)
  push(entry,3.286)
  return path
}

// KS perforations cut all the way through both sides. A picture occupies
// four pitches. Split a tooth at a bend, never reset phase at an axle.
// The two opposed facets share the plane of the 0.14 mm acetate since
// the normal solid pass culls back faces.
function strip(g:Joinery,feed:boolean) {
  const path=threading(feed),uv=g.card('a2:stock',frames*24,34)
  const u=(s:number)=>uv[0]+(uv[2]-uv[0])*s/(frame*frames)
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i]
    const p=(s:number,x:number):V=>{
      const k=(s-a.s)/(b.s-a.s)
      return [x,a.y+k*(b.y-a.y),a.z+k*(b.z-a.z)]
    }
    const panel=(s:number,t:number,x:number,r:number,c:number,print=false)=>{
      const A=p(s,x),B=p(s,r),C=p(t,r),D=p(t,x)
      const m=print?k.print:k.vinyl
      g.panel(A,B,C,D,c,m,undefined,print?[u(s),uv[1],u(s),uv[5],u(t),uv[5],u(t),uv[1]]:undefined)
      g.panel(B,A,D,C,c,m,undefined,print?[u(s),uv[5],u(s),uv[1],u(t),uv[1],u(t),uv[5]]:undefined)
    }
    panel(a.s,b.s,-.0133,.0133,0xffffff,true)
    for(const sign of sides){
      panel(a.s,b.s,sign*.0161,sign*width,0xefcb8e)
      for(let j=Math.floor(a.s/pitch);j<=Math.ceil(b.s/pitch);j++){
        const lo=Math.max(a.s,(j-.5)*pitch+hole)
        const hi=Math.min(b.s,(j+.5)*pitch-hole)
        if(hi-lo>.000001)panel(lo,hi,sign*.0133,sign*.0161,0xe3b97e)
      }
    }
  }
}

// Turn adjoining shoulders in one pass. Hidden discs inside a washer
// would add both invisible faces and shadow samples.
export function spindle(g:Joinery,y:number,z:number,profile:number[][],n:number){
  for(let i=0;i<n;i++){
    const p=(j:number,v:number):V=>[profile[j][0],y+profile[j][1]*Math.cos(v),z+profile[j][1]*Math.sin(v)]
    const a=TAU*i/n,b=TAU*(i+1)/n
    for(let j=1;j<profile.length;j++)
      g.panel(p(j-1,a),p(j-1,b),p(j,b),p(j,a),profile[j][2],k.steel)
  }
}

function roller(g:Joinery,z:number,{y,r}:Wheel) {
  // A shoulder screw traps the idler between two dished cheek washers.
  // The 35 mm stock clears both of them even through the reverse bend.
  const d=Math.abs(r)-.00024
  g.rod([-.056,3.286,z],[-.056,y,z],.014,lacquer,k.enamel,7)
  spindle(g,y,z,[
    [-.068,0],[-.068,d*.78,iron],[-.023,d*.78,iron],[-.023,d+.0031,steel],
    [-.018,d+.0046,steel],[-.018,d,steel],[.018,d,0x554638],[.018,d+.0046,steel],
    [.023,d+.0031,steel],[.023,d*.62,steel],[.03,d*.48,oxide],[.03,.007,brass],
    [.0365,.007,iron],[.0365,0,iron]
  ],11)
  g.place(.0366,y,z,Math.PI/2,()=>g.front(0,0,0,.009,.002,steel,k.steel))
}

export function transport(g:Joinery){
  // Slotted cover plate. Two black felt lips keep stray light away
  // from the frame while letting the two ribbons through the casting.
  let edge=-8.5065
  function plate(z:number) {
    g.box(0,3.272,(z+edge)/2,.46,.034,z-edge,steel,k.stainless)
  }
  for(const t of sides){
    const z=gate+t*entry
    plate(z-.003)
    edge=z+.003
    for(const q of sides){
      g.box(q*.125,3.272,z,.21,.034,.006,steel,k.stainless)
      g.box(0,3.293,z+q*.007,.047,.008,.01,iron,k.rubber)
      g.box(q*.027,3.294,z,.007,.01,.026,lacquer,k.enamel)
    }
    roller(g,gate+t*idler.u,idler)
    roller(g,gate+t*drum.u,drum)
    strip(g,t<0)
  }
  plate(-7.8855)
}
