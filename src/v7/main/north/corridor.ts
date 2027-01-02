import type { Kit } from '../../shared/kit'
import { rooms } from '../../shared/world'
import { api as a, side, pi, paint, screw, label } from '../craft/shop'
import { mint, pale, graphite } from './ceiling'
import { corridorDetails } from './service'
import { pipeRow, chase } from './pipework'
import { grille, warning, motor, returnDuct } from './returns'

const wall=paint('plaster',0xc4c2af)
export function back(b:Kit){
  const r=rooms.back,near=1.1,depth=r.d*.5-near-.12,H=r.h*.83,w=(r.w-.4)/6
  for(const s of side){
    for(let i=0;i<6;i++){
      const x=-r.w/2+.2+(i+.5)*w,z=s*(near+depth/2),u=x-w/2
      const collision='corridor-partition'
      if(s<0&&i<5){
        // The three return pipes pass through a common low service chase.
        b.box(u,H*.5,z+.257,.136,H,depth-.514,wall)
        b.box(u,2.25,-5.14,.136,.976,.53,wall)
        chase(b,u,i===2||i===4?1:i===3?-1:0)
      }else b.box(u,H*.5,z,.136,H,depth,wall)
      b.block(u,H*.5,z,.136,H,depth,collision)
      b.box(u,H+.018,z,.162,.038,depth,pale)
      // The service faces of the three open bays and the D landing
      // are seen from behind. Protect their exposed corners and feet.
      const left=s<0?i===2||i===4||i===5:i===3
      const right=s<0?i===3||i===5:i===4
      for(const t of side)if(t>0?left:right){
        b.box(u+.075*t,.067,z,.015,.134,depth-.012,graphite)
        b.box(u+.072*t,1.34,s*1.179,.011,2.68,.138,mint)
      }
      if(right)b.group(u,0,s*1.1,s<0?0:pi,g=>{
        g.box(0,1.371,.007,.164,2.742,.025,mint)
        g.box(0,.147,.025,.159,.288,.012,a.iron)
        for(const y of [.077,.226,1.229,2.539])screw(g,0,y,y<.3?.031:.02,.005)
      })
      if(i===5&&s<0)continue
      const hole=(s<0&&(i===2||i===4))||(s>0&&i===3)
      const X=hole?x-w*.33:x,W=hole?w*.34:w
      b.box(X,H/2,s*near,W,H,.16,wall)
      b.block(X,H/2,s*near,W,H,.16,collision)
      b.box(X,H+.018,s*near,W,.038,.172,pale)
      b.box(X,.082,s*1.011,W,.164,.021,graphite)
      b.box(X,1.265,s*1.007,W,.093,.028,mint)
      b.box(X,1.257,s*.988,W,.019,.013,graphite)
      b.group(X,0,s*1.02,s>0?pi:0,k=>corridorDetails(k,W,s>0?i:i+6))
      if(hole)b.box(X+W/2,1.383,s*1.1,.047,2.766,.196,mint)
      else b.group(X+(s>0&&!i?-.124:.84),1.659,s*1.02,s>0?pi:0,k=>{
        k.box(0,0,.013,.229,.104,.026,a.iron)
        k.print(0,0,.027,.203,.083,label((s>0?'S–':'N–')+'0'+(i+1),'','#365246','#ecdfb9',81,33))
      })
      if(s>0)b.group(x,0,z,pi,g=>motor(g,i===3))
    }
  }
  pipeRow(b)
  // The middle louvre is on the short return beside the opening, not
  // suspended across the open bay.
  for(const x of [-7,-3.282,4])b.group(x,0,-1.02,0,grille)
  returnDuct(b,-3.282,true)
  returnDuct(b,4.501,false)
  b.group(1.4,0,-1.02,0,warning)
  // The same arrows face the south partition at both ends. From D,
  // hotel stair F really is to the left and exchange 06 to the right.
  for(const [x,y]of [[-8.877,1.874],[10.494,2.018]])b.group(x,y,1.02,pi,k=>{
    k.box(0,0,.015,1.583,.423,.041,graphite)
    for(const s of side)for(const t of side)screw(k,s*.781,t*.191,.036,.005)
    k.print(0,0,.037,1.543,.375,label('←    STAIR F    /    HOTEL','06   EXCHANGE      →','#304c42','#e9e1ba',331,87))
  })
}

export { south } from './landing'
