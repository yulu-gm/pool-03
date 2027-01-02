import type {Kit} from '../../shared/kit'
import {api as a,side,pi,up,paint,small,round,screw,bail,tube,label} from '../craft/shop'
import {graphic,fill,line,type,border,stain} from '../../../print'
import {bronze,walnut,cherry,dark} from './lamps'

const brass=small(bronze)
const ivory=paint('enamel',0xbeb8a4,.58)
const thin=small(cherry)
const rubber=small(a.ink)
const granite=paint('stone',0x696f62,.37)
const ceiling=small(ivory)

// Work from the two finished faces of each threshold. The inner edge
// stops on the existing casing, with the clear 2.08 m passage unchanged.
export function casing(k:Kit){
  for(const s of side){
    k.box(1.123*s,1.145,.071,.16,2.29,.019,walnut)
    k.box(1.182*s,1.145,.049,.098,2.29,.098,round(cherry,.005))
    k.box(1.099*s,1.145,.089,.012,2.29,.019,brass)
    k.box(1.138*s,.177,.101,.183,.354,.012,round(bronze,.002))
    for(const y of [.027,.318])screw(k,1.139*s,y,.107,.0056)
    k.box(1.177*s,2.369,.094,.133,.156,.029,dark)
    k.box(1.177*s,2.369,.114,.106,.109,.012,round(cherry,.003))
  }
  k.box(0,2.303,.088,2.223,.025,.019,round(walnut,.003))
  k.box(0,2.429,.097,2.227,.033,.035,round(cherry,.003))
  k.box(0,2.465,.049,2.524,.039,.098,dark)
}
function portal(k:Kit,title?:string){
  casing(k)
  for(const s of side)k.box(0,.0053,-.1+s*.053,2.059,.0017,.006,brass)
  if(title){
    k.box(0,2.647,.021,1.481,.255,.042,round(walnut,.004))
    k.print(0,2.647,.0424,1.422,.212,label(title,'','#253328','#dbbd82',321,52))
    for(const s of side)screw(k,.726*s,2.647,.042,.0053,bronze)
  }
}
// The stop moulding protects the wallpaper from lounge chairs. A shallow
// shadow strip at the top follows the original 1990s hardwood baseboard.
function chairRail(b:Kit,x:number,z:number,yaw:number,w:number){
  b.group(x,0,z,yaw,k=>{
    k.box(0,.144,.011,w,.041,.023,dark)
    k.box(0,.861,.018,w,.087,.036,walnut)
    k.box(0,.892,.038,w,.024,.021,round(cherry,.003))
    k.box(0,.817,.023,w,.021,.029,thin)
    k.box(0,.869,.038,w,.008,.006,brass)
  })
}
function supply(k:Kit){
  k.box(0,3.687,0,1.373,.026,.512,ivory)
  k.box(0,3.67,0,1.289,.012,.449,small(a.rim))
  for(let j=-4;j<=4;j++)k.box(0,3.65,j*.045,1.276,.053,.01,ceiling,[.6762,0,0])
  for(const s of side)k.box(.321*s,3.644,0,.021,.031,.431,ceiling)
}
function floorBorder(k:Kit){
  // The brass separators die into a stone corner. Keep both through-car
  // tyre marks on uninterrupted marble so the widths remain legible.
  for(const s of side)for(const t of side){
    for(const [r,d]of [[1.382,.047],[1.441,.009]]){
      const x=s*r,z=t*(r+.066),X=9.346,Z=t>0?7.198:7.247
      const w=X-r+.5*d,h=Z-r-.066-.5*d
      const material=d>.01?granite:brass
      k.box(s*(X-w/2),.0001,z,w,.0028,d,material)
      k.box(x,.0001,t*(Z-h/2),d,.0028,h,material)
    }
  }
}
export function lobby(b:Kit){
  floorBorder(b)
  b.group(0,0,-7.25,0,k=>portal(k))
  b.group(-9.35,0,0,pi/2,k=>portal(k,'GUEST ROOMS'))
  b.group(9.35,0,0,-pi/2,k=>portal(k,'LINEN SERVICE'))
  for(const d of side){
    // South is the thicker exterior lift wall. Each piece is cut on
    // its own stop rather than running beneath the next wall return.
    const far=d<0?7.25:7.2
    chairRail(b,d*9.35,(-7.25-1.231)/2,-d*pi/2,7.25-1.231)
    chairRail(b,d*9.35,(7.2+1.231)/2,-d*pi/2,7.2-1.231)
    b.group(3.856*d,0,.191,0,supply)
    chairRail(b,d*(3.96+9.301)/2,7.2,pi,9.301-3.96)
    const end=d>0?1.862:9.301
    chairRail(b,d*(end+1.231)/2,-7.25,0,end-1.231)
    for(const t of side){
      const x=3.547*d,z=4.117*t
      b.cyl(x,3.691,z,.056,.018,ivory,15)
      b.cyl(x,3.673,z,.027,.026,brass,9)
      b.cyl(x,3.638,z,.006,.048,small(a.red),9)
      for(const r of side)b.rod(x+r*.018,3.666,z,x+r*.011,3.609,z,.004,brass,6)
      b.cyl(x,3.603,z,.024,.009,brass,11)
      b.box(9.321*t,.862,(far-.023)*d,.057,.117,.046,cherry)
    }
  }
}
const workSlip=graphic('05:back-office',139,96,(g,w,h)=>{
  fill(g,'#e3dab8',0,0,w,h)
  border(g,'#9e8b63',4,4,w-8,h-8,1)
  type(g,'NIGHT  AUDIT',w/2,17,14,'#3b4e43',w-22,'bold serif')
  for(let i=0;i<6;i++)line(g,'#847759',.93,8,29+i*10,w-9,29+i*10)
  for(let i=0;i<3;i++)line(g,'#847759',.93,64+i*31,29,64+i*31,79)
  type(g,'DUPLICATE   /   5 B',w/2,85,8,'#494238',w-24,'bold monospace')
  stain(g,w,h,.116)
})

export function workShelf(k:Kit){
  // The rear pad is reachable through the right-hand aisle. Turn the
  // drawer pulls and receipt towards the clerk, not the visitor.
  k.group(0,0,-.413,pi,q=>{
    q.box(0,.775,.016,4.577,.111,.034,dark)
    q.box(0,.774,.49,4.616,.093,.012,walnut)
    q.box(0,.793,.498,4.593,.015,.006,brass)
    q.box(0,.264,.019,4.35,.111,.044,walnut)
    q.box(0,.28,.043,4.35,.036,.012,brass)
    for(const x of [-1.617,1.48]){
      q.box(x,.425,.23,1.01,.608,.456,walnut)
      q.box(x,.062,.217,.98,.124,.407,dark)
      for(let i=0;i<3;i++){
        const y=.218+.2*i
        q.box(x,y,.468,.98,.186,.028,round(cherry,.003))
        q.box(x,y,.484,.926,.149,.009,walnut)
        bail(q,x,y,.489,.188,false,bronze)
      }
    }
    // Three screwed mounting tabs tie the receptacle and wireway into the
    // cabinet back. The lamp leads feed through the desktop grommets.
    q.box(0,.931,.02,4.345,.052,.043,thin)
    for(const x of [-1.834,-1.228,1.81]){
      q.box(x,.931,.044,.138,.093,.019,round(ivory,.002))
      for(const s of side){
        q.box(x+s*.043,.93,.056,.041,.062,.006,dark)
        for(const t of side)q.box(x+s*.043+t*.009,.941,.061,.004,.018,.004,ceiling)
      }
      screw(q,x,.932,.054,.0044)
    }
    q.group(1.252,.8285,.258,-.109,p=>{
      p.box(0,.001,0,.313,.002,.245,small(a.manila))
      p.box(-.006,.017,0,.296,.03,.232,a.paper)
      p.box(-.002,.033,0,.292,.002,.221,a.carbon)
      p.print(-.002,.03435,.002,.287,.211,workSlip,up)
      for(const s of side)p.box(s*.127,.035,0,.006,.001,.231,small(a.trim))
    })
  })
  for(const [x,z]of [[2.481,-.079],[-2.903,-.201]]){
    // Cloth flex is fitted to the back of the plinth and passes a sealed
    // grommet. It never crosses the page turn, bell, or console mechanism.
    k.cyl(x+.192,1.146,z-.102,.023,.004,rubber,14)
    k.cyl(x+.192,1.149,z-.102,.014,.003,small(a.rim),11)
    tube(k,[[x+.093,1.157,z-.051],[x+.117,1.156,z-.068],[x+.13,1.15035,z-.079],
      [x+.174,1.15035,z-.134],[x+.187,1.162,z-.113],[x+.192,1.148,z-.102]],.0035,rubber,13,6)
  }
  // Brass kick plates at the case corners and a trim return below the
  // main transaction ledge. Neither projects out of the existing top.
  for(const d of side){
    k.box(3.263*d,.59,.389,.01,.926,.041,bronze)
    k.box(3.238*d,.59,.416,.044,.926,.01,bronze)
    k.box(3.2795*d,.956,-.001,.041,.16,.77,cherry)
    k.box(3.305*d,.97,-.001,.011,.014,.771,brass)
    for(const h of [.17,.782,.985])screw(k,d*3.239,h,.421,.006)
  }
}
