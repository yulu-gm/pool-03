import * as T from 'three'
import type { Kit, XYZ, Rotation, Surface } from '../../shared/kit'
import { graphic, circle } from '../../../print'
import { api as a, pi, side, out, up, along, small, paint, round, rng, turned, tube } from '../craft/shop'
import { trolleyBody } from './furnish'
import { folded } from '../craft/linen-folds'
import { wear } from './linen-marks'

const cord=paint('fabric',0x9e241b,.41)
const trail:XYZ[]=[
  [-.043,.0066,.059],[-.092,.0054,.059],[-.158,.0054,.035],[-.269,.0054,-.033],
  [-.345,.0054,-.142],[-.452,.0054,-.224],[-.588,.0054,-.24],[-.692,.0054,-.202]
]
const pressed=graphic('linen-damp',147,79,(g,w,h)=>{
  const rand=rng(9312),line=new T.CatmullRomCurve3(trail.map(v=>new T.Vector3(...v)))
  for(let i=0;i<177;i++){
    const q=line.getPointAt(i/176)
    // H+2 reads left-handed artwork. Keep the darker strip under the cord.
    const x=w*(1-(q.x+.733)/.76),y=h*(q.z+.288)/.39
    circle(g,'rgba(255,255,255,.221)',x,y,1.4+rand()*1.77)
    if(rand()>.52)circle(g,'rgba(255,255,255,.23)',x+(rand()-.5)*12,y+(rand()-.5)*12,.4+rand()*1.041)
  }
})

// A wet cord has wound twice between the fork and the locknut. In 05 its
// shorter free end has doubled back under the cart. It belongs to the same
// reflection-only joint as the wheel, with no second shadow or collision.
function wound(k:Kit,mirror:boolean){
  const points:XYZ[]=[[.022,.088,.042],[.022,.069,.041]]
  for(let i=0;i<=30;i++){
    const t=pi*(.25+4.75*i/30)
    points.push([.015*Math.cos(t),.056+.015*Math.sin(t),.041+.026*i/30])
  }
  points.push([-.021,.019,.069],trail[0])
  if(mirror)points.push([-.092,.0055,.068],[-.143,.0055,.008],[-.121,.0055,-.065],
    [-.038,.0055,-.098],[.047,.0055,-.163])
  else points.push(...trail.slice(1))
  // The narrow strand is well below the floor lightmap pitch. Baking it
  // as an opaque caster gives isolated dark texels away from the curve.
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  const braid=new T.TubeGeometry(curve,mirror?69:94,.0048,7)
  const {uv}=braid.attributes,tint=[],length=curve.getLength()
  for(let i=0;i<uv.count;i++){
    const turn=uv.getX(i)*length*28.34+uv.getY(i)*2
    const fiber=.72+.27*Math.sin(turn*2*pi)
    tint.push(fiber,fiber*.984,fiber*.878)
  }
  braid.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  k.mesh(braid,0,0,0,{...cord,shadow:false})
  if(!mirror){
    k.print(-.353,.00148,-.093,.76,.39,pressed,up,paint('trace',0x493421,.379))
    for(const j of side)tube(k,[[-.681,.0053,-.207],[-.698,.0038,-.2+.004*j],
      [-.713-.007*j,.0019,-.198+.007*j]],.0014,small(cord),4,4)
  }
}

// Only use an open cylinder where both ends are captured in hardware.
function barrel(k:Kit,p:XYZ,r:number,h:number,s:Surface,turn:Rotation=0){
  k.mesh(new T.CylinderGeometry(r,r,h,r<.01?8:12,1,true),...p,s,turn)
}

function caster(k:Kit,caught:boolean,mirror:boolean){
  // Nominal 112 mm rubber tyre, rolled shoulders and a pressed steel fork.
  turned(k,[0,.056,0],[[.024,-.02],[.051,-.02],[.056,-.015],[.056,.015],[.051,.02],[.024,.02]],a.ink,16,out)
  turned(k,[0,.056,0],[[.008,-.023],[.027,-.023],[.027,.023],[.008,.023]],a.steel,10,out)
  barrel(k,[0,.056,caught?.018:0],.009,caught?.112:.076,small(a.rim),out)
  for(const j of side){
    k.box(.008,.081,.031*j,.036,.076,.007,round(a.iron,.002),[0,0,-.234])
    k.cyl(0,.056,j===1&&caught?.077:j*.038,.013,.008,small(a.steel),6,out)
  }
  k.box(.016,.117,0,.048,.005,.071,a.iron)
  // The bearing race closes against the chassis. Leave the centre open
  // under the fork plate and omit the buried cap.
  turned(k,[.016,.127,0],[[.013,-.009],[.041,-.009],[.041,.009]],a.steel,10)
  if(caught)wound(k,mirror)
}

function grip(k:Kit){
  // Sweep the elbows at a fixed radius. Straight runs meet their exact
  // end rings, so the tight bends take the tessellation budget.
  barrel(k,[.656,1.072,0],.016,.416,a.steel,out)
  const end:[number,number][]=[[.016,.187],[.023,.187],[.024,.184],[.024,.179],[.022,.174],[.022,.14],[.021,.065]]
  const profile=end.map(([r,y]):[number,number]=>[r,-y])
  turned(k,[.656,1.072,0],[...profile,...end.reverse()],paint('rubber',0x3d3a34,.45),16,out)
  for(const s of side){
    barrel(k,[.656,.618,.277*s],.016,.77,a.steel)
    k.mesh(new T.TorusGeometry(.069,.016,12,7,pi/2),.656,1.003,.208*s,a.steel,-s*pi/2)
    k.cyl(.679,.755,.277*s,.0072,.005,small(a.iron),6,along)
    for(const y of [.24,.755]){
      k.box(.628,y,.277*s,.066,.04,.039,a.iron)
      k.cyl(.656,y,.277*s,.022,.051,a.steel,9)
    }
  }
}

// The three loads share parts inventory and trolley gauge. Only the centre
// vehicle in the linen room has its casters aligned to the transverse tracks.
export function laundryCart(b:Kit,x:number,z:number,yaw:number,id:number|'mirror'){
  const mirror=id==='mirror',straight=id===0
  const seed=301+(mirror?0:id*613),rand=rng(183201+seed)
  b.group(x,0,z,yaw,k=>{
    k.block(.037,.591,0,1.338,1.182,.743,'trolley')
    for(const s of side)for(const t of side){
      const caught=t===1&&((s===1&&straight)||(s===-1&&mirror))
      k.group(.491*s,0,.242*t,straight?pi/2:0,q=>caster(q,caught,mirror))
    }
    trolleyBody(k,true)
    grip(k)
    for(const y of [.431,.675]){
      k.box(0,y-.009,.329,1.137,.008,.004,small(a.iron))
      wear(k,.422*(rand()-.5),y+.005,.3284,.098)
    }
    for(const s of side){
      k.box(.595*s,.514,0,.008,.583,.606,round(a.sage,.003))
      const dx=.273*s
      folded(k,dx,.196,.012,.511,.169+.038*rand(),.586,seed+9*s,'wagon')
      folded(k,dx,.445,.009,.515,.16+.04*rand(),.594,seed+12*s,'wagon')
      const tall=s===-1
      const h=tall?.263+.019*rand():.12+.054*rand()
      k.group(dx,.875,(rand()-.5)*.039,(rand()-.5)*.048,q=>{
        folded(q,0,0,0,.492,h,.529,seed+13*s,straight?'hero':'top')
      })
    }
  })
}
