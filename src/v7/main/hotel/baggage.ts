import * as T from 'three'
import type {Kit,Surface} from '../../shared/kit'
import {graphic,fill,line,type,circle,stain} from '../../../print'
import {api as a,small,round,paint,screw,side,out,up,skin,tube,pi} from '../craft/shop'
import {bronze} from './lamps'

const pad=small(a.ink)
const biscuit=paint('leather',0x885338,.39)
const pine=paint('leather',0x384f49,.47)
const ox=paint('leather',0x5d312a,.42)
const canvas=paint('fabric',0x65644a,.78)
const binding=small(paint('leather',0x452820,.44))
const metal=small(bronze)
const silver=small(a.nickel)
const tickets=[118,123,115,112].map((n,i)=>graphic('05:claim-'+n,97,61,(g,w,h)=>{
  fill(g,i%2?'#cfbc92':'#e6d3b0',0,0,w,h)
  fill(g,'#7a3627',0,0,w,16)
  type(g,'PORT  ALDER',w*.5,9,10,'#ebe3c4',78,'bold serif')
  for(let x=5;x<w;x+=4)line(g,'#93775b',.81,x,45,x+2,45)
  type(g,'B  '+n,w*.5,31,21,'#49372e',79,'bold monospace')
  type(g,'KEEP THIS STUB',w*.5,53,10,'#49372e',75,'bold monospace')
  for(const x of [6,w-6])circle(g,'#665338',x,32,2)
  stain(g,w,h,.148)
}))

// The strap follows the section of the case, including the small detour
// over the lid seam. The 2.7 mm return passes under the shell between the
// 8 mm rubber feet, leaving the tread of the luggage cart unobstructed.
function strap(b:Kit,x:number,z:number,h:number,cut:number,k:Surface){
  function trace(path:T.Path,t:number){
    const half:[number,number][]=[
      [z-.016,.008-t],[z-.0025+t,.015-t*.63],[z+t,.038],
      [z+t,cut-.025],[z+.003+t,cut-.007],[z+.003+t,cut+.007],[z+t,cut+.021],
      [z+t,h-.023],[z-.0065+t*.8,h-.006+t*.68],[z-.0215,h+t]]
    path.moveTo(...half[0])
    for(const [a,y] of half.slice(1))path.lineTo(a,y)
    for(const [a,y] of half.reverse())path.lineTo(-a,y)
    path.closePath()
  }
  const belt=new T.Shape(),inner=new T.Path()
  trace(belt,.0027);trace(inner,0)
  belt.holes.push(inner)
  b.mesh(new T.ExtrudeGeometry(belt,{depth:.026,bevelEnabled:false}),x-.013,0,0,binding,pi/2)
  for(const u of side){
    b.cyl(x,h+.003,.624*z*u,.004,.001,k,8)
    b.box(x+u*.014,cut-.034,z+.005,.004,.039,.005,k)
    b.box(x,cut-.034+u*.018,z+.005,.027,.004,.005,k)
    b.cyl(x,cut+.024*u-.036,z+.003,.0025,.002,pad,8,out)
  }
  b.box(x,cut-.033,z+.003,.025,.036,.002,binding)
  b.box(x,cut-.034,z+.006,.003,.039,.003,k)
}

function suitcase(b:Kit,w:number,h:number,d:number,i:number,s:Surface){
  const k=i%2?silver:metal
  const cut=h*.695
  for(const t of side)for(const u of side)b.cyl(.383*w*t,.004,.37*d*u,.018,.008,pad,9)
  // One closed body with separate rolled welt, riveted wrap straps,
  // hinge leaves, stamped draw latches and a folding leather handle.
  skin(b,[0,0,0],[[w-.032,d-.032,.042,.008],[w-.005,d-.005,.036,.015],[w,d,.032,.038],
    [w,d,.037,h-.023],[w-.012,d-.013,.041,h-.006],[w-.04,d-.043,.043,h]],s,up,4)
  skin(b,[0,0,0],[[w,d,.034,cut-.009],[w+.005,d+.005,.034,cut-.007],
    [w+.005,d+.005,.034,cut+.006],[w,d,.034,cut+.009]],binding,up,3,false)
  skin(b,[0,0,0],[[w+.0055,d+.0055,.034,cut-.002],[w+.006,d+.006,.034,cut+.001]],k,up,3,false)
  const glass=small(a.rim)
  for(const t of side){
    const x=.327*w*t,z=d/2
    b.box(x,cut,-z-.005,.066,.048,.01,k)
    b.box(x,cut,-z-.012,.063,.011,.01,glass)
    b.box(x,cut,z+.006,.058,.061,.012,round(k,.003))
    b.box(x,cut-.003,z+.012,.04,.047,.005,round(glass,.002))
    b.box(x,cut+.002,z+.016,.032,.036,.005,k)
    b.cyl(x,cut-.004,z+.021,.006,.006,binding,9,out)
    for(const u of side)screw(b,x+u*.024,cut-.021,z+.011,.002,a.iron)
    b.box(.074*t,cut-.021,z+.003,.041,.03,.006,k)
    b.rod(.074*t,cut-.021,z+.004,.074*t,cut-.019,z+.028,.007,k,9)
    if(i===0||i===3)strap(b,.24*w*t,z,h,cut,k)
  }
  tube(b,[[-.074,cut-.019,d/2+.025],[-.064,cut-.029,d/2+.045],[0,cut-.037,d/2+.049],
    [.064,cut-.029,d/2+.045],[.074,cut-.019,d/2+.025]],.009,binding,13,7)
  // A removable two-part paper check. Leave the owner's slip visible.
  b.group(.018,h+.002,0,.032*(1-i),q=>{
    q.box(0,0,0,.111,.004,.077,round(binding,.005))
    q.print(0,.0023,0,.102,.066,tickets[i],up)
  })
}
export function baggage(index:number){
  return (k:Kit)=>{
    const cases:[number,number,number,number,number,Surface][]=index?
      [[-.284,.061,.467,.207,.441,ox],[.243,-.095,.432,.282,.411,canvas]]:
      [[-.283,-.046,.436,.253,.463,pine],[.238,.083,.448,.143,.376,biscuit]]
    for(const [j,[x,yaw,w,h,d,material]] of cases.entries())
      k.group(x,.875,.008,pi+yaw,q=>suitcase(q,w,h,d,2*index+j,material))
  }
}
