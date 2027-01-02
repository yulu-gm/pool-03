// Visitor counter and clerk's side. Coordinates are local to the original
// cabinet. The pass opening, aisle, collision boxes and bell stroke stay put.
import type {Kit} from '../../shared/kit'
import {graphic,fill} from '../../../print'
import {api as a,side,pi,up,along,small,round,paint,turned,skin,screw,bail,label,rng} from './shop'
import {drape,memo,stockForm} from './paper'
import {till} from './registry'

const top=1.1085
const rubber=small(paint('rubber',0x3e3d36,.72))
const bronze=small(paint('brass',0x92744a,.46))

// Spun bell, hemmed edge with air between skirt and base. The top of the
// fixed collar clears the underside of the button even at maximum travel.
export function visitorBell(k:Kit){
  k.cyl(0,.002,0,.061,.004,a.ink,32)
  turned(k,[0,0,0],[[.061,.003],[.067,.003],[.069,.005],[.069,.009],
    [.068,.012],[.064,.014],[.057,.014],[.055,.012],[.014,.012]],a.blacktop,36)
  turned(k,[0,0,0],[[.069,.007],[.0692,.008],[.069,.009]],bronze,36)
  k.cyl(0,.038,0,.013,.055,a.iron,18)
  turned(k,[0,0,0],[[.057,.025],[.057,.018],[.059,.016],[.061,.016],
    [.0615,.017],[.0615,.019],[.06,.02],[.059,.021],[.058,.028],[.055,.036],
    [.049,.045],[.044,.05],[.035,.0563],[.025,.061],[.016,.0637],
    [.011,.0646],[.009,.0648],[.009,.062]],paint('steel',0xd5d1b9,.22),40)
  turned(k,[0,0,0],[[.012,.064],[.011,.066],[.009,.067],[.0045,.067],[.0045,.065]],bronze,24)
  k.motion({key:'deskBell',move:[0,-.011,0]},m=>{
    m.cyl(0,.067,0,.0035,.033,a.steel,12)
    turned(m,[0,0,0],[[.0035,.079],[.0118,.079],[.013,.08],[.014,.082],
      [.014,.085],[.013,.087],[.011,.088],[.007,.089],[0,.09]],paint('brass',0xc59e5c,.25),26)
  })
}

// Riveted spring clip. The paper is trapped at the head of the board
// and free at the bottom. The board itself sits on the bottom of the tray.
function pad(k:Kit){
  skin(k,[0,0,0],[[.253,.34,.007,0],[.256,.343,.008,.001],
    [.256,.343,.008,.007],[.254,.341,.007,.008]],a.walnut)
  k.box(.002,.011,.020,.219,.006,.28,a.paper)
  for(let i=0;i<3;i++)k.box(.003,.009+i*.0016,.16,.215,.0004,.0007,small(i?a.manila:a.carbon))
  drape(k,[.003,.01434,.02],.216,.279,memo,up,.007)
  k.box(0,.0095,-.149,.108,.003,.034,a.iron)
  for(const s of side){
    k.cyl(.039*s,.012,-.156,.0041,.002,small(a.nickel),10)
    k.box(.049*s,.017,-.143,.003,.014,.012,small(a.iron))
  }
  k.cyl(0,.023,-.143,.002,.11,small(a.nickel),9,along)
  for(let i=-1;i<=1;i++)k.cyl(i*.03,.023,-.143,.0046,.029,small(a.steel),12,along)
  for(const s of side){
    k.box(.042*s,.0193,-.126,.006,.0028,.037,small(a.nickel),[.19,0,0])
    k.cyl(s*.042,.0164,-.108,.0025,.008,small(a.rim),9,along)
  }
  k.cyl(0,.0162,-.108,.0019,.081,small(a.iron),9,along)
  k.box(0,.0256,-.154,.076,.0025,.024,small(a.steel),[.29,0,0])
  k.cyl(0,.029,-.165,.0028,.076,small(a.nickel),10,along)
}
export function signIn(k:Kit){
  const x=-.414
  k.box(x,1.115,.115,.548,.013,.716,round(a.steel,.005))
  for(const s of side){
    k.box(x+.266*s,1.1305,.115,.012,.018,.709,round(a.nickel,.003))
    for(const t of side){
      k.cyl(x+.266*s,1.1402,.115+t*.307,.004,.0016,small(a.iron),9)
      k.box(x+.266*s,1.141,.115+t*.307,.005,.0004,.001,small(a.ink),.67*t)
    }
  }
  k.group(-.343,1.1215,.252,.038,pad)
  k.group(.215,top,.319,.23,visitorBell)
  skin(k,[.216,top,.452],[[.244,.055,.004,0],[.244,.055,.004,.0015],
    [.243,.054,.004,.0022]],a.brass,up,2)
  k.print(.216,top+.00255,.452,.217,.047,label('PLEASE RING','','#214039','#cfb879',197,44),up)
  for(const s of side)k.cyl(.216+s*.114,top+.0027,.452,.0024,.0012,small(a.steel),8)
}

// The ink and the blue paper show faintly through the staff side.
// Keep exactly the same bent outline and reversed winding as the front.
const carbon=stockForm(2)
const back=graphic('reception-carbon-back',68,88,(g,w,h)=>{
  g.save()
  g.scale(w/carbon.w,h/carbon.h)
  carbon.draw(g,carbon.w,carbon.h)
  g.restore()
  fill(g,'#b7c1b6cc',0,0,w,h)
})
function notice(k:Kit){
  const sheet:Kit={...k,mesh(g,x,y,z,s,r){
    k.mesh(g,x,y,z,s===a.paper?{...a.paper,color:0xffffff,mark:back,density:0,shadow:false}:s,r)
  }}
  drape(sheet,[-1.24,1.578,-.0381],.33,.416,carbon,0,.011,true)
}
export function glazing(k:Kit){
  for(let i=0;i<5;i++){
    const x=(i-2)*.828
    k.box(x,1.615,-.044,.054,1.013,.096,round(a.walnut,.002))
    k.box(x,1.615,.00925,.029,1.004,.0105,a.brass)
    for(const t of side)screw(k,x,1.615+t*.456,.0145,.004,a.brass)
    k.group(x,0,-.092,pi,q=>{
      q.box(0,1.138,.0015,.047,.05,.003,bronze)
      q.box(0,1.111,.022,.047,.005,.045,bronze)
      screw(q,0,1.148,.003,.005,a.iron)
      q.cyl(0,1.115,.028,.005,.003,small(a.iron),9)
    })
  }
  for(let j=0;j<4;j++){
    const x=(j-1.5)*.828,base=j===1?1.287:1.129,h=2.12-base
    if(j!==1)k.box(x,1.114,-.043,.775,.011,.046,rubber)
    const paneUp=2.1025,paneLo=base+.0095,paneH=paneUp-paneLo,mid=(paneUp+paneLo)*.5
    k.box(x,mid,-.043,.746,paneH,.009,a.glass)
    for(const t of side){
      const y=t<0?base:2.112
      k.box(x,y,-.043,.774,.019,.042,round(a.iron,.0015))
      k.box(x+t*.38,mid,-.043,.014,paneH,.035,a.iron)
      for(const s of side)k.box(x,mid+t*(paneH-.005)*.5,-.043+s*.006,.746,.005,.003,rubber)
    }
    k.block(x,base+h*.5,-.043,.822,h,.063,'counter-glass')
  }
  k.box(0,2.2,-.044,3.437,.157,.218,round(a.walnut,.005))
  k.box(0,2.199,.06975,3.356,.124,.0095,a.brass)
  k.print(0,2.199,.075,3.325,.115,label('V I S I T O R   R E G I S T R A T I O N','','#274540','#eee3c8',824,53))
  for(const s of side)screw(k,s*1.67,2.199,.0745,.005,a.brass)
  // Two-sided, curled leaves over the 9 mm glass. The top edge touches
  // the adhesive and the loose lower edge casts on the counter.
  drape(k,[.411,1.76,-.0381],.29,.099,label('NEXT WINDOW','','#e8d5ab','#652a22',204,63),0,.004,true)
  notice(k)
  for(const s of side){
    k.box(-1.24+s*.127,1.784,-.0379,.068,.025,.0012,a.manila,[0,0,s*-.44])
    k.box(.411+s*.114,1.809,-.0379,.042,.014,.0012,a.manila,[0,0,s*-.44])
  }
}

// The existing rack has four 15 mm stacks on stepped support blocks.
// Show the edges of the stock in the top and exposed ends, held apart
// by three metal dividers. Never cover the printed emergency instructions.
export function cardRack(k:Kit){
  till(k)
  const r=rng(4178)
  for(const s of side){
    k.box(.114*s,.0655,.001,.017,.103,.088,a.trim)
    screw(k,.103*s,.045,.0725,.0036,a.brass)
    k.group(.1395*s,0,0,s*pi/2,q=>{
      for(const t of side)screw(q,.031*t,.044,0,.0037,a.iron)
    })
  }
  for(let j=0;j<4;j++){
    const x=.008*Math.sin(3*j),y=.136-j*.005,z=-.033+j*.018
    if(j<3)k.box(0,.069,z+.009,.211,.11,.0013,bronze)
    for(let i=0;i<6;i++){
      const h=.2142+r()*.0022,stock=j%2?[a.paper,a.abs,a.manila]:[a.ash,a.manila,a.paper]
      k.box(x+.0026*r()-.0013,y-.107+h/2,z-.0061+i*.0024,
        .172+r()*.0025,h,.0005+r()*.0013,small({...stock[i%3],mat:'paper'}))
    }
  }
}

export function clerkShelf(k:Kit){
  k.box(.275,.769,-.733,2.317,.052,.373,round(a.formica,.004))
  k.box(.275,.734,-.54325,2.314,.119,.0065,a.trim)
  k.box(.275,.728,-.569,2.27,.03,.045,a.walnut)
  // The left runner holds the duplicate slips. Leave the knees and the
  // swivel chair a clear bay between the tray and the second support.
  k.group(-.459,0,-.873,pi,q=>{
    for(const s of side)q.box(.355*s,.676,-.131,.024,.134,.257,a.walnut)
    q.box(0,.668,-.143,.674,.087,.238,a.walnut)
    q.box(0,.668,-.012,.682,.103,.024,round(a.oak,.002))
    bail(q,0,.668,0,.175,false,a.brass)
    for(const s of side)for(const t of side)screw(q,.315*s,.668+.034*t,0,.0038,a.brass)
  })
  for(const x of [-.851,1.361]){
    k.box(x,.3835,-.727,.051,.719,.35,round(a.iron,.003))
    k.box(x,.012,-.727,.058,.024,.355,a.rim)
    k.group(x,0,-.902,pi,q=>{
      for(const y of [.057,.691])screw(q,0,y,0,.006,a.iron)
      q.box(0,.7325,.005,.051,.021,.01,small(a.steel))
    })
  }
  k.block(.275,.406,-.73,2.317,.8,.373,'service-shelf')
}
