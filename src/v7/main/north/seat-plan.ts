import {rooms,type Pose} from '../../shared/world'

// The inside place at the front east table. Dimensions are in the
// trestle's axes. The anchor, skid marks and save recovery use the
// same chair transform, including seat()'s rearward 4 mm box offset.
export const returned={x:-1.2,z:-.683-.104*Math.sin(1)**2,yaw:Math.PI-.117*Math.sin(1)}
export const pulled={x:-1.302,z:-1.111,yaw:Math.PI-.452}
const {x,z}=rooms.north
const dx=x+3.38,dz=z+2.7

function nearest(p:Pose,q:typeof pulled){
  const c=Math.cos(q.yaw),s=Math.sin(q.yaw),u=p.x-dx-q.x,v=p.z-dz-q.z
  const a=c*u-s*v,b=s*u+c*v-.004
  const h=Math.max(0,Math.abs(a)-.275),k=Math.max(0,Math.abs(b)-.281)
  return {a,b,c,s,h,k,d:Math.hypot(h,k)}
}

// Only old records can occupy the carpet between these two positions.
// Leave valid poses, height, orientation and room state untouched.
export function clearSeat(p:Pose){
  if(Math.abs(p.y)>.001||Math.abs(p.x-dx-pulled.x)>.71||Math.abs(p.z-dz-pulled.z)>.71)return false
  const {a,b,c,s,h,k,d}=nearest(p,pulled)
  if(d>=.301||nearest(p,returned).d<.292)return false
  let da,db
  if(d>1e-7){
    da=Math.sign(a)*h*(.313/d-1)
    db=Math.sign(b)*k*(.313/d-1)
  }else if(.275-Math.abs(a)<.281-Math.abs(b)){
    da=Math.sign(a)*(.275+.313)-a
    db=0
  }else{
    da=0
    db=Math.sign(b)*(.281+.313)-b
  }
  p.x+=c*da+s*db
  p.z+=c*db-s*da
  return true
}
