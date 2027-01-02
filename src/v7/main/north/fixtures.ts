import { rub } from './wear'
import { seatedCap } from './ferrule'
import type { Kit, Surface } from '../../shared/kit'
import { api as a, side, out, small, round, screw } from '../craft/shop'

const catchHead=seatedCap(.0047,.005,6)
const catchAxis:[number,number,number]=[Math.PI,0,0]

// One complete 2 × 4 lens frame with a hinge on the wall side and
// spring catches opposite. Keep the original lamp and emitter coordinates.
export function lens(k:Kit,x:number,z:number){
  for(const s of side){
    const u=z+s*.361
    k.box(x-.271,3.232,u,.028,.011,.116,small(a.steel))
    k.cyl(x-.281,3.23,u,.006,.12,small(a.iron),6,out)
    k.mesh(catchHead,x+.272,3.221,u,small(a.rim),catchAxis)
  }
}

export function diffuser(k:Kit,x:number,z:number,pale:Surface){
  // A half-width ceiling tile needs its own tee as well as the stock
  // divider on the far edge. Retain the four stepped deflection plates.
  const t=z%1.2192
  const extra=z+(Math.abs(t)>.61?1:-1)*Math.sign(t)*.3048
  k.box(x,3.295,extra,.593,.011,.021,small(a.sage))
  for(const s of side){
    k.box(x+s*.275,3.274,z,.025,.016,.544,pale)
    k.cyl(x+s*.274,3.264,z,.0052,.005,small(a.iron),8)
  }
  k.cyl(x,3.226,z,.008,.012,small(a.iron),9)
}

function head(k:Kit,w:number,pale:Surface){
  for(const s of side){
    const x=s*(w/2-.089)
    k.box(x,3.053,.137,.073,.034,.197,pale)
    k.box(x,3.002,.237,.071,.103,.017,a.steel)
    screw(k,x,3.022,.2455,.004)
    k.box(x,2.955,.187,.071,.012,.103,pale)
  }
}

// Rolled Venetian slats. Two thin overlapping chords make the shallow
// crown; the ladders close around each edge and seat in the weighted rail.
export function blind(k:Kit,span:number,u:number,i:number,h:number,pale:Surface){
  const n=Math.floor(Math.min(h-.127,h*(.41+.12*(i%4)))/.066),end=3.067-.151-n*.066
  k.group(u,0,0,0,q=>{
    q.box(0,3.01,.19,span-.051,.099,.103,pale)
    head(q,span,pale)
    for(let j=0;j<n;j++){
      const y=3.067-.153-j*.066
      const tone=i%3===0?a.abs:pale
      q.box(0,y+.015,.1767,span-.073,.0025,.044,tone,[.639,0,0])
      q.box(0,y-.014,.2081,span-.073,.0025,.044,tone,[.838,0,0])
    }
    q.box(0,end,.196,span-.071,.031,.063,round(a.sage,.002))
    for(const s of side){
      const x=s*span*.294
      for(const z of [.158,.224])q.box(x,(3.01+end)/2,z,.009,3.01-end,.003,small(a.manila))
      q.box(x,end-.014,.193,.014,.006,.072,small(a.manila))
      q.box(s*(span/2-.04),end,.196,.017,.033,.065,small(a.rim))
    }
    const x=span*.37
    q.cyl(x,2.958,.232,.009,.026,a.iron,8)
    q.cyl(x,(2.958+end-.091)/2,.232,.0027,2.958-end+.091,a.abs,7)
    q.cyl(x,end-.094,.232,.009,.049,a.stone,8)
    q.cyl(x,end-.071,.232,.006,.012,a.iron,7)
  })
}

export function beads(k:Kit,u:number,span:number,y:number,h:number,pale:Surface){
  for(const s of side){
    k.box(u+s*(span*.5-.049),y,.045,.021,h-.051,.029,a.rim)
    k.box(u+s*.021,y,.047,.014,h-.058,.027,a.rim)
    k.box(u,y+s*(h*.5-.048),.051,span-.095,.024,.036,a.rim)
    k.box(u,y+s*(h*.5-.033),.107,span-.092,.013,.028,pale)
    k.box(u,y+s*(h*.5-.067),.153,.068,.046,.01,a.steel)
    screw(k,u,y+s*(h*.5-.067),.158,.0043)
  }
}

// Service trolleys catch the returns at the stretcher frame and wheel.
// Fix the kick plates at their corners. Only first aid gets a pair of
// sacrificial crash rails, well outside the original 2.08 m reveal.
export function entry(k:Kit,medical:boolean){
  for(const s of side){
    const x=s*1.118
    for(const u of side)for(const y of [.027,.255]){
      k.cyl(x+.054*u,y,.172,.0041,.0035,small(a.iron),6,out)
    }
    for(const y of [.342,1.148,2.102])screw(k,x,y,.1715,.004)
    if(!medical)continue
    const u=s*2.792
    for(const d of [-1.137,0,1.137]){
      k.box(u+d,.826,.119,.079,.11,.039,a.iron)
      k.box(u+d,.826,.149,.029,.067,.032,a.steel)
    }
    k.box(u,.826,.164,2.91,.14,.024,round(a.sage,.005))
    k.box(u,.826,.18,2.849,.097,.016,round(a.teal,.006))
    k.box(u,.827,.188,2.822,.033,.01,round(a.lake,.003))
    for(const t of side){
      k.box(u+1.439*t,.826,.166,.038,.139,.053,round(a.rim,.006))
      screw(k,u+1.439*t,.826,.1925,.005)
    }
    if(s===-1){
      rub(k,u+.995,.823,.194,.414,.028)
      rub(k,x,.149,.1728,.122,.09)
    }else rub(k,u-1.131,.82,.194,.224,.032)
  }
}
