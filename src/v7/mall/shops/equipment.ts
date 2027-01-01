import { PI, TAU, k, random, unit, type Joinery, type V } from '../../../galleria/kit.ts'
import { cable } from '../concourse/hardware.ts'
import { art, belt, black, brass, bronze, buff, grey, sides, steel, walnut, type Fit } from './millwork.ts'

// Built-in demonstration pair. Rubber surround, pressed-cone driver, dust
// cap and bezel each have a different profile in front of the baffle.
function speaker(g:Joinery) {
  g.box(0,.398,.252,.454,.796,.348,walnut,k.wood,31)
  g.box(0,.402,.433,.431,.762,.021,0x302e2a,k.enamel,61)
  for(const [y,r] of [[.231,.168],[.513,.092],[.684,.047]]){
    // Trace the whole profile, including a dished cone. Separate, flat-
    // shaded caps would give each sector a different lightmap sample.
    const n=r>.1?32:r>.08?23:17
    const ring=(i:number,a:number,z:number):V=>[r*a*Math.cos(TAU*i/n),y+r*a*Math.sin(TAU*i/n),z]
    const normal=(i:number,t:number):V=>unit([t*Math.cos(TAU*i/n),t*Math.sin(TAU*i/n),1])
    const skin=(a:number,z:number,t:number,b:number,w:number,u:number,col:number,m:number)=>{
      for(let i=0;i<n;i++)
        g.panel(ring(i,a,z),ring(i+1,a,z),ring(i+1,b,w),ring(i,b,w),col,m,
          [normal(i,t),normal(i+1,t),normal(i+1,u),normal(i,u)])
    }
    skin(1,.442,6,.982,.453,1.4,0x84796c,k.steel)
    skin(.982,.453,.1,.891,.453,.1,0x756b5d,k.steel)
    skin(.891,.453,1.2,.828,.469,.05,0x1a1918,k.rubber)
    skin(.828,.469,.05,.76,.46,-.8,0x302d2b,k.rubber)
    skin(.76,.46,-.2,.294,.445,-.2,r<.06?0x918779:0x555049,k.cloth)
    skin(.294,.445,1.1,.219,.46,.69,black,k.rubber)
    skin(.219,.46,.69,.111,.465,.3,black,k.rubber)
    skin(.111,.465,.3,0,.466,0,black,k.rubber)
    for(const s of sides)for(const t of sides)
      g.front(.666*r*s,y+.666*r*t,.454,.006,.006,black,k.steel)
  }
  g.front(.11,.061,.445,.132,.033,bronze,k.brass)
}

function tuner(g:Joinery) {
  for (const s of sides) for(const z of [.133,.353])
    g.box(.196*s,.01,z,.043,.02,.044,grey,k.rubber,15)
  g.box(0,.104,.252,.52,.168,.352,belt,k.enamel)
  g.box(0,.104,.437,.521,.164,.019,0xb6b3a5,k.stainless,61)
  g.box(-.036,.133,.45,.341,.082,.011,black,k.rubber,61)
  art(g,'band',-.036,.133,.457,.302,.071,192,64,.178)
  g.rod([.192,.111,.446],[.192,.111,.482],.051,grey,k.rubber,16,.05,true)
  g.rod([.192,.111,.477],[.192,.111,.49],.046,steel,k.stainless,16,.043,true)
  g.front(.177,.138,.491,.003,.019,black,k.rubber)
  for(let i=0;i<5;i++)
    g.rod([-.174+.044*i,.06,.446],[-.174+.044*i,.06,.467],.014,grey,k.steel,8,.013,true)
  for(let j=0;j<4;j++)g.box(.045+j*.022,.058,.451,.018,.012,.014,black,k.rubber,61)
  for(const s of sides)g.box(.207*s,.196,.353,.034,.02,.044,black,k.rubber,15)
  g.box(0,.266,.251,.506,.12,.349,grey,k.enamel)
  g.box(0,.266,.427,.51,.121,.014,0x96958a,k.stainless,61)
  for(const s of sides) {
    const x=s*.107
    g.box(x,.278,.439,.17,.075,.011,0x333633,k.rubber,61)
    for(const t of sides) g.rod([x+t*.04,.278,.444],[x+t*.04,.278,.446],.017,0x67635b,k.steel,8,.017,true)
    for(let j=-2;j<=2;j++)g.box(x+.029*j,.223,.443,.025,.013,.019,j===-2?0xa03824:black,k.rubber,61)
  }
}

export function listeningWall(f:Fit) {
  const {g,room}=f
  const back=-room.d/2+.1
  g.place(.182,0,back,0,()=>{
    f.solid('hifi',0,.257,4.79,.514,2.574,.817)
    g.box(0,1.706,.023,4.788,1.749,.046,0x604736,k.wood,61)
    for(let j=0;j<15;j++)g.front(0,.919+j*.11,.047,4.772,.015,0x211c16,k.rubber)
    for(const x of [-2.287,-.86,.86,2.287]) {
      g.box(x,1.672,.059,.046,1.674,.048,steel,k.steel,61)
      g.rod([x,.891,.058],[x,1.119,.415],.017,grey,k.steel,6)
    }
    g.box(0,1.153,.267,4.785,.071,.489,walnut,k.wood)
    g.box(0,1.152,.511,4.788,.066,.012,bronze,k.brass,61)
    g.box(0,2.376,.236,4.786,.37,.441,0x3b505a,k.enamel)
    art(g,'stereo',0,2.37,.458,2.183,.315,320,48)
    for (const s of sides)for(const y of [2.34,2.4])
      g.front(s*1.704,y,.458,1.034,.019,brass,k.brass)
    g.place(0,1.1885,0,0,()=>tuner(g))
    for(const s of sides) {
      const x=s*1.539
      g.place(x,1.1885,0,0,()=>speaker(g))
      cable(g,[[x,1.373,.08],[x,1.337,.059],[x*.855,1.272,.061],[x*.813,1.25,.123],[x*.76,1.207,.167],
        [x*.66,1.196,.181],[x*.386,1.196,.223],[x*.224,1.196,.207],[x*.154,1.222,.137]],
        .005,0x352021,k.rubber,6)
      g.box(s*.511,1.315,.067,.146,.12,.036,0xa49e8b,k.enamel,61)
      g.rod([s*.511,1.321,.084],[s*.511,1.321,.122],.019,belt,k.rubber,8,.016,true)
      cable(g,[[s*.511,1.321,.118],[s*.498,1.273,.138],[s*.461,1.226,.171],
        [s*.377,1.207,.189],[s*.25,1.231,.214]],.005,black,k.rubber,5)
      g.box(s*1.145,2.163,.351,1.17,.057,.094,steel,k.enamel)
      g.flat(s*1.145-.54,s*1.145+.54,.319,.383,2.133,0xffedcb,k.bulb,true,1.16)
      g.lamp(s*1.145,2.104,.351,0xffedcb,.141,.294,-2)
    }
  })
  // Enamel category rail above the refrigerator display. Offset in Z to
  // match the row of appliances, not the centre of the sales floor.
  g.place(room.w/2-.15,2.703,-.19,-PI/2,()=>{
    g.box(0,0,.088,5.009,.653,.177,0x516e75,k.enamel,61)
    for(const s of sides)g.box(0,s*.277,.182,5.008,.021,.018,steel,k.steel)
    for(const s of sides)for(let j=0;j<5;j++)
      g.front(s*(1.465+j*.175),.014,.18,.117,.379,j<2?0xa4c3bf:0x779791,k.enamel)
    art(g,'cooler',0,0,.18,2.423,.463,144,32)
  })
}

// A hand-painted space race across the old sound-absorbent wall tiles.
// Leave the rear service door and the low western token locker alone.
function border(g:Joinery,w:number,seed:number) {
  const r=random(seed)
  g.box(0,2.917,.014,w,1.353,.028,0x2d3143,k.cloth,61)
  for(const s of sides)g.box(0,2.917+s*.676,.023,w,.027,.054,0x703a39,k.enamel,49)
  for(let i=0;i<3;i++) {
    const u=w*.5, y=2.486+i*.125, col=[0x367878,0xb26048,0xd6a357][i]
    const line=[[-u,y],[-u*.52,y],[-u*.389,y+.393],[-u*.15,y+.393],
      [u*.044,y+.129],[u*.293,y+.129],[u*.358,y],[u,y]]
    for(let j=1;j<line.length;j++) {
      const [a,b]=line[j-1],[x,v]=line[j]
      g.panel([a,b,.03],[x,v,.03],[x,v+.093,.03],[a,b+.093,.03],col,k.enamel)
    }
  }
  for(let j=0;j<40;j++) {
    const x=(r()-.5)*(w-.095),y=2.34+r()*1.157
    const t=r()>.73?.037:.016
    g.front(x,y,.031,t,t,buff,k.enamel)
    if(t>.02) {
      g.front(x,y,.032,.014,.115,buff,k.enamel)
      g.front(x,y,.033,.084,.012,buff,k.enamel)
    }
  }
  for(let j=1;j<8;j++)g.front(-w*.5+j*w/8,2.917,.034,.006,1.328,0x272631,k.rubber)
}

export function scoreWall(f:Fit) {
  const {g,room}=f
  g.place(-room.w/2+.15,0,0,PI/2,()=>border(g,room.d-.46,987))
  g.place(2.948,0,-room.d/2+.1,0,()=>border(g,10.414,537))
  g.place(room.w/2-.1,0,.37,-PI/2,()=>{
    border(g,room.d-1.256,642)
    // Slotted scoreboard above the sales counter. Its clip rails stand
    // forward of the painted panels. No new luminous source on this wall.
    for(const t of sides)g.box(t*.691,2.773,.059,.074,1.562,.052,steel,k.steel,61)
    g.box(0,2.673,.108,1.925,1.392,.051,bronze,k.brass)
    art(g,'score',0,2.673,.136,1.858,1.318,248,176)
    for(const t of sides) g.box(t*.948,2.673,.136,.036,1.394,.017,brass,k.brass)
  })
}
