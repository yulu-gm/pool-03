import {PlaneGeometry,TorusGeometry,Float32BufferAttribute} from 'three'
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

// Prismatic ribbing is in the cover, behind the cast grille. The
// exposed edge of the opal lens beds into the gasket at z = 55.5 mm.
// Aged ends and the clamp shadow leave a softer shoulder on the glass.
const opal=graphic('stairs:opal',158,65,(g,w,h)=>{
  let seed=785
  const noise=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  fill(g,'#fffef7',0,0,w,h)
  for(let x=2;x<w;x+=4.8){
    line(g,'#74684187',.9,x,0,x,h)
    line(g,'#98846748',.7,x+1,0,x+1,h)
  }
  for(let y=0;y<h;y+=12.6)line(g,'#c6bba369',.42,0,y,w,y)
  for(let j=0;j<259;j++){
    const x=w*noise(),y=h*noise()**2
    circle(g,'#86611a77',x,j%3?y:h-y,.16+.98*noise())
  }
})
const lens=new PlaneGeometry(.244,.106,12,8)
const {uv,position}=lens.attributes
const tint=new Float32Array(3*position.count)
for(let i=0;i<position.count;i++){
  const x=2*uv.getX(i)-1,y=2*uv.getY(i)-1
  const arc=(1-x**6)*(1-y**4)
  position.setZ(i,.0554+.01435*arc)
  const light=.086+(.91-.386*x*x-.41*y*y)*arc
  tint[3*i]=light;tint[3*i+1]=light*(.93+.07*arc);tint[3*i+2]=light*(.76+.24*arc)
}
lens.setAttribute('color',new Float32BufferAttribute(tint,3))
lens.computeVertexNormals()
lens.name='stair-cage'
const ferrule=new TorusGeometry(.0165,.008,7,6,pi/2)
const seal=trim('rubber',0x4b493d,.86)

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
    // The front retainer is removable. The lower gland takes the
    // 16 mm conduit down to a close-set elbow in the cast-in ferrule.
    k.box(0,0,.048,.244,.106,.015,seal)
    k.cyl(0,-.167,.0175,.008,.172,body,8)
    k.cyl(0,-.091,.0175,.013,.02,lock,6)
    k.mesh(ferrule,0,-.253,.001,body,[pi,pi/2,0])
    k.rod(0,-.2695,0,0,-.2695,.005,.021,lock,8)
    k.box(0,-.201,.004,.062,.02,.008,lock)
    k.box(0,-.201,.017,.022,.016,.024,lock)
    for(const s of sides){
      k.rod(.023*s,-.201,.008,.023*s,-.201,.011,.005,nickel,6)
      for(const t of sides){
        k.rod(.135*s,.056*t,.07945,.135*s,.056*t,.083,.0055,nickel,8)
        k.box(.135*s,.056*t,.083,.009,.0013,.0008,seal,[0,0,s*t*.69])
      }
    }
    const color=0xd8ebd6
    k.mesh(lens,0,0,0,{mat:'lamp',color,emit:.946,circuit:9,mark:opal})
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
      k.box(.161*s,.013,.178,.01,.0017,.0011,recess,[0,0,-s*.25])
      k.box(.178*s,-.051,.088,.009,.003,.052,lock)
      k.cyl(.178*s,-.054,.087,.0049,.003,nickel,7)
    }
    k.box(0,-.028,.136,.348,.037,.019,reveal)
    k.box(0,-.036,.041,.348,.02,.013,bronze)
    const color=0xffddb0
    k.box(0,-.038,.087,.346,.009,.077,{mat:'lamp',color,emit:.978,circuit:9,mark:opal})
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
