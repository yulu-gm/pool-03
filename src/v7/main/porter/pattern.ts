import * as T from 'three'
import {formHand} from './hand'

// Bind space in metres, -Z forward. Joint pairs share actual rings at the
// elbow, neck, knees and ankles. The only overlaps are clothing layers.
export const hip=1.217,knee=.647,ankle=.103,shoulder=2.118,elbow=1.484,wrist=.877
export const headY=2.376,headZ=-.125
export const left=4,right=11,leftDart=18,rightDart=19,count=20 // pelvis, trunk, head, hair, 2 x 7, elbow folds
export const smooth=(v:number)=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)}
const {sin,cos,PI,exp,abs}=Math
type Ring=[number,number,number,number,number] // centre XYZ, radii XZ
type Weight=[number,number,number]
type Bind=(y:number)=>Weight
type Shape=(p:T.Vector3,a:number,i:number)=>void
const fabric=0,dermis=1,hair=2,rubber=3,metal=4,piping=5
const rigid=(b:number):Bind=>()=>[b,b,0]
function blend(a:number,b:number,base:number,end:number):Bind {
  return y=>[a,b,smooth((y-base)/(end-base))]
}
const sq=(x:number)=>x*x
export function pattern(){
  const xyz:number[]=[],index:number[]=[],skin:number[]=[],surface:number[]=[]
  const p=new T.Vector3()
  let state=4137
  function random(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
  function vertex(bind:Bind,material:number,ao:number,sheen:number){
    xyz.push(p.x,p.y,p.z)
    const [a,b,t]=bind(p.y)
    skin.push(a,b,t);surface.push(material,ao,sheen)
  }
  function sweep(rings:Ring[],bind:Bind,material:number,n=14,shape?:Shape,ao=1,sheen=1){
    const first=xyz.length/3
    for(let j=0;j<rings.length;j++){
      const [x,y,z,w,d]=rings[j]
      for(let k=0;k<n;k++){
        const t=2*PI*k/n
        p.set(x+w*cos(t),y,z+d*sin(t))
        shape?.(p,t,j)
        vertex(bind,material,ao,sheen)
        const i=first+j*n+k,a=i+(k===n-1?1-n:1)
        if(j)index.push(i-n,i,a,i-n,a,a-n)
      }
    }
    // Large, non-planar hems and shoulder caps cannot use a first-point
    // fan. An edge fan would cut back through the high side of the fold.
    if(material===fabric||material===rubber){
      for(const end of [0,1]){
        const offset=first+(end?rings.length-1:0)*n,centre=xyz.length/3
        const [x,y,z]=rings[end?rings.length-1:0]
        p.set(x,y,z)
        vertex(bind,material,ao,sheen)
        for(let k=0;k<n;k++){
          const a=offset+k,b=offset+(k+1)%n
          if(end)index.push(centre,b,a)
          else index.push(centre,a,b)
        }
      }
      return
    }
    for(let k=1;k<n-1;k++){
      const end=first+n*(rings.length-1)
      index.push(first,first+k,first+k+1,end,end+k+1,end+k)
    }
  }
  // Trace the actual, rumpled front mesh at the needle positions. Thin
  // flat patches cut straight through this surface on a side view.
  let fitted=0
  function lining(x:number,y:number){
    let z=Infinity
    for(let i=0;i<fitted;i+=3){
      const a=3*index[i],b=3*index[i+1],c=3*index[i+2]
      const u=x-xyz[a],v=y-xyz[a+1]
      const ax=xyz[b]-xyz[a],ay=xyz[b+1]-xyz[a+1]
      const bx=xyz[c]-xyz[a],by=xyz[c+1]-xyz[a+1]
      const det=ax*by-ay*bx
      if(det>=-1e-9)continue
      const h=(u*by-v*bx)/det,k=(ax*v-ay*u)/det
      if(h<0||k<0||h+k>1)continue
      z=Math.min(z,xyz[a+2]*(1-h-k)+h*xyz[b+2]+k*xyz[c+2])
    }
    if(!Number.isFinite(z))throw Error('Unseated seam at '+[x,y])
    return z
  }
  // Each panel turns back underneath, with its own sewn and free edges.
  // The fractional material id and second channel are local stitch UVs.
  function panel(kind:number,n:number,m:number,cut:(u:number,v:number,j:number)=>[number,number,number,number]){
    const first=xyz.length/3
    function quad(a:number,b:number,c:number,d:number){
      index.push(a,b,c,a,c,d)
    }
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){
      const u=i/(n-1),v=j/(m-1),q=first+2*(i+j*n)
      const [x,y,loft,turn]=cut(u,v,j)
      p.set(x,y,lining(x,y)-loft)
      vertex(trunk,kind+.36*u,v,.96)
      p.z+=turn
      vertex(trunk,kind+.36*u,v,.39)
      const l=q-2,b=q-2*n
      if(i&&j){
        quad(b-2,l,q,b)
        quad(b-1,b+1,q+1,l+1)
      }
      if(i&&j===0)quad(l,q,q+1,l+1)
      if(i&&j===m-1)quad(q,l,l+1,q+1)
      if(j&&i===0)quad(q,b,b+1,q+1)
      if(j&&i===n-1)quad(b,q,q+1,b+1)
    }
  }
  function button(x:number,y:number,z:number,bind:Bind,side=0){
    const first=xyz.length/3,n=10
    for(const [r,d] of [[.0067,-.002],[.008,.001],[.0069,.0031]]){
      for(let i=0;i<n;i++){
        const a=2*PI*i/n+.13*sin(y*33),u=cos(a),v=sin(a)
        if(side)p.set(x+side*d,y+v*r,z+side*u*r)
        else p.set(x+u*r,y+v*r,z-d)
        vertex(bind,metal+.19*(u+1),.5+.5*v,d>0?.86:.46)
      }
    }
    const foot=first+3*n
    p.set(x-.003*side,y,z+(side?0:.003));vertex(bind,metal+.19,.5,.31)
    p.set(x+.002*side,y,z-(side?0:.002));vertex(bind,metal+.19,.5,.77)
    for(let i=0;i<n;i++){
      const a=first+i,b=first+(i+1)%n
      index.push(foot,a,b,foot+1,b+2*n,a+2*n)
      for(let k=0;k<n*2;k+=n)index.push(a+k,a+k+n,b+k+n,a+k,b+k+n,b+k)
    }
  }
  const trunk=blend(0,1,1.215,1.786)
  const shirt:Ring[]=[
    [.002,1.088,.018,.182,.152],[.002,1.098,.018,.185,.155],
    [.004,1.127,.019,.183,.157],[.007,1.209,.018,.182,.154],
    [.008,1.264,.012,.179,.147],[.011,1.345,.018,.149,.129],
    [.014,1.379,.024,.141,.124],[.016,1.423,.03,.133,.117],
    [.019,1.502,.034,.124,.113],[.022,1.598,.036,.139,.127],
    [.025,1.726,.039,.151,.142],[.023,1.794,.037,.157,.155],
    [.016,1.887,.028,.188,.163],[.002,1.979,.018,.202,.178],
    [-.003,2.072,-.006,.238,.173],[-.009,2.132,-.016,.284,.152],
    [-.009,2.169,-.024,.274,.142],[-.017,2.195,-.031,.235,.118],
    [-.018,2.219,-.042,.153,.102],[-.02,2.25,-.057,.106,.09]
  ]
  function drape(v:T.Vector3,a:number,i:number){
    const y=v.y
    const trough=exp(-sq((y-1.378)/.232))
    const ridge=sin(a*11+sin(5*y+3*a)+2.3*y)+.5*sin(19*a-1.08*y)+.46*sin(a*8-14*y)
    const crease=sin(57*y-6*cos(a)+1.8*sin(a*3+20*y))*trough
    const edge=.0059*ridge+.0082*crease
    v.x+=edge*cos(a)
    v.z+=edge*sin(a)
    v.y+=v.x*.106+.024*sin(a*5+2.4)*(1-smooth((y-1.08)/.124))
    if(i>5&&i<14)v.y+=.009*sin(a*3-1.3)
  }
  sweep(shirt,trunk,fabric,40,drape)
  fitted=index.length
  const seams=shirt.map(([x,y,z,,d],i)=>{
    const at=new T.Vector3(x,y,z-d)
    drape(at,PI*1.5,i)
    return at
  }).slice(1,18)
  panel(6,3,seams.length,(u,v,j)=>{
    const {x,y}=seams[j]
    return [x+.031*(u-.5),y+(j?0:.008),.0048+.0015*sin(PI*u),.009]
  })
  for(const i of [2,6,9,11,13,15]){
    const {x,y}=seams[i]
    button(x,y,lining(x,y)-.007,trunk)
  }
  // The top of a ticket pocket is open. Its flap attaches only under
  // the upper seam; the outer edge casts a narrow lip against the bag.
  panel(7,6,6,(u,v)=>{
    const x=.045+u*.097+.007*(u-.5)*v+.021*(.5-u)*(1-v)**12
    const y=1.843+.161*v+.004*u-.007*sin(u*PI)
    const d=.006+.007*sin(u*PI)*(.65+.35*v)
    return [x,y,d,u===0||u===1||v===0?d+.002:.0038]
  })
  panel(8,6,3,(u,v)=>{
    const d=.017+.004*sin(u*PI)-.005*v
    return [.037+.112*u,1.969+.046*v+.004*u-.006*sin(u*PI),d,v===1?d+.003:.0044]
  })
  sweep([[-.018,2.186,-.052,.123,.106],[-.018,2.21,-.052,.128,.113],
    [-.016,2.229,-.055,.132,.115],[-.015,2.282,-.083,.117,.1],
    [-.016,2.29,-.084,.119,.103],[-.016,2.289,-.084,.109,.093]],
    rigid(1),piping,24,(v,a,i)=>{
      v.y+=(.038*sin(a)+.013*sin(2*a+.8))*smooth(i/2)
    })
  fitted=index.length
  for(const s of [-1,1])panel(9,5,5,(u,v,j)=>{
    const q=s<0?1-u:u
    const [a,b,h]=[[.071,.082,2.093],[.041,.117,2.13],[.009,.146,2.172],
      [.004,.132,2.206],[.006,.102,2.228]][j]
    const x=-.009+s*(a+(b-a)*q)
    const y=h+(.001+.008*v)*q+.005*s-.0015*v*sin(q*PI)
    const d=.012+.003*sin(PI*q)+.005*(1-v)*sin(PI*q)-.005*v+.006*q*(1-v)
    return [x,y,d,j===4?d+.002:.0038]
  })
  // Long unmarked face. Only the orbital depressions and cheek silhouette
  // interrupt the surface; no eyes, paint or animated facial textures.
  // A single neck and head. The front rows turn under the jaw while
  // the back rises into the occiput. Keep the chin on the head bone and
  // taper the paired tendons into the chest below the collar.
  // Carry the turn along the sternomastoid and then under the jaw.
  // A height-only blend reverses along the underside of the chin.
  const head:Bind=y=>[1,2,smooth(((y-2.211)+.75*Math.max(0,-p.z-.112))/.233)]
  const throat=surface.length
  const nape=[
    [2.166,.036],[2.215,.027],[2.25,.009],[2.285,-.009],
    [2.306,-.021],[2.326,-.032],[2.343,-.039],[2.359,-.044],
    [2.377,-.046],[2.394,-.047],[2.413,-.044],[2.434,-.042],
    [2.457,-.037],[2.473,-.035]
  ]
  const skull:Ring[]=[
    [-.012,2.167,-.051,.109,.087],[-.011,2.216,-.062,.092,.09],
    [-.01,2.247,-.074,.079,.088],[-.009,2.286,-.088,.073,.091],
    [-.008,2.302,-.111,.07,.101],[-.007,2.296,-.124,.067,.113],
    [-.006,2.296,-.141,.069,.13],[-.004,2.308,-.151,.075,.141],
    [0,2.328,-.154,.083,.145],[.008,2.354,-.159,.091,.146],
    [.009,2.386,-.164,.09,.141],[.008,2.419,-.167,.096,.136],
    [.007,2.447,-.165,.102,.133],[.004,2.473,-.164,.108,.129],
    [.002,2.498,-.158,.109,.133],[.001,2.518,-.155,.109,.138],
    [-.002,2.543,-.148,.111,.147],[-.004,2.574,-.14,.115,.153],
    [-.007,2.621,-.13,.121,.152],[-.011,2.658,-.124,.11,.137],
    [-.016,2.684,-.116,.083,.091],[-.017,2.704,-.11,.041,.052],
    [-.017,2.71,-.11,.008,.009]
  ]
  sweep(skull,head,dermis,40,(v,a,i)=>{
    if(i<nape.length){
      const f=sin(a),[rear,back]=nape[i]
      const front=smooth((.5-f)/1.5),jaw=smooth((i-2)/3)*(1-smooth((i-5)/8))
      v.y+=(rear-v.y)*(1-front)
      v.z+=smooth((1+f)*.5)*(back-skull[i][2]-skull[i][4])
      v.x+=.011*jaw*front
      // Jaw angle behind the chin, then a hollow on either side of the
      // neck cord descending from that angle to the front of the collar.
      const angle=exp(-sq((i-8.45)/1.31)-sq((f+.34)/.55))
      const line=f+.365-3.68*(v.y-2.30)
      const muscle=.0085*exp(-sq(line/.201))-.0055*exp(-sq((line+.37)/.245))
      const cord=muscle*exp(-sq((i-4.43)/3.2))
      v.x+=(cord+.0077*angle)*cos(a)
      v.y+=.007*angle
      v.z+=cord*f-.0091*exp(-sq((i-2.82)/.94)-sq(cos(a)/.211))*front
    }
    const x=v.x,y=v.y,k=Math.max(0,-sin(a))
    const sockets=exp(-sq((abs(x)-.05)/.039)-sq((y-2.489-.106*x)/.031))
    const ridge=exp(-sq((x-.008)/.020)-sq((y-2.44)/.069))
    const cheek=exp(-sq((abs(x)-.079)/.036)-sq((y-2.442)/.039))
    const hollow=exp(-sq((abs(x)-.061)/.038)-sq((y-2.384-.097*x)/.034))
    v.z+=k*k*(.026*sockets-.017*ridge-.014*cheek+.011*hollow)
    v.z+=(.0026*sin(5*a+3.5*y)+.0019*cos(11*a+y*9))*(1-smooth((y-2.653)/.054))
    v.y+=.04*x
    // Keep the scalp under its cover. The asymmetry of the cranium and
    // the swept-back hairline previously let the forehead puncture the
    // wet layer, cutting flat-ended gaps across the front highlights.
    const crown=.062*smooth((y-2.479)/.057)
    v.x-=crown*(v.x+.012)
    v.z-=crown*(v.z+.122)
  })
  // A short contact falloff follows the standing collar, not a horizontal
  // band on the skin. The chin projects past the cloth and shades its root.
  for(let i=throat;i<surface.length;i+=3){
    const x=xyz[i]+.016,y=xyz[i+1],z=xyz[i+2]+.084
    const a=Math.atan2(z*.119,x*.103)
    const rise=y-(2.29+.038*sin(a)+.013*sin(2*a+.8))
    const opening=smooth((rise+.016)/.069)
    const collar=1-.54*(1-opening)*(1-smooth((Math.hypot(x,z)-.13)/.059))
    const jaw=.73+.27*smooth((y-2.276)/.105)
    const brow=1-.68*smooth((y-2.414-.008*cos(4*a))/.085)
    surface[i+1]=collar*jaw*brow
  }
  // Wet hair follows the scalp until the brow. Vary the parting and the
  // lengths at the temples. Ends hang under gravity as the head tilts.
  const cap:Ring[]=[[-.001,2.496,-.152,.116,.147],[-.007,2.542,-.143,.12,.159],
    [-.007,2.584,-.133,.124,.161],[-.008,2.605,-.128,.128,.164],
    [-.011,2.633,-.123,.126,.155],[-.013,2.655,-.123,.118,.145],
    [-.014,2.685,-.114,.094,.116],[-.02,2.704,-.106,.062,.077],
    [-.018,2.719,-.104,.022,.034],[-.018,2.72,-.104,.007,.009]]
  const hairStart=surface.length
  sweep(cap,rigid(2),hair,36,(v,a,j)=>{
    const span=1-smooth((j-4)/5)
    const corrugation=(.0011*sin(a*8+j*.7)+.0017*cos(a*13+j*.26))*span*smooth(j/2)
    v.x+=cos(a)*corrugation;v.z+=sin(a)*corrugation
    v.y+=span*(.003*sin(5*a)+.0018*sin(13*a))+.013*cos(4*a+j)*Math.max(0,1-j*.63)
  })
  // The shorter, plastered-down layer runs across the crown underneath
  // the locks. Follow its dome while the lengthwise fibres fan downwards.
  for(let j=0;j<cap.length;j++){
    const lo=cap[Math.max(0,j-1)],hi=cap[Math.min(cap.length-1,j+1)]
    const pitch=1/(hi[1]-lo[1])
    for(let k=0;k<36;k++){
      const m=hairStart+3*(36*j+k),a=k*PI/18
      surface[m]+=(k%2?1:-1)*(.24-.012*j)+.034*sin(6*a+.7*j)
      surface[m+1]=(hi[3]-lo[3])*pitch*cos(a)+.33*sin(a)
      surface[m+2]=(hi[4]-lo[4])*pitch*sin(a)-.26*cos(a)
    }
  }
  // At the back, end the wet bob above the standing collar. Long pieces
  // are combed forward past the jaw before they fall. This keeps the free
  // ends out of the collar and shirt on the crouch and the last two steps.
  // Reserve the detailed cross sections for the two face-framing ribbons.
  const tress=blend(2,3,2.49,2.047)
  for(let i=0;i<113;i++){
    const wisp=i>=72
    const a=wisp?PI*(1+(i-72+random()*.83)/41):2*PI*(i+random()*.94)/72
    const f=sin(a),back=f>.03
    const short=f<-.756-random()*.17&&!wisp
    const drop=short?2.478-.107*random()-.104*(i%3===1?1:0):1.98+.307*random()+.077*f
    const tip=back?2.413+.054*random():wisp&&f<-.92?2.261+random()*.246:drop
    const sway=.024*random()-.012
    const radius=wisp?.00041+.00078*random():short?.0025+.0037*random():.0028+.0066*random()
    const phase=random()*2*PI,pull=(random()-.5)*.142
    const comb=(y:number)=>{
      const c=smooth((y-2.52)/.183)
      return a+.065+(.08+.128*c)*sin(a*6+y*6.8)+sway+.044*sin(y*16+phase)+c*(pull-.23)
    }
    const rings:Ring[]=[]
    const rows=back?3:wisp?6:short?6:9
    for(let row=0;row<rows;row++){
      const u=row/rows,y=tip+(2.54-tip)*u
      const k=comb(y)+smooth((2.55-y)/.217)*(.055+pull*.65)
      const x=-.009+.126*cos(k)+.0071*sin(y*11+phase)+sway*(1-u)
      let z=-.143+.16*sin(k)+sway*sin(14*y)
      if(!back){
        const offset=wisp?.018*sin(10*y+phase):.006*sin(13*y+phase)
        const jaw=smooth((2.548-y)/.23)
        const jawLine=-.258+.088*f+offset
        z+=jaw*(Math.min(z-.019,jawLine)-z)
        z-=.013*smooth((-f-.49)/.38)
      }
      const r=radius*(.052+.934*smooth(u*(1.84+.32*sin(phase)))+.062*u*sin(31*y+phase))
      rings.push([x,y,z,r,r])
    }
    // Follow the measured underlayer up to the crown. The finer pieces
    // escape at the temples, the heavier locks flatten into a wet part.
    for(const n of [1,2,4,5,6,7,8]){
      const [x,y,z,w,d]=cap[n]
      const k=comb(y),scatter=1-smooth((y-2.54)/.125)
      const fringe=!back?smooth((-f-.49)/.38):0
      const drift=.0024+.0016*sin(11*a+12*y+phase)+.0015*sin(8*a-26*y)
      const swell=(1+.095*sin(37*y+phase))*(1-.72*smooth((n-4)/4))
      const dx=scatter*.0064*sin(y*11+phase)
      const dz=scatter*(sway*sin(14*y)-fringe*.011)
      const end=wisp&&n>=2&&i%5!==0||back&&n>=7||n===8
      const level=end?y-.007:y+.00071*sin(phase+n*.67)
      const r=radius*swell
      rings.push([x+(w+drift)*cos(k)+dx,level,z+(d+drift)*sin(k)+dz,r,r])
      if(end){
        const root=rings.at(-1)!
        const taper=n===2?.77:.61
        root[0]=x+taper*(root[0]-x)
        root[2]=z+taper*(root[2]-z)
        break
      }
    }
    // Sway can send the medial pieces under the forehead just before the
    // part. Comb them against the covering instead of through it.
    if(!back)for(let j=0;j<rings.length-1;j++){
      const ring=rings[j],[x,y,z]=ring
      if(y<2.43||y>2.585)continue
      const u=Math.max(0,Math.min(1,(y-2.496)/.046))
      const cx=-.001-u*.006,cz=-.152+u*.009
      const length=Math.hypot((x-cx)/(.118+.005*u),(z-cz)/(.151+.011*u))
      const lift=Math.max(0,1/length-1)*smooth((y-2.43)/.061)
      ring[0]+=(x-cx)*lift;ring[2]+=(z-cz)*lift
    }
    function lock(rings:Ring[],segments:number,width:number){
      const offset=surface.length
      sweep(rings,tress,hair,segments,(v,t,j)=>{
        const [x,y,z,r]=rings[j],k=comb(y)
        const along=r*sin(t)*(1.29+.32*sin(a*8+y*19+phase))
        const across=r*cos(t)*(segments===3?.81:.457)
        v.x=x+across*cos(k)-along*sin(k)
        v.z=z+across*sin(k)+along*cos(k)
      })
      // The cross-lock coordinate and two slopes fit the existing finish
      // attribute. Interpolate the tangents from either side of a ring;
      // per-triangle screen derivatives would leave bands across the crown.
      for(let j=0;j<rings.length;j++){
        const lo=rings[Math.max(0,j-1)],hi=rings[Math.min(j+1,rings.length-1)]
        const pitch=1/(hi[1]-lo[1])
        for(let k=0;k<segments;k++){
          const m=offset+3*(j*segments+k)
          surface[m]+=(.072+width*29)*sin(2*PI*k/segments)+.045*sin(a*31+phase)
          surface[m+1]=(hi[0]-lo[0])*pitch
          surface[m+2]=(hi[2]-lo[2])*pitch
        }
      }
    }
    lock(rings,wisp||back&&i%2?3:back||short&&i%3===0?4:5,radius)
    // A fine, detached tip follows the parent lock at the parting, then
    // peels away towards the cheek. It retains its own root in the cap.
    if(!wisp&&f<-.568&&i%3!==1){
      const split:Ring[]=[]
      const width=.00118+.00062*sin(phase)
      for(const n of [rows-3,rows-2,rows-1,rows,rows+1,rows+2,rows+3,rows+4,rows+5]){
        const [x,y,z]=rings[n],u=(n-rows+3)/8
        const k=comb(y)
        const drift=(.002+.0043*sin(2.3*u+phase))*(1-u)-.034*smooth((u-.9)/.10)
        const lift=.008*sin(4*u+phase+.7)+.003*sin(29*a)
        const r=width*(.05+.95*smooth(4.1*u))
        const drop=.056*(1-u)**3*(.74+.54*sin(phase))
        split.push([x+drift*cos(k)+lift*sin(k),y-drop,z+drift*sin(k)-lift*cos(k),r,r])
      }
      lock(split,3,width)
    }
    // The soaked side part curls across the temple. These two heavier
    // strands break up the exposed hairline beneath the falling pieces.
    if(i===62||i===63){
      const side=i===62?-1:1
      const pieces:Ring[]=[]
      for(const [x,y,z,r] of [[.095,2.332,-.329,.00026],[.089,2.391,-.323,.0015],
        [.089,2.446,-.304,.00296],[.095,2.49,-.28,.0034],[.096,2.536,-.261,.00375],
        [.091,2.579,-.253,.0033],[.077,2.62,-.251,.0029],[.062,2.648,-.227,.00185],
        [.036,2.677,-.19,.00036]]){
        const wave=sin(26*y+phase)
        pieces.push([x+side*.007+.003*wave,y+side*.03*smooth((2.52-y)/.18),z+.0045*wave,r,r])
      }
      lock(pieces,4,.00375)
    }
  }
  for(const s of [-1,1]){
    const base=s<0?left:right,x=.101*s,ax=.265*s
    const thigh=blend(base+1,base,knee-.134,knee+.141)
    const shin=blend(base+2,base+1,.091,.211)
    const seat=blend(base,0,1.01,1.21)
    const leg:Bind=y=>y<.3?shin(y):y>1?seat(y):thigh(y)
    // A single 50:50 blend of the arm bones collapses the sleeve at full
    // flexion. Carry the tailor's elbow dart on the half-angle frame.
    const dart=s<0?leftDart:rightDart
    const sleeve:Bind=y=>{
      const t=Math.min(1,abs(y-elbow)/.218)
      const w=t+t*(1-t)*(t**5-(1-t)**5)
      return y<elbow?[base+4,dart,1-w]:[dart,base+3,w]
    }
    const cap=blend(base+3,1,shoulder-.075,shoulder+.272)
    const arm:Bind=y=>y>1.84?cap(y):sleeve(y)
    const hand=blend(base+5,base+4,wrist-.056,wrist+.055)
    const digit=blend(base+5,base+6,wrist-.128,wrist-.25)
    const ripple=(v:T.Vector3,a:number)=>{
      const y=v.y
      const rumple=exp(-sq((y-knee)/.153))+exp(-sq((y-elbow)/.144))+exp(-sq((y-.284)/.086))
      const b=.0033*sin(9*a+3.6*y)+.0026*cos(7*a-12.1*y)+.0041*rumple*sin(103*y-2*sin(3*a)+1)
      v.x+=b*cos(a);v.z+=b*sin(a)
      v.y+=.0081*sin(a+3*y)+.007*rumple*sin(3*a+8*y)
    }
    sweep([
      [x,.172,0,.057,.067],[x,.204,0,.063,.071],[x,.214,0,.059,.065],
      [x,.246,.006,.065,.076],[x,.293,.014,.051,.062],[x,.377,.019,.055,.07],
      [x+s*.009,.474,.017,.071,.083],[x+s*.005,.534,.012,.069,.076],
      [x,.587,.006,.06,.072],[x,.615,-.002,.065,.083],[x,.65,-.011,.064,.081],
      [x,.679,-.004,.069,.078],[x,.705,.003,.065,.081],[x,.789,.005,.066,.092],
      [x,.871,.004,.078,.101],[x,.961,-.006,.082,.104],[x,1.066,-.004,.086,.109],
      [x,1.146,.005,.083,.106],[x,1.207,0,.079,.098],[x,1.256,0,.062,.064]
    ],leg,fabric,18,ripple,.87)
    // Crepe tread, rolled welt and leather upper in one shell. Shape
    // the arch on the instep, keeping the actual contact stations at
    // y=1 mm, z=-205 / +87 mm on each side of the body's strike clock.
    sweep([
      [x,.001,-.059,.065,.146],[x,.007,-.059,.071,.151],
      [x,.026,-.059,.072,.151],[x,.029,-.059,.07,.15],
      [x,.032,-.059,.073,.153],[x,.037,-.059,.072,.151],
      [x,.038,-.059,.067,.146],[x,.051,-.059,.069,.146],
      [x,.069,-.057,.067,.14],[x,.086,-.05,.066,.129],
      [x,.103,-.026,.062,.106],[x,.124,-.008,.058,.083],
      [x,.153,.001,.056,.07],[x,.18,0,.053,.062],
      [x,.214,0,.044,.052]
    ],shin,rubber,20,(v,a,j)=>{
      const u=cos(a),f=sin(a)
      const waist=exp(-sq((f-.28)/.291)),lower=1-smooth((j-7)/6)
      const toe=1-.089*f-.127*waist*(1-.58*s*u)
      v.x+=lower*(Math.sign(u)*Math.pow(abs(u),.79)*toe-u)*.066
      if(j>=7&&j<=11){
        v.y+=.006*smooth(f+.24)-.003*exp(-sq((v.z+.113)/.037))
      }
    })
    // A recessed lining, rolled lip and sleeve form one continuous
    // surface. At the deepest bend the wrist remains inside the lining.
    const rim=surface.length
    sweep([
      [ax,.936,0,.047,.051],[ax,.914,0,.049,.052],
      [ax,.908,0,.052,.053],[ax,.906,0,.057,.058],
      [ax,.909,0,.062,.061],[ax,.914,0,.064,.063],
      [ax,.921,0,.064,.063],[ax,.926,0,.062,.061],
      [ax,.931,0,.063,.062],[ax,.96,0,.064,.063],
      [ax,.967,0,.067,.065],[ax,.972,0,.066,.064],
      [ax,.978,0,.059,.06],[ax,.986,0,.059,.062],[ax,.999,0,.058,.061],
      [ax,1.014,0,.062,.067],[ax,1.034,.001,.053,.056],
      [ax,1.061,.002,.056,.062],[ax,1.108,-.004,.053,.059],[ax,1.178,-.003,.058,.066],
      [ax,1.245,-.004,.063,.071],[ax,1.294,-.005,.067,.074],[ax,1.333,-.005,.069,.076],
      [ax,1.359,-.004,.071,.078],[ax,1.378,-.003,.072,.079],
      [ax,1.397,-.002,.073,.08],[ax,1.416,0,.073,.08],[ax,1.44,.001,.074,.081],
      [ax,1.464,.002,.075,.081],[ax,1.486,.003,.076,.082],[ax,1.509,.002,.075,.081],
      [ax,1.531,.001,.073,.08],[ax,1.553,-.001,.071,.079],[ax,1.575,-.002,.069,.077],
      [ax,1.598,-.003,.068,.075],[ax,1.629,-.004,.066,.073],
      [ax,1.682,-.003,.065,.072],[ax,1.771,0,.067,.081],[ax,1.899,.002,.078,.084],
      [ax,2.014,0,.086,.097],[ax,2.08,-.008,.095,.111],
      [ax-.009*s,2.129,-.019,.098,.115],[ax-.025*s,2.168,-.021,.087,.108],
      [ax-.046*s,2.195,-.025,.069,.092],[ax-.069*s,2.211,-.031,.039,.052]
    ],arm,fabric,24,(v,a,j)=>{
      if(j<13){
        const k=.0017*cos(5*a-.18)+.0011*sin(7*a)
        v.x+=k*cos(a);v.z+=k*sin(a)
        v.y+=.0016*sin(2*a-.75)*smooth(j/3)
        return
      }
      const y=v.y,u=v.x,w=v.z
      const fold=1-smooth((abs(y-elbow)-.124)/.108)
      const amount=(.17+.59*smooth((y-.97)/.08)*(1-smooth((y-2.04)/.144)))*(1-.985*fold)
      ripple(v,a)
      v.x=u+(v.x-u)*amount;v.y=y+(v.y-y)*amount*(1-smooth((y-2.09)/.084));v.z=w+(v.z-w)*amount
      const stitch=.0026*exp(-sq((s*cos(a)*.866+.5*sin(a))/.174))*(1-.64*fold)
      const pleat=.0019*sin(3*a+11*y)+.0036*sin(59*y+3.4*sin(a))*(.55+.45*cos(a*s-1.31))
      const edge=stitch+fold*pleat
      v.y+=.0018*fold*sin(a*2+1.43)
      v.x+=cos(a)*edge;v.z+=sin(a)*edge
    })
    // Signed distance to the two-piece sleeve seam. The fractional
    // fabric channel keeps it attached while the elbow straightens.
    for(let m=rim;m<surface.length;m+=3){
      surface[m]=.2+1.5*((s*xyz[m]-.265)*.866+.5*xyz[m+2])
    }
    for(let j=0;j<13;j++)for(let i=0;i<24;i++){
      const m=rim+3*(24*j+i)
      surface[m+1]=j===0?.21:j===1?.38:j===7||j===12?.65:.89
      surface[m+2]=j<3?.34:.82
    }
    const cuff=rigid(base+4)
    button(ax+s*.064,.94,.008,cuff,s)
    formHand(s,(v,finger,detail,shade,shine)=>{
      const id=xyz.length/3
      p.set(ax+s*v.x,v.y,v.z)
      vertex(finger?digit:hand,dermis+detail,shade,shine)
      return id
    },index)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('joints',new T.Float32BufferAttribute(skin,3))
  g.setAttribute('finish',new T.Float32BufferAttribute(surface,3))
  g.setIndex(index);g.computeVertexNormals()
  // Bounds include the farthest reach in a stoop, not just the bind pose.
  g.boundingSphere=new T.Sphere(new T.Vector3(0,1.42,0),1.87)
  return g
}
