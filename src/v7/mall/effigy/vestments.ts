import { type Joinery,type V,k,plus,sub,scale,unit,cross,dot,TAU } from '../../../galleria/kit'
import { cable } from '../concourse/hardware'
import { stitch } from './carving'

const blue=0x425451, facing=0x293b39, braid=0xae925f

// A single cloth shell from the yoke to the cuff. Fold the two spars
// first, then cut the elbow gusset in the plane between them. This keeps
// the outside of the bend full and the inner pleats clear of one another
// in both the parade pose and the narrow service-door pose.
export function raisedSleeve(g:Joinery,s:number,folded:boolean,hand:()=>void) {
  const sag=!folded&&s>0?1:0
  const angle=folded?-.72*s:0, co=Math.cos(angle), si=Math.sin(angle)
  const joint:V=[s*.887,1.805,.171]
  const dx=s*(1.216+sag*.093)-joint[0], dz=.399+sag*.213-joint[2]
  const cuff:V=[joint[0]+co*dx+si*dz,2.644-sag*.156,joint[2]+co*dz-si*dx]
  const start:V=[s*.531,2.437,.005]
  const down=unit(sub(joint,start)),up=unit(sub(cuff,joint))
  const plane=scale(unit(cross(down,up)),s)
  const radius=.187, angleAtElbow=Math.acos(dot(down,up))
  const trim=radius*Math.tan(angleAtElbow*.5)
  const low=plus(joint,scale(down,-trim)),high=plus(joint,scale(up,trim))
  const radial=scale(cross(down,plane),s)
  const centre=plus(low,scale(radial,-radius))
  const rings:V[][]=[],colours:number[]=[]
  function row(p:V,tangent:V,w:number,d:number,pinch:number,bias:number,material=blue,bend=0){
    const side=unit(cross(tangent,plane)),front=cross(side,tangent),phase=rings.length
    colours.push(material)
    rings.push(Array.from({length:20},(_,i):V=>{
      const a=i*TAU/20, x=Math.sin(a),z=Math.cos(a), fit=1-.31*bend*Math.max(0,-s*x)
      const pleat=pinch*(.72*Math.sin(5*a+.31*phase)+.49*Math.cos(3*a-.47*phase))
      const crease=bias*(.7*z+.3*Math.sin(2*a))
      return plus(p,plus(scale(tangent,crease),plus(scale(side,(w+pleat)*x*fit),scale(front,(d+pleat)*z))))
    }))
  }
  const upper=(t:number)=>plus(start,scale(sub(low,start),t))
  const lower=(t:number)=>plus(high,scale(sub(cuff,high),t))
  row([s*.292,2.526,-.037],unit([s,-1.04,.25]),.142,.168,.009,0)
  row([s*.392,2.514,-.018],unit([s,-1.15,.27]),.197,.229,.011,.012)
  row([s*.477,2.477,-.006],unit([s,-1.5,.36]),.217,.248,.012,.008)
  row(start,down,.225,.237,.017,.004)
  row(upper(.27),down,.214,.222,.022,-.029)
  row(upper(.45),down,.195,.205,.015,-.043)
  row(upper(.56),down,.17,.172,.016,-.035)
  row(upper(.66),down,.201,.205,.023,-.029)
  row(upper(.77),down,.178,.179,.017,-.018)
  row(upper(.88),down,.186,.193,.018,-.009)
  for(let j=0;j<=8;j++){
    const a=angleAtElbow*j/8
    const dir=plus(scale(radial,Math.cos(a)),scale(down,Math.sin(a)))
    const axis=plus(scale(down,Math.cos(a)),scale(radial,-Math.sin(a)))
    const loose=Math.sin(j*Math.PI/8)
    row(plus(centre,scale(dir,radius)),axis,.167+.009*loose,
      .171+.014*loose,.014+.009*loose,.009*Math.sin(j*.94),blue,1)
  }
  row(lower(.073),up,.171,.177,.018,.013)
  row(lower(.135),up,.186,.195,.019,.004)
  row(lower(.217),up,.157,.159,.02,-.008)
  row(lower(.315),up,.181,.184,.023,-.033)
  row(lower(.482),up,.171,.173,.016,.012)
  row(lower(.576),up,.158,.162,.011,.015)
  const length=Math.hypot(...sub(cuff,high))
  const bound=(h:number,w:number,c:number)=>row(lower(1-h/length),up,w,w*.98,.004,0,c)
  bound(.177,.148,facing)
  bound(.172,.178,facing)
  bound(.16,.18,facing)
  for(const h of [.142,.103,.064]){
    bound(h,.17+h*.06,braid)
    bound(h-.013,.17+h*.06,facing)
  }
  bound(.02,.163,facing)
  bound(.01,.167,facing)
  bound(0,.163,facing)
  bound(-.004,.088,0x162521)
  stitch(g,rings,blue,k.garment,j=>[colours[j],colours[j]===facing?k.twill:k.garment])
  // Raised seam across the top of the armhole.
  const cap=Array.from({length:12},(_,i)=>rings[3][(20+s*(i-1))%20])
  cable(g,cap,.008,0x32433c,k.twill,5)
  // The broken wrist pin carries the fist and flowers down together.
  g.place(joint[0],0,joint[2],angle,()=>{
    g.place(s*sag*.093-joint[0],-sag*.156,sag*.213-joint[2],0,hand)
  })
}

const shape=[
  [1.821,.047,.414,.075,.415],[1.855,.054,.435,.096,.422],[1.976,.085,.463,.153,.426],
  [2.157,.143,.467,.266,.412],[2.319,.208,.445,.363,.383],
  [2.443,.251,.433,.431,.34],[2.523,.268,.404,.396,.308],
  [2.589,.239,.354,.378,.261],[2.651,.188,.291,.324,.195]
]
const smooth=(v:number)=>{
  const t=Math.min(1,Math.max(v,0))
  return t*t*(3-2*t)
}

// Paint local occlusion into the moving costume once, in linear colour.
// Separate passes keep each raised piece from shadowing its own face.
export function contact(g:Joinery,start:number,layer:'cloth'|'facing'|'beard'){
  const {pos,material}=g.q
  for(let i=start;i<pos.length;i+=3){
    const x=pos[i],w=Math.abs(x),y=pos[i+1],z=pos[i+2]
    if(z<.13||w>.53)continue
    let light=1
    if(layer==='beard'){
      // The bases and returning edges of the cast sit in the shade of
      // the crests. Keep the profile tips against the jacket legible.
      light=.5+.5*smooth((z+w*w*.76-.45)/.14)
    }else{
      const dx=Math.max(0,w-.176),dy=Math.max(0,Math.abs(y-1.777)-.064)
      const distance=Math.hypot(dx,dy)
      light*=1-.81*smooth(1-distance/.076)
      const overhang=smooth((y-1.84-.96*Math.abs(x+.012))/.272)*smooth((.452-w)/.186)
      light*=1-.72*overhang
      if(layer==='cloth'){
        // The pressed centre panel fans out into a pair of rolled lapels.
        let inner=0,outer=.106-.023*y
        if(y>=shape[0][0])for(let j=1;j<shape.length;j++){
          const a=shape[j-1],b=shape[j]
          if(y>b[0])continue
          const t=(y-a[0])/(b[0]-a[0])
          inner=a[1]+(b[1]-a[1])*t
          outer=a[3]+(b[3]-a[3])*t
          break
        }
        const d=Math.max(0,w-outer,inner-w)
        light*=1-.51*smooth(1-d/.077)
      }else if(y<1.72&&w<.056){
        const j=Math.max(0,Math.min(5,Math.round((y-.582)/.206)))
        const d=Math.hypot(x,y-.582-.206*j+.003)
        light*=1-.77*smooth((.056-d)/.039)
      }
    }
    const at=i/3*4
    for(let k=0;k<3;k++)material[at+k]*=light
  }
}

const placket=[[.406,.089,.436],[.592,.092,.429],[1.22,.072,.424],[1.683,.063,.412],[1.786,.048,.431]]
function samplePlacket(y:number){
  const j=Math.max(1,placket.findIndex(row=>row[0]>=y))
  const a=placket[j-1],b=placket[j],t=(y-a[0])/(b[0]-a[0])
  return [a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
}
export const buttonSeat=(y:number)=>samplePlacket(y)[1]+.003

export function buttonPanel(g:Joinery,s:number,folded:boolean){
  const heights=placket.map(row=>row[0])
  if(!folded){
    // Support samples only where a turned button indents the wool.
    for(let j=0;j<6;j++){
      const y=.582+.206*j
      heights.push(y-.052,y-.021,y+.017,y+.052)
    }
    heights.sort((a,b)=>a-b)
  }
  const rows=heights.map(y=>{
    const [w,z]=samplePlacket(y)
    return (folded?[0,w]:[0,.02,.046,w]).map((x):V=>[s*x,y,z+.003*(1-x/w)])
  })
  for(let j=1;j<rows.length;j++){
    const a=rows[s>0?j-1:j],b=rows[s>0?j:j-1]
    for(let i=1;i<a.length;i++)g.panel(a[i-1],a[i],b[i],b[i-1],0x293d39,k.garment)
  }
  cable(g,placket.map(([y,x,z]):V=>[s*x,y,z]),.01,braid,k.garment,6)
}

export function facingStrip(g:Joinery,s:number){
  // Padded, turned lapel over a dark inner facing. Topstitching follows
  // the rolled edge all the way to the nameplate.
  const strips=shape.map(([y,x,z,u,w]):V[]=>[
    [s*(x-.017),y,z-.061],[s*x,y,z],[s*(x*.69+u*.31),y,z*.69+w*.31+.012],
    [s*u,y,w],[s*(u+.008),y,w-.06]
  ])
  for(let i=1;i<strips.length;i++)for(let j=0;j<4;j++){
    const a=strips[i-1],b=strips[i],u=s>0?j:j+1,v=s>0?j+1:j
    g.panel(a[u],a[v],b[v],b[u],j===1?0x53635a:j===2?0x3c514a:facing,k.garment)
  }
  cable(g,strips.map(v=>v[1]),.01,braid,k.garment,6)
  cable(g,strips.map(v=>v[3]),.006,0x827550,k.garment,5)
}
