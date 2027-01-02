import { contains, WALKER, type Block } from '../../shared/space.ts'
import type { Pose } from '../../shared/contract.ts'
import { Ground } from '../../shared/body.ts'
import { navigation } from '../../shared/navigation.ts'
import { lockerSolids } from '../concourse/hides.ts'
import type { staticSurvey } from '../solids.ts'
import { bounds,hides,roomAt } from './plan.ts'

// Fit one regular raster through all three narrow service aisles.
// Their centre lines pass z = -24.516 (rewind bench), -7.476
// (projectors) and -5.985 (counter). A 200 mm raster skipped the
// 60 mm band available to the body centre behind the projectors.
export const patrolGrid={...bounds,x0:bounds.x0-.15,z0:bounds.z0-.155,pitch:.213}

export function upperSite(data:ReturnType<typeof staticSurvey>) {
  const dynamic:Block[]=[]
  const ground=new Ground({...data,dynamic})
  // Only the auditorium has occupied levels above the slab. The rake,
  // booth and apron never overlap vertically as separate walkways.
  const height=(x:number,z:number)=>{
    if(z> -7 || Math.abs(x)>9)return 0
    let y=0
    for(const f of ground.supports.at(x,z))if(f.y>y&&contains(f,x,z,1e-5))y=f.y
    return y
  }
  // At the 55 mm sweep pitch the true clearance at a rounded corner can
  // dip 1.2 mm between samples. Leave 4 mm on the 316 mm body for turns.
  const nav=navigation(ground,patrolGrid,2.1,.320,patrolGrid.pitch,height,.316)
  // The playable greybox had thinner furnishings. Search only the
  // saved room and tier, and require a real path back to a doorway.
  function recoverPosition(p:Readonly<Pose>):Pose|undefined {
    const room=roomAt(p.x,p.z)
    if(!room || p.floor!=='M2')return
    const feet=ground.floor(p.x,p.z,p.y)
    if(!Number.isFinite(feet))return
    // A checkpoint never serializes the door animation. Older or manually
    // imported slots may nevertheless be inside the locked pair of leaves.
    for(const h of hides){
      if(h.kind!=='locker'||h.room!==room.id||Math.abs(p.y)>WALKER.step)continue
      const dx=p.x-h.x,dz=p.z-h.z,c=Math.cos(h.a),s=Math.sin(h.a)
      if(Math.abs(dx*c-dz*s)<.61 && Math.abs(dx*s+dz*c)<.46){
        const [x,z]=h.fronts[0]
        return {...p,x,z,y:0}
      }
    }
    if(!ground.hit(p.x,p.z,feet))return
    const nearby:Pose[]=[]
    // The deepest position was against the rear of the bridal backdrop.
    const limit=24
    for(let i=-limit;i<=limit;++i)for(let j=-limit;j<=limit;++j){
      if(i*i+j*j>limit*limit)continue
      const x=p.x+i*.10, z=p.z+j*.10, y=height(x,z)
      if(roomAt(x,z)!==room || Math.abs(p.y-y)>WALKER.step+.0001)continue
      if(!Number.isFinite(ground.floor(x,z,y)) || ground.hit(x,z,y,2.1,.32))continue
      nearby.push({...p,x,y,z})
    }
    const score=(q:Pose)=>(q.x-p.x)**2+(q.z-p.z)**2+4*(q.y-p.y)**2
    nearby.sort((a,b)=>score(a)-score(b))
    return nearby.find(q=>room.doors.some(d=>nav.route([q.x,q.z],[d.x,d.z])))
  }
  let previous='',angle=NaN
  function set(_gate:number,cabinet='',amount=0) {
    if(previous===cabinet && angle===amount)return
    previous=cabinet
    angle=amount
    dynamic.length=0
    for(const h of hides)if(h.kind==='locker')lockerSolids(dynamic,h,h.id===cabinet?amount:0)
  }
  set(0,'',0)
  return {...data,dynamic,ground,nav,set,height,recoverPosition}
}
