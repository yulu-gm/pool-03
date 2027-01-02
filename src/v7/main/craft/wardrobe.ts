import * as T from 'three'
import type { Kit, Motion, Surface } from '../../shared/kit'
import { api as a, side, paint, round, small, bail, screw, barrel, lock, tube, pi, label, up, out, rng } from './shop'
import { glaze, rub, tape, touch } from './occupation/wear'

const nickel=small(a.nickel),black=small(paint('paint',0x42443f,.61)),zinc=small(paint('paint',0xb4af9e,.41))
const pivots=[.343,1.18,1.92]
const slots=[[.318,.526,6],[1.57,1.864,8]]
const blanks=[[.154,.318],[.526,1.57],[1.864,2.084]]
const lining=paint('enamel',0xd6d5bc,.59),dull=paint('paint',0x969884,.49)
export const wardrobeMotion=(key:string,s:number):Motion=>({
  key,pivot:[s*.538,0,.468],turn:[0,s*1.625,0],swingLight:true
})

// Folded ventilation cassette. Each row is a thin inclined web rolled
// over at the front and doubled back at the lip. Actual air gaps, including
// at glancing angles. The ends disappear into the two pressed channels.
function vents(b:Kit,s:number,lo:number,hi:number,n:number,enamel:Surface,linen:boolean){
  const pitch=(hi-lo)/n
  const pos:number[]=[],rgb:number[]=[],ix:number[]=[]
  const rand=rng(n*201+(linen?51:264)+s)
  const section=[
    // y, z, linear reflectance of the weathered fold
    [-.002,.42,.86], [.0059,.46,1], [.0056,.464,.86],
    [.0038,.466,.88], [-.001,.466,.75],[-.001,.4647,.68],
    [.0038,.4647,.58],[.0046,.46,.67],[-.0033,.42,.64],
    [-.006,.4185,1],[-.006,.417,.81],[-.002,.417,.94]
  ]
  const stops=[-.202,-.194,-.15,-.047,.103,.18,.196,.202]
  for(let j=0;j<n;j++){
    const start=pos.length/3,y=lo+(j+.5)*pitch
    const faded=.93+.07*rand(),dent=linen&&s<0&&j===2&&n===8
    for(let i=0;i<stops.length;i++){
      const x=stops[i],age=(.51+Math.min(.49,(.202-Math.abs(x))*13))*faded
      const bow=(rand()-.5)*.00085-(dent&&i===4?.0054:0)
      for(let k=0;k<section.length;k++){
        const [d,z,v]=section[k],m=v*age
        pos.push(x,y+d+bow,z)
        rgb.push(m,m,m)
        if(!i)continue
        const u=start+i*section.length+k,w=start+i*section.length+(k+1)%section.length
        ix.push(u-section.length,w-section.length,u,w-section.length,w,u)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(ix);g.computeVertexNormals()
  const x=s*.251
  b.mesh(g,x,0,0,{...enamel,density:10})
  for(const u of side){
    b.box(x+u*.201,(lo+hi)/2,.441,.008,hi-lo,.048,round(enamel,.0018))
    b.box(x+u*.204,(lo+hi)/2,.415,.007,hi-lo,.004,black)
    const edge=(lo+hi)/2+u*((hi-lo)/2+.003)
    b.box(x,edge,.417,.416,.006,.007,round(enamel,.0016))
    b.box(x,edge,.412,.397,.004,.004,small(lining))
    b.box(x,edge,.464,.414,.006,.004,round(small(enamel),.0016))
  }
}

// The moving skin receives irradiance at both stops. Only its slotted
// shadow proxy stays closed for the diffuse bake of the stationary case.
function shadow(b:Kit,s:number,surface:Surface){
  const proxy={...surface,bakeOnly:true,density:5}
  for(const [lo,hi] of blanks)b.box(s*.2665,(lo+hi)/2,.441,.527,hi-lo,.022,proxy)
  for(const [lo,hi,n] of slots){
    b.box(s*.026,(lo+hi)/2,.441,.048,hi-lo,.022,proxy)
    b.box(s*.491,(lo+hi)/2,.441,.076,hi-lo,.022,proxy)
    for(let j=0;j<n;j++)b.box(s*.251,lo+(j+.5)*(hi-lo)/n,.462,.402,.005,.004,proxy)
  }
  // Broad, downward spill from the polished folds. Transfer is diffuse
  // bake only, 0.12% of a troffer per bank. No extra specular source.
  b.light({x:s*.251,y:1.721,z:.357,w:.388,d:.225,normal:[0,-.365,-.931],
    color:0xfff4d6,power:.0012,transfer:true})
}

function hinge(b:Kit,s:number,y:number){
  barrel(b,.538*s,y,.468,.124,.009)
  b.box(s*.574,y,.458,.049,.126,.004,round(zinc,.002))
  for(const t of side){
    b.box(s*.549,y+t*.041,.463,.02,.031,.008,zinc)
    screw(b,.575*s,y+.041*t,.46,.005,a.iron)
  }
}

function leafHinge(q:Kit,s:number,y:number){
  q.box(s*.508,y,.4638,.046,.122,.0044,round(zinc,.002))
  q.box(s*.529,y,.465,.018,.033,.007,zinc)
  // The inner plate picks up the exterior machine screws. Offset the
  // nuts from the folded return to leave room for the nut driver.
  q.box(s*.497,y,.417,.039,.121,.006,round(small(dull),.002))
  for(const t of side){
    const u=.496*s,v=y+.039*t
    screw(q,u,v,.466,.0045,a.iron)
    q.cyl(u,v,.413,.009,.002,black,12,out)
    q.cyl(u,v,.409,.006,.006,zinc,6,out)
  }
}

// Inside the folded stile. The rods are shown retracted, with daylight
// between the rod ends and the striker cups. Nothing bridges the leaves.
function mechanism(q:Kit,s:number,linen:boolean){
  const right=s>0,repaired=right===linen
  const cam=repaired?zinc:small(paint('paint',0x987241,.47))
  q.box(.012*s,1.119,.412,.013,1.926,.016,small(lining))
  q.box(.018*s,1.119,.406,.004,1.921,.006,black)
  q.box(.522*s,1.119,.413,.009,1.889,.014,small(lining))
  q.group(.081*s,0,.42,pi,k=>{
    // Same centres as the through fasteners of the exterior pull.
    k.box(0,1.132,.001,.042,.217,.003,black)
    k.box(0,1.132,.003,.033,.208,.002,round(repaired?zinc:small(dull),.003))
    k.box(0,1.132,.005,.011,.132,.004,round(small(lining),.002))
    for(const y of [1.037,1.229]){
      k.cyl(0,y,.005,.01,.003,black,12,out)
      k.cyl(0,y,.009,.007,.005,cam,6,out)
    }
    k.cyl(0,.948,.002,.021,.004,black,18,out)
    k.cyl(0,.948,.008,.016,.008,zinc,6,out)
    k.cyl(0,.948,.015,.012,.006,cam,16,out)
    k.box(.023*s,.948,.02,.063,.017,.005,cam)
    screw(k,0,.948,.0225,.006,a.iron)
  })
  const x=.034*s
  q.cyl(x,.56,.405,.004,.748,zinc,9)
  q.cyl(x,1.515,.405,.004,1.105,zinc,9)
  q.box(x,.948,.405,.015,.061,.013,black)
  q.cyl(x,.948,.397,.006,.005,cam,9,out)
  for(const y of [.255,1.474,1.961]){
    q.box(x,y,.418,.026,.062,.004,black)
    q.box(x,y,.415,.024,.057,.003,small(dull))
    // The saddle clears the rod, with a fixing on either side.
    q.box(x,y,.398,.017,.021,.004,round(cam,.0015))
    for(const t of side){
      const u=x+t*.0067
      q.box(u,y,.407,.0036,.021,.014,cam)
      q.cyl(u,y+t*.021,.412,.0036,.003,cam,8,out)
      q.box(u,y+t*.021,.4103,.0051,.001,.0008,black,[0,0,y+t])
    }
  }
  q.cyl(.269*s,1.51,.418,.009,.005,black,10,out)
  q.cyl(.269*s,1.51,.414,.006,.004,zinc,6,out)
  q.cyl(.269*s,1.51,.411,.003,.002,small(a.iron),8,out)
}

// Continuous punched skins. Keeping the shoulders on the same irradiance
// chart avoids a moving highlight at what would be a join between boxes.
function panel(q:Kit,s:number,face:Surface){
  const xs=[.003,.046,.456,.53].map(x=>s*x).sort((a,b)=>a-b)
  const ys=blanks.flat()
  const pos:number[]=[],ix:number[]=[]
  for(const [j,y]of ys.entries())for(const [i,x]of xs.entries()){
    const k=pos.length/3
    pos.push(x,y,0)
    if(j&&i&&!(i===2&&j%2===0))ix.push(k-5,k-4,k,k-5,k,k-1)
  }
  for(const t of side){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setIndex(t>0?ix:[...ix].reverse())
    g.computeVertexNormals()
    g.userData.lightFace=t>0?4:5
    g.userData.flatReceiver=true
    q.mesh(g,0,0,.441+t*.021,{...face,density:12})
    q.box(s*.2665+t*.2625,1.119,.441,.002,1.93,.0419,face)
    q.box(s*.2665,1.119+t*.964,.441,.523,.002,.0419,face)
  }
  for(const [lo,hi] of slots)for(const y of [lo-.001,hi+.001]){
    q.box(s*.251,y,.441,.41,.002,.0419,face)
  }
}

function leaf(q:Kit,s:number,id:string,linen:boolean,face:Surface,enamel:Surface){
  const x=s*.269
  q.block(x,1.119,.441,.534,1.93,.047,'door-'+id)
  // Keep 6 mm free between the meeting edges. The vision grille stops
  // just clear of the operating rods instead of behind the pull plates.
  panel(q,s,face)
  for(const [lo,hi,n] of slots)vents(q,s,lo,hi,n,enamel,linen)
  for(const y of pivots)leafHinge(q,s,y)
  const handle=s*.081
  q.box(handle,1.132,.469,.068,.237,.014,round(enamel,.003))
  bail(q,handle,1.132,.476,.152,true,s>0&&linen?a.nickel:a.steel)
  lock(q,handle,.948,.464)
  q.box(x,1.426,.466,.188,.071,.009,a.iron)
  if(linen===(s>0))q.box(x,1.426,.4708,.165,.054,.001,black)
  for(const t of side)q.box(x+t*.085,1.426,.472,.009,.065,.004,zinc)
  q.box(x,1.395,.472,.181,.007,.004,nickel)
  screw(q,x,1.51,.4625)
  mechanism(q,s,linen)
}

function rail(b:Kit,linen:boolean){
  b.cyl(0,1.978,-.112,.014,1.092,dull,14,[0,0,pi/2])
  for(const s of side){
    b.cyl(s*.546,1.978,-.112,.032,.008,small(dull),12,[0,0,pi/2])
    b.cyl(s*.533,1.978,-.112,.02,.018,small(dull),12,[0,0,pi/2])
  }
  // One empty wire hanger pushed to the side of the staff wardrobe.
  if(!linen)b.group(-.411,1.978,-.112,-pi/2+.134,q=>{
    tube(q,[[.023,-.006,0],[.016,.006,0],[.011,.0135,0],[0,.0164,0],[-.012,.0115,0],
      [-.017,.001,0],[-.015,-.011,0],[0,-.035,0],[0,-.068,0]],.0023,zinc,23,6)
    for(const t of side){
      tube(q,[[0,-.067,0],[.02*t,-.077,0],[.177*t,-.139,0],[.205*t,-.155,0],
        [.21*t,-.171,0],[.198*t,-.184,0],[.148*t,-.185,0]],.0023,zinc,20,6)
    }
    q.cyl(0,-.185,0,.007,.31,small(a.manila),12,[0,0,pi/2])
  })
}

function back(b:Kit,linen:boolean,enamel:Surface){
  for(const s of side){
    b.box(s*.442,1.09,-.397,.041,1.873,.01,round(enamel,.004))
    b.box(s*.526,1.09,-.391,.047,1.867,.022,round(enamel,.003))
    b.box(s*.542,1.093,.366,.016,1.863,.043,round(enamel,.003))
    b.box(s*.537,2.007,0,.027,.042,.714,a.iron)
    b.box(s*.286,2.079,-.056,.343,.05,.344,linen?a.paper:a.manila)
  }
  // Rear coat hook and the worn eye where the hook changes direction.
  const x=linen?.256:.08
  b.box(x,1.217,-.398,.084,.067,.008,round(enamel,.003))
  for(const s of side)screw(b,x+s*.028,1.22,-.394,.0055)
  b.rod(x,1.208,-.394,x,1.208,-.351,.006,dull,8)
  b.rod(x,1.208,-.351,x,1.232,-.341,.006,dull,8)
  b.ball(x,1.232,-.341,.0095,small(dull),8)
  b.print(x,1.274,-.401,.091,.036,touch,0,glaze)
  b.print(linen?-.14:.156,1.75,-.401,.106,.026,rub[linen?0:1],[0,0,linen?.07:-.05],glaze)
  if(linen){
    b.box(-.174,1.472,-.4,.216,.058,.004,round(enamel,.002))
    for(const s of side)b.cyl(-.174+s*.103,1.472,-.397,.003,.002,zinc,8,out)
    b.print(-.174,1.472,-.3973,.198,.049,label('NO WET TOWELS','','#c8c198','#535144',178,44))
    b.print(.228,.172,-.401,.39,.042,rub[1],0,glaze)
  }else{
    b.print(-.174,1.472,-.401,.22,.134,tape,[0,0,-.062],glaze)
  }
  b.print(.096,.151,.081,.315,.136,rub[0],up,glaze)
}

export function locker(b:Kit,id:string){
  const linen=id==='linenLocker'
  const enamel=paint('enamel',linen?0x688372:0x797564,.59,.002)
  const face=paint('enamel',linen?0x9eac9c:0xb6ae92,.51,.0013)
  const body={...paint('paint',linen?0xa0b4a5:0xbbb498,.58,.0016),density:15}
  b.box(0,.063,0,1.217,.126,.912,a.rim)
  b.box(0,.138,0,1.22,.024,.92,body)
  b.box(0,1.16,-.431,1.22,2.02,.058,{...lining,density:16})
  b.block(0,1.16,-.431,1.22,2.02,.058,'back-'+id)
  b.box(0,2.201,0,1.222,.062,.92,enamel)
  b.box(0,2.041,-.012,1.104,.026,.798,lining)
  b.box(0,2.132,.43,1.103,.076,.059,enamel)
  b.print(0,2.132,.4606,.351,.061,label(linen?'LINEN  •  12':'STAFF  •  07','', '#edda92','#433c31',158,32))
  for(const s of side){
    b.box(s*.58,1.16,.027,.06,2.02,.858,body)
    b.block(s*.58,1.16,.025,.06,2.02,.862,'side-'+id)
    b.box(s*.545,1.15,.437,.018,2,.043,a.rim)
    for(const y of pivots)hinge(b,s,y)
    for(const y of [.159,2.093])b.box(s*.034,y,.403,.022,.018,.024,dull)
    shadow(b,s,face)
    b.motion(wardrobeMotion(id,s),q=>leaf(q,s,id,linen,face,enamel))
  }
  back(b,linen,enamel)
  rail(b,linen)
}
