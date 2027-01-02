import type { Kit, Surface } from '../../shared/kit'
import { hides } from '../../shared/world'
import { graphic, fill, line, type, stain } from '../../../print'
import { api as a, side, paint, round, small, bail, lock, pi, label, nicks, rng } from './shop'
import { checkIn, clipboard, memo, pile, penCup, pencil, tether } from './paper'
import { locker } from './wardrobe'
import { trestle } from './trestle'
import { typewriter } from './machines'
import { trace, badge, stamp } from './registry'

const colorways=[a.shell,paint('enamel',0xa7a184),a.sage,paint('enamel',0xc1bca9)]
const tabs=['A – F','G – L','M – R','S – Z','VENDORS','CLAIMS','LIFEGUARDS','1992 / 93','1994 / 95','1996','1997','1998','RETURNS','LOST ITEMS','SUPPLIES','LATE SHIFT']
function tab(n:number){
  const id=Math.abs(n)%tabs.length
  return graphic('office-tab-'+id,126,36,(g,w,h)=>{
    fill(g,['#cec19a','#e0c990','#e2dab7','#c4cbb5'][id%4],0,0,w,h)
    type(g,tabs[id],w/2,17,19,id===15?'#8d3e28':'#343732',w-11,id%3?'bold monospace':'pen:gate')
    line(g,'#794d36',1,4,30,122,30)
    stain(g,w,h,.138)
  })
}

// Condensation has sat in the lower hem of each drawer. Capillary staining
// rises from isolated chips in the fold rather than covering a cabinet.
export function foldedEdge(variant:number){
  return graphic('office:wet-hem'+variant,414,41,(g,w,h)=>{
    const r=rng(707193+variant*1231)
    for(let i=0;i<10;i++){
      const x=(i+r()-.5)*w/10,a=1.5+11*r()**3,height=(.12+.79*r()**3)*h
      const wash=g.createRadialGradient(x,h,0,x,h,Math.max(a,height)*1.16)
      wash.addColorStop(0,'#663d1dd6');wash.addColorStop(.54,'#9a622e74');wash.addColorStop(1,'#aa804000')
      g.fillStyle=wash;g.fillRect(x-height-a,h-height-a,(height+a)*2,height+a)
      for(let j=0;j<108;j++){
        const t=r()**2
        g.fillStyle=['#563424d4','#955324c3','#392214af','#9d713f72','#b5a06c7a'][j%5]
        g.fillRect(x+(r()-.5)*(1-t)*a*2,h-height*t-1, .4+r()*1.5,.55+r()**3*4)
      }
    }
    for(let i=0;i<124;i++)g.fillRect(r()*w,h-r()*3,r()*5,r()*1.7)
  })
}
type Series = {w?:number; d?:number; n?:number; seed?:number; paint?:Surface; simple?:boolean; transferFace?:(row:number,stock:Surface)=>Surface; pull?:number; soaked?:boolean; mobile?:boolean}
// Lateral files. Drawer-front thickness and the lock are inside the specified
// envelope; only a selected open drawer and the bail handles project beyond it.
export function files(b:Kit,x:number,z:number,count:number,h:number,yaw=0,opt:Series={}){
  const step=opt.w||1.09,w=step-.013,d=opt.d||.807,rows=opt.n||Math.round((h-.16)/.373)
  const seed=opt.seed??Math.abs(Math.floor((x+1)*17+z*433)),rnd=rng(seed)
  b.group(x,0,z,yaw,k=>{
    const paint=opt.paint||colorways[seed%4]
    const sill=opt.mobile?.076:0
    k.box(0,(.094+sill)/2,-.019,step*count-.064,.094-sill,d-.075,a.rim)
    k.box(0,.102,-.005,step*count-.023,.016,d-.016,a.iron)
    k.block(0,h/2,.021,step*count-.01,h,d+.046,'files')
    for(let j=0;j<count;j++){
      const u=step*(j-(count-1)/2),col=j&&rnd()<.23?colorways[(seed+j)%4]:paint
      const H=(h-.18)/rows,front=d/2
      k.box(u,(h+.085)/2,-.019,w,h-.131,d-.038,col)
      k.box(u,h-.014,0,w+.007,.028,d+.009,opt.simple?col:round(col,.004))
      k.box(u,(h+.06)/2,front-.037,w-.024,h-.169,.008,a.rim)
      for(const s of side)k.box(u+s*(w/2-.009),h*.5+.039,front-.018,.018,h-.156,.034,col)
      k.box(u,h-.047,front-.016,w-.036,.036,.034,col)
      if(!opt.simple)lock(k,u+w*.419,h-.047,front+.001)
      for(let i=0;i<rows;i++){
        const y=.116+(i+.5)*H
        const depth=j===0&&opt.pull&&i===rows-2?opt.pull:0
        const v=front+depth
        if(depth){
          k.box(u,y-H*.44,front+depth/2-.013,w-.072,.019,depth+.041,a.iron)
          for(const sign of side)k.box(u+sign*(w/2-.052),y-.03,front+depth/2-.012,.021,H-.112,depth+.04,col)
          for(let t=0;t<9;t++){
            const l=H/2-.042+rnd()*.049,f=front+depth*t/10
            k.box(u,y+.014,f,w-.14,l*1.52,.009,t%2?a.manila:a.paper)
            k.box(u+(t%3-1)*w*.22,y+l*.76+.025,f,.116,.024,.005,a.paper)
          }
          k.block(u,y,front+depth/2+.019,w-.04,H,depth+.047,'file-open')
        }
        k.box(u,y,v-.015,w-.055,H-.012,.032,opt.transferFace?.(i,col)??(opt.simple?col:round(col,.003)))
        const labelIndex=(seed+rows*j+i)%tabs.length
        if(opt.simple){
          if(!opt.soaked&&!opt.transferFace)k.box(u,y+.022,v+.02,.203,.025,.037,a.iron)
          else if(opt.soaked){
            k.box(u,y+.024,v+.035,.202,.016,.011,round(a.steel,.0023))
            k.box(u,y+.018,v+.037,.196,.003,.008,small(a.nickel))
            for(const s of side)k.box(u+s*.093,y+.024,v+.016,.014,.020,.03,small(a.iron))
          }
          k.box(u,y+.091,v+.004,.157,.054,.007,a.rim)
          k.print(u,y+.091,v+.008,.141,.039,tab(labelIndex))
        }else{
          // A metal label holder stands proud of the paint. The lower lip
          // is polished where the user's knuckles brush past it.
          k.box(u,y+.074,v+.004,.169,.057,.006,a.rim)
          k.print(u,y+.074,v+.0078,.147,.041,tab(labelIndex))
          k.box(u,y+.049,v+.01,.167,.006,.005,small(a.nickel))
          for(const s of side)k.box(u+s*.077,y+.075,v+.009,.008,.049,.005,small(a.steel))
          k.box(u,y-.01,v+.002,.152,.023,.0023,small(a.iron))
          bail(k,u,y+.005,v+.002,.192)
          if(rnd()>.7)nicks(k,u-.091,y-.019,v+.001,.054,seed+j*3+i)
          if(i===0&&j===0)nicks(k,u-.22,y-H*.5+.013,v+.001,.319,seed*2,a.oxide)
        }
        if(opt.soaked&&i===0){
          const sign=seed+j*11
          k.print(u,y-H*.5+.062,v+.0032,w-.059,.111,foldedEdge(sign%7),0,
            {mat:'trace',color:0xf4e1cd,rough:.92,shadow:false,density:0})
        }
      }
    }
  })
}

function island(b:Kit,typing:boolean){
  const id=typing?'typingDesk':'registryDesk'
  // Laminate wraps the top edge. A four millimetre birch backer leaves
  // the lip of the edge strip just visible inside the standing desk.
  // The registration island has a sanded, sage phenolic sheet. Keep
  // the clerk's counter glossier. At 156 samples/m the 8 mm backs of
  // both clipboards occlude real light on the working surface.
  const sheet=typing?a.ash:{...a.formica,color:0x758370,rough:.609,contact:156}
  b.box(0,1.06,0,2.48,.08,1.26,round(sheet,.007))
  b.box(0,1.018,0,2.47,.004,1.248,{...paint('wood',typing?0xb7916c:0xcbb598,.61,.0006),density:18})
  b.block(0,1.058,0,2.48,.084,1.26,id)
  trestle(b,typing,id)
  for(const s of side){
    b.box(0,1.052,s*.63,2.453,.042,.004,a.walnut)
    b.group(0,0,s*.632,s>0?0:pi,q=>{
      q.box(0,.956,-.034,.393,.077,.011,a.brass)
      q.print(0,.956,-.0277,.38,.062,label(typing?'PROOFING':'FORMS   •   03','','#394941','#e8dbc2',208,37))
      nicks(q,.152,1.05,.001,.354,s+3,small(a.oak))
    })
  }
  if(typing){
    b.group(-.073,1.1,-.089,.022,k=>typewriter(k,true))
    clipboard(b,.589,1.1,.225,-.22,memo)
    penCup(b,.919,1.1,-.353)
    pile(b,-.719,1.1,-.16,2,.066)
    pencil(b,.89,1.1,.286,.41)
    pile(b,-.849,1.1,.24,3,.009)
    trace(b,.277,1.1,.19,true)
    trace(b,-.269,1.1,.32)
    stamp(b,-.468,1.1,-.233,-.136)
    badge(b,-.544,1.1,.265,.179)
  }else{
    clipboard(b,-.016,1.1,.314,-.078,checkIn)
    clipboard(b,.463,1.1,-.316,pi+.056,memo)
    tether(b,.343,1.10,.246)
    penCup(b,.874,1.10,.306)
    pile(b,-.756,1.1,-.224,1,.058)
    pile(b,-.536,1.1,.276,1,.014,memo)
    pencil(b,-.896,1.1,.238,-.91,a.blacktop)
    badge(b,.891,1.1,-.206,-.193)
    trace(b,-.32,1.1,.443)
    trace(b,.634,1.1,.304,true)
  }
}
export function shelters(b:Kit){
  for(const h of hides)b.group(h.x,0,h.z,h.a,k=>h.kind==='locker'?locker(k,h.id):island(k,h.id==='typingDesk'))
}
