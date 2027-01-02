import type { Kit } from '../../shared/kit'
import { graphic, fill, line, type, border, stain, circle } from '../../../print'
import { api as a, pi, up, side, turned, ring, tube, paint, label, small, rng, round, skin } from './shop'

// Printed marks have transparent gaps, so the grain in the original laminate
// continues under the partial cup ring, carbon streaks and scratches.
const cupStain=graphic('craft-coffee-stain',148,149,(g,w,h)=>{
  const rand=rng(719)
  for(let j=0;j<110;j++){
    const t=rand()*pi*2
    g.beginPath()
    g.arc(w/2,h/2,47+rand()*6,t,t+rand()*.51)
    g.strokeStyle=rand()<.22?'#a78d64':'#b29669'
    g.lineWidth=.8+rand()*1.2
    g.stroke()
    if(j%3===1)circle(g,'#ab8b62',rand()*w,rand()*h,rand()*2)
  }
})
const carbon=graphic('craft-carbon-streaks',236,189,(g,w,h)=>{
  const rand=rng(79)
  for(let i=0;i<23;i++){
    const x=rand()*w,y=rand()*h
    line(g,['#a99069','#877253','#d8b584','#907c5c'][i%4],rand()+.9,x,y,
      x+rand()*31,y+rand()*12)
  }
  for(let j=0;j<84;j++)circle(g,'#897763',rand()*w,rand()*h,rand()*1.33)
})
export function trace(b:Kit,x:number,y:number,z:number,coffee=false){
  b.print(x,y+.00037,z,coffee?.109:.235,coffee?.109:.187,coffee?cupStain:carbon,up,{mat:'trace',color:0x67523a,rough:.71})
}
const pass=graphic('craft visitor pass',224,142,(g,w,h)=>{
  fill(g,'#e1d0a5',0,0,w,h)
  fill(g,'#713321',0,0,w,42)
  border(g,'#635537',5,5,w-10,h-10,1.7)
  type(g,'V I S I T O R',w/2,24,25,'#f4e4ba',w-23)
  type(g,'041',w/2,82,57,'#303530',w-32,'bold monospace')
  type(g,'PARKS   /   POOL 03',w/2,h-17,13,'#3a4937',w-19)
  stain(g,w,h,.093)
})
export function badge(b:Kit,x:number,y:number,z:number,yaw=0){
  b.group(x,y,z,yaw,k=>{
    skin(k,[0,0,0],[[.107,.077,.005,0],[.106,.076,.005,.002]],a.sage)
    k.print(0,.0025,0,.099,.066,pass,up)
    k.box(0,.003,-.04,.018,.005,.025,a.nickel)
    k.cyl(0,.006,-.038,.003,.003,a.iron,10)
    k.box(0,.004,-.064,.014,.006,.043,a.stone)
    ring(k,[0,.004,-.087],.011,.0017,a.steel)
    const p:[number,number,number][]=[[0,.003,-.093],[-.051,.003,-.107],[-.079,.003,-.092],
      [-.104,.003,-.049],[-.149,.003,-.038],[-.186,.003,-.101],[-.176,.003,-.129],
      [-.128,.003,-.14],[-.06,.003,-.12],[0,.003,-.088]]
    tube(k,p,.0034,a.teal,41)
  })
}
export function stamp(b:Kit,x:number,y:number,z:number,yaw=0){
  b.group(x,y,z,yaw,k=>{
    const dye=paint('fabric',0x61221e)
    skin(k,[0,0,0],[[.16,.105,.008,0],[.167,.109,.012,.003],[.167,.109,.01,.019],
      [.156,.099,.007,.02],[.156,.099,.006,.015]],a.iron,up,3,'last')
    k.box(0,.017,0,.154,.004,.096,dye)
    k.cyl(0,.014,-.055,.005,.134,a.steel,12,[0,0,pi/2])
    k.box(0,.052,-.095,.164,.109,.008,round(a.steel,.003),[-.81,0,0])
    k.print(0,.052,-.087,.129,.062,label('NO. 03','CARMINE  /  REFILL','#894034','#e5cfa0',141,64),[-.81,0,0])
    k.group(.016,0,.13,-.16,q=>{
      q.box(0,.004,0,.089,.008,.037,a.red)
      q.box(0,.017,0,.096,.018,.046,round(a.walnut,.004))
      q.print(0,.017,.0235,.078,.014,label('ADMITTED','','#e6d6ab','#783326',113,24))
      turned(q,[0,.025,0],[[.018,0],[.022,.004],[.022,.011],[.014,.02],
        [.013,.046],[.019,.063],[.02,.074],[.017,.079],[0,.081]],a.blacktop,16)
      ring(q,[0,.034,0],.022,.0016,small(a.brass))
    })
  })
}
const message=graphic('registry till cards',196,262,(g,w,h)=>{
  fill(g,'#e3ddbc',0,0,w,h)
  type(g,'IN CASE OF',w/2,24,18,'#654b3d',w-24)
  type(g,'EMERGENCY',w/2,50,23,'#8d3623',w-28)
  line(g,'#526352',2,17,72,w-17,72)
  for(const [i,s] of ['DIAL  0','POOL   03','STAIRS   C'].entries()){
    type(g,s,w/2,100+i*36,21,'#263c3a',w-35,'bold monospace')
  }
  type(g,'STAY ON THE LINE',w/2,h-25,15,'#424435',w-30)
  stain(g,w,h,.12)
})
export function till(b:Kit){
  b.box(0,.007,0,.283,.014,.156,round(a.walnut,.004))
  b.box(0,.119,-.055,.272,.211,.018,a.oak)
  b.box(0,.04,.062,.282,.071,.021,a.walnut)
  for(const s of side)b.box(.131*s,.063,.004,.017,.096,.102,a.oak)
  for(let j=0;j<4;j++){
    const x=.008*Math.sin(3*j),y=.136-j*.005,z=-.033+j*.018
    b.box(x,y,z,.172,.214,.015,j%2?a.paper:a.manila)
    if(j<3)b.box(x,(y-.093)/2,z,.084,y-.121,.016,a.manila)
    if(j===3)b.print(x,y,z+.0081,.17,.211,message)
  }
  b.print(0,.045,.073,.173,.033,label('TAKE ONE','','#303a31','#e9dcba',146,31))
}
