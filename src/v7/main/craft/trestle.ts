// Interior of the two standing work tables. The frames are different shop
// orders. Both retain the V7H 1054 mm crawlway between the corner plates.
import type { Kit, Surface } from '../../shared/kit'
import { graphic, fill, line, type, stain } from '../../../print'
import { api as a, side, paint, round, small, out, pi, screw } from './shop'
import { glaze, rub, tape, touch } from './occupation/wear'

const zinc=paint('paint',0x97988e,.54),dark=paint('paint',0x585d57,.57)
const stocks=[false,true].map(t=>graphic('v7-furniture-'+(t?'T':'R'),132,27,(g,w,h)=>{
  fill(g,t?'#e1d0a6':'#92826b',0,0,w,h)
  const ink=t?'#353026':'#f5e4b9'
  line(g,ink,.9,4,3,128,3)
  type(g,t?'TYP   86 – 148':'REG   94 – 003',66,14,17,ink,119,'bold monospace')
  stain(g,w,h,t?.25:.11)
}))

function bolt(q:Kit,x:number,y:number,z:number){
  q.cyl(x,y,z+.0011,.012,.0022,small(dark),12,out)
  q.cyl(x,y,z+.005,.0086,.006,small(zinc),6,out)
  q.cyl(x,y,z+.009,.0042,.002,small(dark),8,out)
}

// Local +Z points toward the player, +X along the end panel.
function pedestal(q:Kit,s:number,typing:boolean,col:Surface){
  const swapped=typing&&s<0
  q.box(0,.542,.0016,.944,.73,.0032,dark)
  q.box(0,.543,.0046,.932,.72,.004,round(col,.003))
  for(const t of side){
    const u=t*.505
    q.box(u,.546,.007,.074,.768,.014,round(col,.005))
    q.box(u,.54,.014,.03,.613,.004,round(small(swapped?a.shell:col),.002))
    for(const y of [.192,.87])screw(q,u,y,.014,.006,zinc)
  }
  // Shoes strike the metal rim and the lower corners, missing the
  // recessed face. The old proofing pedestal has a replacement toe guard.
  q.box(0,.124,.013,1.18,.044,.003,small(zinc))
  if(swapped){
    q.box(-.075,.241,.009,.713,.154,.006,round(zinc,.002))
    for(const t of side)for(const y of [.186,.296])screw(q,-.075+t*.324,y,.012,.005)
    q.print(.018,.224,.0127,.381,.094,rub[0],[0,0,-.04],glaze)
  }else{
    q.print(s*.27,typing?.242:.217,.0075,.237,.075,rub[1],[0,0,-s*.071],glaze)
    q.print(-s*.209,.324,.0075,.142,.21,touch,[0,0,s*.828],glaze)
  }
  q.print(s*.174,.124,.015,.316,.035,rub[0],0,glaze)
  if(s<0&&typing)q.print(-.232,.65,.0075,.255,.097,tape,[0,0,.032],glaze)
}

function channel(b:Kit,z:number,col:Surface){
  // Roll-formed hat section. Its lower web is fastened into the return
  // of each end cap. Through-screws continue up into the laminate.
  b.box(0,.962,z,2.228,.006,.08,col)
  for(const t of side){
    b.box(0,.9905,z+t*.037,2.228,.051,.006,col)
    b.box(0,1.013,z+t*.0545,2.225,.006,.029,round(col,.0017))
  }
  for(const x of [-1.033,-.453,.453,1.033]){
    b.cyl(x,.958,z,.013,.002,small(dark),10)
    b.cyl(x,.954,z,.009,.007,small(zinc),6)
  }
}

export function trestle(b:Kit,typing:boolean,id:string){
  const col=typing?a.sage:a.shell
  // The rolled, darker return continues along the top on both sides.
  for(const s of side){
    const x=s*1.178
    b.box(x,.546,0,.106,.768,1.18,round(col,.005))
    b.box(x,.114,0,.128,.096,1.218,a.rim)
    b.box(x,.973,0,.13,.086,1.219,dark)
    b.block(x,.516,0,.128,1.032,1.222,'leg-'+id)
    b.group(s*1.125,0,0,-s*pi/2,q=>pedestal(q,s,typing,col))
    for(const t of side){
      // A locknut, threaded stem and rubber pad carry each end.
      const f=.473*t
      b.cyl(x,.012,f,.049,.024,a.ink,14)
      b.cyl(x,.028,f,.044,.008,zinc,14)
      b.cyl(x,.049,f,.012,.034,a.iron,9)
      b.cyl(x,.06,f,.024,.012,small(zinc),6)
      b.box(x,.546,.59*t,.109,.768,.012,zinc)
      b.box(s*.801,.904,t*.559,.548,.223,.076,round(col,.003))
      b.block(s*.801,.904,t*.559,.548,.223,.076,'brace-'+id)
      // 50 mm gap between the pressed corner plates and the pedestal.
      // Connect across it with a return, then bolt through both ends.
      b.group(s*.801,0,t*.559,t>0?0:pi,q=>{
        q.box(.298*s*t,.873,0,.048,.16,.069,dark)
        q.box(.293*s*t,.963,0,.039,.02,.062,zinc)
        for(const u of side)screw(q,u*.17,.852,.038,.006,zinc)
      })
      b.group(s*.801,0,t*.559,t>0?pi:0,q=>{
        q.box(0,.852,.04,.406,.041,.004,small(zinc))
        for(const u of side)bolt(q,u*.17,.852,.042)
        q.box(0,.797,.043,.54,.009,.009,zinc)
      })
    }
    b.box(0,.957,s*.56,1.054,.111,.068,col)
    b.block(0,.957,s*.56,2.248,.111,.068,'apron-'+id)
    b.group(0,0,s*.526,s>0?pi:0,q=>{
      q.box(0,.908,.008,1.054,.013,.016,round(typing?dark:zinc,.003))
      q.box(0,.918,.015,1.054,.009,.002,small(dark))
      for(const t of side)bolt(q,t*.168,.956,0)
      q.print(s*.349,.943,.0009,.201,.032,rub[0],0,glaze)
    })
  }
  // The stock plate sits in the sheltered underside of the web.
  const tag=typing?-.224:-.081
  b.box(-.095,.957,tag,.164,.004,.04,round(dark,.001))
  b.print(-.095,.9545,tag,.133,.029,stocks[+typing],out)
  for(const s of side)b.cyl(-.095+s*.074,.954,tag,.003,.002,small(zinc),8)
  if(typing){
    // Twin rails directly below the rubber feet on the manual machine.
    for(const t of side)channel(b,-.089+.135*t,dark)
  }else{
    channel(b,-.081,col)
    // The pen tether above is through-bolted, down to its backing washer.
    b.cyl(.343,1.014,.246,.038,.004,zinc,16)
    b.cyl(.343,1.007,.246,.014,.01,a.brass,6)
    b.cyl(.343,.999,.246,.007,.006,small(a.steel),9)
    // The old fixing hole beside the through bolt has a dowel plug.
    b.cyl(.249,1.015,.225,.009,.002,a.ink,11)
    b.cyl(.249,1.014,.225,.008,.001,a.ash,11)
    b.print(.248,1.013,.224,.057,.048,rub[1],out,glaze)
  }
}
