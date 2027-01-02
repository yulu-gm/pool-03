import * as T from 'three'
import type { Kit } from '../../shared/kit'
import { graphic, fill, line } from '../../../print'
import { api as a, paint, pi, side, rng, ring } from '../craft/shop'
import { foliage } from './leaf-light'
import { kentia } from './kentia'
import { topDressing } from './court-earth'
import { trough } from './court-trough'

const veins=(grass:boolean)=>graphic('188-leaf-veins-'+grass,94,224,(g,w,h)=>{
  const random=rng(631)
  const gradient=g.createLinearGradient(0,0,w,0)
  for(const [t,c] of [[0,'#c2c5ac'],[.42,'#ebe7cc'],[.5,'#faf6e6'],[.52,'#cac7ad'],[1,'#ece9d5']] as const)
    gradient.addColorStop(t,c)
  g.fillStyle=gradient
  g.fillRect(0,0,w,h)
  for(const s of side)for(let j=0;j<(grass?17:26);j++){
    g.beginPath()
    if(grass){
      const x=w/2+.7+s*(3+j*2.6)
      g.moveTo(x,h);g.quadraticCurveTo(x+s*1.6,h*.42,x,0)
    }else{
      const y=11+j*8+random()*4
      g.moveTo(w/2,y)
      g.bezierCurveTo(w/2+s*14,y-2,w/2+s*36,y-17,w/2+s*48,y-31-19*random())
    }
    g.strokeStyle='rgba(56,66,57,.172)'
    g.lineWidth=.65+.96*random()
    g.stroke()
  }
  fill(g,'#ced598',46,0,2,h)
  const bronzed=g.createLinearGradient(0,0,0,h)
  bronzed.addColorStop(0,'rgba(159,97,37,.84)')
  bronzed.addColorStop(.045,'rgba(189,151,46,.22)')
  bronzed.addColorStop(.28,'rgba(168,112,31,0)')
  bronzed.addColorStop(.68,'rgba(93,104,60,0)')
  bronzed.addColorStop(1,'rgba(46,61,36,.67)')
  g.fillStyle=bronzed;g.fillRect(0,0,w,h)
  for(let i=0;i<131;i++)fill(g,'rgba(97,66,20,.23)',w*random(),h*random(),2*random(),1.2)
})
const ribs=veins(false),blades=veins(true)
const leaves=[0x446336,0x73924e,0x4a6035,0x707842,0x577343,0x41654b]
const mulch=graphic('188-coir',628,181,(g,w,h)=>{
  const random=rng(218)
  fill(g,'#857262',0,0,w,h)
  const colors=['#5d5650','#cbc2ac','#a79c86','#706d61','#b6a18a','#544945','#ded9ca']
  for(let i=0;i<14060;i++){
    const x=random()*w,y=random()*h,d=.5+random()**3*5.1,t=.5+random()*1.9
    const a=random()*pi
    const u=x+Math.cos(a)*d,v=y+Math.sin(a)*d
    line(g,'rgba(34,31,22,.42)',t+.6,x+.6,y+.6,u+.6,v+.6)
    line(g,colors[i%colors.length],t,x,y,u,v)
  }
  const edge=g.createLinearGradient(0,0,0,h)
  edge.addColorStop(0,'rgba(53,48,29,.68)')
  edge.addColorStop(.21,'rgba(39,37,32,0)')
  edge.addColorStop(.76,'rgba(27,22,23,0)')
  edge.addColorStop(1,'rgba(49,39,27,.5)')
  g.fillStyle=edge;g.fillRect(0,0,w,h)
})
const earth=paint('rust',0x7e644e,.95)
const stalk=paint('fabric',0x829259)

// Each blade has a bare petiole, tapering base and tip, a ridged midrib and
// an independent twist. Build the underside too so the canopy survives both
// ascending and descending views from the 07 gallery.
function crown(b:Kit,random:()=>number,size:number,grass:boolean,turn?:Record<number,number>){
  const count=grass?12:10
  const yaw=random()*2*pi
  for(let i=0;i<count;i++){
    const f=(i+random()*.61)/count
    const angle=yaw+i*2.39996
    const rise=size*(.242+.421*f+.21*random())
    // Shorten rear growth against the sash and leave the camera outside
    // the leaf tips at crouch height as well as standing height.
    const reach=size*(.203+.288*(1-f)+.147*random())*(1-.133*Math.max(0,-Math.cos(angle))**4)
    const fall=Math.min(rise-.069,size*(.051+.221*random()+.218*(1-f)**2))
    const width=size*(grass?.046+.052*random():.126+.147*random())
    const twist=1.78*(random()-.5),bend=.212*(random()-.5)
    const tone=i===0&&random()>.45?0xab874e:leaves[Math.floor(random()*leaves.length)]
    const top={...paint('vinyl',tone,.6),mark:grass?blades:ribs}
    const g=new T.PlaneGeometry(1,1,grass?2:4,grass?8:10)
    const {position:p,uv}=g.attributes
    const color=new Float32Array(3*p.count)
    const fracture=Math.sin(7.18*angle+i)
    const bruise=fracture>.67&&f<.43
    for(let j=0;j<p.count;j++){
      const u=1-2*uv.getX(j),t=1-(1-uv.getY(j))**1.17,r=Math.min(1,Math.max(0,(t-.18)/.82))
      uv.setY(j,t)
      const blade=Math.sin(pi*r),side=Math.abs(u)
      const taper=grass?Math.sin(pi*t)**.62:blade**.797
      const envelope=Math.max(t<.245?.0048:.00054,width*.5*taper*(1.28-.56*r))
      const notch=bruise&&u>.95&&Math.abs(t-.7)<.01
      const X=u*envelope*(notch?.74:1+.109*u*Math.cos(16*t+angle))
      const tilt=twist*(.3+t*.7)+.221*fracture*Math.sin(pi*t)
      const Z=reach*t+side*.021*blade+.019*u*Math.sin(13*t+angle)*blade
      const fold=side*envelope*(.63-.84*t)-.007*(u===0?1:0)*blade
      const Y=rise*t*(1.83-.83*t)-fall*t*t*t+fold+u*.017*Math.sin(15*t+angle)*blade
      p.setXYZ(j,X*Math.cos(tilt)+bend*t*t,Y+X*Math.sin(tilt),Z)
      // Chlorosis starts in the exposed outer margin and apical tear.
      const dry=notch?.69:Math.max(0,fracture)*side*(.09+.35*t*t)
      const young=.81+.16*f-.15*side+.062*u*Math.sin(angle+13*t)
      color[3*j]=young+dry*.43
      color[3*j+1]=young*(1-dry*.52)
      color[3*j+2]=young*(1-dry*.91)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(color,3))
    // Redirect only the petioles that would grow through the Kentias.
    // The insertion angle is independent of the blade's natural curl.
    const azimuth=angle+(turn?.[i]??0)
    foliage(b,g,top,azimuth)
    if(!grass)b.group(0,0,0,azimuth,k=>{
      k.rod(0,-.004,0,bend*.04,rise*.333-fall*.008,reach*.2,.004,stalk,6)
    })
  }
}

export function planter(b:Kit,x:number,z:number){
  // Separate growth from the dressing so subsequent maintenance of the
  // soil cannot change any existing leaf positions or shadow silhouettes.
  const random=rng(x<0?2824701666:1844434100)
  b.group(x,0,z,0,k=>{
    k.block(0,.548,0,2.9,1.096,1.015,'court-planter')
    const q=x<0?-1:1
    trough(k,q)
    k.box(0,.686,0,2.606,.071,.752,{...earth,mark:mulch,contact:23},x<0?pi:0)
    topDressing(k,q)
    for(const u of [-.87,.057,.811]){
      const X=u*q+.094*(random()-.5)
      const size=(u>.1?.72:.911)+.352*random()
      const turn=q<0&&u===.057?{2:-.32}:undefined
      k.group(X,.712,-.116+.064*random(),0,c=>crown(c,random,size,false,turn))
    }
    for(const u of [-1.04,-.455,.356,.993]){
      const turn=q<0&&u===.356?{2:-.347,10:.155}:undefined
      k.group(u*q,.718,.151,0,c=>crown(c,random,.56+.138*random(),true,turn))
    }
    // Only the sun-facing bed kept a tall specimen after the roof repairs.
    if(x<0)kentia(k)
    // A capped standpipe occupies the bare corner at the service end.
    k.cyl(1.197*q,.844,-.284,.018,.261,a.sage,11)
    ring(k,[1.197*q,.964,-.284],.024,.006,a.steel)
    k.cyl(1.197*q,.99,-.284,.027,.052,a.blacktop,13)
  })
}
