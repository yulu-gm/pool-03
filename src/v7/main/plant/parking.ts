import type { Kit } from '../../shared/kit'
import { graphic, fill, type, line, stain } from '../../../print'
import { api as a, side, pi, small, paint, round, up, out, along, turned, screw, label } from '../craft/shop'
import { charcoal, chalk, taxi, zinc, hazard, plate, lamp, bulkhead, strip, stencilled, stainAt, seep, slabDrain, dot } from './fixtures'
import {wetSystem,reserveRun,parkingLightFeed,grilleFeed,rampLightFeed,rampDuct,rampBays,entryLamp,endLamp} from './overhead'
import {garageAir} from './systems'
import {driveway,rule,dash,chock,cartTrace} from './pavement'
import {post} from './guards'

const shutterFrame = paint('enamel',0x616862,.54)
const wall = paint('concrete',0xa7a498,.67)
const rib = paint('concrete',0x93948b,.74)
const black = small(a.ink)
const postGuard=paint('rubber',0x282a25,.54)
const apron=paint('paint',0xbe842b,.63)
const soffit = paint('concrete',0x787970,.69)
const sign = graphic('B1:screen',448,144,(g,w,h)=>{
  fill(g,'#233534',0,0,w,h)
  type(g,'B1',65,67,92,'#ede5d2',106)
  line(g,'#dacb9f',2,126,15,126,h-15)
  type(g,'ELECTRICAL',286,45,45,'#f0bc54',286)
  type(g,'VIDEO  /  MAIN PANEL',286,90,20,'#d8dbbe',286,'bold monospace')
  line(g,'#d8dbbe',5,146,113,418,113)
  line(g,'#d8dbbe',5,168,104,146,113,168,122)
  stain(g,w,h,.19)
})

function cone(b:Kit,x:number,z:number,spin:number){
  const orange=paint('vinyl',0xd4552c,.57)
  b.group(x,0,z,spin,k=>{
    k.box(0,.021,0,.394,.042,.394,round(postGuard,.009))
    k.block(0,.29,0,.288,.58,.288,'cone')
    turned(k,[0,.041,0],[[.162,0],[.159,.023],[.143,.038],[.042,.565],[.041,.609],[.031,.621],[.022,.621],[.024,.356]],orange,16)
    turned(k,[0,.041,0],[[.094,.297],[.076,.393]],chalk,16)
    turned(k,[0,.041,0],[[.057,.492],[.052,.519]],chalk,16)
    k.cyl(0,.397,0,.025,.006,black,12)
  })
}

function reel(b:Kit,x:number,z:number){
  b.group(x,0,z,pi/2,k=>{
    k.box(0,1.098,.127,.845,1.126,.257,round(a.red,.007))
    k.block(0,1.098,.137,.855,1.134,.28,'hose')
    for(const s of side){
      k.box(.381*s,1.09,.28,.069,1.08,.058,a.red)
      k.box(0,1.09+.505*s,.28,.713,.075,.058,a.red)
      screw(k,s*.381,1.083,.31,.008)
    }
    k.cyl(0,1.137,.273,.303,.046,a.rim,24,out)
    k.cyl(0,1.137,.301,.142,.014,a.red,18,out)
    k.cyl(0,1.137,.317,.035,.029,zinc,12,out)
    k.box(0,1.09,.344,.69,.929,.007,small(a.glass))
    k.print(0,.769,.351,.397,.106,label('FIRE HOSE','','#a23827'),0)
    k.cyl(0,2.53,.093,.041,1.744,a.red,12)
    for(const y of [1.686,3.116])k.cyl(0,y,.093,.054,.064,zinc,10)
    k.box(0,3.116,.028,.109,.089,.067,a.rim)
  })
}

// A ribbed polycarbonate cover with a small hot core. The backing
// remains dark when the associated relay is open.
const lens=graphic('B1:pilot',56,56,(g,w,h)=>{
  const glow=g.createRadialGradient(26,22,2,28,28,27.5)
  glow.addColorStop(0,'#ffffff');glow.addColorStop(.4,'#eeeae7')
  glow.addColorStop(.68,'#b7b3ad');glow.addColorStop(.88,'#888a88')
  glow.addColorStop(1,'#46484b')
  g.beginPath();g.arc(28,28,27,0,2*pi)
  g.clip();g.fillStyle=glow;g.fillRect(0,0,w,h)
  for(let x=2;x<w;x+=5){
    line(g,'#42363768',1.4,x,0,x+.73,h)
    line(g,'#ffffff5e',.84,x+1,0,x+1.72,h)
  }
})
const automatic=label('AUTO','','#282924','#ddd9c4',74,21)

// Rolling curtain. The door rises into a drum behind the head casing. Each
// lath stops inside the housing. Its collider follows the very same travel.
// No hidden second-height panel can intrude into the basin overhead.
function roller(b:Kit){
  b.group(0,0,11.2,pi/2,k=>{
    k.box(0,3.2,0,5.82,.4,.77,shutterFrame)
    k.block(0,3.2,0,5.82,.4,.77,'roller:case')
    k.box(0,3.005,0,5.46,.076,.32,charcoal)
    for(const s of side){
      k.box(s*2.608,1.506,0,.204,3.012,.455,a.iron)
      k.block(s*2.608,1.506,0,.223,3.012,.455,'roller:rail')
      k.box(s*2.488,1.489,0,.057,2.978,.202,a.rim)
      for(const t of side){
        k.box(s*2.607,1.5,.241*t,.173,2.995,.026,a.steel)
        k.group(s*2.607,0,.256*t,t===1?0:pi,f=>{
          for(let i=0;i<4;i++)f.print(0,.218+i*.434,0,.429,.162,hazard,[0,0,pi/2])
          for(const y of [1.898,2.544,2.917])f.cyl(0,y,.003,.014,.011,small(a.iron),6,out)
        })
      }
      k.box(0,3.172,s*.388,5.693,.033,.023,a.rim)
    }
    // Two 134 mm steel end bars keep the cut slab edges from spalling.
    // The 155 mm rubber seal seats on concrete between them, with 3.5 mm
    // clearance on either side. The tyres pass over both flush shoulders.
    const nosing=small(paint('steel',0x716d61,.396,.0012))
    for(const s of side)for(const n of [-1,0,1]){
      const centre=n*1.633,offset=s*.148
      k.box(centre,.00265,offset,1.629,.0053,.134,nosing)
      for(const t of side){
        k.box(centre,.00591,offset+t*.039,1.619,.00122,.0024,charcoal)
        for(const q of [.258,.732]){
          k.cyl(centre+t*q,.00568,offset,.011,.00076,small(a.iron),12)
          k.cyl(centre+t*q,.00623,offset,.005,.00044,charcoal,6)
        }
      }
    }
    const travel=3.028,pitch=.137
    for(let i=0;i<21;i++){
      const y=.113+i*pitch
      k.motion({key:'power',move:[0,travel,0],clip:(travel+.006*i-y)/travel},m=>{
        m.box(0,y+pitch*.5,0,4.972,pitch,.072,paint('steel',0xbcc0b6,.49))
        m.box(0,y,0,4.982,.023,.097,zinc)
        m.box(0,y+.039,0,4.982,.009,.078,small(a.iron))
        if(i%3===0)for(const s of side)for(const t of side)
          m.cyl(s*2.392,y+.091,t*.038,.012,.008,small(a.iron),6,out)
        m.block(0,y+pitch*.5,0,4.987,pitch,.126,'roller:lath')
      })
    }
    k.motion({key:'power',move:[0,travel,0],clip:1.543/travel},m=>{
      for(const t of side)m.print(0,1.63,t*.052,1.146,.242,
        label('KEEP CLEAR','AUTOMATIC SHUTTER','#ddaf4d','#25231f'),t===1?0:pi)
    })
    k.motion({key:'power',move:[0,travel,0]},m=>{
      m.box(0,.078,0,4.986,.116,.169,taxi)
      m.box(0,.021,0,4.98,.042,.155,charcoal)
      m.block(0,.069,0,4.987,.138,.174,'roller:seal')
    })
    // The two pilot-light boxes are wired to the curtain motor head.
    // There is no player switch here. Power comes from the B1 panel.
    for(const s of side)k.group(2.825,1.396,s*.1,s===1?0:pi,f=>{
      f.box(0,0,.063,.152,.326,.126,round(shutterFrame,.007))
      f.box(0,0,.128,.141,.317,.009,a.iron)
      f.box(0,0,.134,.135,.31,.005,shutterFrame)
      for(const t of side)for(const u of side)screw(f,.051*t,.138*u,.137,.006)
      f.print(0,.125,.1375,.079,.022,automatic)
      for(const t of side){
        const y=t*.056
        f.cyl(0,y,.14,.049,.012,charcoal,16,out)
        f.cyl(0,y,.149,.044,.014,zinc,16,out)
        f.cyl(0,y,.157,.04,.008,black,16,out)
        f.cyl(0,y,.164,.035,.014,small(paint('enamel',t===1?0x6a3224:0x225436,.278)),20,out)
      }
      f.cyl(0,.184,.049,.024,.045,zinc,8)
      f.cyl(0,.895,.049,.014,1.427,small(a.iron),8)
      for(const y of [.466,1.302]){
        f.box(0,y,.018,.079,.031,.036,a.iron)
        f.cyl(0,y,.049,.021,.034,zinc,8)
      }
      if(s<0){
        f.box(0,.988,.044,.114,.121,.088,shutterFrame)
        f.cyl(-.132,.988,.044,.013,.264,small(a.iron),8,along)
        f.cyl(-.264,.916,.044,.013,.146,small(a.iron),8)
        f.box(-.264,.988,.044,.054,.054,.063,a.iron)
      }
    })
    // Pilot outputs use the mechanical relay's state. The room light
    // multiplier keeps a little tungsten in standby. Sharing it here would
    // suggest that the closed curtain shows two permissive signals.
    for(const t of side)k.motion({key:'power',hide:t>0,show:t<0},m=>{
      const light=t>0?dot(0xff7717,.88):dot(0x74f59b,1.02)
      for(const s of side)m.print(2.825,1.396+t*.056,s*.273,.069,.069,lens,s>0?0:pi,light)
    })
  })
  plate(b,-.392,3.286,11.2,-pi/2,1.848,.192,'LOADING    /    WEST MALL','','J',false,true)
  bulkhead(b,-.106,2.15,8.11,-pi/2,.32)
  for(const z of [8.24,14.16]){
    b.cyl(-.601,.493,z,.092,.894,apron,16)
    b.block(-.601,.486,z,.187,.972,.187,'roller:guard')
    b.cyl(-.601,.75,z,.093,.185,charcoal,16)
    b.cyl(-.601,.023,z,.158,.046,a.iron,16)
    b.cyl(-.601,.955,z,.093,.03,a.steel,16)
    for(const s of side)for(const t of side){
      b.cyl(-.601+s*.088,.049,z+t*.088,.018,.006,zinc,10)
      b.cyl(-.601+s*.088,.06,z+t*.088,.012,.016,small(a.oxide),6)
    }
  }
}

// A hooded emergency strip covers the electrical sign on the blind
// approach from C. Its two cantilevers bear on the back of the screen.
function boardLight(b:Kit,x:number){
  b.group(x,2.994,.35,pi/2,k=>{
    const shell=round(a.sage,.002)
    for(const s of side){
      k.box(s*.386,0,.017,.118,.146,.034,shell)
      k.box(s*.386,.018,.197,.041,.049,.326,shell)
      screw(k,s*.386,-.048,.034,.008)
      screw(k,s*.386,.057,.034,.008)
      k.box(s*.596,-.035,.406,.024,.057,.092,shell)
    }
    k.box(0,.018,.412,1.216,.049,.104,shell)
    k.box(0,-.023,.412,1.168,.033,.068,lamp(7,0xffc67c,2.39))
    k.box(0,-.035,.458,1.216,.057,.012,shell)
    k.box(0,-.032,.366,1.168,.051,.012,shell)
    k.light({x:0,y:-.0405,z:.412,w:1.168,d:.068,color:0xffc67c,
      power:.528,circuit:7,id:'board-opal'})
  })
}

function notice(b:Kit){
  // This partition is deliberately offset from the pipe doorway. It blocks
  // the long C sightline but leaves both ends walkable as in the survey.
  b.box(-2.41,1.55,.35,.29,3.1,6.6,wall)
  b.block(-2.41,1.55,.35,.353,3.1,6.6,'bay:screen')
  b.box(-2.41,3.115,.35,.335,.033,6.64,a.rim)
  for(const s of side){
    const x=-2.41+s*.145
    b.box(x+s*.009,.465,.35,.018,.752,6.596,apron)
    b.box(x+s*.013,.877,.35,.026,.081,6.6,a.rim)
    b.box(x+s*.022,2.264,.35,.044,.687,2.228,a.iron)
    b.print(x+s*.046,2.264,.35,2.193,.665,sign,s*pi/2)
    if(s>0)boardLight(b,x)
    else bulkhead(b,x,2.788,.35,-pi/2,.48)
    for(const z of [-2.794,3.496])b.box(x+s*.018,1.535,z,.039,3.07,.094,a.steel)
  }
  b.box(-2.41,.445,3.659,.297,.89,.017,postGuard)
  for(let i=0;i<3;i++)b.print(-2.41,.151+i*.292,3.669,.295,.29,hazard)
  // The visitor following the orange lead back from the breaker sees
  // a blank return, then parking columns C1–C4. Distinguish stair C
  // from the parking bays on both approaches to the blind turn.
  plate(b,-2.557,1.383,2.226,-pi/2,1.857,.391,'STAIR C    →','PIPE GALLERY','02',true)
  b.group(-2.41,2.513,3.65,0,k=>{
    k.box(0,0,.008,.242,.437,.016,a.iron)
    for(const t of side){
      k.box(.244,t*.096,.036,1.433,.039,.04,a.iron)
      for(const u of side)k.cyl(.081*u,t*.183,.024,.015,.016,zinc,6,out)
      k.box(.244,t*.096,.058,1.431,.039,.005,black)
    }
    plate(k,.244,0,.0605,0,1.566,.328,'STAIR C    →','','02',true)
  })
  seep(b,-2.557,3.09,2.424,-pi/2,.424,1.857,1)
  plate(b,-2.263,1.376,2.243,pi/2,1.982,.402,'←    MAIN PANEL','B1   •   RECORDER','',true,true)
  cartTrace(b)
  slabDrain(b,'bay',0)

  // Stop the hydraulic-room cut at its stainless sill plate.
  b.box(0,.00273,.35,.429,.00546,2.901,small(paint('steel',0x7b786b,.498,.0014)))
  for(const s of side){
    for(const v of [.021,.043,.065,.087])
      b.box(s*v,.00589,.35,.002,.00086,2.866,small(a.iron))
    for(const z of [-.916,-.114,.814,1.616]){
      b.cyl(.162*s,.00582,z,.011,.00072,small(a.iron),14)
      b.cyl(.162*s,.00637,z,.005,.00038,charcoal,6)
    }
  }
  b.box(0,3.07,.35,.284,.66,3.2,rib)
  b.block(0,3.07,.35,.284,.66,3.2,'bay:lintel')
  for(const s of side){
    b.box(0,1.38,.35+1.528*s,.312,2.76,.144,shutterFrame)
    b.block(0,1.38,.35+1.528*s,.312,2.76,.144,'bay:reveal')
    plate(b,s*.144,3.022,.35,s*pi/2,1.908,.354,s===1?'PARKING':'PIPE GALLERY',s===1?'LOADING  /  ELECTRICAL':'STAIR   C',s>0?'B1':'02')
  }
}

export function carPark(b:Kit){
  const rows=[-1.05,3.15,8.11,12.91]
  for(let i=0;i<4;i++){
    const x=-22.5+5.14*i
    rows.forEach((z,j)=>post(b,x,z,i,j))
    b.box(x,3.217,5.575,.463,.366,21.45,rib)
    const off=x+2.529
    const lamps=[-2.954,[4.307,5.85,5.85,6.476][i],10.568,14.596].filter(z=>i!==2||z!==10.568)
    parkingLightFeed(b,off,i===0?lamps.filter((_,j)=>j!==1):lamps)
    // Separate relamping dates by parking row. The rear row receives
    // spill from the loading door. Preserve a dark interval between C3
    // and the permanently lit return to the emergency breaker.
    const light=[[.616,.544,.216,.687],[.172,.857,.414,.167],[.401,.18,.721],[.934,.825,.191,.465]][i]
    for(const [j,z] of lamps.entries()){
      const sideGlass=i<2?j===1:i===2?j===2:j<2
      const grille=i===0&&j===1,lamp=grille?-23.947:off
      if(grille)grilleFeed(b,lamp,z)
      const color=i===2&&j===2?0xe3ebd4:grille?0xc0dbe3:i%2?0xaddfea:0xffcb8f
      strip(b,lamp,z,false,light[j],color,2.848,3.4,{diffuse:i===0||i===3||z<0||i===1&&j===1,sideGlass})
    }
  }
  // Expansion joints in the concrete have rubber inserts, separated from
  // the painted stall lines and interrupted by the bases of the piers.
  for(const z of [.969,6.215,10.795,15.619])
    b.box(-12.911,.00062,z,25.45,.00124,.014,charcoal)
  for(let i=0;i<7;i++){
    const x=-23.35+2.88*i
    rule(b,x)
    if(i<6){
      const u=x+1.44
      chock(b,u,13.956,i)
      b.print(u,.0039,9.625,.61,.462,stencilled(String(i+21)),up)
      if(i===1||i===2||i===4)stainAt(b,u+(i===1?.087:-.114),i===1?12.699:11.915,i===4?1.489:1.018,i===4?.993:1.438,i===4?0:i)
    }
  }
  wetSystem(b)
  for(const s of side){
    // Keep both curb faces in their surveyed positions. The backs butt
    // the inner face of each wall, including the deeper north partition.
    const wallZ=s>0?16.3:-5.15,face=5.6+s*10.584
    const z=(wallZ+face)/2,depth=Math.abs(face-wallZ)
    const runs=s>0?[[-25.65,-.1]]:[[-25.65,-14.1],[-11.7,-.1]]
    for(const [lo,hi] of runs)b.box((lo+hi)/2,.105,z,hi-lo,.21,depth,rib)
  }
  b.box(-25.588,.1025,5.6,.124,.205,21.168,rib)
  b.box(-25.644,1.075,5.6,.012,.476,21.407,apron)
  reel(b,-25.65,-1.76)
  bulkhead(b,-25.651,2.394,-2.72,pi/2,.327)
  bulkhead(b,-25.651,2.394,9.145,pi/2,.48)
  bulkhead(b,-12.9,3.145,-5.148,0,.63)
  plate(b,-12.9,2.766,-5.148,0,2.057,.351,'ELECTRICAL','RECORDING CIRCUIT','B1',true,true)
  reserveRun(b)
  for(const x of [-21.281,-5.209])bulkhead(b,x,2.509,16.299,pi,.39)
  plate(b,-12.91,1.951,16.298,pi,2.674,.704,'VISITOR PARKING','TWO HOUR LIMIT','B1')
  seep(b,-19.742,3.393,16.297,pi,1.043,2.109)
  cone(b,-22.111,13.601,.192)
  cone(b,-3.577,6.587,-.22)
  cone(b,-3.364,7.23,.441)
  cone(b,-3.916,6.869,.02)
  notice(b)
  roller(b)
}

export function loading(b:Kit){
  for(const [i,{column:x,lamp}] of rampBays.entries()){
    b.box(x,3.217,11.175,.435,.366,10.25,rib)
    for(const s of side)post(b,x,11.2+3.46*s,i,s+1,true)
    // The first pair of loading bays was relamped with wide opals.
    // Preserve the low-contrast approach to J beyond the third rib.
    const color=[0xbce2e8,0xffddb0,0xffdda9,0xd3eadc][i]
    strip(b,lamp,11.2,true,[.978,.175,.718,.342][i],color,2.848,3.4,{diffuse:i<2})
  }
  strip(b,entryLamp,11.2,true,.44,0xffdf9e)
  strip(b,endLamp,11.2,true,.636,0xe2efee)
  for(const s of side){
    for(let j=0;j<12;j++)
      dash(b,2.4+j*1.86,11.2+s*1.24,j)
    const z=s<0?6.05:16.3
    b.box(12.899,.112,z-s*.085,25.477,.224,.171,soffit)
    b.box(12.899,1.373,z-s*.008,25.477,.286,.016,apron)
    for(let j=0;j<4;j++){
      const x=2.929+j*6.077
      // An older pair on the exhaust side has cloudy lenses.
      // The wash fades before the third pier, then returns at J.
      const watts=(s<0?[.148,.091,.084,.171]:[.191,.151,.224,.123])[j]
      bulkhead(b,x,2.36,z,s<0?0:pi,watts,4.2*watts/.17)
      b.box(x,2.917,z-s*.017,.035,.966,.038,a.iron)
    }
    rampDuct(b,z,-s)
  }
  rampLightFeed(b)
  driveway(b)
  garageAir(b)
  stainAt(b,14.21,10.558,1.023,.78,4)
  slabDrain(b,'ramp',0)
  slabDrain(b,'ramp',1)
  seep(b,12.489,2.562,16.298,pi,1.13,1.796)
  plate(b,25.649,2.868,11.2,-pi/2,2.012,.398,'WEST ENTRANCE','DEPARTMENT STORE','J',false,true)
  b.print(25.644,1.76,8.013,1.495,1.264,stencilled('J',138),-pi/2)
  for(const z of [9.334,13.067])bulkhead(b,25.648,2.11,z,-pi/2,.185)
}
