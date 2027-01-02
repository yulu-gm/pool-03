import { type Joinery,type V,k } from '../../../../galleria/kit.ts'
import { both,cable,rounded } from '../../concourse/hardware.ts'
import { carving,oval,skin,stitch } from '../../effigy/carving.ts'
import { flesh,tissue } from './faces.ts'

const shirt=0x998568, waistcoat=0x733329, ivory=0xbbaa8a, stripe=0x9b6043
const jacket=0x31282a, lapel=0x533d39, brass=0xd7a455

// Roll the collar from the stand out to its pressed edge, then turn
// the cloth under. The short points sit behind the cashier's bow.
function collar(g:Joinery,s:number,second:boolean) {
  const point=second?-.034:-.014
  const rows=[
    [.046,point,.155,.048,point+.001,.155],
    [.03,.004,.147,.065,.01,.141],
    [.018,.026,.138,.076,.03,.121],
    [.009,.045,.119,.071,.049,.094],
    [.008,.063,.092,.054,.072,.068]
  ].map(([x,y,z,a,b,c],j)=>{
    const front=Array.from({length:5},(_,i):V=>{
      const u=i/4,roll=Math.sin(Math.PI*u)*(j===0?.0002:.005+.0011*j)
      return [s*(x+u*(a-x)),y+u*(b-y)+.35*roll,z+u*(c-z)+roll]
    })
    if(s<0)front.reverse()
    return front.concat(front.slice().reverse().map(([x,y,z]):V=>[x,y-.001,z-.0035]))
  })
  // The collar leaf is white only at its rolled edge. The wide stand
  // and inner corner lie under the chin and between the two lapels.
  const start=g.q.pos.length
  stitch(g,rows,0xa38d70,k.cloth,(_,i)=>i>=4?[0x76634c,k.cloth]:undefined)
  for(let j=start;j<g.q.pos.length;j+=3){
    const x=Math.abs(g.q.pos[j]),y=g.q.pos[j+1]
    const throat=Math.exp(-((x/.059)**2+((y-.064)/.046)**2))
    const tie=Math.exp(-((x/.048)**2+((y-.005)/.016)**2))
    for(let c=0;c<3;c++)g.q.material[j/3*4+c]*=1-.64*throat-.41*tie
  }
  cable(g,rows.map(row=>row[s>0?4:0]),.0013,0x947e62,k.cloth,5)
}

function bow(g:Joinery) {
  for(const s of both) {
    // Narrow pleats where the silk disappears behind the knot, opening
    // into a hollow double loop. One wing has slipped lower on its pin.
    const rows=[
      [.009,.012,.017,.162],[.019,.011,.012,.165],[.035,.011,.019,.164],
      [.055,.012,.024,.158],[.064,.012,.024,.155],[.068,.012,.022,.151],
      [.067,.012,.019,.146]
    ].map(([x,y,h,z])=>{
      const section=[[1,0],[.82,.009],[.42,.011],[.12,.007],[-.03,.0025],[-.37,.008],
        [-.78,.009],[-1,.002],[-.92,-.005],[-.37,-.011],[.51,-.01],[.91,-.006]]
      const ring=section.map(([v,d]):V=>[s*x,y+s*.05*x+v*h,z+d])
      return s>0?ring:ring.reverse()
    })
    stitch(g,rows,waistcoat,k.twill,(_,i)=>{
      const band=s>0?i:10-i
      if(band===3||band===4)return [0x542720,k.twill]
      if(band===1||band===5)return [0x864138,k.twill]
      return undefined
    })
  }
  skin(g,[[-.006,.012,.008,.16],[-.003,.017,.014,.161],[.009,.016,.016,.163],
    [.019,.017,.015,.161],[.026,.014,.012,.158],[.028,.009,.007,.155]],0x79342b,k.twill,12,4)
  g.rod([0,.012,.175],[0,.012,.181],.0049,brass,k.brass,8,.0042,true)
}

// The origin of the uniform is between the glenohumeral joints.
export function dress(g:Joinery,second:boolean) {
  const wool=second?jacket:waistcoat, edging=second?lapel:stripe
  const start=g.q.pos.length
  skin(g,[[second?-.699:-.648,.174,.115,.012,.004],[-.44,.165,.108,.005,.008],
    [-.363,.168,.117,.005,.006],[-.316,.144,.103,.004,.01],[-.294,.15,.103,.008,.006],
    [-.235,.154,.108,.01,.005],[-.157,.166,.122,.017,.004],[-.119,.173,.127,.018,.004],
    [-.079,.177,.126,.018,.003],[-.039,.179,.119,.015,.005],[-.006,.188,.111,.01,.004],
    [.023,.179,.098,.008,.004],[.04,.153,.087,.005,.003],[.047,.132,.083,.005,.002],[.069,.07,.065,.003],[.071,.005,.003]],
    wool,k.twill,26,7)
  // Lining shadow under the lapels, compression at each armpit and
  // a crease from the lowest button to the side seam.
  for(let i=start;i<g.q.pos.length;i+=3){
    const x=Math.abs(g.q.pos[i]),y=g.q.pos[i+1],z=g.q.pos[i+2]
    if(z<0)continue
    const underarm=Math.exp(-(((x-.17)/.038)**2+((y+.081)/.074)**2))
    const lapel=Math.exp(-(((x-.096-.29*y)/.029)**2+((y+.086)/.134)**2))
    const pinch=Math.exp(-(((y+.316-.58*x)/.02)**2))
    const tone=.97-.38*underarm-.39*lapel-.32*pinch
    for(let channel=0;channel<3;channel++)g.q.material[i/3*4+channel]*=tone
  }
  const neck=g.q.pos.length
  skin(g,[[.019,.066,.064,.008],[.054,.059,.059,.016],[.104,.049,.05,.036],
    [.154,.05,.058,.055],[.188,.045,.034,.068]],flesh,tissue,14)
  for(let i=neck;i<g.q.pos.length;i+=3){
    const shade=.75-.35*Math.exp(-((g.q.pos[i]/.052)**2))
    for(let channel=0;channel<3;channel++)g.q.material[i/3*4+channel]*=shade
  }
  skin(g,[[.03,.08,.073,.034],[.053,.074,.068,.028],[.068,.066,.063,.028],
    [.069,.058,.057,.027]],0x927e64,k.cloth,18)
  // The shirtfront follows the chest, a rolled edge on each side of the V.
  const edge:V[]=[[.002,-.216,.13],[.033,-.157,.144],[.055,-.09,.147],
    [.073,-.035,.135],[.081,.005,.119],[.06,.051,.103]]
  for(const s of both) {
    const facing=edge.map(([x,y,z]):V=>[s*x,y,z])
    for(let i=1;i<facing.length;i++){
      const a=s>0?i-1:i,b=s>0?i:i-1
      const centre=(j:number):V=>[0,facing[j][1],facing[j][2]+.006]
      const turn=(j:number):V=>[facing[j][0]+s*(j===0?.006:.028),facing[j][1]+.01,facing[j][2]-.019]
      const pivot=g.q.material.length
      g.panel(centre(a),facing[a],facing[b],centre(b),i>=4?0x8a735a:shirt,k.cloth)
      for(const [v,t] of [a,a,b,b].entries()){
        const occlusion=((v===1||v===2) ? .19 : 0)+(t===3?.28:t>=4?.37:0)
        for(let c=0;c<3;c++)g.q.material[pivot+4*v+c]*=1-occlusion
      }
      g.panel(facing[a],turn(a),turn(b),facing[b],wool,k.twill)
    }
    cable(g,facing,.003,edging,k.cloth,6)
    cable(g,[[s*.172,-.076,.048],[s*.171,-.023,.059],[s*.161,.015,.052],
      [s*.147,.037,.035],[s*.138,.044,-.009]],.0027,edging,k.cloth,6)
    collar(g,s,second)
  }
  if(second){
    skin(g,[[-.199,.015,.008,.14],[-.151,.025,.009,.153],[-.075,.019,.01,.16],
      [-.011,.014,.008,.148],[.009,.012,.006,.133]],0x672d2a,k.twill,10)
    skin(g,[[-.012,.012,.008,.146],[.014,.022,.016,.138],[.028,.019,.013,.131],
      [.034,.015,.011,.123]],0x6c322d,k.cloth,12)
    g.box(0,-.109,.169,.05,.006,.005,brass,k.brass)
  } else bow(g)
  const sign=second?-1:1
  g.place(sign*.108,-.094,.113,sign*.474,()=>{
    g.box(0,0,0,.075,.029,.013,0x49332b,k.twill)
    g.box(0,0,.008,.071,.026,.004,brass,k.brass)
    g.box(.008,0,.011,.049,.017,.002,ivory,k.cloth)
    g.rod([-.022,0,.009],[-.022,0,.012],.006,waistcoat,k.enamel,7,.005,true)
    for(const i of both)g.box(.005,.003*i,.0125,.031+i*.008,.0028,.001,0x3c2721,k.cloth)
  })
  for(let i=0;i<3;i++){
    const y=-.233-.055*i
    g.rod([.002,y,.074],[.002,y,.125-i*.004],.007,0xa9784e,k.brass,8,.007,true)
  }
}

export const humerus=.298, radius=.255
type Section=[height:number,width:number,depth:number,front?:number,side?:number]
type Pleat=[height:number,slope:number,angle:number,width:number,depth:number]
// An elbow crease runs diagonally into the side seam, leaving the
// stretched cotton on the outside of the arm smooth. Each hollow casts
// a narrow shadow underneath the cloth displaced onto its raised lip.
function sleeve(g:Joinery,side:number,rows:Section[],pleats:Pleat[],upper=false) {
  const slices=20
  const shadows:number[][]=[]
  const rings=rows.map(([y,w,d,z=0,x=0])=>{
    const shade:number[]=[]
    shadows.push(shade)
    return Array.from({length:slices},(_,i):V=>{
      const a=i*Math.PI*2/slices,theta=a*side
      const loose=Math.max(0,Math.min(1,(w-.042)/.01))
      // Axial tension runs from the cap to the elbow, and from there
      // into the cuff. It forms long, shallow ridges between the folds.
      const tension=Math.sin(5*theta+14*y)+.71*Math.cos(3*theta-9*y)
      let r=loose*.0027*tension
      let recess=0
      for(const [at,slope,angle,width,depth] of pleats){
        const angleToFold=theta-angle
        const span=Math.max(0,.08+.92*Math.cos(angleToFold))**2
        const u=(y-at-slope*Math.sin(angleToFold))/width
        if(!span||Math.abs(u)>4)continue
        const valley=span*Math.exp(-u*u)
        r+=depth*(.63*span*Math.exp(-((u+1.32)**2))-valley)
        recess+=valley
      }
      const vent=upper?0:Math.exp(-(((y+.168)/.02)**2))
      shade.push(Math.max(.37,.926+.054*loose*tension-.43*recess-.23*vent))
      return [x*side+(w+r)*Math.sin(a),y,z+(d+r)*Math.cos(a)]
    })
  })
  let index=g.q.material.length
  const start=g.q.pos.length
  stitch(g,rings,shirt,k.cloth)
  // Stitch writes a quad per section. Keep both copies of each shared
  // corner the same value across the narrow pleats.
  for(let j=1;j<rings.length;j++)for(let i=0;i<slices;i++){
    const next=(i+1)%slices,lo=shadows[j-1],hi=shadows[j]
    for(const tone of [lo[i],lo[next],hi[next],hi[i]]){
      for(let c=0;c<3;c++)g.q.material[index+c]*=tone
      index+=4
    }
  }
  // Two sleeve caps meet at the same pivot. At the outer elbow use
  // one shared radial direction, fading back to the pulled cotton
  // before the first open crease, even when the forearm is rolled.
  for(let i=start;i<g.q.pos.length;i+=3){
    const y=g.q.pos[i+1]+(upper?humerus:0),along=upper?y:-y
    if(along<.032)jointNormal(g,i,g.q.pos[i],y,g.q.pos[i+2],along)
  }
  return rings
}

export function upperArm(g:Joinery,s:number) {
  // Turn the sleeve cap in under the waistcoat. The gathered cloth
  // narrows towards the underarm and pulls a pair of diagonal folds
  // out of the seam when the cashier reaches for the telephone.
  const start=g.q.pos.length
  const rings=sleeve(g,s,[
    [-.344,.009,.011],[-.335,.032,.03],[-.321,.044,.043],
    [-.304,.05,.05],[-.288,.051,.052],[-.276,.051,.052],[-.264,.051,.052],
    [-.252,.05,.052],[-.24,.05,.053,.001],[-.228,.051,.055,.002],
    [-.214,.052,.057,.003],[-.199,.053,.058,.004],[-.184,.054,.059,.004],
    [-.166,.056,.061,.005],[-.144,.057,.062,.005],[-.122,.058,.063,.005],
    [-.102,.059,.064,.004],[-.082,.06,.064,.004],[-.066,.062,.066,.005],
    [-.052,.062,.066,.005],[-.039,.062,.067,.004,-.002],[-.025,.063,.066,.004,-.004],
    [-.012,.063,.064,.004,-.006],[.002,.061,.061,.003,-.01],
    [.017,.056,.054,.002,-.016],[.029,.049,.046,0,-.021],[.039,.04,.037,0,-.027],
    [.047,.024,.023,0,-.037],[.05,.004,.005,0,-.043]
  ],[
    [-.259,.044,-.78,.013,.008],[-.207,-.061,.41,.016,.008],
    [-.156,.056,-1.19,.018,.006],[-.093,-.066,.67,.017,.005],
    [-.063,-.048,-.84,.013,.005],[-.024,-.033,-1.02,.014,.004]
  ],true)
  for(let i=start;i<g.q.pos.length;i+=3){
    const x=g.q.pos[i]*s,y=g.q.pos[i+1]
    if(y<-.13)continue
    const underarm=Math.min(1,Math.max(0,(y+.092-.56*x)/.127))
    const seam=Math.exp(-(((x-.003)/.03)**2+((y+.038)/.081)**2))
    const shade=1-.55*underarm**2-.27*seam
    for(let c=0;c<3;c++)g.q.material[i/3*4+c]*=shade
  }
  cable(g,rings.slice(3,26).map(r=>r[s>0?4:16]),.0013,0x897959,k.cloth,5)
}

// Both rigid meshes share a pivot. In the overlap, sample the same radial
// normal in either local frame, then ease into the actual surface.
function jointNormal(g:Joinery,i:number,x:number,y:number,z:number,along:number) {
  const n=g.q.normals
  const t=Math.min(1,Math.max(0,(along-.015)/.017)),s=t*t*(3-2*t)
  const weight=(1-s)/Math.hypot(x,y,z)
  const a=x*weight+s*n[i],b=y*weight+s*n[i+1],c=z*weight+s*n[i+2]
  const r=Math.hypot(a,b,c)
  n[i]=a/r
  n[i+1]=b/r
  n[i+2]=c/r
  return s
}

const wristTone=.53
export function forearm(g:Joinery,watch:boolean) {
  // Taper both buried ends through the wrist pivot, so rotation cannot
  // pull an open edge or a flat cap out through the skin of the hand.
  const bare=g.q.pos.length
  skin(g,[[-.27,.006,.006],[-.267,.023,.02],[-.263,.03,.026],[-.255,.032,.028],[-.24,.034,.03],[-.232,.035,.031],
    [-.22,.036,.032],[-.209,.036,.033],[-.186,.037,.036],[-.164,.035,.035]],flesh,tissue,16)
  for(let i=bare;i<g.q.pos.length;i+=3) {
    const y=g.q.pos[i+1]
    const s=jointNormal(g,i,g.q.pos[i],y+radius,g.q.pos[i+2],y+radius)
    const cuff=Math.exp(-(((y+.208)/.016)**2))
    // The bare wrist and the heel of the hand share one return. Sink
    // the narrow strip that sits inside the pressed, turned cuff.
    const tone=wristTone+s*(.784-wristTone-.495*cuff)
    for(let j=0;j<3;j++)g.q.material[i/3*4+j]*=tone
  }
  const rings=sleeve(g,watch?-1:1,[
    [-.202,.037,.035],[-.182,.039,.037],[-.172,.041,.039],[-.165,.044,.041],
    [-.156,.047,.044],[-.145,.048,.046],[-.133,.048,.047,.001],
    [-.12,.048,.047,.001],[-.108,.049,.048,.002],[-.095,.05,.049,.002],
    [-.08,.051,.05,.002],[-.066,.053,.051,.001],[-.053,.054,.052,.001],
    [-.041,.054,.052,.001],[-.029,.054,.052],[-.017,.053,.051],
    [-.005,.051,.05],[.008,.049,.049],[.022,.043,.043],[.035,.032,.03],[.043,.009,.009]
  ],[
    [-.148,.031,.54,.012,.006],[-.115,-.046,.82,.014,.007],
    [-.082,.043,-1.07,.014,.008],[-.054,-.037,-.44,.013,.007],[-.02,.024,-1.74,.014,.007]
  ])
  // Lap the slit onto the button side, with two pressed rows of
  // stitching on the cuff. The button rotates with the cloth.
  cable(g,rings.slice(2,10).map(r=>r[3]),.0016,0x77634b,k.cloth,5)
  const folded=g.q.pos.length
  skin(g,[[-.205,.038,.036],[-.209,.039,.037],[-.21,.042,.039],[-.208,.043,.04],
    [-.178,.044,.041],[-.172,.044,.041],[-.17,.04,.038]],0x998463,k.cloth,18)
  // Only the turn-under faces bare skin. Measure its elliptical
  // radius relative to the 43 by 40 mm outer cuff.
  for(let i=folded;i<g.q.pos.length;i+=3){
    if(g.q.pos[i+1]>-.2)continue
    const r=Math.hypot(g.q.pos[i],g.q.pos[i+2]*43/40)
    const tone=.35+.65*Math.max(0,Math.min(1,(r-.038)/.004))
    for(let c=0;c<3;c++)g.q.material[i/3*4+c]*=tone
  }
  for(const y of [-.205,-.177]){
    const r=.0436+(y+.205)*.034
    skin(g,[[y,r,r-.003],[y+.0015,r,r-.003]],0x836f52,k.cloth,18)
  }
  g.rod([.032,-.19,.023],[.038,-.19,.027],.006,0x826945,k.cloth,10,.006,true)
  g.rod([.037,-.19,.026],[.039,-.19,.028],.0057,0xc9af83,k.enamel,10,.0054,true)
  if(watch) {
    skin(g,[[-.236,.036,.035],[-.235,.041,.039],[-.216,.042,.04],[-.215,.034,.035]],0x4e3224,k.rubber,14)
    g.rod([0,-.226,.034],[0,-.226,.043],.016,brass,k.brass,12,.015,true)
    g.rod([0,-.226,.043],[0,-.226,.044],.013,0x322e25,k.enamel,12,.013,true)
    g.box(.003,-.225,.045,.011,.0018,.001,ivory,k.brass)
  }
}

// In grip coordinates +X runs from receiver to transmitter. The wrist
// approaches from -Z. The four fingers share a distal hinge and curl
// around a 44 mm handle, against the opposing thumb.
export const wrist:V=[.003,.035,-.08]
export function palm(g:Joinery) {
  const start=g.q.pos.length
  const rows=[[.003,.035,-.093,.008,.007],[.003,.035,-.089,.026,.023],[.003,.035,-.08,.032,.028],
    [.003,.036,-.065,.035,.025],[.002,.038,-.056,.038,.022],[.001,.038,-.048,.04,.02],
    [-.002,.037,-.025,.043,.018],[-.001,.037,-.005,.043,.014],
    [0,.035,.01,.041,.013],[0,.034,.019,.033,.008]]
  stitch(g,rows.map(([x,y,z,w,d])=>Array.from({length:16},(_,i):V=>
    [x-w*Math.sin(i*Math.PI/8),y+d*Math.cos(i*Math.PI/8),z])),flesh,tissue)
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.0196,r=.0101-.00055*i
    carving(g,[[x,.037,-.018,r+.001,r],[x,.039,-.001,r+.001,r+.002],
      [x,.037,.009,r+.001,r+.003],[x,.032,.019,r,r],[x,.025,.027,r,r],
      [x,.018,.032,r,r]],flesh,tissue,[1,0,0])
    oval(g,[x,.024,.026],r,r*.87,r,0xc28665,tissue,8)
    // Extensor tendons fan out from the narrow wrist towards four
    // slightly different knuckles. Bury their bases inside the palm.
    const drop=Math.abs(x)*.27+.00045*i
    carving(g,[[x*.39,.057,-.078,.002,.001],[x*.59,.058-drop*.42,-.051,.0037,.002],
      [x*.82,.0546-drop*.67,-.029,.0042,.0021],
      [x,.0504-drop*.67,-.006,.0047,.0025],[x,.045,.007,.004,.002]],
      flesh,tissue,[0,1,0])
  }
  for(let j=start;j<g.q.pos.length;j+=3){
    const x=g.q.pos[j], y=g.q.pos[j+1], z=g.q.pos[j+2]
    // The valleys narrow towards the wrist and open between the
    // metacarpals. Let the outer edges of the hand catch the key.
    const spread=1+.57*Math.max(-.66,Math.min(0,z/.078))
    const space=.5+.5*Math.cos(x*Math.PI/(.0098*spread))
    const knuckle=Math.exp(-(((z-.012)/.025)**2))
    const crease=space*(.08+.29*knuckle)*Math.max(0,Math.min(1,4-Math.abs(x)/(.0098*spread)))
    const s=jointNormal(g,j,x-wrist[0],y-wrist[1],z-wrist[2],z-wrist[2])
    const warm=knuckle*(1-.45*space)
    const tint=wristTone+s*(.764-wristTone-crease-.156*Math.max(0,1-y/.039)*Math.max(0,1+z/.081))
    const k=j/3*4
    g.q.material[k]*=tint
    g.q.material[k+1]*=tint-.076*warm
    g.q.material[k+2]*=tint-.097*warm
  }
}
// Close the end of the eight-sided carving before shaping the finger
// against the handle. Reuse the last ring's points and skin normals.
function fingertip(g:Joinery){
  const start=g.q.pos.length-8*12
  function rim(data:number[],i:number):V{
    const j=start+12*i+9
    return [data[j],data[j+1],data[j+2]]
  }
  for(let i=1;i<7;i+=2){
    const p=(n:number)=>rim(g.q.pos,n)
    g.panel(p(0),p(i),p(i+1),p(i+2),flesh,tissue,[0,i,i+1,i+2].map(n=>rim(g.q.normals,n)))
  }
}
export function thumb(g:Joinery){
  const start=g.q.pos.length
  carving(g,[[.006,.007,-.023,.013,.013],[-.01,.003,-.005,.018,.017],
    [-.023,-.013,.006,.014,.013],[-.025,-.033,.014,.011,.011],
    [-.0225,-.041,.018,.0106,.0108],[-.02,-.048,.025,.01,.01],
    [-.017,-.052,.031,.004,.003]],flesh,tissue,[1,0,0])
  fingertip(g)
  for(let j=start;j<g.q.pos.length;j+=3){
    const shade=.759-.21*Math.exp(-(((g.q.pos[j+1]+.012)/.017)**2))
    for(let c=0;c<3;c++)g.q.material[j/3*4+c]*=shade
  }
  fitPads(g,start,.024,-.046)
}
export function finger(g:Joinery,i:number,resting:boolean){
  const x=(i-1.5)*.0196,r=.0101-.00055*i
  // The swept front of a closed fist is an arc, with the middle
  // finger furthest out. On the supporting hand the stone flattens it.
  const d=(resting?[.003,-.001,.001,.0085]:[.006,-.001,.0025,.0085])[i]
  const y=-.025+d,start=g.q.pos.length
  // The free hand presses its finger pads into stone. Straighten the
  // distal joint and flatten the pulp instead of curling it around a grip.
  const [joint,tip,pad,end]=resting?[[-.012,-.005],[-.019,-.007],[-.025,-.007],[-.029,-.007]]:
    [[-.012,-.007],[-.017,-.015],[-.019,-.02],[-.02,-.023]]
  // Widen the proximal knuckle sideways only. Neither its radius from
  // the receiver nor the contact surface under the fingertip changes.
  const rows:Parameters<typeof carving>[1]=[[x,.006,-.004,r*.85,r*.85],[x,0,0,r*.98,r],[x,-.008,.0006,r*.91,r*.9],
    [x,y+.003,.0003,r*.91,r*.846],[x,y,-.001,r*.94,r*.976],[x,y-.006,-.003,r*.84,r*.81],
    [x,y+joint[0],joint[1],r*.82,r*.81],[x,y+tip[0],tip[1],r*.74,r*.74],
    [x,y+pad[0],pad[1],r*.64,r*.58],[x,y+end[0],end[1],.002,.002]]
  carving(g,rows,flesh,tissue,[1,0,0])
  fingertip(g)
  // Darker folds at the two knuckles and softer interdigital shadow
  // carry between the 44 mm grip and the digits when the hand turns.
  for(let j=start;j<g.q.pos.length;j+=3){
    const lateral=(g.q.pos[j]-x)/r, joint=g.q.pos[j+1]
    const outer=(i===0&&lateral<0)||(i===3&&lateral>0)
    // Taut dorsal skin carries a broader highlight. Folds deepen on
    // the inside of the bend and fall away towards the exposed edges.
    const dorsal=Math.max(0,g.q.normals[j+2])
    const crease=Math.exp(-(((joint-y)/.0046)**2))+.68*Math.exp(-((joint/.004)**2))
    const pressure=Math.max(0,Math.min(1,-joint/.03))
    const shade=(outer?.064:.31-.15*pressure)*lateral**2
    const tone=.766-shade+(.312*dorsal-.232)*crease-(resting?.147:.091)*pressure**2
    const k=j/3*4
    g.q.material[k]*=tone
    g.q.material[k+1]*=tone-.053*crease
    g.q.material[k+2]*=tone-.065*crease
  }
  // Follow the same octagonal cross-section as the fingertip. A flat
  // patch cuts through the centre of the nail as the last joint turns.
  const nail=[.34,.63,.65,.47].map((width,h)=>{
    const n=5+h,[,a,b,c,d]=rows[n]
    const dy=rows[n+1][1]-rows[n-1][1],dz=rows[n+1][2]-rows[n-1][2]
    return [-1,0,1].map((t):V=>{
      const u=t*width,out=(c*(1-(Math.SQRT2-1)*Math.abs(u))+.00046)/Math.hypot(dy,dz)
      return [x+u*d,a+dz*out,b-dy*out]
    })
  })
  for(let j=1;j<nail.length;j++)for(let h=0;h<2;h++){
    const a=nail[j],b=nail[j-1]
    g.panel(a[h],a[h+1],b[h+1],b[h],j===3?0xd1a084:0xb67e66,tissue)
  }
  if(!resting)fitPads(g,start,.019,.032)
}

// Allow for the chords between vertices on the 44 mm handle. Both
// thumb and fingers roll around +X as a unit up to the ear.
function fitPads(g:Joinery,start:number,dy:number,dz:number){
  const pos=g.q.pos
  for(let j=start;j<pos.length;j+=3){
    const y=pos[j+1]+dy,z=pos[j+2]+dz,r=Math.hypot(y,z)
    if(r<.02257) {
      pos[j+1]=.02257*y/r-dy
      pos[j+2]=.02257*z/r-dz
    }
  }
}

// Compact late-90s tape camera with a sliding eye cup, eccentric battery,
// hand strap and a double-skinned lens hood. All detail shares one batch.
export function camcorder(g:Joinery) {
  const black=0x080909, graphite=0x151518, alloy=0x776c5f
  rounded(g,0,0,0,.147,.107,.228,.016,graphite,k.enamel)
  rounded(g,.024,-.004,-.115,.083,.095,.062,.012,black,k.rubber)
  rounded(g,.064,-.006,-.011,.055,.107,.139,.011,0x121317,k.enamel)
  g.box(.045,.054,-.028,.039,.012,.077,0x3c372f,k.enamel)
  for(let j=0;j<8;j++)g.box(-.048,.022+j*.003,-.114,.036,.0018,.004,black,k.rubber)
  g.rod([-.031,.036,-.08],[-.031,.036,-.187],.023,black,k.rubber,10,.025,true)
  g.rod([-.031,.036,-.165],[-.031,.036,-.192],.035,black,k.rubber,12,.028,true)
  g.rod([-.031,.002,.079],[-.031,.002,.154],.051,black,k.rubber,16,.05,true)
  for(let i=0;i<7;i++) {
    const z=.109+i*.006
    g.rod([-.031,.002,z],[-.031,.002,z+.003],.0515,i===6?alloy:graphite,k.steel,16,.0515,true)
  }
  g.rod([-.031,.002,.153],[-.031,.002,.19],.045,graphite,k.rubber,20,.055)
  g.rod([-.031,.002,.154],[-.031,.002,.157],.037,0x17292a,k.enamel,20,.035,true)
  g.rod([-.031,.002,.157],[-.031,.002,.159],.026,0x060d0e,k.enamel,16,.025,true)
  // One curved catchlight on the front element. The tally is off,
  // otherwise its pin of light pairs with the lens in the reflection.
  const light:V[]=[]
  for(let i=0;i<=7;i++){
    const a=.158+.195*i
    light.push([-.031-.021*Math.cos(a),.002+.021*Math.sin(a),.16])
  }
  cable(g,light,.0032,0xcad6dc,k.bulb,6)
  g.rod([.042,.022,.113],[.042,.022,.12],.011,black,k.rubber,8,.009,true)
  g.rod([.042,.022,.12],[.042,.022,.124],.0075,0x5b1a18,k.rubber,10,.007,true)
  for(let j=0;j<4;j++)g.box(.039,-.021+j*.006,.115,.046,.003,.003,0x312f2b,k.rubber)
  g.box(0,.058,.074,.079,.014,.053,black,k.rubber)
  g.rod([-.056,.069,.074],[.056,.069,.074],.015,graphite,k.steel,8,.015,true)
  for(const s of both) {
    const x=s*.09
    oval(g,[x,-.026,0],.027,.04,.058,0xaa7454,tissue,10)
    for(let i=0;i<4;i++) {
      const z=(i-1.5)*.019
      const h=.004*i
      const start=g.q.pos.length
      carving(g,[[x,-.034,z,.009,.009],[x+s*.015,-.003,z,.009,.009],
        [x+s*.018,.021,z,.009,.009],[x+s*.007,.044-h,z,.008,.008],
        [x-s*.014,.053-h*.5,z,.007,.007]],flesh,tissue,[0,0,1])
      for(let j=start;j<g.q.pos.length;j+=3){
        const shade=.844-.39*((g.q.pos[j+2]-z)/.009)**2
        for(let c=0;c<3;c++)g.q.material[j/3*4+c]*=shade
      }
    }
  }
  cable(g,[[.081,-.032,-.061],[.12,-.012,-.037],[.123,-.007,.043],[.083,-.022,.063]],.008,black,k.rubber,6)
}
