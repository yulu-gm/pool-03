import {Vector3} from 'three'

// Wrist, palm, webs and all five fingers are a single surface. The four
// webs share their actual edge indices. Cross-sections turn with the bones
// so a flexed tip still has a pad, nail plate and rounded silhouette.
type Writer = (p:Vector3,finger:boolean,relief:number,shade:number,shine:number)=>number
type Point = [number,number,number]
const V=Vector3,{PI,sin,cos,abs,exp}=Math
const bump=(x:number)=>exp(-x*x)
const ease=(v:number)=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)}
export function formHand(s:number,emit:Writer,faces:number[]){
  const dots:Vector3[]=[]
  const put:Writer=(p,digit,relief,shade,shine)=>{
    const id=emit(p,digit,relief,shade,shine)
    dots[id]=p
    return id
  }
  function triangle(a:number,b:number,c:number){
    if(s>0)faces.push(a,b,c)
    else faces.push(a,c,b)
  }
  function join(lower:number[],upper:number[],skip=-1){
    for(let k=0;k<lower.length;k++){
      if(k>=skip&&k<skip+4&&skip>=0)continue
      const i=(k+1)%lower.length
      triangle(lower[k],upper[k],upper[i])
      triangle(lower[k],upper[i],lower[i])
    }
  }
  const cuts=[-.078,-.043,-.009,.024,.054]
  const roots:number[][]=[],edge:number[]=[]
  for(let j=0;j<4;j++){
    const ring:number[]=[]
    // Dorsal arch, first web, volar arch, second web. Opposite edges of
    // neighbouring fingers start at the same fold of skin in the web.
    for(let i=0;i<16;i++){
      const k=(i+14)%16
      if(j&&(i>=12||!i)){
        ring[k]=roots[j-1][i===0?2:18-i]
        continue
      }
      const leading=i<=4,trailing=i>=8&&i<=12
      const t=leading?i/4:trailing?3-i/4:i>12?0:1
      const z=cuts[j]+(cuts[j+1]-cuts[j])*t
      const u=leading?1:trailing?-1:i>12?i*.5-7:3-i*.5
      const web=1-abs(u),side=i>=4&&i<=8?j+1:j
      const outside=!side||side===4
      const y=.704+.0062*j+.002*sin(PI*t)+.006*(outside?0:web)
      const w=.0145+(leading||trailing?.005*sin(PI*t):0)
      const x=.0025+.002*cos(j)+w*u
      ring[k]=put(new V(x,y,z+(outside?(side===0?-1:1)*web*.003:0)),true,0,.82-.25*web,.81)
    }
    roots.push(ring)
  }
  for(const r of roots)edge.push(r[14],r[15],r[0],r[1])
  edge.push(...roots[3].slice(2,6))
  for(let j=3;j>=0;j--)edge.push(...roots[j].slice(6,10))
  edge.push(...roots[0].slice(10,14))

  // Transition from the four separate metacarpals to a hollow palm. The
  // thumb occupies a 4 × 4 opening wrapping the side of the thenar pad.
  const palm=[edge]
  const handle=[
    [.728,.022,.066,.002,-.011],[.737,.027,.069,.001,-.011],
    [.754,.027,.07,0,-.011],[.769,.027,.069,.001,-.011],
    [.789,.028,.066,.002,-.01],[.804,.031,.061,.002,-.01],
    [.817,.034,.057,0,-.008],[.831,.035,.051,0,-.005],
    [.849,.034,.045,.001,-.002],[.868,.032,.039,.001,0],
    [.877,.0328,.038,.001,0],[.885,.0323,.038,.001,0],
    [.894,.034,.041,0,0],[.917,.036,.045,0,0],[.954,.039,.048,0,0]
  ]
  const slit=31
  for(let j=0;j<handle.length;j++){
    const [y,w,d,cx,cz]=handle[j],next:number[]=[]
    for(let k=0;k<40;k++){
      if(k>slit&&k<slit+4&&j>2&&j<6)continue
      const a=(k-8)*PI/20,c=cos(a),v=sin(a)
      const start=dots[edge[k]],u=ease((y-.714)/.115)
      const mc=cos((k-2)*PI*.5)
      const ridge=(.0042+.003*mc)*bump((y-.74)/.028)
      const crease=bump((y-.773-.008*v)/.006)
      const tendon=.0028*mc*bump((y-.786)/.052)
      const pad=v<0?.017*bump((v+.58)/.46):.009*bump((v-.78)/.42)
      const volar=.0012-.004*crease+pad*bump((y-.794)/.043)
      const height=c>0?ridge+tendon:volar
      const x=cx+(w+height)*Math.sign(c)*abs(c)**.77
      const z=cz+d*v
      const p=new V(x,y+.39*(start.y-.709)*(1-u),z)
      p.z+=(start.z-z)*(1-u)*.79
      p.x+=(start.x-x)*(1-u)*.47
      next[k]=put(p,false,0,.99-.25*crease*(c<0?1:0)-.39*ease((y-.897)/.021),.93)
    }
    join(palm[j],next,j>2&&j<=6?slit:-1)
    palm.push(next)
  }
  const cap=put(new V(0,.957,0),false,0,.4,.3)
  for(let k=0;k<40;k++)triangle(cap,palm.at(-1)![(k+1)%40],palm.at(-1)![k])
  const thumb:number[]=[]
  for(let i=0;i<4;i++)thumb.push(palm[3+i][slit])
  for(let i=0;i<4;i++)thumb.push(palm[7][slit+i])
  for(let i=0;i<4;i++)thumb.push(palm[7-i][slit+4])
  for(let i=0;i<4;i++)thumb.push(palm[3][slit+4-i])

  // Digit rows advance from fingertip to web in local millimetres. The two
  // joints broaden on the back, with a paired fold on the inside of the flex.
  const stations=[
    [0,1.8,0],[1.4,5.2,0],[3.8,8,0],[7.8,9.35,0],[15,9.58,0],
    [22,9.32,0],[32,8.74,0],[41,9.41,.4],
    [44,10.16,1],[47,10.36,.1],[53,9.88,0],[63,8.96,0],
    [78,9.25,0],[86,10.68,.45],[91,11.8,1],[96,12.16,.3],
    [102,11.3,0],[116,10.3,0],[142,11.4,0],[158,13.5,.12],[170,14.1,.43]
  ]
  // An open reach, just beginning to close from the little finger.
  // The middle fingertip leads at the lens. The index has not closed yet.
  const tips:Point[]=[[-.036,.531,-.116],[-.054,.503,-.037],
    [-.071,.531,.027],[-.085,.562,.087],[-.099,.636,-.123]]
  const middles:Point[]=[[-.002,.617,-.096],[-.003,.61,-.034],
    [-.009,.621,.023],[-.017,.637,.078],[-.051,.714,-.102]]
  const distal:Point[]=[[-.015,.567,-.113],[-.022,.542,-.042],
    [-.039,.56,.029],[-.046,.582,.089],[-.073,.667,-.113]]
  for(let j=0;j<5;j++){
    const base=j===4?thumb:roots[j]
    const root=new V()
    for(const i of base)root.add(dots[i])
    root.multiplyScalar(1/16)
    const end=new V(...tips[j]),a=new V(...distal[j]),b=new V(...middles[j])
    const path=[end,a,b,root],span=[0,44,91,182]
    // The phalanges stay straight under the pads. Roll each knuckle
    // over a short quadratic transition instead of bowing the whole nail.
    const centres=stations.map(([m])=>{
      const k=m<44?0:m<91?1:2
      const point=(i:number,d:number)=>path[i].clone().lerp(path[i+1],(d-span[i])/(span[i+1]-span[i]))
      for(let i=1;i<3;i++){
        const radius=i===1?13:15
        const delta=m-span[i]
        if(abs(delta)>=radius)continue
        const t=.5+.5*delta/radius
        const lo=point(i-1,span[i]-radius).lerp(path[i],t)
        const hi=path[i].clone().lerp(point(i,span[i]+radius),t)
        return lo.lerp(hi,t)
      }
      return point(k,m)
    })
    const width=[1.019,1.083,.971,.87,1.189][j]
    const turn=[-.249,-.118,.134,.283,0][j]
    const scale=[1.086,.964,1.027,1.132,.91][j]
    let prev:number[]=[]
    const center=put(end.clone().lerp(centres[1],-.14),j<4,-.38,.91,.91)
    // Place the thumbnail on its own plane of opposition. Match the root
    // loop by cyclic shift to avoid torsion at the thumb saddle.
    const bridge:Vector3[]=[]
    const offset=j===4?10:0
    for(let row=0;row<stations.length;row++){
      const [m,radius,crease]=stations[row],o=centres[row]
      const up=(centres[row+1]||root).clone().sub(centres[Math.max(row-1,0)]).normalize()
      const roll=turn*(1-ease((m-22)/153))
      const u=j===4?new V(.47,0,-1):new V(1,0,0)
      const w=u.clone().cross(up).normalize()
      u.crossVectors(up,w)
      // Roll around the bent digit after projecting onto its section.
      // Tilting the reference axis first over-rotates a curled little finger.
      u.applyAxisAngle(up,-roll)
      w.crossVectors(u,up)
      const ring:number[]=[]
      for(let k=0;k<16;k++){
        const angle=PI/8*k,cosA=cos(angle),sinA=sin(angle)
        const dorsal=Math.max(0,cosA),volar=Math.max(0,-cosA)
        // Each plate follows its own dorsal plane. Pack distance to the
        // cuticle in the existing finish channel, returning to physical
        // millimetres by the first knuckle.
        const mm=m+((scale-1)*m+3.1*turn*sinA)*(1-ease((m-21)/16))*ease(m/6)
        const bed=ease((dorsal-.5)/.39)*ease((mm-.7)/3)*ease((25-mm-4*sinA*sinA)/5)
        const cuticle=bump((mm-23+4*sinA*sinA)/2.85)*ease((dorsal-.25)/.5)
        const pad=ease(mm/8)*ease((34-mm)/15)
        const fold=crease*volar**1.7
        const joint=bump((m-46)/9)+bump((m-93)/11)
        const ridge=joint*dorsal**1.21
        const r=radius*.001*width
        const x=r*(cosA-dorsal**2*pad*.254-volar*pad*.19+.116*fold+
          .059*ridge+.043*bed-.049*cuticle+.052*bed*bump((mm-6)/3))
        const z=r*sinA*(.979+.112*pad+.031*joint+.026*sinA*joint)
        const p=o.clone().addScaledVector(u,x).addScaledVector(w,z)
        p.addScaledVector(up,.0015*pad*(.37-cosA)+.0011*sinA*joint)
        if(j===4&&m===91)bridge.push(p.clone())
        if(j===4&&m>91){
          const t=(m-91)/91,target=dots[base[(k+offset)%16]]
          p.copy(bridge[k]).lerp(target,t)
          p.x-=.004*4*t*(1-t)
          p.z-=.003*4*t*(1-t)
        }
        const shade=(.99-.27*fold-.11*cuticle+.03*ridge-.24*ease((m-139)/48))
        // Two components already present in the coat attribute encode
        // distance along the distal phalanx and the dorsal cosine.
        ring.push(put(p,j!==4,-.38*Math.max(0,1-mm/130),shade,.91+.34*cosA))
      }
      if(!row)for(let i=0;i<16;i++)triangle(center,ring[i],ring[(i+1)%16])
      else join(prev,ring)
      prev=ring
    }
    join(prev,base.map((_,k)=>base[(k+offset)%16]))
  }
}
