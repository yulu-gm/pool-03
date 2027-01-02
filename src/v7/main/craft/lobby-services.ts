import { LatheGeometry, Vector2, Float32BufferAttribute } from 'three'
import type { Kit, Surface } from '../../shared/kit'
import { graphic, fill, border, line, type, stain } from '../../../print'
import { api as a, paint, out, pi, side, small, screw, ring, turned, tube, skin, rng } from './shop'
import { rub, glaze } from './occupation/wear'

const oxide=paint('enamel',0x834639,.52)
const duct=small(paint('enamel',0xbdb9a5,.59))
const galvanised=small(paint('steel',0x8c8c7e,.55))
const fascia=small(paint('enamel',0xa5a28e,.47))
const lensGray=small(paint('plastic',0x44413c,.41))

// A cable riser carries a strap at each third of the length. The broad
// foot is tapped into a metal frame or shielded expansion socket.
function clip(b:Kit,x:number,y:number,z:number,base:number,r=.01){
  const d=z-base-.67*r
  b.box(x,y,base+d/2+.0009,r*1.79,.026,d-.0018,galvanised)
  b.cyl(x,y,z,r+.0022,.021,galvanised,14)
  b.box(x-.022,y,base+.001,.049,.021,.002,galvanised)
  screw(b,x-.035,y,base+.002,.0043,a.iron)
}

// Both returns are 24 × 48 in. The supply occupies the nearer 24 × 24.
// The frame and dark plenum underside are already in structure/ceiling.
// Fill the two empty openings with a louver pack and a four-way diffuser.
function grilles(k:Kit){
  const x=1.2192,returnZ=1.2192,feedZ=-1.5242
  const sideWall=small(a.iron),lip=small(a.steel)
  for(const s of side){
    k.box(-x+s*.269,3.111,returnZ,.015,.027,1.156,duct)
    k.box(-x,3.113,returnZ+s*.57,.517,.024,.016,fascia)
    k.box(-x+s*.148,3.11,returnZ,.006,.028,1.127,sideWall)
    for(const t of side){
      k.cyl(-x+s*.269,3.097,returnZ+t*.521,.004,.003,sideWall,7)
      k.cyl(x+s*.272,3.126,feedZ+t*.272,.004,.008,sideWall,7)
    }
  }
  // Each blade has a downturned rolled edge. A shallow tilt masks most
  // of the black lining from the main corridor but leaves air gaps.
  const random=rng(1917)
  for(let j=0;j<25;j++){
    const z=returnZ+(j-12)*.0448
    const tilt=.61+(j===19?.119:0)
    k.box(-x,3.109,z,.52,.029,.016,random()<.18?duct:fascia,[tilt,0,0])
    k.box(-x,3.093,z-.0042,.516,.004,.008,j%3?galvanised:lip)
  }
  for(let i=0;i<4;i++){
    const y=3.116-i*.0096,w=.526-i*.108
    k.box(x,y,feedZ,w,.014,w,i>2?fascia:duct)
    if(i!==3)k.box(x,y-.008,feedZ,w-.041,.005,w-.041,sideWall)
  }
  k.cyl(x,3.076,feedZ,.014,.009,lip,12)
  k.cyl(x,3.07,feedZ,.005,.003,sideWall,9)
}

function sprinkler(b:Kit,x:number,z:number){
  const brass=small(a.brass),arm=small(a.steel)
  b.cyl(x,3.144,z,.051,.013,duct,16)
  b.cyl(x,3.13,z,.026,.018,arm,12)
  b.cyl(x,3.102,z,.005,.039,small(a.red),9)
  for(const s of side)b.rod(x+s*.018,3.128,z,x+s*.008,3.081,z,.0034,brass,6)
  b.cyl(x,3.081,z,.021,.003,brass,14)
  b.cyl(x,3.078,z,.006,.003,arm,7)
}

// Pick up the omitted cross-runners and latches on the exact office
// grid without changing the area, ballast or position of any lamp.
export function lobbyCeiling(b:Kit,west:boolean){
  const bay=.6096,axis=west?-24.9:0,z=west?1.2:10.8,span=west?6:5
  b.group(axis,0,z,0,k=>{
    const h=4.8-.17,w=west?6:5.7
    for(let i=-11;i<=10;i++){
      const x=(i+.5)*bay
      if(i%2&&Math.abs(x)<w-.222)k.box(x,3.14685,0,.022,.0063,h*2-.014,duct)
    }
    for(const t of [-span,0,span])for(const row of [-2,0,2]){
      if(t&&row===0)continue
      for(const s of side){
        const x=t*bay,z=row*bay*2+s*.399
        k.box(x+.276,3.0732,z,.025,.008,.069,galvanised)
        k.box(x+.277,3.0684,z,.015,.003,.037,small(a.iron))
        k.rod(x-.274,3.077,z-.071,x-.274,3.077,z+.071,.0059,galvanised,8)
      }
    }
    grilles(k)
    for(const s of side)sprinkler(k,4*bay*s,.329)
    // The sheet-metal access hatch occupies a half bay. The concealed
    // section of conduit is reached by two captive slotted screws.
    const x=(west?-7:3)*bay,Z=west?-bay*1.5:bay*1.5
    k.box(x,3.146,Z,.581,.009,.574,fascia)
    k.box(x,3.141,Z,.566,.005,.559,small(a.iron))
    k.box(x,3.1355,Z,.554,.008,.547,duct)
    for(const s of side){
      k.cyl(x+.238*s,3.13,Z-.222,.014,.005,galvanised,13)
      k.box(x+.238*s,3.127,Z-.222,.021,.0015,.003,small(a.rim),s*.31)
      k.rod(x+.229*s,3.132,Z+.268,x+.113*s,3.132,Z+.268,.005,galvanised,8)
    }
  })
}

const gongTag=graphic('west:24V',177,78,(g,w,h)=>{
  fill(g,'#b69e73',0,0,w,h);border(g,'#504235',3,3,w-6,h-6,1.5)
  type(g,'SIGNAL  BELL',w/2,19,18,'#50392e',w-19)
  type(g,'24 V    •    D.C.',w/2,40,15,'#44372b',w-23,'bold monospace')
  line(g,'#644335',1,11,52,w-11,52)
  type(g,'REMOTE  TEST',w/2,63,13,'#4f332a',w-18,'bold monospace')
  stain(g,w,h,.167)
})

// Keep the original west lure position in plan. Shorten the hanging
// stem to clear the pool legend from eye level down the main corridor.
// The striker runs over the rolled return, just short of the skirt.
export function westBell(b:Kit){
  b.group(-29,2.5,1.2,pi/2,k=>{
    const steel=small(a.steel)
    k.box(0,.646,0,.296,.008,.225,small(a.rim))
    k.box(0,.624,0,.286,.043,.21,a.iron)
    k.box(0,.602,0,.254,.008,.181,galvanised)
    for(const s of side)for(const t of side)k.cyl(.112*s,.595,.072*t,.007,.007,steel,7)
    const rise=.311
    k.cyl(0,.381+rise*.5,0,.018,.475-rise,a.steel,14)
    for(const y of [.573,.203+rise]){
      k.cyl(0,y,0,.027,.024,galvanised,13)
      k.cyl(0,y+.02,0,.033,.018,small(a.iron),6)
    }
    k.group(0,rise,0,0,k=>{
      k.cyl(0,.17,0,.034,.067,a.iron,13)
      skin(k,[0,.012,0],[[.222,.285,.021,-.048],[.249,.309,.024,-.039],[.249,.309,.024,.038],
        [.239,.303,.021,.047]],a.rim,0,3)
      skin(k,[0,.012,0],[[.249,.309,.024,-.029],[.253,.314,.024,-.023],[.25,.31,.024,-.018]],galvanised,0,3,false)
      k.group(0,0,0,pi,q=>{
        q.box(0,.027,.049,.206,.117,.003,galvanised)
        q.print(0,.027,.051,.19,.089,gongTag)
        for(const s of side){
          screw(q,.095*s,.123,.048,.006)
          screw(q,.095*s,-.097,.048,.006)
          for(let j=0;j<3;j++)q.box(.052*s,-.059-j*.014,.049,.069,.004,.004,small(a.black))
        }
      })
      k.cyl(0,0,.066,.043,.052,a.iron,17,out)
      turned(k,[0,0,.049],[[.144,.005],[.148,.006],[.150,.009],[.151,.038],[.149,.054],[.145,.064],
        [.128,.077],[.094,.085],[.052,.089],[.033,.09],[.029,.086],[.018,.086]],paint('enamel',0x852d22,.43),36,out)
      ring(k,[0,0,.056],.149,.0022,oxide,0,36)
      k.cyl(0,0,.138,.022,.01,small(a.iron),22,out)
      k.cyl(0,0,.145,.018,.005,small(a.brass),22,out)
      k.cyl(0,0,.154,.014,.017,galvanised,6,out)
      k.cyl(0,0,.163,.006,.003,small(a.rim),12,out)
      k.box(.138,.014,-.004,.034,.068,.043,oxide)
      k.cyl(.154,.018,-.004,.014,.014,galvanised,9,[0,0,pi/2])
      k.rod(.152,.018,.006,.182,.026,.069,.005,galvanised,8)
      k.ball(.177,.028,.073,.017,small(a.nickel),13)
      k.cyl(.13,.018,.021,.0049,.011,small(a.iron),9,out)
      // The hammer chips the old lacquer only along a short arc.
      for(const [t,r]of [[.116,.0034],[.149,.0026],[.213,.0019]]){
        k.ball(.149*Math.cos(t),.149*Math.sin(t),.096,r,small(a.oxide),7)
      }
    })
    // Concealed raceway entry, inside the ceiling box.
    k.rod(0,.624,-.105,0,.624,-.128,.024,small(a.iron),6)
    k.rod(0,.624,-.128,0,.624,-.14,.016,galvanised,12)
    tube(k,[[0,.624,-.138],[0,.624,-.193],[0,.615,-.228],[0,.588,-.257],[0,.574,-.288],[0,.572,-.333]],
      .0111,galvanised,12,8)
  })
}

const remote=graphic('west:remote',173,62,(g,w,h)=>{
  fill(g,'#cfc5ac',0,0,w,h)
  type(g,'WEST  BELL',w/2,17,18,'#633631',w-18)
  type(g,'24V   /   JB-A2',w/2,42,15,'#333331',w-12,'bold monospace')
  stain(g,w,h,.19)
})
// Positive Z faces the lobby. The box sits on the actual inner face
// of the 300 mm perimeter wall and feeds the bell with one bent run.
export function callJunction(b:Kit){
  const x=1.558
  b.group(x,1.599,.15,0,k=>{
    skin(k,[0,0,0],[[.193,.255,.012,0],[.207,.269,.012,.011],[.207,.269,.012,.073]],oxide,0,3)
    k.box(0,0,.079,.191,.25,.013,small(a.rim))
    skin(k,[0,0,0],[[.218,.276,.011,.082],[.216,.274,.014,.091],[.204,.262,.013,.096]],oxide,0,3)
    k.box(0,.019,.097,.153,.061,.003,a.rim)
    k.print(0,.019,.0991,.147,.054,remote)
    for(const s of side)for(const t of side)screw(k,s*.081,t*.113,.096,.0057,a.iron)
    for(const p of side){
      k.cyl(.063*p,-.068,.098,.016,.005,small(a.rim),13,out)
      k.cyl(.063*p,-.068,.102,.014,.006,small(a.iron),13,out)
    }
    k.print(.005,-.085,.0968,.074,.031,rub[0],0,glaze)
  })
  for(const h of [1.748,2.251,2.851]){
    if(h<2){
      b.cyl(x,h,.187,.023,.032,small(a.iron),6)
      b.cyl(x,h+.017,.187,.017,.021,galvanised,13)
    }else clip(b,x,h,.187,.15)
  }
  b.rod(x,1.762,.187,x,2.966,.187,.0111,galvanised,12)
  tube(b,[[x,2.966,.187],[x,3.002,.187],[x-.015,3.042,.187],[x-.041,3.064,.187],[x-.077,3.072,.187],[x-.125,3.072,.187]],.0111,galvanised,12,9)
  b.rod(x-.125,3.072,.187,.099,3.072,.187,.0111,galvanised,12)
  tube(b,[[.099,3.072,.187],[.066,3.072,.187],[.03,3.072,.210],[.006,3.072,.242],[0,3.072,.276],[0,3.072,.326]],.0111,galvanised,12,9)
  b.rod(0,3.072,.326,0,3.072,1.57,.0111,galvanised,12)
  for(const d of [.636,1.247]){
    b.cyl(0,3.073,d,.0133,.023,small(a.iron),13,out)
    b.box(0,3.105,d,.011,.066,.021,galvanised)
    b.box(0,3.143,d,.083,.013,.047,galvanised)
    for(const s of side)b.cyl(.03*s,3.135,d,.005,.008,small(a.iron),6)
  }
  for(const u of [.49,1.319]){
    b.cyl(u,3.072,.187,.0133,.024,small(a.iron),13,[0,0,pi/2])
    b.box(u,3.072,.168,.023,.024,.036,galvanised)
  }
}

const relayLabel=graphic('rear:return',242,184,(g,w,h)=>{
  const dark='#282c28',white='#dfd7ba'
  fill(g,dark,0,0,w,h);border(g,'#978b6f',3,3,w-6,h-6,1.5)
  type(g,'06   EXCHANGE',w/2,23,21,white,w-32)
  line(g,'#b2a989',1.3,17,42,w-17,42)
  for(const [j,s]of ['LINE OPEN','ON LINE'].entries())type(g,s,152,76+j*66,17,white,145,'bold monospace')
  stain(g,w,h,.115)
})
const testTag=graphic('rear:ticket',182,59,(g,w,h)=>{
  fill(g,'#d7bf85',0,0,w,h)
  type(g,'CHECKED   7-17',w/2,27,28,'#33415a',w-10,'pen:dan')
  stain(g,w,h,.193)
})

// Moulded rings refract the filament through a tinted bull's-eye.
// Store intensity in vertex colours to avoid an extra lamp pass.
function pilotGlass(){
  const cross=[[.024,0,.32],[.024,.003,.52],[.023,.008,.68],[.022,.011,.82],
    [.0213,.0117,.41],[.021,.013,.95],[.019,.015,.82],[.017,.016,.55],
    [.016,.0175,.95],[.013,.0184,.9],[.0107,.019,.74],[.0098,.0197,.98],
    [.006,.0207,1],[0,.021,1]]
  const g=new LatheGeometry(cross.map(([r,y])=>new Vector2(r,y)),20),colors=[]
  for(let i=0;i<g.attributes.position.count;i++){
    const shade=cross[i%cross.length][2]
    colors.push(shade,shade,shade)
  }
  g.setAttribute('color',new Float32BufferAttribute(colors,3))
  return g
}

// A sealed annunciator without a player control. The two lenses share the
// exact detent of the E landing shutter, including an old save and a fold.
export function returnPilot(k:Kit){
  const X=2.189,z=.117
  const panel=paint('enamel',0x707361,.43)
  k.group(X,1.523,z,0,b=>{
    skin(b,[0,0,0],[[.393,.372,.02,0],[.398,.38,.019,.007],[.398,.38,.018,.052],
      [.39,.374,.016,.058]],panel,0,3)
    b.box(0,0,.059,.372,.344,.005,lensGray)
    b.box(0,.021,.064,.36,.271,.009,small(a.iron))
    b.print(0,.021,.069,.351,.262,relayLabel)
    for(const s of side)for(const t of side)screw(b,s*.172,t*.16,.0615,.0056,a.iron)
    for(const [i,Y]of [.043,-.051].entries()){
      const x=-.117
      b.cyl(x,Y,.072,.036,.008,small(a.steel),22,out)
      b.cyl(x,Y,.078,.032,.009,small(a.blacktop),24,out)
      b.cyl(x,Y,.084,.026,.006,galvanised,22,out)
      ring(b,[x,Y,.089],.024,.00074,small(i?paint('plastic',0x557854):paint('plastic',0x853930)),0,20)
    }
    for(const state of [false,true])b.motion({key:'E',show:state,hide:!state},q=>{
      for(const [i,Y]of [.043,-.051].entries()){
        const lit=i?{...small(paint('led',0x96d988,.43)),circuit:9,emit:1.35}:{...small(paint('led',0xff5e30,.41)),circuit:9,emit:1.67}
        const dark=small(paint('plastic',i?0x375443:0x72271f,.31))
        const lens:Surface=state===!!i?lit:dark
        q.mesh(pilotGlass(),-.117,Y,.087,lens,out)
      }
    })
    b.print(.035,-.139,.0623,.15,.043,testTag,[0,0,-.041])
    b.print(-.094,-.142,.0621,.072,.027,rub[1],0,glaze)
    b.cyl(0,-.191,.036,.02,.019,small(a.iron),6)
    b.cyl(0,-.21,.036,.016,.024,galvanised,15)
  })
  k.rod(X,.155,.153,X,1.313,.153,.01,galvanised,12)
  for(const h of [.263,.579,1.261])clip(k,X,h,.153,z)
  k.cyl(X,.158,.147,.016,.027,galvanised,10)
  k.cyl(X,.172,.153,.019,.035,small(a.iron),6)
  k.box(X,.101,.142,.082,.091,.026,galvanised)
  for(const s of side)screw(k,X+s*.027,.096,.155,.0046,a.iron)
}
