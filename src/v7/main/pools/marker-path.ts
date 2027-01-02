import * as T from 'three'
import type {XYZ} from '../../shared/kit'
import type {Pose} from '../../shared/world'

export const anchorX=13.128,anchorZ=10.3
// V7H's path touched the middle of the finger. A line follows its west
// side and descends into the water between the two surviving digits.
export function markerPath(){
  const knots:XYZ[]=[[anchorX,.0845,anchorZ],[13.032,.071,10.264],[12.8,.014,10.175],
    [11.86,-.19,9.8],[8.13,-.171,7.62],[5.73,-.172,4.44],[5.08,-.205,2.37],
    [5.08,-.181,1.221],[5.002,-.34,.61],[4.756,-.883,.004],[4.556,-1.82,-.36],[4.63,-2.7,-1.59]]
  return new T.CatmullRomCurve3(knots.map(v=>new T.Vector3(...v)))
}

// A small swept capsule can slip under the line. Short links span pairs
// of floats and follow the chord, so the arc has no invisible wall beneath.
export function segments(path=markerPath()){
  function span(u:number,v:number,r:number,girth:number){
    const p=path.getPointAt(u),q=path.getPointAt(v)
    const yaw=Math.atan2(p.z-q.z,q.x-p.x)
    return {
      x:(p.x+q.x)*.5,y:(p.y+q.y)*.5,z:(p.z+q.z)*.5,yaw,
      w:Math.hypot(p.x-q.x,p.z-q.z),h:girth+Math.abs(p.y-q.y),d:2*r
    }
  }
  const links=[span(.012,.042,.015,.027),span(.042,.075,.015,.027)]
  for(let j=0;j<18;j++){
    const t=.092625+j*.0385
    links.push(span(t-.01728,t+.01728,.105,.204))
  }
  return links
}

// Older saves can predate the floating line. Test the upright capsule
// of physics.canStand (0.01 mm allowance for Rapier float rounding). If it is
// already under or beside the rope, preserve the stance to the millimetre.
// A shallow clear depth directly below it retains pitch and heading.
export function clearFloats(p:Pose){
  if(p.y< -2.13||p.x< -16.43||p.x> -7.9||p.z< -36.48||p.z> -26.388)return false
  let overlap=false,y=p.y
  for(const s of segments()){
    const c=Math.cos(s.yaw),t=Math.sin(s.yaw)
    const x=p.x+20.9-s.x,z=p.z+37.08-s.z
    const dx=Math.max(0,Math.abs(x*c-z*t)-s.w/2)
    const dz=Math.max(0,Math.abs(z*c+x*t)-s.d/2)
    const dy=Math.max(0,Math.abs(p.y+.873-s.y)-s.h/2-.551)
    const d2=dx*dx+dz*dz
    if(d2+dy*dy<.30101**2)overlap=true
    // Restore only as far as needed under the nearest underside, allowing
    // for the moving capsule and the character controller's 9 mm skin.
    if(d2<.312**2)y=Math.min(y,s.y-s.h/2-.873-.553-Math.sqrt(.312**2-d2))
  }
  if(overlap)p.y=y
  return overlap
}
