import { type Joinery, type V, k, cross, unit, sub, plus, random, colour } from '../../../../galleria/kit.ts'
import { type Survey, obstacle } from '../../../shared/space.ts'
import { sides, rake, brass, oxide, iron } from './terraces.ts'

// The handrail is rubbed cleanest where fingers wrap around the nose.
function polish(g:Joinery,to:V,amount:number[]) {
  const rgb=g.q.material
  for(let j=0;j<4;j++) {
    const k=rgb.length-16+4*j
    for(let c=0;c<3;c++) rgb[k+c]+=(to[c]-rgb[k+c])*amount[j]
  }
}

function spindle(tilt:number) {
  const c=Math.cos(tilt),s=Math.sin(tilt)
  return (x:number,y:number,z:number):V=>[x,.42+c*(y-.42)-s*(z-.025),.025+s*(y-.42)+c*(z-.025)]
}

// Both patterns use the same pin positions along the front of the insert.
// Move the old 8 mm colour break up into the curved shoulder, keeping the
// head, seat badge, spindle and the survey points at their original heights.
type Section = [y:number,halfWidth:number,centre:number,halfDepth:number]
const outline=[
  [0,1],[.73,.967],[.94,.81],[1,.49],[1,-.35],[.941,-.79],[.80,-1],[.47,-.961],
  [0,-.918],[-.47,-.961],[-.8,-1],[-.941,-.79],[-1,-.35],[-1,.49],[-.94,.81],[-.73,.967]
]
const backProfile:Section[]=[
  [.153,.235,.201,.044],[.206,.265,.195,.056],[.504,.295,.213,.071],
  [.819,.306,.258,.097],[1.023,.305,.306,.093],[1.085,.299,.313,.09],
  [1.126,.288,.318,.085],[1.156,.26,.322,.067],[1.172,.203,.322,.037]
]
const panProfile:Section[]=[
  [.314,.209,-.078,.148],[.321,.272,-.074,.196],[.347,.288,-.081,.21],
  [.373,.288,-.082,.21],[.454,.289,-.083,.213],[.484,.273,-.084,.202],
  [.496,.222,-.081,.17]
]
const wine=[0x873c43,0x893e42,0x85383e,0x7e363d,0x833840,0x8e4148]
const rub=[0x9a5554,0x934f50,0x904a48,0x8b4549]
const trim=0x6b3137, heel=0x503132, metal=0x4b4745
const worn=[10,7,11,5,6,9]
const faded=colour(0xb78776), binding=colour(trim), shell=colour(0x60373c)
const base=colour(heel), frame=colour(iron)
const mix=(a:V,b:V,t:number):V=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])]

// Bisect the two unit tangents. A long flat panel must not outweigh the
// short return at its edge. The last section also meets the horizontal cap.
function pattern(profile:Section[],back:boolean){
  const rings=profile.map(([y,r,z,d],i)=>outline.map(([x,q],j):V=>{
    const pin=back && (j===7 || j===9)
    const width=pin ? [.47,.47,.408,.485,.419,.45,.47,.47,.47][i]*Math.sign(x) : x
    return [width*r,y,z+q*d]
  }))
  const last=rings.length-1
  const centre=(top:boolean):V=>{
    const [y,,z]=profile[top?last:0]
    return [0,y,z]
  }
  const up=[profile[0][0]]
  for(let i=1;i<=last;i++)up.push(up[i-1]+Math.hypot(...sub(rings[i][8],rings[i-1][8])))
  const skin=rings.map((ring,i)=>ring.map((p,j)=>{
    const t=unit(plus(unit(sub(ring[(j+1)%16],p)),unit(sub(p,ring[(j+15)%16]))))
    const below:V=i?unit(cross(t,sub(p,rings[i-1][j]))):[0,-1,0]
    const above:V=i<last?unit(cross(t,sub(rings[i+1][j],p))):[0,1,0]
    const n=unit(plus(below,above))
    const [x,y,z]=p
    // Unroll the wings from the front towards the rear vinyl panel.
    // At the crown the grain turns over into the XZ plane. On the folding
    // pan it radiates from the flat top, in spindle space even when tipped.
    if(back){
      let arc=0
      for(let k=Math.min(8,j);k<Math.max(8,j);k++)arc+=Math.hypot(...sub(ring[k+1],ring[k]))
      const turn=Math.sqrt(Math.min(1,(profile[last][0]-y)/.20))
      const s=-x-Math.sign(x)*(arc-Math.abs(x))*turn
      const v=up[i]+(z-ring[8][2])*Math.cbrt(1-turn)
      return {p,n,s,v}
    }
    const fold=.74*Math.max(0,.48-y)
    return {p,n,s:-x+t[2]*fold,v:z+.55+t[0]*fold}
  }))
  const topV=back?up[last]+profile[last][2]-rings[last][8][2]:profile[last][2]+.55
  return {skin,centre,back,last,topV}
}
const rest=pattern(backProfile,true), pan=pattern(panProfile,false)

type Patch={p:V,n:V,rgb:V,u:number,v:number}
// Transport samples belong to the pins, including the shared edge of a
// cap. The even strips go first so most faces reuse all four addresses.
function quilt(g:Joinery){
  const samples=new Map<V,[number,number]>()
  return (a:Patch,b:Patch,c:Patch,d:Patch,kind:number)=>{
    const corners=[a,b,c,d],dynamic=g.dynamic
    g.dynamic=dynamic || corners.every(({p})=>samples.has(p))
    g.panel(a.p,b.p,c.p,d.p,0xffffff,kind,[a.n,b.n,c.n,d.n],[a.u,a.v,b.u,b.v,c.u,c.v,d.u,d.v])
    g.dynamic=dynamic
    const {material,light}=g.q
    let m=material.length-16,l=light.length-8
    for(const {p,rgb} of corners){
      for(let k=0;k<3;k++)material[m+k]=rgb[k]
      const sample=samples.get(p)
      if(sample){light[l]=sample[0];light[l+1]=sample[1]}
      else samples.set(p,[light[l],light[l+1]])
      m+=4;l+=2
    }
  }
}

type History={dye:V,wear:V,cut:number,use:number,lean:number,shoulder:number,fade:number}
function cushion(g:Joinery,pattern:typeof rest,tilt:number,age:History) {
  const {skin,centre,back,last,topV}=pattern
  const {cut,dye,wear,use,lean,shoulder,fade}=age
  const draw=quilt(g),point=spindle(tilt)
  const bias=.16*Math.sin(23*cut),co=Math.cos(tilt),si=Math.sin(tilt)
  function pin(p:V,n:V,s:number,t:number,i:number):Patch{
    const [x,y,z]=p
    let rgb:V
    if(back){
      const side=Math.min(1,Math.max(0,(z-.21-(y-.617)*.19)*7))
      const brush=Math.exp(-39*(x-lean)**2-72*(y-shoulder)**2-47*(z-.225)**2)
      const crest=Math.max(0,(y-.89)/.282)
      rgb=mix(dye,shell,side*.88)
      rgb=mix(rgb,wear,(.21+.63*use)*crest*(1-.64*side))
      rgb=i===0?frame:mix(rgb,faded,(fade?.38:.31*use)*brush)
    }else{
      const lip=Math.exp(-31*(x-lean*.5)**2-54*(z+.286)**2)
      rgb=i<=1?base:i===2?binding:mix(dye,wear,use*(.14+.73*lip))
      if(i>=3)rgb=mix(rgb,faded,.17*use*lip)
    }
    // Negative U selects the existing moquette. Each cut has a distinct
    // starting point on the roll, with no change to the light chart.
    return {p:point(x,y,z),n:[n[0],co*n[1]-si*n[2],si*n[1]+co*n[2]],rgb,
      u:-4-2.61*cut+s-bias*t,v:1.147*cut+t+bias*s}
  }
  const rings=skin.map((ring,i)=>ring.map(({p,n,s,v})=>pin(p,n,s,v,i)))
  for(const parity of [0,1])for(let i=0;i<last;i++)for(let j=0;j<16;j++) {
    if(((i|j)&1)!==parity)continue
    const a=rings[i],b=rings[i+1],n=(j+1)%16
    const kind=back?(i===0?k.enamel:j<2||j>13?k.vinyl:k.twill)
      :(i<=1?k.enamel:i===2?k.vinyl:k.twill)
    draw(a[j],a[n],b[n],b[j],kind)
  }
  for(const top of [false,true]){
    const p=centre(top),edge=top?last:0
    const mid=pin(p,[0,top?1:-1,0],0,top?topV:.2,edge)
    const strip=rings[edge]
    // Two radial triangles per panel, without the collapsed fan halves.
    for(let j=0;j<16;j+=2){
      const a=strip[j],b=strip[j+1],c=strip[(j+2)%16]
      draw(mid,top?a:c,b,top?c:a,top?k.twill:k.enamel)
    }
  }
  if(back)welt(draw,rings,age)
  // Pressed ribs on the underside of a tipped-up pan. Rotate the
  // moulding and its fasteners about the same spindle as the upholstery.
  if(tilt>.001) {
    for(let j=0;j<4;j++) {
      const z=-.164+.054*j
      const a=point(-.168,.314,z-.012), b=point(.168,.314,z-.012)
      const d=point(-.157,.306,z-.003), e=point(.157,.306,z-.003)
      const f=point(-.157,.306,z+.003), h=point(.157,.306,z+.003)
      const l=point(-.168,.314,z+.012), r=point(.168,.314,z+.012)
      g.panel(a,b,e,d,heel,k.enamel)
      g.panel(d,e,h,f,0x573535,k.enamel)
      g.panel(f,h,r,l,heel,k.enamel)
      g.panel(a,d,f,l,iron,k.enamel)
      g.panel(r,h,e,b,iron,k.enamel)
    }
    for(const q of sides){
      const x=q*.179
      g.rod(point(x,.315,-.079),point(x,.308,-.079),.012,metal,k.steel,6,.01,true)
    }
  }
}

// A cord enclosed in matching cloth. Pin both ends into the foam and
// ease the centre out towards the wing. The two lips share a rounded
// ridge and a stitch phase measured in metres on the back itself.
function welt(draw:ReturnType<typeof quilt>,rings:Patch[][],age:History){
  for(const side of sides){
    const j=side>0?7:9
    const rows=[0,.5,1,1.5,1.96].map((step,index)=>{
      const i=2+Math.floor(step),f=step%1,a=rings[i][j],b=rings[i+1][j]
      const [x,y,z]=mix(a.p,b.p,f),n=unit(mix(a.n,b.n,f))
      const bow=index%2?side*(.004+.002*age.use):0
      const taper=[.18,.91,1,.85,.12][index]
      const pigment=mix(a.rgb,b.rgb,f)
      return [1,0,-1].map((edge):Patch=>{
        const dx=bow+edge*.0039*taper
        const lip=.001+.0014*taper*(1-Math.abs(edge))
        return {p:[x+dx,y,z+n[0]*dx-lip],
          n:unit([n[0]+edge*.27*taper,n[1],n[2]]),
          rgb:mix(pigment,age.wear,edge===side?.12:.38),u:-2-edge*.76,v:y}
      })
    })
    for(let i=0;i<rows.length-1;i++)for(let j=0;j<2;j++)
      draw(rows[i][j],rows[i][j+1],rows[i+1][j+1],rows[i+1][j],k.trace)
  }
}
function chair(g:Joinery,n:number,tilt:number,dye:number,wear:number,fade:number,cut:number) {
  // A separate random stream keeps the return springs, tickets and arm
  // finishes fixed. Aisle seats and tired springs see more traffic.
  const history=random(Math.floor(1e9*cut))
  const aisle=n===1||n===8||n===9||n===16
  const use=.12+history()**1.6*.56+(aisle?.17:0)+(tilt<.07?.13:0)
  const age={dye:colour(dye),wear:colour(wear),cut,use,fade,
    lean:fade || (history()-.5)*.36,shoulder:fade?1.11:1.008+history()*.139}
  cushion(g,rest,0,age)
  cushion(g,pan,tilt,age)
  // Number badges are riveted to the rear of the pitched shells. The
  // outside face follows the change in depth between the two stations.
  const a=.074, lo=.874, hi=.942
  const at=(y:number)=>.355+(y-.819)*(.040/.196)
  function frame(r:number,y:number,h:number,bias:number,c:number,m:number,uv?:number[]) {
    g.panel([-r,y,at(y)+bias],[r,y,at(y)+bias],[r,h,at(h)+bias],[-r,h,at(h)+bias],c,m,undefined,uv)
  }
  frame(a,lo,hi,.002,brass,k.brass)
  frame(a-.006,lo+.006,hi-.006,.0037,0xffffff,k.print,g.card('a2:seat:'+n,100,42))
  for(const q of sides) {
    const x=q*.057
    g.front(x,.909,at(.909)+.005,.006,.006,oxide,k.brass)
  }
  g.rod([-.37,.42,.025],[.37,.42,.025],.031,iron,k.steel,7)
  g.rod([-.37,.491,.197],[.37,.491,.197],.022,iron,k.steel,6)
}

// The paper lies on the flat centre of the cushion. Rotate the corners
// about the same spindle as the pan, including the two dog-eared ends.
function ticket(g:Joinery,tilt:number,a:number) {
  const point=spindle(tilt), c=Math.cos(a),s=Math.sin(a)
  const uv=g.card('a2:stub',236,106)
  const at=(t:number,h:number,z:number)=>{
    const x=(t-.5)*.124
    return point(x*c+z*s-.043,.4967+h,z*c-x*s-.103)
  }
  const fold=(l:number,r:number,lo:number,hi:number)=>{
    const u=uv[0]+(uv[2]-uv[0])*l,v=uv[0]+(uv[2]-uv[0])*r
    g.panel(at(l,lo,.029),at(r,hi,.029),at(r,hi,-.029),at(l,lo,-.029),
      0xead9bd,k.print,undefined,[u,uv[1],v,uv[3],v,uv[5],u,uv[7]])
  }
  fold(0,.19,.003,0)
  fold(.19,.83,0,0)
  fold(.83,1,0,.0016)
}

// A continuous hand-planed crown and a slight hollow for the forearm.
// The nose is thicker than the wrist, with the varnish rubbed thin
// where fingers curl around it. The bottom bears flat on the plate.
const grain=[0x3d3534,0x393434,0x413838,0x383132,0x433837]
const untreated=colour(0x65534c)
const sections=[
  [-.232,.007,.017,.018],[-.217,.037,.059],[-.184,.047,.069],[-.091,.045,.06],
  [.031,.043,.056],[.167,.047,.069],[.215,.046,.063],[.236,.031,.044,.006],[.244,.008,.017,.017]
]
const rail=[
  [-.855,0],[.855,0],[1,.17],[1,.57],[.84,.823],[.47,.957],
  [0,1],[-.47,.957],[-.84,.823],[-1,.57],[-1,.17]
]
const grip=sections.map(([z,r,h,lift=0])=>rail.map(([x,y]):V=>[x*r,.637+lift+y*h,z]))
const end=grip.length-1, size=rail.length
const directions=grip.map((ring,i)=>ring.map((_,j)=>{
  const lateral=sub(ring[(j+1)%size],ring[(j+size-1)%size])
  const axial=sub(grip[Math.min(end,i+1)][j],grip[Math.max(0,i-1)][j])
  return unit(cross(lateral,axial))
}))
function handle(g:Joinery,tint:number,patina:number) {
  const fade=grip.map((ring,i)=>ring.map((_,j)=>
    patina*rail[j][1]**2*Math.exp(-69*(sections[i][0]+.152)**2)))
  for(let j=0;j<size;j++){
    const n=(j+1)%size
    for(let i=0;i<end;i++){
      const a=grip[i],b=grip[i+1],u=directions[i],v=directions[i+1]
      g.panel(a[j],a[n],b[n],b[j],tint,k.wood,[u[j],u[n],v[n],v[j]])
      polish(g,untreated,[fade[i][j],fade[i][n],fade[i+1][n],fade[i+1][j]])
    }
    const nose=grip[0],tail=grip[end]
    g.panel([0,.663,sections[0][0]],nose[n],nose[n],nose[j],tint,k.wood)
    polish(g,untreated,[fade[0][6]*.17,fade[0][n],fade[0][n],fade[0][j]])
    g.panel([0,.663,sections[end][0]],tail[j],tail[j],tail[n],tint,k.wood)
  }
}

// One cast-iron standard carries two adjacent seats. The centre aisle and
// the outside aisle each have their own aisle-end standard with cap bolts.
function arm(g:Joinery,exposed:number,tint:number,patina:number) {
  g.box(0,.021,.025,.106,.042,.421,iron,k.enamel,31)
  g.rod([0,.04,.035],[0,.343,.101],.049,metal,k.enamel,6,.038)
  g.rod([0,.156,.063],[0,.615,-.126],.034,iron,k.steel,5,.027)
  g.rod([0,.325,.084],[0,.61,.166],.04,iron,k.steel,6,.037)
  g.rod([0,.394,.152],[0,.61,.19],.024,metal,k.enamel,5,.026)
  g.rod([0,.44,.13],[0,.42,.025],.038,metal,k.enamel,6)
  g.rod([-.043,.42,.025],[.043,.42,.025],.065,iron,k.enamel,9,.065,true)
  g.box(0,.6,.009,.067,.055,.409,iron,k.steel)
  g.box(0,.631,.006,.073,.012,.418,oxide,k.brass)
  handle(g,tint,patina)
  if (!exposed) return
  for (const q of sides)
    g.rod([0,.038,.025+q*.159],[0,.055,.025+q*.159],.018,metal,k.steel,6,.018,true)
  g.rod([0,.42,.025],[exposed*.052,.42,.025],.029,brass,k.brass,8,.028,true)
  g.rod([exposed*.051,.42,.025],[exposed*.058,.42,.025],.017,iron,k.enamel,6,.016,true)
  g.box(0,.57,-.196,.063,.04,.067,iron,k.enamel)
  g.place(exposed*.032,.57,-.196,exposed*Math.PI/2,()=>{
    g.front(0,0,0,.028,.006,0xffba6e,k.backup,.76)
  })
}

export function* row(g:Joinery,s:Survey,i:number):Generator<void>{
  const {z,y}=rake(i)
  const rand=random(1771+i*913)
  const age=random(7893+i*6581)
  for(const sign of sides) {
    for(let j=0;j<8;j++){
      const x=sign*(1.05+j*.76), n=sign<0?8-j:9+j
      // Some return springs no longer pull the pan up. The spindle stays
      // fixed on the cast standard in either pose.
      const tilt=rand()<.24 ? rand()*.067 : 1.045+rand()*.121
      const dye=wine[Math.floor(rand()*wine.length)],wear=rub[Math.floor(rand()*rub.length)]
      g.place(x,y,z,0,()=>g.detail(5,()=>{
        chair(g,n,tilt,dye,wear,n===worn[i]?sign*.127:0,((i*16+n)*.618034)%1)
        if(tilt<.07 && ((i===3&&n===7)||(i===2&&n===11)))ticket(g,tilt,i===3?2.778:.457)
      }))
      s.block(obstacle('film:seat:'+i+':'+n,x,z+.062,.614,.718,y+1.172,y))
      if(j%4===3) yield
    }
    for(let j=0;j<=8;j++) {
      const x=sign*(.67+j*.76+(j===0?.013:j===8?-.013:0))
      const exposed=j===0?-sign:j===8?sign:0
      const tint=grain[Math.floor(age()*grain.length)]
      const patina=(exposed?.23:.035)+age()**3*.403
      g.place(x,y,z,0,()=>g.detail(5,()=>arm(g,exposed,tint,patina)))
      s.block(obstacle('film:arm',x,z+.01,.105,.49,y+.706,y))
    }
    yield
  }
}
