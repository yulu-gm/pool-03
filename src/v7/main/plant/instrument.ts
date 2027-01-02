import type {Kit,Surface} from '../../shared/kit'
import {api as a,pi,out,side,small,ring,tube,screw,paint,along,turned,rng} from '../craft/shop'
import {bleed,manometer,tiltPerPSI} from './pressure'

const gun=paint('steel',0x605e51,.46),brass=small(a.brass),iron=small(gun),dark=small(a.rim)
const steel=small(a.steel),wash=small(paint('rust',0x673f24,.71))
const patina=small(paint('paint',0x637263,.51)),painted=paint('enamel',0x41504b,.43)
const red=small(paint('enamel',0x822f20,.363))
export function needle(b:Kit,index:number){
  // The 0.8 mm blade sits ahead of the dial and behind the face glass.
  // Each bank shares a supply, but not the exact static head.
  const x=-.762,y=.339,z=.4874
  const {base,range,key}=manometer(index)
  const a=(base-120)*tiltPerPSI
  b.motion({key,pivot:[x,y,z],turn:[0,0,-range*tiltPerPSI]},q=>{
    const u=Math.sin(a),v=Math.cos(a)
    q.box(x+u*.018,y+v*.018,z,.0048,.094,.0011,dark,[0,0,-a])
    q.box(x+u*.075,y+v*.075,z,.0028,.021,.0009,red,[0,0,-a])
    q.cyl(x-u*.024,y-v*.024,z,.006,.0015,dark,11,out)
  })
  b.cyl(x,y,z,.0094,.0041,iron,16,out)
  b.cyl(x,y,z+.00286,.0052,.0021,brass,13,out)
  for(const s of side){
    screw(b,x+s*.031,y,.48397,.00305,gun)
  }
  // Pressed bezel rolled under the outer casing. The flared transition
  // ends are not parallel discs floating in front of the painted housing.
  // The pressed cap and the outer roll share the same subdivision.
  const n=index===1||index===4?64:36
  turned(b,[x,y,0],[[.108,.407],[.1182,.416],[.1182,.455],[.1154,.461],[.114,.465]],painted,n,out)
  ring(b,[x,y,.467],.1133,.00258,dark,0,n)
  ring(b,[x,y,.48],.1131,.00234,steel,0,n)
  // Packing gland around the shut-off, leather seal and a brazed take-off.
  ring(b,[x,0,.241],.052,.0052,iron,0,20)
  ring(b,[x,0,.251],.052,.0027,wash,0,21)
  for(const t of [.255,.266,.273,.318])ring(b,[x,0,t],.038,.002,iron,0,15)
  b.cyl(x,.134,.473,.022,.012,steel,9,out)
  b.cyl(x,.134,.506,.011,.011,brass,6,out)
  ring(b,[x,.178,.416],.0376,.002,dark)
  ring(b,[x,.238,.416],.04,.0039,dark)
  ring(b,[x,.24,.416],.039,.003,iron)
}

// A grooved valve fits between two cast unions. A saddle and the
// machined gland keep the wheel concentrically ahead of the bonnet.
export function bonnet(k:Kit,index:number){
  const r=rng(98125+1069*index)
  for(const side of [-1,1]){
    const x=.18*side
    k.cyl(x,0,0,.293,.062,painted,32,along)
    k.cyl(x+.037*side,0,0,.262,.017,iron,24,along)
    k.cyl(x-.038*side,0,0,.286,.0134,dark,24,along)
    ring(k,[x+.023*side,0,0],.2901,.0058,iron,[0,pi*.5,0],32)
    ring(k,[x-.029*side,0,0],.2866,.0068,painted,[0,pi*.5,0],32)
    ring(k,[x+.044*side,0,0],.2431,.0066,iron,[0,pi*.5,0],32)
    for(const s of [-1,1]){
      k.box(x,s*.292,0,.059,.042,.133,painted)
      k.cyl(x,s*.294,0,.0102,.183,iron,10,out)
      k.cyl(x,s*.294,.069,.019,.007,steel,11,out)
      k.cyl(x,s*.294,.079,.016,.017,r()<.2?wash:iron,6,out)
    }
    k.box(side*.084,0,.384,.049,.077,.052,painted)
    k.box(side*.084,0,.419,.042,.063,.016,iron)
    k.cyl(side*.084,.044,.391,.0066,.026,brass,6)
    for(const s of [-1,1])k.box(side*.102,s*.017,.512,.0031,.008,.156,iron)
  }
  k.cyl(0,0,.573,.057,.047,gun,12,out)
  k.cyl(0,0,.604,.051,.044,brass,8,out)
  k.cyl(0,0,.617,.082,.006,dark,19,out)
  k.cyl(0,0,.706,.071,.048,red,24,out)
  ring(k,[0,0,.741],.062,.0057,red,0,22)
  ring(k,[0,0,.755],.054,.0025,dark,0,22)
  k.cyl(0,0,.778,.017,.01,iron,14,out)
  k.box(0,0,.783,.024,.003,.0012,dark,[0,0,.377+index])
  const rim=.1537
  for(let j=0;j<8;j++){
    const angle=j*pi/4
    k.cyl(rim*Math.cos(angle),rim*Math.sin(angle),.343,.022,.004,iron,12,out)
  }
  // Short streaks are carried downward below the compression screws.
  for(const c of [-1,1]){
    for(let j=0;j<6;j++){
      const x=.107*c+(r()-.5)*.019
      const reach=.006+.022*r()**1.25
      k.box(x,-.121-reach*.5,.34187,.0008+r()*.0028,reach,.00045,
        j%2?wash:dark,[0,0,r()*.058])
    }
  }
}

// Low point draw-off of V-35 above the trapped drain. Local +Z faces the
// walking aisle. The termination stays inside the existing wheel's guard.
export function purge(k:Kit){
  const x=-.066,y=bleed.lip-.77,z=.795
  k.cyl(x,-.171,.289,.025,.096,gun,8)
  k.cyl(x,-.227,.289,.024,.024,brass,6)
  const pipe=paint('brass',0x997b50,.476)
  tube(k,[[x,-.229,.289],[x,-.401,.289],[x,-.429,.297],[x,-.442,.327],
    [x,-.442,.747],[x,-.448,.778],[x,-.468,z],[x,-.517,z]],.012,pipe,31,11)
  for(const t of [.301,.349]){
    k.cyl(x,-t,.289,.0185,.043,brass,6)
    ring(k,[x,-t-.02,.289],.0141,.0027,patina)
  }
  k.cyl(x,-.442,.545,.025,.104,gun,10,out)
  for(const h of [.485,.604])k.cyl(x,-.442,h,.023,.027,brass,6,out)
  k.cyl(x,-.402,.545,.015,.05,iron,6)
  k.box(x+.051,-.374,.545,.137,.009,.021,red,.049)
  k.cyl(x,-.367,.545,.008,.009,steel,6)
  k.cyl(x,y+.027,z,.019,.052,brass,12)
  k.cyl(x,y+.011,z,.022,.018,iron,6)
  for(const h of [.021,.028,.035])ring(k,[x,y+h,z],.0188,.00186,patina)
  k.cyl(x,y+.001,z,.016,.002,dark,16)
  const bead:Surface={mat:'glass',color:0xc7e0d2,rough:.092,density:0,shadow:false}
  ring(k,[x,y+.0004,z],.0113,.0019,bead)
  const start=y-bleed.radius
  k.motion({key:'drip35',move:[0,-bleed.lip+bleed.impact+2*bleed.radius,0]},q=>{
    q.ball(x,start,z,bleed.radius,bead,9)
    // A bright skin faces the strip and a smaller dark return faces
    // the grate. Both stay within the nearly spherical silhouette.
    q.ball(x+.00127,start+.00131,z+.00266,.00139,{...steel,color:0xcbe4e5,rough:.068},8)
    q.ball(x-.0002,start-.00114,z+.00036,.00247,{...iron,color:0x39433a,rough:.185},8)
  })
}
