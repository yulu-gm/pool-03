import type {Kit} from '../../shared/kit'
import {graphic,fill} from '../../../print'
import {staged} from '../../shared/survey'
import {api as a,pi,side,out,paint,round,small,rng,label} from './shop'
import {files} from './storage'
import {testBell} from './controls'
import {folded} from './linen-folds'

// Double-faced store racks. Slotted 60 mm standards, drop-in trays,
// one crossmember down the middle and a diagonal strap at each end.
// Both ends stay open to view. All steelwork fits inside the V7H stops.
const post=paint('enamel',0x5e665e,.51)
const pan=paint('enamel',0x9fa594,.47)
const slot=graphic('L0-punched-channel',18,528,(g,w,h)=>{
  // Punch at 62.3 mm, with ten holes between the two tray fasteners.
  for(let j=-3;j<=31;j++){
    const y=h*(1-(.244+j*.0623-.04)/2.18)
    fill(g,'#9c9982',3,y-3.8,w-6,6.6)
    fill(g,'#494d46',3.4,y-3,w-6.8,6.6)
    fill(g,'#252923',4,y-2.6,w-8,5.2)
    fill(g,'#1d201c',6,y,w-12,4.1)
    if(j%10===0)fill(g,'#665038',1,y+3,16,1.1)
  }
})
const rivet=small(a.steel),worn=small(a.rim),seam=small(a.iron)
function steelwork(b:Kit,hand:boolean){
  b.block(0,1.12,0,1.978,2.24,1.779,'linen-shelf')
  for(const u of side){
    for(const v of side){
      const x=.928*u,z=.813*v
      b.box(x,.017,z,.109,.034,.126,a.rim)
      b.box(x,.037,z,.092,.006,.104,seam)
      b.box(x,1.134,z,.060,2.188,.063,round(post,.002))
      b.box(x,2.234,z,.064,.012,.068,worn)
      b.print(x,1.13,.8456*v,.032,2.18,slot,v<0?pi:0,post)
      for(let i=0;i<4;i++){
        const y=.244+.623*i
        b.box(.895*u,y-.013,z,.006,.082,.061,seam)
        b.box(.865*u,y-.035,z,.055,.008,.059,seam)
        b.cyl(x,y,.8465*v,.015,.004,worn,10,out)
        b.cyl(x,y,.853*v,.011,.009,i===0&&u===v?small(a.oxide):rivet,6,out)
      }
    }
    // A single tension strap on each end, opposite diagonals.
    b.box(.961*u,1.1785,0,.006,.038,Math.hypot(1.869,1.626)+.042,post,[-Math.atan2(1.869,1.626*u),0,0])
    for(const v of side)b.cyl(.964*u,v===u?2.113:.244,.813*v,.016,.012,seam,8,[0,0,pi/2])
  }
  for(let i=0;i<4;i++){
    const y=.244+.623*i
    b.box(0,y+.023,0,1.784,.016,1.692,{...pan,contact:18})
    b.box(0,y-.008,0,1.772,.046,.042,post)
    for(const s of side){
      b.box(0,y-.008,.837*s,1.784,.046,.018,pan)
      b.box(0,y-.028,.819*s,1.784,.006,.018,seam)
      b.box(.883*s,y-.008,0,.018,.046,1.656,post)
      // Local chips from repeatedly lifting the return edge of a bundle.
      for(let j=0;j<3;j++){
        const x=.505*Math.sin(i*9+7*s+j*.14+(hand?1:0))
        b.box(x,y+.026-j*.001,.8467*s,.017+.011*j,.002,.001,j===0?rivet:seam)
      }
    }
  }
  const art=label(hand?'HAND TOWELS':'BATH SHEETS','','#304038','#e1d09f',158,33)
  for(const s of side){
    b.box(0,2.1,.852*s,.381,.084,.012,a.rim)
    b.box(0,2.14,.861*s,.383,.008,.012,rivet)
    b.print(0,2.1,.859*s,.359,.068,art,s<0?pi:0)
    for(const u of side)b.cyl(.183*u,2.11,.859*s,.0045,.003,rivet,6,out)
  }
}

function fillTray(b:Kit,hand:boolean,tier:number){
  // Hand towels are quarter folded. Bath sheets have two deep returns.
  // Leave a picking space at the aisle edge, the back row stays full.
  const columns=hand?4:2,rows=hand?3:2
  for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
    if(hand&&tier===1&&i===2&&j===2)continue
    const seed=(hand?2401:5311)+37*tier+7*j+i,random=rng(seed)
    const x=(i-(columns-1)/2)*(hand?.429:.855)+.018*(random()-.5)
    const z=(j-(rows-1)/2)*(hand?.541:.812)+.02*(random()-.5)
    const w=(hand?.333:.742)+.017*random(),d=(hand?.43:.677)+.026*random()
    const hero=tier===2&&(hand?j===2&&i===1:j===1&&i===1)
    const edge=tier>0&&(j===0||j===rows-1)
    const h=hero?.341:hand?.149+.217*random():.195+.208*random()
    const stock=hero?'hero':edge&&(i+tier)%2===0?'top':hand?'wagon':'shelf'
    b.group(x,.275+tier*.623,z,(j===0?pi:0)+.037*(random()-.5),k=>folded(k,0,0,0,w,h,d,seed,stock))
  }
}
export function* linenSteps(b:Kit){
  testBell(b,0,-9.6,pi/2)
  for(const s of side){
    const x=2.75*s,z=-9.6+(s>0?.614:1.832)
    b.group(x,0,z,0,k=>steelwork(k,s<0))
    for(let i=0;i<3;i++){
      yield
      b.group(x,0,z,0,k=>fillTray(k,s<0,i))
    }
    files(b,s*3.55,-14.585,3,1.61,0,{simple:true})
  }
}
export const linens=staged(linenSteps)
