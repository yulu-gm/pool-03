import { type Joinery, type V, cross, sub, unit, k, TAU } from '../../../../galleria/kit.ts'
import { both,cable } from '../../concourse/hardware.ts'
import { carving,oval,stitch } from '../../effigy/carving.ts'

// Coordinates in the head frame. The pivot lies between the ear canals.
// The negative and the first print use the same underlying performer.
export const flesh=0xc58969, tissue=k.lid
const shadow=0x9e624f, brown=0x35241e

// From the ear to the centre of the face. The extra subdivisions on
// either side of the bridge let the alae turn under into the philtrum.
// The nape, hidden by the hair, only needs ten sectors.
const profile=[
  // height, half width, facial plane, nape, bridge relief, bridge radius
  [-.108,.004,.068,.062],[-.106,.019,.076,.047],[-.101,.03,.082,.023],
  [-.094,.039,.085,.003],[-.087,.046,.085,-.024],[-.079,.052,.082,-.037],
  [-.073,.055,.08,-.044],[-.067,.057,.083,-.052],[-.059,.059,.085,-.058],
  [-.053,.061,.086,-.063],[-.047,.063,.086,-.069],[-.041,.064,.0857,-.073],
  [-.037,.065,.0851,-.076,.003,.006],[-.034,.066,.0846,-.078,.010,.006],
  [-.031,.067,.0841,-.079,.018,.008],[-.027,.068,.0834,-.081,.022,.009],
  [-.023,.069,.0826,-.083,.022,.0095],[-.016,.071,.081,-.088,.016,.008],
  [-.01,.072,.08,-.091,.013,.008],[-.003,.072,.079,-.093,.010,.008],
  [.003,.072,.078,-.095,.008,.008],[.008,.072,.078,-.096,.006,.008],
  [.013,.072,.079,-.097,.005,.009],[.017,.073,.08,-.097,.004,.011],
  [.022,.074,.082,-.097,.003,.013],[.027,.074,.083,-.097,.002,.014],
  [.034,.074,.082,-.096],[.042,.075,.081,-.095],[.051,.075,.079,-.092],
  [.061,.074,.076,-.088],[.077,.07,.069,-.081],[.094,.06,.055,-.069],
  [.108,.039,.038,-.049],[.116,.003,.004,-.014]
]
const half=[0,.052,.094,.133,.173,.214,.263,.322,.392,.455,.52,.59,.66,.737,.823,.905,.973,1]
const angles=half.map(v=>Math.asin(v))
for(let i=1;i<10;i++)angles.push(Math.PI*(.5+i/10))
for(let i=half.length-1;i>0;i--)angles.push(-Math.asin(half[i]))
const falloff=(u:number,v:number)=>Math.exp(-u*u-v*v)

// Small open patches share normals along the curve. A hard break at
// the waterline keeps the lashes from brightening the entire sclera.
function bands(g:Joinery,rows:V[][],tints:number[],weight?:(i:number,j:number)=>number,finish:number=tissue) {
  const end=rows[0].length-1
  const normals=rows.map((row,j)=>row.map((_,i)=>unit(cross(
    sub(row[Math.min(end,i+1)],row[Math.max(0,i-1)]),
    sub(rows[Math.min(rows.length-1,j+1)][i],rows[Math.max(0,j-1)][i])
  ))))
  for(let j=0;j<tints.length;j++)for(let i=0;i<end;i++){
    const [a,b]=[rows[j],rows[j+1]], [u,v]=[normals[j],normals[j+1]]
    g.panel(a[i],a[i+1],b[i+1],b[i],tints[j],finish,[u[i],u[i+1],v[i+1],v[i]])
    if(!weight)continue
    for(let k=0;k<4;k++){
      const f=weight(i+Number(k===1||k===2),j+Number(k>=2))
      const p=g.q.material.length-16+4*k
      for(let c=0;c<3;c++)g.q.material[p+c]*=f
    }
  }
}

function skull(g:Joinery,second:boolean) {
  const rows=profile.map(([y,w,face,nape,rise=0,radius=1])=>angles.map((angle):V=>{
    const f=Math.cos(angle)
    // The older man has a broad mandibular angle, heavier jowls and
    // a longer chin. Keep the ear, corneas and speaking plane fixed.
    const jawWidth=falloff(0,(y+.079)/.028)*Math.min(1,(y+.108)/.012)
    const malar=falloff(0,(y+.02)/.023)
    // The cheek is slightly higher on one side. The jaw broadens at
    // the masseter before turning in under the corner of the mouth.
    const side=Math.sin(angle)
    const width=w+(second?.0108:-.0063)*jawWidth+malar*(second?.0006:.0027)
      +(.0024+side*.00145)*falloff((y+.055)/.019,0)
    const x=width*Math.sin(angle)
    const u=Math.abs(x)
    const chin=Math.max(0,(-y-.067)/.041)
    const height=y+chin*chin*(second?-.006:.009)
    let z=nape+(face-nape)*(.5+.5*f)
    if(f>0){
      const socket=falloff((u-.032)/.018,(y-.01)/.011)
      const cheek=falloff((u-.042)/.024,(y+.015-.0035*side)/.018)
      const brow=falloff((u-.033)/.027,(y-.024+.04*x)/.008)
      const groove=falloff((u-.016+.48*(y+.035))/.005,(y+.049)/.018)
      const alar=falloff((u-(second?.013:.0117))/.0055,(y+(second?.031:.029))/.0055)
      const cleft=falloff(u/.003,(y+.044)/.006)
      const jaw=falloff((u-.029)/.014,(y+.086)/.011)
      const lowerLid=falloff((u-.032)/.015,(y+.0017+.002*x/.05)/.0057)
      const hollow=falloff((u-.05)/.017,(y+.044-.016*side*side)/.017)
      const nose=rise*falloff(u/(radius*(second?1.21:1.02)),0)*(second?1.13:.91)
      const jowl=falloff((u-.045)/.018,(y+.073)/.018)
      const cheekPad=falloff((u-.022)/.011,(y+.032+.014*x)/.021)
      z+=nose+(second?.0105:.0074)*alar-.0014*cleft+f*((second?.0061:.0088)*cheek-.004*socket
        +(second?.006:.0037)*brow+(second?.0029:.0019)*lowerLid-(second?.0054:.0035)*hollow
        -(second?.004:.0023)*groove-.0024*jaw+.0023*cheekPad+(second?.004:-.001)*jowl
        +(second?.003:-.004)*chin)
    }
    return [x,height,z]
  }))
  // Seat the eyebrows and the ends of the lips against the same head
  // surface. The manager and cashier have different orbital ridges.
  function depth(x:number,y:number){
    const j=profile.findIndex(([h])=>h>y)
    function at(row:V[]){
      // The left and right brow ridges have different depths.
      const dir=x<0?-1:1
      let a=row[0]
      for(let i=1;i<half.length;i++){
        const b=row[(dir*i+row.length)%row.length]
        if(dir*b[0]>=dir*x)return a[2]+(b[2]-a[2])*(x-a[0])/(b[0]-a[0])
        a=b
      }
      return a[2]
    }
    const [a,b]=[at(rows[j-1]),at(rows[j])]
    return a+(b-a)*(y-profile[j-1][0])/(profile[j][0]-profile[j-1][0])
  }
  const start=g.q.pos.length/3
  stitch(g,rows,second?0xb88062:0xc78b6a,tissue)
  // The one-metre light volume misses self occlusion on this scale.
  // Store a soft contact term in the linear vertex colours, including
  // the upper lid fold, underside of the nose and the hollow below the lip.
  for(let i=start;i<g.q.pos.length/3;i++) {
    const x=g.q.pos[i*3], u=Math.abs(x),y=g.q.pos[i*3+1],z=g.q.pos[i*3+2]
    if(z<.01)continue
    const orbit=falloff((u-.032)/.022,(y-.009)/.012)
    const tear=falloff((u-.019)/.007,(y-.006)/.009)
    // The fold tracks the arch of the upper lid and fades out near the
    // canthi. A shallower crease lies under the tail of the eyebrow.
    const arch=.017-.003*((u-.032)/.015)**2+.0007*x/.05
    const lid=falloff((u-.032)/.017,(y-arch)/.0035)
    const brow=falloff((u-.038)/.022,(y-.022+.038*x)/.0068)
    const trough=falloff((u-.029)/.017,(y+.006-.003*(u-.032)/.016)/.0065)
    const nose=falloff((u-.011)/.005,(y+.012)/.023)
    const bridge=falloff(u/.009,(y+.02)/.012)
    const nostril=falloff((u-.01)/.0066,(y+.034)/.0048)
    const fold=falloff((u-.015+.45*(y+.035))/.006,(y+.048)/.014)
    const corner=falloff((u-.022)/.006,(y+.059)/.005)
    const beard=falloff((u-.022)/.049,(y+.083)/.029)
    const chin=falloff(u/.021,(y+.069)/.005)
    const temple=falloff((u-.063)/.015,(y-.036)/.039)
    const flush=falloff((u-.041)/.023,(y+.024)/.018)
    // Light rolls off under the long side of the part. The two actors
    // comb their hair in opposite directions.
    const part=second?.019:-.019
    const fringe=.074+(second?.017:0)-.49*Math.abs(x-part)-.002*Math.sin(x*108)
    const hairline=falloff(Math.min(0,y-fringe)/.014,0)
    const sideburn=falloff((u-.068)/.009,(y-.028)/.027)
    const side=falloff((u-.057)/.014,(y+.05)/.053)
    const stubble=falloff((u-.01)/.021,(y+.046)/.007)
    const line=falloff((u-.028+.41*(y+.06))/.006,(y+.061)/.029)
    const hollow=falloff((u-.046)/.019,(y+.044-.56*(u-.043)-.04*x)/.015)
    const jaw=falloff((u-.04)/.03,(y+.079-.35*(u-.04))/.019)
    const philtrum=falloff(u/.004,(y+.044)/.007)
    // Broad changes in pigment are larger than a film grain. Anchor
    // them to the head so they travel with the temples and cheeks.
    const mottling=(.029*Math.sin(207*x+73*y)*Math.sin(154*y-98*x)+
      .022*Math.cos(257*y+178*x))*(flush+temple)
    // A soft half-tone under each cheek takes the reflected light from
    // the counter. Keep the wings of the nose separate from the upper lip.
    const shade=Math.max(.11,.926-.49*orbit-.21*tear-.25*lid-.25*brow-.22*nose
      -.105*bridge-(second?.27:.35)*nostril-(second?.19:.22)*fold-.34*corner
      -(second?.22:.05)*beard-.33*chin-.205*temple-.17*side-.28*hollow
      -.48*hairline-.13*sideburn-.28*trough-(second?.13:.034)*line
      -(second?.115:0)*stubble-.14*philtrum-.18*jaw+mottling)
    g.q.material[i*4]*=shade
    g.q.material[i*4+1]*=shade-.11*flush
    g.q.material[i*4+2]*=shade-.082*flush
  }
  for(const s of both){
    // Elliptical nostril openings follow the two wings of the nose.
    const wing=second?.0107:.0087,tip=second?-.034:-.0324
    oval(g,[s*wing,tip,depth(s*wing,tip)+.0003],second?.0039:.0032,.00141,.00185,0x492922,k.cloth,8)
    oval(g,[s*.072,-.009,0],.011,.031,.018,flesh,tissue,10)
    oval(g,[s*.08,-.009,.006],.004,.018,.01,shadow,tissue,8)
    if(!second)oval(g,[s*.076,-.033,.01],.0038,.004,.004,0xdcb376,k.brass,8)
    const thick=second?.0036:.00296
    const lift=(s>0?-.0005:.0015)+(second?-.001:0)
    const arc=[[.012,.025+lift,.00035],[.016,.024+lift,thick*.84],[.025,.0246+lift,thick],
      [.035,.0276+lift,thick*.9],[.042,.0281+lift,thick*.71],
      [.05,.0242+lift,thick*.45],[.055,.0204+lift,.0004]]
    const first=g.q.pos.length/3
    carving(g,arc.map(([x,y,r])=>[s*x,y,depth(s*x,y)+.0004,r,.001]),
      second?0x513a2d:0x492d26,k.cloth,[0,0,1])
    // The fine ends and root take up only part of a print pixel.
    for(let j=first;j<g.q.pos.length/3;j++){
      const u=Math.abs(g.q.pos[j*3])
      const tint=1+.97*falloff((u-.012)/.008,0)+.83*falloff((u-.055)/.007,0)
      for(let c=0;c<3;c++)g.q.material[j*4+c]*=tint
    }
    if(second){
      const rim:V[]=[]
      for(let i=0;i<=16;i++){
        const a=TAU*i/16
        rim.push([s*(.034+.028*Math.cos(a)),.006+.019*Math.sin(a),.093-.005*Math.cos(a)])
      }
      cable(g,rim,.0018,0x6b5436,k.brass,6)
      cable(g,[[s*.062,.008,.089],[s*.071,.012,.08],[s*.078,.012,.013],
        [s*.077,.01,-.016]],.002,brown,k.rubber,6)
      cable(g,[[s*.008,.013,.097],[0,.015,.098]],.0016,0x8f7049,k.brass,5)
    }
  }
  // Upper lip meets the philtrum in two small peaks. The lower lip is
  // fuller in the middle, curving back into the chin at its lower edge.
  const lips:V[][]=Array.from({length:9},()=>[])
  for(let i=0;i<=20;i++){
    const u=(i-10)/10, d=Math.abs(u),h=1-.992*u*u
    const x=u*(second?.026:.0247)
    const y=-.057+(second?-.0036:-.0007)*d*d+.00155*u-.00129*falloff(u/.24,0)
      +.0009*falloff((d-.48)/.25,0)
    const z=depth(x,y)+.0006+(second?.0036:.0046)*h
    const arch=(second?.0041:.0059)+.0016*falloff((d-.3)/.2,0)-.00078*falloff(d/.16,0)
    const part=h*(second?.00084:.00126)*(1+.16*u)
    lips[0].push([x,y-h*.0103,z-.0088])
    lips[1].push([x,y-h*.0074,z-.0017*h])
    lips[2].push([x,y-h*.0051,z+.00074*h])
    lips[3].push([x,y-h*.0034,z+.001*h])
    lips[4].push([x,y-part,z-.0007*h])
    lips[5].push([x,y+part,z-.0008*h])
    lips[6].push([x,y+h*.0034,z+.0014*h])
    lips[7].push([x,y+h*arch,z-.0016*h])
    lips[8].push([x,y+h*(arch+.0024),z-.0064])
  }
  const corner=(i:number)=>1-.55*((i-10)/10)**2
  bands(g,lips.slice(0,5),second?[0x9e644b,0xa66a50,0xad7055,0x884f40]
    :[0x985344,0x9e5648,0xaa5b50,0x843c36],corner)
  // The moist lower lip catches the key. The recess between the lips
  // must stay dark when the specular lobe crosses the mouth on a turn.
  bands(g,lips.slice(4,6),[second?0x3c211c:0x351718],corner,k.cloth)
  bands(g,lips.slice(5),second?[0x743b2a,0x8d4937,0xa66c4e]
    :[0x60241f,0x743027,0x954b3b],corner)
}

export function lids(g:Joinery) {
  for(const s of both){
    g.place(s*.032,0,.070,s*.46,()=>{
      const rows:V[][]=Array.from({length:12},()=>[])
      const n=16
      for(let i=0;i<=n;i++){
        const a=i*2/n-1,b=s*a,h=1-.984*a*a
        const x=.016*a, y=.00128*b-.00023
        const z=.0017-.0038*a*a-(.0034+.00155*b)*a**4
        // Both lids roll forward around the cornea. Their leading
        // edges stay in front of the moving iris even at side gaze.
        const lo=y-.00404*h*(1+.17*b),hi=y+(.00513-.00026*s)*h*(1-.24*b)
        rows[0].push([x,y-.011*h,z-.0054*h])
        rows[1].push([x,lo-.0036*h,z+.0002*h])
        rows[2].push([x,lo-.0014*h,z+.0026*h])
        rows[3].push([x,lo,z+.0029*h])
        rows[4].push([x,lo,z-.0005*h])
        rows[5].push([x,y-.0014*h,z+.00064*h])
        rows[6].push([x,y+.0019*h,z+.00062*h])
        rows[7].push([x,hi,z-.0004*h])
        rows[8].push([x,hi,z+.0029*h])
        rows[9].push([x,hi+.0028*h,z+.0015*h])
        rows[10].push([x,hi+.0043*h,z-.0003*h])
        rows[11].push([x,hi+.008*h,z-.0058*h])
      }
      const corner=(i:number)=>(2*i/n-1)**2, shadow=[.76,1,.93,.49]
      bands(g,rows.slice(0,4),[0xac7259,0xb57c61,0xa56c54],i=>1-.36*corner(i))
      bands(g,rows.slice(3,5),[0x9d604b])
      bands(g,rows.slice(4,8),[0xa99481,0xb6a18e,0x847162],(i,j)=>(1-.62*corner(i))*shadow[j])
      bands(g,rows.slice(7,9),[0x423029],undefined,k.cloth)
      bands(g,rows.slice(8),[0x764b38,0x633c31,0x694132],i=>.88-.32*corner(i))
      carving(g,rows[8].map(([x,y,z],i)=>{
        const width=Math.sin(i*Math.PI/n)*(1+.37*s*x/.016)
        return [x,y,z,.00025+.00134*width,.00026+.00084*width]
      }),0x30211d,k.cloth,[0,0,1])
    })
  }
}

// Keep the pupil smaller than the iris in the lit ticket booth. A
// brighter lower crescent reflects the counter below the upper lid.
export function iris(g:Joinery) {
  const start=g.q.pos.length
  oval(g,[0,0,.0018],.00605,.0057,.0022,0x644434,k.cloth,12)
  for(let j=start;j<g.q.pos.length;j+=3){
    const y=g.q.pos[j+1],z=g.q.pos[j+2]
    const shade=.29+.78*falloff((y+.0026)/.0031,(z-.00358)/.0011)
    for(let c=0;c<3;c++)g.q.material[j/3*4+c]*=shade
  }
  oval(g,[0,0,.0039],.00324,.00316,.00056,0x181110,k.cloth,8)
  oval(g,[-.00186,.00136,.00443],.00108,.00082,.00045,0xab977f,tissue,8)
}

function hair(g:Joinery,second:boolean) {
  const dark=second?0x55463c:0x40312b, streak=second?0x69594d:0x564236
  const steps=second?28:32
  const scalp=(angle:number,t:number):V=>{
    const front=Math.cos(angle),side=Math.sin(angle)
    const edge=-.87+1.455*Math.max(0,front)+.7*Math.pow(Math.abs(side),3)+
      (second?.221:.061)*front+.04*Math.sin(angle*5+.7)
    const e=edge+(Math.PI*.499-edge)*t
    const bunch=.0017*Math.cos(16*angle+1.24*t)+.0025*Math.sin(4*angle+3*t+.3)
    const fullness=second?.001:.008
    const r=Math.cos(e)
    const x=(.082+fullness+bunch)*r*side-.007*t
    const y=.004+(.122+fullness)*Math.sin(e)+(.0014-.004*side)*r*front
    const z=-.01+(.114+bunch+fullness)*r*front
    const k=profile.findIndex(([level])=>level>y)
    if(k<1)return [x,y,z]
    const a=profile[k-1],b=profile[k],u=(y-a[0])/(b[0]-a[0])
    const width=a[1]+u*(b[1]-a[1]), forehead=a[2]+u*(b[2]-a[2]), nape=a[3]+u*(b[3]-a[3])
    const centre=(forehead+nape)*.5
    const fraction=Math.hypot(x/(width+.004),(z-centre)/(.5*(forehead-nape)+.004))
    return fraction>=1?[x,y,z]:[x/fraction,y,centre+(z-centre)/fraction]
  }
  const rows=Array.from({length:9},(_,j)=>Array.from({length:steps},(_,i)=>scalp(TAU*i/steps,j/8)))
  rows.unshift(rows[0].map(([x,y,z])=>[x*.84,y+.009,z*.82]))
  stitch(g,rows,dark,k.cloth)
  // At print resolution individual hairs disappear. Overlapping bundles
  // give the part a soft, irregular edge and carry the key across it.
  for(const s of both)for(let i=0;i<3;i++) {
    const swept=second?-1:1
    const q=(s===swept?1:0)
    const h=.003*i+.018*Number(second)-.010*q
    const part=.019*(second?1:-1)
    const tint=i===1?streak:dark
    const sweep=.0028*Math.sin(2.8*i+s)
    carving(g,[[part,.083+h,.067,.004,.003],
      [part+s*.012,.077+h,.078,.007,.008],
      [part*.5+s*.024,.069+h+sweep,.074+.007*q,.008,.009],[s*.043,.063+h,.071,.009,.009],
      [s*.059,.054+h-sweep,.057,.009,.007],
      [s*.07,.049+h,.038,.006,.006],[s*.077,.027+h,.031,.001,.001]],
      tint,k.cloth,[0,0,1])
  }
  for(const s of both){
    const h=s*.006
    carving(g,[[s*.076,.037,.038,.006,.008],[s*.069,.027,.041,.004,.004],
      [s*.071,.012+h,.029,.003,.004],[s*.073,.002+h,.024,.001,.002]],
      dark,k.cloth,[0,0,1])
    // Stray strands follow the rolled fringe. Keep them in bundles
    // wide enough for the 16 mm print without a painted hairline.
    for(let j=0;j<3;j++) {
      const h=(second?.015:0)+(s===(second?-1:1)?-.006:0)+.0028*j
      const part=second?.018:-.019
      carving(g,[[part,.079+h,.071,.001,.001],[part+s*.013,.075+h,.081,.002,.002],
        [s*.034,.064+h,.082-.002*j,.0022,.0019],[s*.049,.056+h,.071,.0022,.0016],
        [s*.063,.047+h,.055,.0017,.0015],[s*.066,.035+h,.045,.0007,.0007]],
        j===2?streak:dark,k.cloth,[0,0,1])
    }
  }
  if(second){
    for(let j=0;j<3;j++){
      const h=j*.006+.008
      carving(g,[[-.077,.034+h,.021,.002,.003],[-.071,.056+h,.042,.012,.01],
        [-.044,.073+h+.002*j,.069-h,.014,.01],[-.002,.091+h-.002*j,.073-h,.011,.009],
        [.029,.087+h,.065-h,.004,.004]],j===1?0x68574a:dark,k.cloth,[0,0,1])
    }
    for(const s of both) {
      carving(g,[[s*.071,-.014,.036,.003,.003],[s*.078,.014,.026,.008,.01],
        [s*.074,.044,.029,.011,.011],[s*.064,.066,.032,.004,.004]],streak,k.cloth,[0,0,1])
    }
  } else {
    // Rolled fringe, hairpins and a low chignon silhouetted in profile.
    oval(g,[.012,.021,-.119],.064,.063,.056,dark,k.cloth,14)
    for(const s of both) {
      carving(g,[[s*.074,-.016,.035,.001,.001],[s*.081,.017,.031,.008,.011],
        [s*.076,.047,.043,.013,.016],[s*.058,.074,.062,.019,.019],
        [s*.019-.021,.088,.076,.02,.013],[-.021,.091,.058,.007,.008]],
        dark,k.cloth,[0,0,1])
      g.rod([s*.039,-.003,-.105],[s*.073,.065,-.091],.0024,0x92704b,k.brass,6,.003,true)
    }
    oval(g,[-.032,.03,-.109],.054,.049,.047,streak,k.cloth,12)
  }
}
export function head(g:Joinery,second:boolean) {
  skull(g,second)
  const start=g.q.pos.length
  hair(g,second)
  // Combed behind the working ear. Leave the pad room to bear on
  // the pinna without clipping through a rigid wad of sideburn.
  for(let i=start;i<g.q.pos.length;i+=3){
    const x=g.q.pos[i],y=g.q.pos[i+1],z=g.q.pos[i+2]
    // Root shadow at the temple, with the lowest fibres tucked into
    // the rolled fringe. Avoid a bright stripe all the way to the ear.
    const root=.33*falloff((Math.abs(x)-.064)/.018,(y-.048)/.037)
    // Let adjacent locks share a broad highlight across the crown.
    // A separate cord per lock aliases into wire lines on a 70 px head.
    const wave=falloff((y-.088+.27*x)/.021,(z-.068)/.041)
    const shade=.91-root+.11*g.q.normals[i+1]+wave*(.63+.21*Math.cos(194*x+139*y))
    for(let c=0;c<3;c++)g.q.material[i/3*4+c]*=shade
    if(x>.065&&y<.053&&z>-.03)
      g.q.pos[i]-=.011*falloff((y-.007)/.033,(z-.026)/.032)
  }
}
