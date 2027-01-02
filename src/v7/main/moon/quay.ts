// Service landing and two fender dolphins off the south wall. Nobody
// boards this pier from 00. It has no walk plane or collision in the bath.
import type {Kit,Surface} from '../../shared/kit'
import {pi,rng,side,small,paint,along,out,tube,turned} from '../craft/shop'
import {lens} from './fittings'
import {berth} from './launch'
import {seaward,oceanHeight as sea} from './apertures'
import {moonRay} from './night'
import {breastLine,treatedPiles,coil} from './breast-line'

const beam=paint('wood',0x66584a,.767),asphalt=paint('rubber',0x2c3130,.674)
const zinc=paint('enamel',0x939d96,.515),nickel=small(paint('steel',0x989b90,.44))
const tie=small(paint('steel',0x606463,.588)),dull=small(paint('enamel',0x62635b,.568))
const red=paint('enamel',0x9e4328,.49),black=paint('enamel',0x3a4140,.567)
const peel=small(paint('paint',0xa9aa9b,.787))
const deck=-.4125,step=2.7,centres=1.017,thickness=.093
const check=small(paint('wood',0x4e4638,.837))
const wet=paint('wood',0x476055,.651)
const pileRadius=.125
const dark:Surface={...beam,axialStep:.246,color:0x504d42}
const rough:Surface={...beam,axialStep:.079,color:0xb19b82}

// The aperture sources inside the arcade admit light to the tile only.
// Sample the cold exit radiance over those same open rectangles. The
// launch sees the east lights across its transom. Relayed diffuse light
// never causes the camera to see an extra duplicate specular source.
export function lightQuay(b:Kit){
  for(const {x,z,yaw,count,span} of seaward){
    const dx=Math.cos(yaw),dz=-Math.sin(yaw)
    for(let i=0;i<count;i++){
      const offset=span*((i+.5)/count-.5)
      b.light({x:x+dx*offset+dz*.382,y:1.521,z:z+dz*offset-dx*.382,w:3.349,d:2.596,
        normal:[dz,0,-dx],color:0xa4cce3,transfer:true,circuit:9,
        id:'harbour:arcade',power:count===5?1.393:.688})
    }
  }
  // Whole sky and the low narrow region of sky around the lunar disc.
  const {x,z}=berth,[u,h,v]=moonRay
  b.light({x,y:8.6,z,w:12.4,d:13.2,color:0xadc3e4,transfer:true,circuit:9,id:'harbour:sky',power:4.28})
  b.light({x:x+u*11.8,y:h*11.8,z:z+v*11.8,w:3.638,d:1.289,normal:[-u,-h,-v],
    color:0xb8d7ff,transfer:true,circuit:9,id:'harbour:moon',power:2.68})
  b.light({x:10.247,y:6.667,z:20.873,w:16.38,d:6.694,color:0x9bbcef,transfer:true,
    circuit:9,id:'harbour:south',power:2.18})
}

function post(k:Kit,x:number,z:number,n:number){
  const random=rng(532941+n*301)
  // A lead bonnet with a small pitch, a strap and two through bolts.
  const top=.141+random()*.057,foot=sea-.137
  k.cyl(x,(top+foot)*.5,z,pileRadius,top-foot,dark,8)
  k.cyl(x,sea+.07,z,.129,.218,wet,8)
  k.cyl(x,top-.068,z,.131,.057,tie,9)
  const shell=n%3===0?dull:zinc
  turned(k,[x,top,z],[[.134,-.04],[.134,.002],[.077,.029],[.012,.058]],shell,10)
  k.cyl(x,top+.056,z,.018,.014,dull,8)
  k.cyl(x,-.724,z,.135,.134,black,8)
  k.cyl(x,-.659,z,.134,.016,nickel,8)
  k.cyl(x,-.789,z,.134,.016,nickel,8)
  if(n<4){
    for(const dy of [-.691,-.755])k.cyl(x,dy,z,.023,.313,nickel,6,along)
    const streak=-.111-random()*.12
    k.cyl(x,streak,z,.133,.083,n%2?dull:peel,9)
    k.cyl(x,streak-.083,z,.131,.027,n%2?nickel:red,9)
  }
}
export function landing(k:Kit){
  const n=berth.count,first=-step*(n-1)/2,length=-2*first+.785
  const paintBatch=[0x776b5c,0x857666,0x7c6e60,0x847667,0x73695e].map(c=>paint('wood',c,.627))
  const r=rng(48547)
  const stringerY=deck-thickness-.116
  const split=step/13
  const lip=(.785-3*split)*.5
  // A half gap remains between the last two boards in neighbouring spans.
  // The boards beside each pile end at the stringer on a short trimmer.
  function plank(x:number,width:number,cut=false){
    const high=deck+.00137*(r()-.5)
    const shade=paintBatch[Math.floor(r()*paintBatch.length)]
    const d=cut?1.754:berth.pier
    k.box(x,high-thickness*.5,0,width-.008,thickness,d,shade)
    if(x<first+2.348)for(const t of side)k.cyl(x,high+.002,.733*t,.016,.005,dull,6)
  }
  const trim=(.284-split)/2
  for(let j=-1;j<=(n-1)*13+1;j++){
    const shift=j%13===1?1:(j+1)%13===0?-1:0
    const cut=j%13===0
    plank(first+j*split+shift*trim*.5,cut?.284:split-Math.abs(shift)*trim,cut)
  }
  for(const s of side)plank((length-lip)*.5*s,lip)
  for(const s of side){
    k.box(0,stringerY,s*.745,length,.232,.241,beam)
  }
  k.box(0,stringerY-.028,0,length,.287,.213,beam)
  for(let i=0;i<n;i++){
    const u=first+i*step
    k.box(u,-.839,0,.197,.203,1.779,beam)
    for(const s of side){
      const z=centres*s
      post(k,u,z,i*2+(s>0?1:0))
      k.box(u,-.826,s*.89,.212,.211,.063,tie)
      k.cyl(u,-.827,s*1.027,.029,.306,dull,7,out)
      if(i===n-1)continue
      k.rod(u,-1.735,z,u+step,-.797,z,.059,beam,6)
      k.box(u+step*.5,-.527,1.095*s,step-.26,.186,.12,beam)
      // Rubber rub strips on the mooring side. Their broken sheen follows
      // the short joints above the tide line.
      if(s<0)k.box(u+step*.5,-.618,1.114*s,step-.305,.106,.076,asphalt)
    }
  }
  const end=-length*.5
  k.box(end+.064,-.634,0,.127,.254,berth.pier,beam)
  k.box(end-.013,-.551,0,.031,.083,berth.pier,check)
  for(const s of side){
    for(const y of [-.637,-.706])k.cyl(end-.038,y,s*.763,.019,.091,nickel,6,along)
    k.box(end+.062,-.555,1.079*s,.161,.303,.16,asphalt)
    k.box(end+.134,-.391,1.084*s,.231,.046,.131,peel)
  }
  // Steps for reaching the launch from the water. Metal straps continue
  // below the waterline. A cut-off lamp grazes the damp ladder.
  for(const z of [-.271,.271]){
    tube(k,[[end+.223,deck,z],[end+.213,-.065,z],[end+.116,.061,z],
      [end-.071,.053,z],[end-.157,-.042,z],[end-.161,deck,z]],.031,zinc,13,7)
    k.cyl(end-.161,-1.231,z,.031,1.697,zinc,8)
    k.cyl(end+.223,deck+.023,z,.066,.046,dull,8)
    k.cyl(end-.094,-.666,z,.031,.198,zinc,7,along)
  }
  for(let j=0;j<6;j++){
    const y=-.463-j*.296
    k.box(end-.161,y,0,.105,.046,.536,zinc)
    for(const s of side)k.box(end-.161+.032*s,y+.028,0,.016,.009,.492,asphalt)
  }
  // The second pair has a hooded berth light on the outer piling.
  fixture(k,first+step,centres)
  // Bollards are through-bolted above the stringers.
  for(const x of [first+.528,first+step*3+.484,-first-.554]){
    const z=-.712
    k.box(x,deck+.023,z,.382,.046,.191,black)
    for(const t of side)k.cyl(x+t*.097,deck+.111,z,.049,.139,zinc,9)
    k.cyl(x,deck+.189,z,.052,.464,black,9,along)
  }
  coil(k,first+step*3+.774,deck,-.304,.215)
}
function fixture(k:Kit,x:number,z:number){
  k.cyl(x,.622,z,.051,.991,black,9)
  k.cyl(x,.265,z,.093,.274,zinc,9)
  k.cyl(x,.934,z,.064,.067,tie,10)
  for(const y of [.926,1.005])k.cyl(x,y,z-.182,.028,.365,black,7,out)
  k.cyl(x,.982,z-.381,.136,.134,black,12)
  k.cyl(x,.876,z-.381,.089,.102,lens(0xffc16f,1.19),12)
  k.cyl(x,.811,z-.381,.104,.027,tie,9)
  for(const s of side)k.cyl(x+.091*s,.863,z-.381,.009,.126,dull,6)
  k.light({x,y:.809,z:z-.386,w:.178,d:.143,id:'harbour:dock',power:.099,color:0xffbd75,circuit:9})
}

// Remains of the old south landing. The oak bearer is still held by
// two straps. Hexagonal heads and washers are visible from the rail.
export const dolphins=[
  [[.46,19.942],[1.357,20.188]],
  [[12.602,19.289],[13.137,19.972]]
]
export function dolphinsAtWall(b:Kit){
  for(const [i,[[x,z],[u,v]]] of dolphins.entries()){
    const width=Math.hypot(u-x,v-z),angle=-Math.atan2(v-z,u-x)
    b.group((x+u)/2,0,(v+z)/2,angle,k=>{
      for(const s of side){
        const p=s*width*.5,h=.497+.043*s*(i?1:-1)
        const foot=sea-.19
        k.cyl(p,(h+foot)*.5,0,.154,h-foot,{...rough,mark:treatedPiles[+(h>.5)]},16)
        k.cyl(p,sea+.079,0,.157,.312,{...wet,axialStep:.073},16)
        k.cyl(p,sea+.228,0,.166,.043,check,12)
        for(const y of [-1.441,-1.387,.031,.239]){
          k.cyl(p,y,0,.168,.044,y<0?asphalt:dull,12)
          if(y>0){
            k.box(p,y,-.165,.117,.049,.027,dull)
            k.cyl(p,y,-.183,.017,.025,nickel,7,out)
          }
        }
        // A small turned-down lip on the crimped cap protects the
        // sawn end. The two pairs expose different repairs to the rim.
        turned(k,[p,h,0],[[.166,-.071],[.168,-.041],[.167,.016],[.136,.031],[.027,.038]],
          i===1&&s>0?zinc:peel,16)
        k.cyl(p,h+.036,0,.032,.012,dull,10)
        for(let j=0;j<9;j++){
          const a=j*2*pi/9
          k.rod(p+Math.sin(a)*.158,h-.038,Math.cos(a)*.158,
            p+Math.sin(a)*.175,h-.038,Math.cos(a)*.175,.011,nickel,7)
        }
        for(const y of [-.259,-.476]){
          k.cyl(p,y,-.081,.029,.532,nickel,8,out)
          k.cyl(p,y,-.32,.053,.016,s===1?dull:tie,10,out)
          k.cyl(p,y,-.342,.033,.057,zinc,6,out)
        }
        const r=rng(i*767+43+s*29)
        for(let j=0;j<14;j++){
          // Oyster clusters on the receding tide band, concentrated in
          // the shelter cast by the bearer.
          const angle=s*pi*.344+r()*pi*.451
          const y=sea+.039+r()*.473,radius=.018+r()*.032
          k.ball(p+.145*Math.sin(angle),y,.145*Math.cos(angle),radius,j%3?check:dull,6)
        }
      }
      const span=width+.477
      k.box(0,-.367,-.224,span,.329,.139,beam)
      k.box(0,-.363,-.302,span-.579,.186,.038,asphalt)
      for(const s of side){
        k.box(s*width*.5,-.362,-.305,.102,.316,.023,tie)
        k.box(s*(span*.5-.024),-.362,-.224,.049,.342,.147,i===1?dull:black)
      }
      breastLine(k,width*.5,i)
    })
  }
}
