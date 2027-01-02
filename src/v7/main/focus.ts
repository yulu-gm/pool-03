import type {Pose} from '../shared/world'
export type Focus=[hx:number,hy:number,hz:number,x?:number,y?:number,z?:number]
const halfHeight=Math.tan(33*Math.PI/180)

// Offsets and half-extents are measured from the surface being operated.
// The grip margin never applies to an initial press or a different object.
export function focusFrame(p:Pick<Pose,'yaw'|'pitch'>,zoom=1){
  const sy=Math.sin(p.yaw),cy=Math.cos(p.yaw),sp=Math.sin(p.pitch),cp=Math.cos(p.pitch)
  // Project the actual 66° 4:3 frustum. Each plane is tested against the
  // nearest box corner, so a partly visible handle remains usable close up.
  function visible(dx:number,dy:number,dz:number,h:number,[w,r,d,x=0,y=0,z=0]:Focus){
    dx+=x;dy+=y;dz+=z
    const forward=-sy*dx-cy*dz,across=cy*dx-sy*dz
    const range=cp*forward+sp*dy,height=cp*dy-sp*forward
    const reach=Math.abs(sy)*w+Math.abs(cy)*d,wide=h*4/3
    if(range+cp*reach+Math.abs(sp)*r<.032)return false
    for(let sign=-1;sign<=1;sign+=2){
      if(h*range+sign*height+Math.abs(h*cp-sign*sp)*reach+Math.abs(h*sp+sign*cp)*r<0)return false
      if(wide*range+sign*across+Math.abs(sign*cy-wide*cp*sy)*w+
         Math.abs(wide*sp)*r+Math.abs(sign*sy+wide*cp*cy)*d<0)return false
    }
    return true
  }
  return {visible,cp,sp,sy,cy,half:halfHeight/Math.max(1,zoom)}
}
