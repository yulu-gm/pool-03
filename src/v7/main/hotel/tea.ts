// The used tea service sits in the strip between the 504 lock and the
// banquet passage. Dimensions in metres, measured from the actual pile.
import * as T from 'three'
import type {Kit,Surface} from '../../shared/kit'
import {graphic,fill,border,circle,line,type,stain} from '../../../print'
import {api,pi,side,up,rng,paint,small,turned,skin,tube} from '../craft/shop'
import {bronze} from './lamps'

const china:Surface={...paint('ceramic',0xfff7e5,.22),density:43}
const green:Surface={...china,color:0x366056,rough:.29,shadow:false}
const gilt:Surface={...paint('brass',0xbf944a,.28),density:38,shadow:false}
const rim=small(paint('brass',0xb87a37,.32))
const service=graphic('504:liner',312,190,(g,w,h)=>{
  fill(g,'#e9debf',0,0,w,h)
  border(g,'#456058',5,5,w-10,h-10,1.55)
  border(g,'#957948',8,8,w-16,h-16,.75)
  type(g,'PORT   ALDER',w*.5,169,11,'#34534a',98,'bold serif')
  line(g,'#7b5e33',.8,118,161,194,161)
  // The cup was set down here before being put back on its saucer.
  const r=rng(504)
  for(let j=0;j<23;j++){
    const a=2*pi*r()
    g.beginPath();g.arc(164,137,13+1.5*r(),a,a+r()**2*2)
    g.strokeStyle='#6a371749';g.lineWidth=.5+r()*1.4;g.stroke()
  }
  for(let i=0;i<21;i++){
    const x=148+46*r(),y=146+12*r()-28*r()
    circle(g,'#7f482775',x,y,.45+1.5*r()**4)
  }
  for(let i=0;i<260;i++)fill(g,'#5636271e',r()*w,r()*h,.55,1.83)
  stain(g,w,h,.105)
})
// A hollow, tapering porcelain spout. The final rings turn inwards over a
// rounded lip. The throat darkens behind the mouth, including from above.
function spout(){
  const row=[
    [.061,.059,.027],[.081,.068,.023],[.092,.08,.018],[.099,.097,.014],
    [.104,.118,.012],[.111,.131,.011],[.125,.144,.013],[.126,.146,.0125],
    [.126,.146,.009],[.124,.144,.008],[.111,.131,.007],[.104,.118,.007],[.099,.097,.003]
  ]
  const n=12,p:number[]=[],a:number[]=[],ix:number[]=[]
  row.forEach(([x,y,r],j)=>{
    const lo=row[Math.max(0,j-1)],hi=row[Math.min(7,j+1)]
    const theta=j>=6?.99:Math.atan2(hi[1]-lo[1],hi[0]-lo[0])
    const v=Math.cos(theta),u=Math.sin(theta)
    for(let i=0;i<n;i++){
      const c=Math.cos(2*pi*i/n),s=Math.sin(2*pi*i/n)
      p.push(x+r*c*u,y-r*c*v,r*s)
      const light=j<9?1:j===9?.49:j===10?.073:.011
      a.push(light,.973*light,.927*light)
      if(j===0)continue
      const k=n*j+i,h=n*j+(i+1)%n
      ix.push(k-n,k,h-n,h-n,k,h)
    }
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(a,3))
  g.setIndex(ix);g.computeVertexNormals()
  return g
}
// Sample the curved glaze under a single overhead projection. Decreasing
// receptance near the foot follows the change in slope under the belly.
function glaze(b:Kit,rows:number[][]){
  const form=new T.LatheGeometry(rows.map(([r,h])=>new T.Vector2(r,h)),26)
  const tint:number[]=[]
  for(let i=0;i<form.attributes.position.count;i++){
    const v=rows[i%rows.length][2]
    tint.push(v,v,v)
  }
  form.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  form.userData.lightFace=2
  b.mesh(form,0,0,0,china)
}
function pot(b:Kit){
  // Each band shares both contour rings with the body. No foil surfaces
  // hover over the curved glaze or flicker in the down-hall view.
  turned(b,[0,0,0],[[0,.004],[.042,.004],[.045,0],[.052,0],[.053,.006]],china,26)
  turned(b,[0,0,0],[[.053,.006],[.057,.01]],gilt,26)
  glaze(b,[[.057,.01,.27],[.064,.016,.38],[.073,.031,.48],[.078,.056,.59],[.079,.079,.67],[.077,.10,.76]])
  turned(b,[0,0,0],[[.077,.1],[.076,.104],[.075,.107]],green,26)
  turned(b,[0,0,0],[[.075,.107],[.074,.11]],china,26)
  turned(b,[0,0,0],[[.074,.11],[.073,.112]],gilt,26)
  glaze(b,[[.073,.112,.81],[.069,.123,.89],[.058,.14,.99],[.051,.154,.91],[.051,.158,.77],[.055,.162,.73]])
  turned(b,[0,0,0],[[.055,.162],[.055,.166]],green,26)
  turned(b,[0,0,0],[[.055,.166],[.051,.168],[.045,.168],[.043,.164],[0,.155]],china,26)
  turned(b,[0,0,0],[[0,.167],[.042,.167],[.052,.168],[.053,.17]],china,24)
  turned(b,[0,0,0],[[.053,.17],[.053,.172]],gilt,24)
  turned(b,[0,0,0],[[.053,.172],[.05,.174],[.041,.18],[.025,.184],[.014,.186],[.009,.191],[.011,.195]],china,24)
  turned(b,[0,0,0],[[.011,.195],[.015,.197],[.016,.202],[.013,.206],[0,.208]],green,24)
  b.mesh(spout(),0,0,0,china)
  tube(b,[[-.059,.126,0],[-.088,.146,0],[-.111,.14,0],[-.118,.121,0],
    [-.111,.083,0],[-.092,.055,0],[-.071,.049,0]],.0094,china,17,8)
}
function cup(b:Kit){
  // The foot bears on a flat 70 mm well. Using the same profile origin
  // for both pieces keeps the saucer lip clear of the handle.
  turned(b,[0,0,0],[[0,.002],[.03,.002],[.034,0],[.04,0],[.042,.003],[.056,.007],
    [.071,.012],[.078,.016]],china,24)
  turned(b,[0,0,0],[[.078,.016],[.078,.019]],gilt,24)
  turned(b,[0,0,0],[[.078,.019],[.075,.02],[.071,.019]],green,24)
  turned(b,[0,0,0],[[.071,.019],[.057,.014],[.035,.009],[0,.009]],china,24)
  turned(b,[0,.009,0],[[0,.002],[.019,.002],[.021,0],[.025,0],[.025,.003],[.033,.008],
    [.038,.017],[.042,.033],[.0446,.054]],china,24)
  turned(b,[0,.009,0],[[.0446,.054],[.0455,.06]],green,24)
  turned(b,[0,.009,0],[[.0455,.06],[.047,.067]],china,24)
  turned(b,[0,.009,0],[[.047,.067],[.047,.07],[.043,.07]],gilt,24)
  turned(b,[0,.009,0],[[.043,.07],[.041,.057],[.0396,.046]],china,24)
  turned(b,[0,.009,0],[[.0396,.046],[.0393,.044]],small(paint('ceramic',0xb48d66,.41)),24)
  turned(b,[0,.009,0],[[.0393,.044],[.038,.034],[.034,.017],[.027,.011],[.021,.009],[0,.009]],china,24)
  tube(b,[[.042,.065,0],[.057,.068,0],[.068,.063,0],[.069,.052,0],
    [.064,.039,0],[.054,.032,0],[.04,.033,0]],.0054,china,13,7)
  const leaves=paint('ceramic',0x512813,.115)
  turned(b,[0,0,0],[[.0367,.037],[.034,.035],[0,.035]],leaves,22)
}
const tray=paint('wood',0x66432d,.39)
const fold=graphic('504:napkin',153,62,(g,w,h)=>{
  fill(g,'#efe8d9',0,0,w,h)
  for(const x of [8,133]){
    fill(g,'#b2c3ae',x,0,3,h)
    fill(g,'#93a88e',x+6,0,1.5,h)
  }
  const r=rng(2504)
  for(let i=0;i<h;i++)fill(g,r()<.5?'#84624133':'#fffde943',0,i,w,.64)
})
// Pressed teaspoon. The bowl rests on the cloth at the bottom, the other
// end tips back down to the folded edge. The rim turns under the bowl.
function spoon(b:Kit){
  const nickel={...paint('steel',0xd8d6c9,.285),density:35}
  const shape=[
    [-.074,.001,.008,.0002],[-.071,.008,.0078,.002],[-.064,.013,.0076,.0056],
    [-.055,.014,.0075,.0071],[-.043,.012,.0082,.004],[-.033,.006,.009,.0018],
    [-.025,.0032,.01,0],[.011,.0035,.008,0],[.046,.004,.005,0],
    [.065,.006,.0016,0],[.074,.0063,.001,0],[.078,.003,.001,0]
  ]
  const p:number[]=[],ix:number[]=[]
  // Keep the rim normals distinct from the two dished faces. The sheet
  // is only 0.74 mm thick at the bowl, 1.68 mm at the handle.
  const m=shape.length-1,n=8
  function point(i:number,j:number,s:number) {
    const [x,r,y,d]=shape[i],c=1-2*j/n
    p.push(x,y-d*(1-c*c)+(d?.00037:.00084)*s,r*c)
  }
  function strip(m:number,n:number,write:(i:number,j:number)=>void){
    const w=n+1
    for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
      const k=p.length/3
      write(i,j)
      if(i&&j)ix.push(k-w-1,k-1,k-w,k-w,k-1,k)
    }
  }
  for(const s of side){
    strip(m,n,(i,j)=>point(i,s>0?j:n-j,s))
    strip(m,1,(i,j)=>point(i,s>0?0:n,(2*j-1)*s))
    strip(n,1,(i,j)=>point(s>0?m:0,i,(2*j-1)*s))
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix)
  g.computeVertexNormals()
  b.mesh(g,0,0,0,nickel)
}
function napkin(b:Kit){
  const stock=paint('fabric',0xe6d9bd,.97)
  for(let j=0;j<3;j++)
    skin(b,[0,.0017*j,0],[[.193,.074,.003,0],[.195,.074,.003,.0007],[.193,.073,.003,.0017]],stock,up,2)
  b.box(0,.00525,0,.191,.0003,.072,{...stock,density:4,contact:126,mark:fold})
  b.group(.003,.0054,.005,-.151,spoon)
}
export function tea(b:Kit){
  // A single broad-phase contact body includes the raised end handles.
  b.block(0,.117,0,.58,.234,.386,'504-service')
  for(const s of side)for(const t of side)b.cyl(.226*s,.0025,.146*t,.012,.005,api.ink,10)
  skin(b,[0,0,0],[[.526,.336,.02,.006],[.547,.358,.028,.009],[.559,.37,.029,.016],
    [.578,.386,.033,.039]],tray,up,4,false)
  skin(b,[0,0,0],[[.526,.336,.02,.005],[.526,.336,.02,.006]],tray,up,4)
  skin(b,[0,0,0],[[.578,.386,.033,.039],[.575,.383,.031,.044],
    [.565,.373,.028,.044]],rim,up,4,false)
  skin(b,[0,0,0],[[.565,.373,.028,.044],[.554,.362,.025,.044],
    [.536,.344,.02,.027],[.519,.332,.018,.023]],tray,up,4,'last')
  b.box(0,.02325,0,.501,.0005,.311,{mat:'paper',color:0xfffbf6,density:4,contact:180,mark:service})
  for(const s of side){
    const x=.281*s
    for(const t of side){
      b.cyl(x,.045,.094*t,.009,.004,bronze,12)
      b.cyl(x,.05,.094*t,.006,.006,bronze,10)
    }
    tube(b,[[x,.052,-.094],[x,.069,-.086],[x,.074,-.063],[x,.074,.063],
      [x,.069,.086],[x,.052,.094]],.0048,bronze,12,7)
  }
  b.group(-.114,.0235,-.021,-.785,pot)
  b.group(.118,.0235,.048,-.257,cup)
  b.group(.126,.0235,-.094,.112,napkin)
}
