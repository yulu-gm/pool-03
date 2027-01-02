import { type Joinery, type V, type Kind, k, unit, random } from '../../../../galleria/kit.ts'
import { type Survey, obstacle } from '../../../shared/space.ts'
import { brass, oxide, iron, walnut, sides, felt } from './terraces.ts'
import { exitFace } from '../shell/signs.ts'

const baffle=0x546268, slate=0x5b6d73, inner=0x414c53, red=0x872931, crimson=0x993e41
const glow=0xffcb84

// Folds hang from a fixed track. The greater amplitude and slightly
// changing gather towards the floor let the nap of the cloth turn in the
// light. Gold stitching follows the hems, including around the returns.
function drape(g:Joinery,left:number,right:number,base:number,top:number,track:number,
               count:number,tint:number,kind:Kind,hem:boolean) {
  const w=right-left
  const steps=count*8
  const line=(n:number,y:number):[V,V]=>{
    const drop=1-(y-base)/(top-base), t=n/steps
    const a=Math.PI*2*count*t+.23*Math.sin(15*t)*drop+.18*Math.sin(31*t+drop*2)
    const r=w/count*(.212+drop*.092)
    const z=track+r*(Math.sin(a)+.097*Math.sin(2*a))+.039*Math.sin(17*t)*drop
    const x=left+w*t
    return [[x,y+.005*drop*Math.cos(13*t),z],unit([-r*Math.PI*2*count/w*(Math.cos(a)+.194*Math.cos(a*2)),.018,1])]
  }
  const seams=hem?[base,base+.081,base+.096,base+.119,base+.16,(top+base)*.5,top-.16,top]:
    [base,base+.109,(base+top)*.5,top]
  for(let i=1;i<seams.length;i++) {
    const trim=hem && (i===2 || i===4)
    for(let j=0;j<steps;j++){
      const [a,u]=line(j,seams[i-1]),[b,v]=line(j+1,seams[i-1])
      const [c,p]=line(j+1,seams[i]),[d,q]=line(j,seams[i])
      g.panel(a,b,c,d,trim?0xd9ad66:tint,trim?k.twill:kind,[u,v,p,q])
    }
  }
}

// The two wide-range screen speakers sit on carpeted plinths on the
// apron. The lower vents and driver rings show behind a woven grille.
function cabinet(g:Joinery) {
  g.box(0,.232,0,1.116,.464,.498,felt,k.carpet,31)
  g.box(0,.49,0,1.2,.052,.54,iron,k.enamel)
  g.box(0,.946,0,1.16,.86,.51,0x28272b,k.vinyl)
  g.box(0,1.383,0,1.189,.026,.544,iron,k.enamel)
  for (const t of sides) {
    const x=t*.274
    g.rod([x,.963,.254],[x,.963,.266],.225,0x484646,k.rubber,24,.218,true)
    g.rod([x,.963,.266],[x,.963,.27],.177,0x292928,k.cloth,24,.18,true)
    g.rod([x,.963,.269],[x,.963,.274],.074,0x383539,k.vinyl,16,.068,true)
    g.box(x,.642,.261,.382,.071,.015,0x151519,k.paint)
    g.box(t*.561,.946,.271,.024,.839,.035,metal,k.steel)
    for(const v of sides) g.rod([t*.558,.942+v*.368,.287],[t*.558,.942+v*.368,.291],.01,oxide,k.steel,6,.009,true)
  }
  g.front(0,.947,.277,1.095,.823,0x1c1e24,k.grille)
  g.box(0,1.291,.28,.227,.062,.015,iron,k.enamel)
  g.sign('a2:sonic',0,1.291,.289,.192,.047,136,34,k.print)
}
const metal=0x585554

export function stage(g: Joinery,s: Survey) {
  // Surveyed projection plane. The fixed matte stays behind the separate
  // 4:3 travellers and running picture, leaving the full 9.6 m clear.
  g.box(0,3.45,-23.963,10.09,4.38,.231,0x211e21,k.cloth)
  g.box(0,3.45,-23.824,9.624,4.023,.047,0x373437,k.vinyl,62)
  g.front(0,3.45,-23.8,9.6,4,0x525254,k.paint)
  for (const t of sides) {
    g.box(0,3.45+t*2.104,-23.825,9.648,.168,.091,0x1f1c21,k.cloth)
    g.box(t*4.934,3.45,-23.837,.22,4.376,.116,0x201d22,k.cloth)
    g.box(t*4.543,.95,-23.963,.106,.872,.134,iron,k.enamel)
  }
  g.box(0,.233,-23.631,13.44,.466,2.199,0x483943,k.carpet,31)
  g.box(0,.49,-23.631,13.51,.048,2.243,0x38363c,k.carpet)
  g.box(0,.428,-22.519,13.448,.046,.027,walnut,k.wood)
  g.box(0,.46,-22.507,13.456,.012,.016,brass,k.brass)
  g.box(0,.082,-22.523,13.455,.164,.041,iron,k.rubber,31)
  for (let i=-5;i<=5;i++) {
    g.box(i*1.2,.291,-22.522,.018,.249,.026,iron,k.enamel)
    g.front(i*1.2,.29,-22.508,.01,.244,oxide,k.brass)
  }
  s.block(obstacle('film:stage',0,-23.694,13.516,2.392,.514))
  s.block(obstacle('film:mask',0,-23.89,10.1,.24,5.64,1.26))
  // Black scrim below the picture and a pelmet above the aperture.
  drape(g,-5.099,5.099,.527,1.308,-23.94,26,0x292229,k.cloth,false)
  g.box(0,5.737,-23.931,15.012,.14,.202,iron,k.steel)
  g.box(0,5.867,-23.86,15.17,.388,.349,0x473635,k.cloth)
  g.box(0,5.807,-23.679,15.141,.024,.024,brass,k.brass)
  g.box(0,5.725,-23.677,15.141,.041,.034,oxide,k.brass)
  for(const t of sides) {
    const x=t*6.28
    g.place(x,0,-22.201,0,()=>g.detail(6,()=>cabinet(g)))
    s.block(obstacle('film:speaker',x,-22.201,1.205,.586,1.399))
    g.box(x,.266,-22.484,.102,.21,.151,iron,k.enamel)
    g.box(t*6.195,3.131,-24.233,2.813,5.197,.279,0x261c2a,k.cloth)
    g.box(t*7.076,.258,-23.968,.722,.516,.838,0x383337,k.carpet,31)
    s.block(obstacle('film:return',t*7.076,-23.968,.722,.838,.516))
    g.box(t*7.404,3.083,-24.289,.175,5.19,1.222,red,k.cloth)
    s.block(obstacle('film:traveller',t*6.214,-24.283,2.78,1.232,5.73))
    drape(g, t>0?5.04:-7.458,t>0?7.458:-5.04,.528,5.682,-23.898,8,crimson,k.twill,true)
    g.box(t*7.521,3.095,-23.979,.153,5.235,.532,0x432833,k.vinyl)
    g.box(t*7.519,3.099,-23.707,.023,5.188,.018,brass,k.brass)
    // Framed stone pilasters close the sides into the black reveal.
    g.box(t*7.546,.236,-24.234,.275,.472,1.332,iron,k.stone,31)
    s.block(obstacle('film:pilaster',t*7.546,-24.234,.275,1.332,.472))
    g.box(t*7.603,3.072,-24.307,.061,5.201,1.175,walnut,k.wood)
    g.box(t*7.49,5.288,-24.183,.158,.254,.711,iron,k.enamel)
    for (const y of [1.143,4.98]) g.box(t*7.532,y,-23.867,.201,.029,.369,oxide,k.brass)
    for(const p of [5.54,6.91]) {
      g.box(t*p,5.629,-23.575,.331,.104,.273,iron,k.steel)
      g.rod([t*p,5.578,-23.548],[t*p,5.571,-23.548],.088,glow,k.bulb,12,.077,true)
      g.lamp(t*p,5.556,-23.548,0xffb474,.77,.088,2)
    }
  }
}

// A cast brass fan and ribbed opal half-cylinder, fixed to the exposed
// seam of each absorptive wall bay. Its two pools come from the top and
// bottom apertures, so the housing casts a real central shadow.
function fan(g:Joinery,battery:boolean) {
  const m=battery?k.backup:k.bulb
  g.box(0,0,.043,.282,1.104,.089,iron,k.enamel)
  g.box(0,0,.094,.246,1.04,.017,oxide,k.brass)
  for (const t of sides) {
    g.box(t*.145,0,.062,.037,.736,.047,brass,k.brass)
    g.box(t*.175,0,.056,.024,.558,.026,oxide,k.brass)
    g.box(t*.12,0,.103,.012,.964,.012,brass,k.brass)
    g.box(0,t*.414,.141,.261,.064,.127,iron,k.enamel)
    g.box(0,t*.433,.144,.276,.018,.144,brass,k.brass)
    g.rod([0,t*.473,.104],[0,t*.473,.123],.009,metal,k.steel,6,.007,true)
  }
  for (let i=0;i<12;i++) {
    const v=(p:number,y:number,r:number):V=>{
      const a=Math.PI*(p/12-.5)
      return [Math.sin(a)*r,y,Math.cos(a)*r+.122]
    }
    g.panel(v(i,-.381,.112),v(i+1,-.381,.112),v(i+1,.381,.112),v(i,.381,.112),
      i%2===0?glow:0xfbb672,m,undefined,undefined,1.46)
    for (const y of [-.376,-.335,.331,.372]) {
      g.panel(v(i,y-.009,.117),v(i+1,y-.009,.117),v(i+1,y+.009,.117),v(i,y+.009,.117),brass,k.brass)
    }
  }
  for (const u of [-.094,0,.094]) g.box(u,0,.124+Math.sqrt(.115**2-u**2),.009,.745,.01,oxide,k.brass)
  g.lamp(0,-.474,.199,0xffc280,.542,.082,battery?3:1)
  g.lamp(0,.476,.215,0xffce94,.309,.072,0)
}

function grille(g:Joinery,w:number,h:number) {
  g.box(0,0,.033,w,h,.066,iron,k.steel)
  for(const t of sides) g.box(t*(w/2-.012),0,.067,.018,h-.01,.027,oxide,k.brass)
  for(let i=0;i<8;i++) {
    const y=(i-3.5)*h/8
    g.box(0,y,.072,w-.043,.018,.032,metal,k.steel)
  }
}

// Recessed exit circuit. A thin folded rim sits on the cloth panel and
// the louvres stay within the existing dado collision (26.5 mm proud).
// Keep +3 here: -3 describes the long, -Z-facing slits in the stairs.
function pathLight(g:Joinery) {
  g.box(0,0,.004,.227,.156,.008,iron,k.enamel,61)
  g.front(0,0,.009,.17,.117,0xffba67,k.backup,.74)
  for(const t of sides){
    g.box(t*.098,0,.011,.019,.143,.006,oxide,k.brass,61)
    g.front(t*.098,0,.0145,.006,.006,metal,k.steel)
    g.front(t*.098,0,.015,.005,.001,iron,k.rubber)
  }
  for(let i=0;i<4;i++){
    const y=.06-.035*i
    g.panel([-.089,y-.016,.025],[.089,y-.016,.025],[.089,y,.008],[-.089,y,.008],oxide,k.brass)
    g.box(0,y-.018,.024,.178,.004,.002,iron,k.steel)
  }
  g.lamp(0,-.012,.055,0xffbd73,.188,.059,3)
}

// The exit box on the liner carries a separate downlight under its
// lower edge at 2.639 m. Its lip clears the 2.608 m door header.
function exitLight(g:Joinery) {
  g.box(0,2.626,.07,.547,.026,.134,metal,k.enamel,47)
  g.box(0,2.622,.137,.549,.017,.004,oxide,k.brass)
  g.flat(-.232,.232,.084,.133,2.612,0xffc780,k.backup,true,.95)
  for(const t of sides)g.lamp(.116*t,2.597,.119,0xffc780,.54,.031,3)
}

// The flush EXIT reads across the seats. The same stencil faces both
// ways along the aisle on a box fixed to the far end of the lintel.
function exitBlade(g:Joinery) {
  const casing=0x504f46
  // Four anchors and a hollow steel arm for the feed behind the liner.
  g.box(0,0,.006,.15,.284,.012,metal,k.enamel,61)
  for(const x of sides)for(const y of sides)
    g.front(x*.055,y*.112,.013,.012,.012,oxide,k.brass)
  g.box(0,0,.0685,.068,.148,.113,metal,k.steel,60)
  g.box(0,0,.4375,.096,.268,.625,casing,k.enamel)
  for(const t of sides)g.place(0,0,.4375,t*Math.PI/2,()=>{
    exitFace(g,0,.049,.58,.226)
    for(const edge of sides){
      g.box(0,edge*.122,.051,.62,.018,.006,metal,k.steel,61)
      g.box(edge*.3,0,.051,.02,.226,.006,iron,k.enamel,61)
      for(const y of sides)g.front(edge*.3,y*.091,.055,.007,.007,brass,k.brass)
    }
  })
}

export function acoustics(g:Joinery,s:Survey) {
  const rand=random(9911)
  for(const side of sides) {
    for(let n=0;n<8;n++) {
      const z=-22.836+2.21*n
      const highDoor=(n===5||n===6) || (side>0&&n<2)
      const y0=highDoor?3.17:2.064, y1=5.441
      g.place(side*8.9,0,z,-side*Math.PI/2,()=>{
        const c=rand()>.57?baffle:slate, m=(y1+y0)/2, h=y1-y0
        g.box(0,m,.041,2.181,h,.082,inner,k.cloth,61)
        g.box(0,m,.113,1.902,h-.074,.078,c,k.twill)
        for(const t of sides) {
          g.box(t*.982,m,.085,.035,h-.033,.051,walnut,k.wood)
          g.front(t*.98,m,.111,.009,h-.038,brass,k.brass)
          g.box(t*.932,m,.151,.018,h-.097,.016,inner,k.vinyl)
        }
        g.box(0,y0+.058,.116,2.02,.079,.082,walnut,k.wood)
        g.box(0,y0+.078,.159,2.026,.01,.01,oxide,k.brass)
        if(n<5 && !highDoor) g.place(0,3.512,.154,0,()=>g.detail(6,()=>fan(g,n%3===1)))
        else if (n===6) g.place(0,4.565,.154,0,()=>g.detail(6,()=>grille(g,1.614,.505)))
        else if(n===7) g.place(0,3.772,.154,0,()=>g.detail(6,()=>fan(g,true)))
      })
    }
    g.place(side*8.9,0,-11.2,-side*Math.PI/2,()=>exitLight(g))
    g.place(side*8.9,2.806,-10.5,-side*Math.PI/2,()=>g.detail(8,()=>exitBlade(g)))
    const lengths=side<0?[[-24.788,-12.45],[-9.95,-7.226]]:[[-24.788,-22.59],[-20.07,-12.45],[-9.95,-7.226]]
    for(const [a,b] of lengths) {
      const mid=(a+b)/2, w=b-a
      g.place(side*8.9,0,mid,-side*Math.PI/2,()=>{
        g.box(0,.963,.023,w,1.67,.046,inner,k.cloth,61)
        g.box(0,.173,.031,w-.015,.091,.062,metal,k.steel)
        g.box(0,1.74,.036,w-.015,.124,.072,walnut,k.wood)
        g.front(0,1.78,.073,w-.023,.016,brass,k.brass)
        const bays=Math.round(w/.7)
        for(let i=0;i<bays;i++) g.box((i+.5-bays/2)*w/bays,.953,.048,.025,1.43,.012,metal,k.enamel)
        // Clear the metal dividers on the approach to the public exit.
        if(b===-12.45)for(let i=0;i<=6;i+=2)
          g.place(side*(.5-(i+.75)/bays)*w,.407,.046,0,()=>pathLight(g))
      })
      s.block(obstacle('film:dado',side*8.864,mid,.073,w,1.802,.128))
    }
    // Heavy curtains absorb slap echoes off the rear wall. A narrow
    // return at the booth abuts the projecting plaster nib.
    const x=side*5.8
    g.box(x,5.24,-7.193,3.59,.138,.186,iron,k.enamel)
    g.place(x,0,-7.267,Math.PI,()=>drape(g,-1.74,1.74,1.693,5.193,0,13,0x505662,k.cloth,false))
    s.block(obstacle('film:rear',x,-7.22,3.59,.246,5.3,1.65))
    g.place(side*6.01,5.582,-7.103,Math.PI,()=>grille(g,1.412,.382))
  }
}

function can(g:Joinery,x:number,y:number,z:number,power:number,battery:boolean) {
  const tint=battery?0xffbb74:0xffdfae
  g.lathe(x,z,[[y-.063,.093],[y-.064,.142],[y-.058,.158],[y-.03,.158],[y,.132]],oxide,k.brass,14)
  g.lathe(x,z,[[y-.06,.093],[y-.016,.086]],iron,k.enamel,14)
  g.rod([x,y-.025,z],[x,y-.019,z],.092,tint,battery?k.backup:k.bulb,14,.092,true)
  // The emergency circuit keeps its narrow pool. In house-light mode
  // the wider reflectors also catch the backs of the rows ahead.
  g.lamp(x,y-.069,z,tint,power,.096,battery?3:1)
}

export function ceiling(g:Joinery) {
  // The highest surface lies exactly at the original surveyed ceiling.
  // Perimeter coves and the two acoustic cross-baffles are suspended
  // below it, clear of both long-throw projection cones.
  for (let i=0;i<6;i++) g.flat(-8.949,8.949,-24.947+i*2.984,-24.947+(i+1)*2.984,6.2,0x646269,k.ceiling,true)
  for(const t of sides) {
    g.box(t*7.765,5.927,-16,2.268,.546,17.801,0x464346,k.render,47)
    g.box(t*6.62,5.803,-16,.092,.327,17.8,walnut,k.wood)
    g.box(t*6.561,5.733,-16,.029,.021,17.799,brass,k.brass)
    g.box(t*6.612,5.625,-16,.194,.036,17.791,iron,k.enamel)
    g.box(t*8.77,5.636,-16,.252,.069,17.798,oxide,k.brass)
    for(let i=0;i<6;i++) {
      const z=-22.78+i*2.69
      g.place(t*6.574,5.998,z,-t*Math.PI/2,()=>{
        g.box(0,0,-.015,2.685,.193,.147,iron,k.steel)
        g.front(0,.036,.06,2.644,.052,0xffb872,k.bulb,.53)
        // Integrate the 2.644 m opal strip in thirds along the local
        // rail. The solver's line source is fixed to world X.
        for(const u of [-.881,0,.881]) g.lamp(u,.047,.164,0xffbc79,.115,.097,0)
      })
      g.box(t*7.751,5.618,z-.966,2.058,.068,.101,inner,k.steel)
    }
    for(const z of [-20.8,-13.6,-8.8]) {
      const x=t*7.83
      g.box(x,5.624,z,1.274,.079,.68,iron,k.enamel)
      for (let j=0;j<5;j++) {
        const a=1.211-.171*j,b=.618-.091*j
        for (const d of sides) {
          g.box(x+d*a/2,5.583,z,.026,.057,b+.026,metal,k.steel)
          g.box(x,5.583,z+d*b/2,a-.026,.057,.026,metal,k.steel)
        }
      }
    }
  }
  for(let i=0;i<5;i++) {
    const z=-23.281+3.61*i
    g.box(0,6.111,z,13.238,.178,.381,0x363738,k.cloth,47)
    g.box(0,5.995,z,13.206,.063,.301,inner,k.paint)
    for(const t of sides)g.box(0,5.959,z+t*.085,13.113,.014,.019,oxide,k.brass)
  }
  g.detail(5,()=>{
    for (const x of [-4.8,0,4.8]) for (const z of [-21.4,-17.8,-14.2,-10.6]) {
      const battery=x!==0?z===-14.2:z===-17.8
      can(g,x,6.2,z,z===-21.4?1.53:battery?2.72:x===0?2.09:2.51,battery)
    }
  })
}
