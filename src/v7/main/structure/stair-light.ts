import {graphic,circle,line,fill} from '../../../print'
import type {Kit} from '../../shared/kit'
import {trim,ink,pi,sides,nickel,reveal,bronze,recess} from './finish'

const body=ink('enamel',0x9b9b86,.48)
const lock=trim('steel',0x777367,.44)
const glare=ink('enamel',0x6e7365,.59)
const heat=trim('trace',0x55442d,.93)
const dirt=graphic('stairs:lampHeat',126,124,(g,w,h)=>{
  let state=36948101
  const rnd=()=>(state=Math.imul(state,1664525)+1013904223>>>0)/4294967296
  for(let i=0;i<70;i++){
    const x=w*(.126+.743*rnd()),y=h*(.281+.69*rnd())
    const a=g.createLinearGradient(x,y,x+4,h)
    a.addColorStop(0,'#38261500')
    a.addColorStop(1,'#3527131b')
    g.fillStyle=a;g.fillRect(x,y,1+rnd()*6,h-y)
  }
  for(let i=0;i<170;i++)circle(g,'#765b373f',rnd()*w,h*(1-rnd()**2),rnd()*.91)
})

// The last descent is normally seen with the lamp behind the treads.
// A small, caged 24 V bulkhead throws useful cross-light over the nosings
// and the bottom of the wall. Its circuit is independent of the garage.
export function footLight(b:Kit){
  b.group(37.91,-8.92,6.723,-pi/2,k=>{
    k.box(0,0,.017,.338,.162,.034,body)
    k.box(0,0,.036,.302,.147,.009,recess)
    for(const s of sides){
      k.box(.135*s,0,.058,.026,.142,.043,body)
      k.box(0,.062*s,.056,.244,.018,.038,body)
      k.rod(.158*s,0,.034,.158*s,0,.042,.0085,lock,8)
      k.box(.158*s,0,.042,.011,.002,.0011,reveal,[0,0,s*.21])
    }
    const color=0xd8ebd6
    k.box(0,0,.056,.244,.106,.027,{mat:'lamp',color,emit:2.39,circuit:9})
    k.box(0,.087,.0555,.348,.012,.111,glare)
    // The cast ribs are real shadow casters. The cover is never used as
    // a second light source. The ribs stand 17.5 mm clear of the glass.
    for(const x of [-.097,-.032,.032,.097]){
      k.box(x,0,.091,.007,.143,.008,glare)
      for(const s of sides)k.box(x,.067*s,.081,.007,.009,.012,glare)
    }
    k.print(0,.224,.0014,.464,.262,dirt,0,heat)
    k.light({x:0,y:0,z:.07,w:.244,d:.106,color,power:.068,circuit:9,normal:[0,0,1],id:'marker:C'})
  })
}

// The lamp sits in the fixed head of the interlock. The moving leaf can
// disappear without leaving a permanent blocker or a floating luminaire.
export function latchLight(b:Kit){
  b.group(.214,2.751,.068,0,k=>{
    k.box(0,0,.072,.349,.067,.144,body)
    k.box(0,.012,.158,.384,.064,.028,body)
    for(const s of sides){
      k.box(.183*s,-.011,.074,.017,.079,.148,glare)
      k.box(.1945*s,-.011,.119,.006,.066,.034,lock)
      k.rod(.161*s,.013,.172,.161*s,.013,.178,.006,nickel,8)
    }
    k.box(0,-.028,.136,.348,.037,.019,reveal)
    k.box(0,-.036,.041,.348,.02,.013,bronze)
    const color=0xffddb0
    k.box(0,-.038,.087,.346,.009,.077,{mat:'lamp',color,emit:1.18,circuit:9})
    k.light({x:0,y:-.043,z:.087,w:.346,d:.077,color,power:.053,circuit:9,id:'marker:E'})
  })
}

// Longest scratches cluster under the inboard end of the panic bar and
// below the hinge-side kick strip. Do not project the marks onto the frame.
const contact=graphic('stairs:exit',266,48,(g,w,h)=>{
  let state=761811344
  const rnd=()=>(state=Math.imul(state,1664525)+1013904223>>>0)/4294967296
  for(let i=0;i<165;i++){
    const x=rnd()*w*.91,y=rnd()*h
    line(g,i%3?'#241e154a':'#dccda662',.32+rnd()*.42,x,y,x+6+rnd()*12,y+.7+rnd()*3)
  }
  for(let i=0;i<25;i++){
    const x=(.31+.46*rnd())*w,y=h*(.36+.46*rnd())
    line(g,'#48342c88',.7,x,y,x+2+rnd()*21,y-4-rnd()*8)
    circle(g,'#41302356',x,y,rnd()*1.6)
  }
})
const bar=graphic('stairs:touch',252,20,(g,w,h)=>{
  fill(g,'#8a7757',0,0,w,h)
  const gradient=g.createLinearGradient(0,0,w,0)
  for(const [x,t] of [[0,.03],[.29,.11],[.55,.5],[.65,.81],[.82,.43],[1,.11]])
    gradient.addColorStop(x,'rgba(214,192,134,'+t+')')
  g.fillStyle=gradient;g.fillRect(0,0,w,h)
  for(let i=0;i<55;i++)line(g,'#4935219c',.31,(i*43)%w,(i*7)%h,(i*43)%w+2+(i%6),i*7%h-.7)
  for(let i=0;i<16;i++)line(g,'#ecd3836b',.42,111+i*4,i%h,121+i*4,i%h+2)
})
export function barWear(b:Kit){
  b.print(0,.154,.0622,1.357,.233,contact,0,heat)
  b.print(0,1.041,.1966,.836,.05,bar,0,trim('brass',0xfff8ef,.36))
}
