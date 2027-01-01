import { type Joinery, k } from '../../../galleria/kit.ts'
import type { Survey } from '../../shared/space.ts'
import { brass, bronze, dark, rubber, sides, solid, steel } from './fabric.ts'

// The south partition of each freight passage owns the back of the
// adjacent shop. Positive Z in the partition frame points into the alley.
// Bins, a book table and the gift shop return wall occupy the inward
// swing arcs. Those three pairs open against the alley partition instead.
const paired: Record<string,number> = {
  opticsalley:0x899685, giftsalley:0x975f41, discalley:0x647173,
  arcadestockRun:0x576a79, booksstockRun:0x9a8867,
}
const overhead=new Set(['laballey','electrostockRun'])
const outward=new Set(['discalley','booksstockRun','giftsalley'])
export const hasStockDoor=(key:string)=>!!paired[key]||overhead.has(key)

// Rolled galvanised shutter on the service side. The bottom seal of the
// last slat sits on the head stops, above the surveyed walking clearance.
function shutter(g:Joinery,a:number,d:number,h:number){
  const span=2*a+.19
  const y=h+.228
  g.box(0,y,d+.025,span,.344,.349,0x7e8276,k.enamel)
  g.box(0,y+.165,d+.034,span+.034,.035,.38,0x8d9086,k.steel)
  g.box(0,y-.146,d+.201,span,.021,.025,steel,k.steel)
  g.box(0,h+.025,d+.01,span-.106,.076,.058,0xa49f8f,k.shutter)
  g.box(0,h-.009,d+.01,span-.104,.024,.074,dark,k.rubber)
  for(const t of sides){
    const x=t*(a+.063)
    g.box(t*(span/2+.014),y,d+.03,.028,.329,.349,dark,k.steel)
    g.box(x,h/2,d+.033,.088,h,.071,steel,k.steel)
    g.box(x-.025*t,h/2,d+.072,.019,h,.009,dark,k.rubber)
    g.box(x-.04*t,h/2,d+.069,.008,h,.019,bronze,k.steel)
    g.box(x,h-.048,d+.066,.085,.094,.044,0x61594b,k.steel)
    for(const base of [.115,.75,1.38,2.045,y-.088,y+.085]){
      const inset=base>h?.202:.072
      g.front(x+.02*t,base,d+inset,.013,.013,dark,k.steel)
    }
    g.box(t*.127,h+.038,d+.067,.027,.042,.062,dark,k.steel)
  }
  g.box(0,h+.038,d+.103,.279,.024,.023,0xc1bcae,k.stainless)
}

// Twin fire leaves parked at 180 degrees against magnetic keepers. The
// inset panel is a real hole in each steel skin, not a black rectangle
// drawn over it. Narrow frames retain a wired pane on the shop side.
function pair(g:Joinery,s:Survey,key:string,a:number,d:number,h:number){
  const paint=paired[key], timber=key==='giftsalley'||key==='booksstockRun'
  const kind=timber?k.wood:k.enamel
  const y0=.024,top=h-.014,centre=(y0+top)/2,high=top-y0
  const z=d+.098, face=z+.022, leafSide=outward.has(key)?1:-1
  g.place(0,0,0,leafSide>0?0:Math.PI,()=>{
    for(const t of sides){
      const width=a-.022
      const edge=(a+.018)*t, x=edge+t*width/2
      const tip=edge+t*width,handle=tip-.093*t
      const id='stock:'+key+':'+t
      solid(g,s,id,x,z,width,.044,y0,top)
      solid(g,s,id+':lever',handle-.055*t,face+.036,.177,.072,.975,1.05)
      const pane=timber?.156:.211, paneY=1.62
      const mid=x+t*width*.117
      const stile=.029, rim=.037, highPane=.591
      const lower=paneY-highPane/2,upper=paneY+highPane/2
      // Finish the paint at the OUTER edge of the kick plate and glazing
      // bead. A covered texel underneath either would leave a straight,
      // dark stripe across the whole width of the parked leaf.
      const plateBottom=.0385,plateTop=.3555,margin=.0215
      g.box(x,(lower+y0)/2,z,width,lower-y0,.044,paint,kind,14)
      g.box(x,(top+upper)/2,z,width,top-upper,.044,paint,kind,14)
      g.detail(27,()=>{
        g.front(x,(lower+plateTop)/2,face,width,lower-plateTop,paint,kind)
        g.front(x,(top+upper)/2,face,width,top-upper,paint,kind)
        for(const q of sides){
          const outer=x+q*width/2,cut=mid+q*(pane+stile)/2
          g.front((outer+cut)/2,paneY,face,Math.abs(outer-cut),highPane,paint,kind)
        }
      })
      g.front(x,(plateBottom+y0)/2,face,width,plateBottom-y0,paint,kind)
      for(const q of sides)g.front(x+q*(width-margin)/2,(plateBottom+plateTop)/2,face,
        margin,plateTop-plateBottom,paint,kind)
      for(const kx of sides){
        const c=x+kx*width/2, u=mid+kx*pane/2,cut=u+kx*stile/2
        g.box((c+cut)/2,paneY,z,Math.abs(c-cut),highPane,.044,paint,kind,14)
        g.box(u,paneY,face-.0055,stile,highPane,.034,steel,k.stainless)
        g.box(u-kx*.016,paneY,face-.008,.008,.535,.019,rubber,k.rubber)
        g.box(mid,paneY+(highPane-rim)/2*kx,face-.0055,pane-stile,rim,.034,steel,k.stainless)
        for(const dy of [-.272,0,.272]){
          g.front(u,paneY+dy,face+.0124,.009,.009,bronze,k.steel)
          g.front(u,paneY+dy,face+.013,.005,.0016,dark,k.steel)
        }
        g.box(x+kx*(width/2-.005),centre,z,.011,high,.047,bronze,k.steel,15)
      }
      g.front(mid,paneY,z,pane,.544,0x7b9a93,k.glass)
      g.front(mid,paneY,z-.004,pane,.544,0x4d5048,k.grille)
      g.box(x,(plateBottom+plateTop)/2,face+.003,width-2*margin,plateTop-plateBottom,.006,0x938f81,k.stainless,61)
      for(const q of sides) for(const y of [.058,.333])
        g.front(x+q*(width/2-.041),y,face+.007,.009,.009,dark,k.steel)
      g.box(handle,1.036,face+.004,.073,.203,.012,steel,k.stainless)
      g.rod([handle,1.01,face+.009],[handle,1.01,face+.059],.021,dark,k.steel,8)
      g.rod([handle+.013*t,1.01,face+.055],[handle-.131*t,1.01,face+.055],
        .015,brass,k.brass,8,.014,true,true)
      g.rod([handle,1.093,face+.009],[handle,1.093,face+.021],.017,bronze,k.brass,9,.017,true)
      g.front(handle,1.093,face+.022,.004,.017,rubber,k.rubber)
      // Electromagnet behind the open leaf, wired through its back plate.
      g.box(x,.471,d-.059,.122,.134,.033,steel,k.steel)
      g.rod([x,.471,d-.043],[x,.471,z-.021],.042,dark,k.steel,8,.052,true)
      for(const y of [.304,1.217,h-.29]){
        g.box(edge+t*.022,y,d+.005,.077,.146,.014,steel,k.steel)
        const axle=edge-.012*t, pivot=d+.042
        g.box(edge+t*.018,y,d+.072,.068,.142,.009,steel,k.steel)
        // Three knuckles on a wide-throw hinge. The two outside ones
        // are fixed to the frame, the middle one to the returned leaf.
        for(const q of [-1,0,1]){
          const at=y+q*.047
          g.box(axle,at,pivot+(q?-.016:.014),.008,.039,.035,bronze,k.steel)
          g.rod([axle,at-.022,pivot],[axle,at+.022,pivot],.013,
            q?brass:steel,k.stainless,8,.013,true,true)
        }
        g.rod([axle,y-.074,pivot],[axle,y+.074,pivot],.007,bronze,k.steel,7,.007,true)
      }
      const pin=t*(a-.158), elbow=t*(a+.127), end=t*(a+.395)
      g.box(pin,h+.064,d+.044,.293,.082,.089,0x6e6b5d,k.enamel)
      g.box(end,h-.083,face+.017,.128,.073,.036,steel,k.steel)
      g.rod([pin,h-.039,d+.067],[pin,h+.028,d+.067],.016,dark,k.steel,7)
      g.rod([pin,h-.034,d+.067],[elbow,h-.034,face+.104],.014,dark,k.steel,6)
      g.rod([elbow,h-.034,face+.104],[end,h-.079,face+.028],.012,bronze,k.steel,6)
      g.rod([elbow,h-.047,face+.104],[elbow,h-.018,face+.104],.019,steel,k.steel,8,.019,true)
    }
  })
}

export function stockDoor(g:Joinery,s:Survey,key:string,opening:number,depth:number,h:number){
  g.detail(6,()=>{
    if(overhead.has(key))shutter(g,opening,depth,h)
    else pair(g,s,key,opening,depth,h)
  })
}
