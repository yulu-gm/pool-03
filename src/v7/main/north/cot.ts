import * as T from 'three'
import type { Kit } from '../../shared/kit'
import { api as a, along, out, pi, side, small, paint, skin, round, label, nicks, screw } from '../craft/shop'
import { mint, pale, graphite } from './ceiling'
import { bedding } from './linen'
import { oxide, swivel } from './wear'

const tyre=paint('rubber',0x484842,.73)
const enamel=paint('enamel',0xadb4a3,.43)
const rail=paint('steel',0x9ca29e,.34)

// A trailing swivel fork. The brake tongue is reachable only from the
// foot end. The through-axle clamps the cheeks outside the tyre.
function caster(k:Kit,brake:boolean){
  k.cyl(0,.05,.032,.05,.027,tyre,14,along)
  k.cyl(0,.05,.032,.029,.031,a.steel,10,along)
  k.cyl(0,.05,.032,.009,.055,a.iron,6,along)
  for(const s of side)k.box(s*.019,.079,.016,.006,.082,.032,small(a.steel),[-.481,0,0])
  k.box(0,.113,0,.048,.011,.05,a.iron)
  k.cyl(0,.125,0,.026,.015,rail,9)
  k.cyl(0,.141,0,.018,.018,graphite,9)
  if(brake){
    k.box(0,.11,.049,.029,.009,.087,small(a.iron),[.103,0,0])
    k.box(0,.104,.093,.038,.012,.035,small(a.ink),[.103,0,0])
  }
}

function chassis(k:Kit,index:number){
  for(const t of side){
    const z=.771*t
    k.box(0,.492,z,.88,.066,.054,graphite)
    for(const s of side){
      const x=.372*s
      k.group(x,0,z,t*(s*.534+index*.225),q=>caster(q,t===1&&s===-1))
      k.cyl(x,.308,z,.024,.328,enamel,10)
      k.cyl(x,.152,z,.026,.022,rail,10)
      k.box(x,.448,z,.062,.087,.067,mint)
      if(index===4&&s===-1&&t===1)swivel(k,x,z,.109,.761)
    }
    k.cyl(0,.237,z,.016,.753,rail,9,along)
    k.box(.402*t,.531,0,.066,.062,2.182,graphite)
    k.cyl(.372*t,.341,0,.014,1.549,enamel,9,out)
  }
  k.box(0,.576,0,1.002,.038,2.19,enamel)
  for(const s of side){
    k.box(s*.509,.561,0,.026,.071,2.197,round(mint,.006))
    k.box(0,.561,s*1.103,1.032,.069,.029,round(mint,.004))
    // Bonded rubber corner guards bridge both apron folds.
    for(const t of side)skin(k,[s*.497,.508,t*1.093],[
      [.069,.069,.018,0],[.084,.084,.023,.009],[.084,.084,.023,.088],
      [.077,.078,.018,.095]],tyre,undefined,2)
  }
  k.box(0,.544,1.119,.918,.014,.008,a.steel)
  if(index===4||index===1){
    nicks(k,.343,.567,1.117,.094,89+index)
    oxide(k,-.308,.556,1.118,.238,.026,index)
  }
}

function guard(k:Kit,s:number){
  const x=s*.512,z0=-.976,z1=-.065,r=.064
  // Each half-rail hinges in two sockets on the platform apron.
  for(const z of [z0,z1]){
    k.box(x,.588,z,.045,.069,.063,a.iron)
    k.cyl(x,.61,z,.012,.057,rail,8,along)
  }
  const path=[
    [.605,z0,0],
    ...Array.from({length:6},(_,i)=>{
      const theta=pi*i/10
      return [.836+r*Math.sin(theta),z0+r-r*Math.cos(theta),theta]
    }),
    ...Array.from({length:6},(_,i)=>{
      const theta=pi*(.5+i/10)
      return [.836+r*Math.sin(theta),z1-r-r*Math.cos(theta),theta]
    }),
    [.605,z1,pi]
  ]
  const bend=new T.PlaneGeometry(1,1,10,path.length-1)
  const p=bend.attributes.position
  for(let i=0;i<p.count;i++){
    const [y,z,theta]=path[Math.floor(i/11)],t=2*pi*(i%11)/10
    const d=.015*Math.cos(t)
    p.setXYZ(i,.015*Math.sin(t),y+d*Math.sin(theta),z-d*Math.cos(theta))
  }
  bend.computeVertexNormals()
  bend.userData.lightFace=s>0?0:1
  k.mesh(bend,x,0,0,rail)
  k.cyl(x,.759,(z0+z1)/2,.009,z1-z0,rail,8,out)
}

function head(k:Kit,index:number){
  k.box(0,.845,-1.089,1.043,.554,.052,round(mint,.011))
  k.box(0,1.117,-1.089,1.072,.035,.067,round(enamel,.007))
  for(const s of side){
    k.box(s*.463,.822,-1.116,.051,.588,.033,enamel)
    k.cyl(s*.463,.701,-1.09,.011,.074,rail,8,out)
    screw(k,.463*s,1.066,-1.063,.006)
  }
  // Numbered enamel insert in a folded steel channel, with its two screws.
  k.box(0,1.01,-1.06,.347,.111,.014,a.iron)
  k.box(0,1.01,-1.052,.34,.103,.009,pale)
  k.print(0,1.01,-1.047,.303,.094,label('BED   0'+index,'FIRST AID','#c4cbbd','#27403b',158,49))
  for(const s of side)screw(k,s*.161,1.011,-1.048,.004)
}

export function cot(k:Kit,index:number){
  k.block(0,.561,0,1.093,1.122,2.283,'hospital-cot')
  chassis(k,index)
  k.group(0,0,-.006,0,b=>head(b,index))
  for(const s of side)guard(k,s)
  bedding(k,index)
}
