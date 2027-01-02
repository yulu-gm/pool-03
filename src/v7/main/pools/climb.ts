import type {Pose} from '../../shared/world'
import type {XYZ} from '../../shared/kit'
import {clearFloats} from './marker-path'
import {sunLadders,diveLadders,type PoolLadder} from './data'

function smooth(t:number){
  const u=Math.min(1,Math.max(0,t))
  return u*u*(3-2*u)
}
const mix=(x:number,y:number,t:number)=>x+(y-x)*t
function between(a:XYZ,b:XYZ,t:number):XYZ{
  return [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
}

// Older crouched saves could sit between a rung and the new swept-capsule
// limit. Back out towards open water before restoring the walking posture.
export function clearRungs(p:Pose,deep:boolean){
  if(deep&&clearFloats(p))return true
  for(const l of deep?diveLadders:sunLadders){
    if(p.y>=-.1||p.y<(deep?-7.03:-1.6))continue
    const u=p.x-l.x,v=p.z-l.z,d=u*l.nx+v*l.nz
    if(d<=0||d>=.578||Math.abs(u*l.nz-v*l.nx)>=.642)continue
    p.x+=l.nx*(.581-d);p.z+=l.nz*(.581-d)
    return true
  }
  return false
}

export function boarding(l:PoolLadder,from:XYZ,enter:boolean){
  // Move down only after both shoulders clear the return. At the top
  // the visitor straightens and steps between the two handrails. The
  // look direction stays free. The plateaus follow five 282 mm treads.
  const x=l.x+.661*l.nx,z=l.z+.661*l.nz
  const start=enter?from:l.deck,end=enter?l.wet:from
  const top:XYZ=[x,.047,z],bottom:XYZ=[x,end[1],z]
  const bank=Math.min(-.28,(start[0]-l.x)*l.nx+(start[2]-l.z)*l.nz)
  const deckAlign:XYZ=[l.x+l.nx*bank,0,l.z+l.nz*bank]
  const count=Math.max(1,Math.floor(Math.abs(end[1])/.282))
  const duration=l.deep?1.64:2.66
  // A submerged step sounds at the rail itself, in sync with the new load.
  function tread(previousY:number,nextY:number):XYZ|undefined{
    const index=(y:number)=>Math.min(count,Math.floor(Math.max(0,-y)/.282))
    const a=index(previousY),b=index(nextY)
    if(a===b)return
    const i=Math.max(a,b),side=i%2?.116:-.116
    return [l.x+l.nx*.217+l.nz*side,-.282*i,l.z+l.nz*.217-l.nx*side]
  }
  function position(t:number):XYZ{
    const q=enter?t:1-t
    if(q<=0)return start
    if(q>=1)return end
    if(q<.115)return between(start,deckAlign,smooth(q/.115))
    if(q<.395){
      const k=smooth((q-.115)/.28),v=between(deckAlign,top,k)
      v[1]+=.047*Math.sin(Math.PI*k)
      return v
    }
    if(q<.865){
      const k=smooth((q-.395)/.47)
      return between(top,bottom,k-.061*Math.sin(2*Math.PI*count*k)/count)
    }
    return between(bottom,end,smooth((q-.865)/.135))
  }
  return {enter,deep:l.deep,position,duration,tread,k:0}
}
