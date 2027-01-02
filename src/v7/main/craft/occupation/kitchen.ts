import * as T from 'three'
import { graphic, line, fill, type, circle, stain } from '../../../../print'
import type { Kit } from '../../../shared/kit'
import { api as a, up, pi, side, rng, screw } from '../shop'
import { drape } from '../paper'
import { glaze, touch, rub, moved } from './wear'

const cotton=graphic('v7-roller-towel',135,244,(g,w,h)=>{
  fill(g,'#d8cda4',0,0,w,h)
  for(const x of [14,w-14]){
    fill(g,'#405950',x-3,0,6,h)
    for(const s of side)fill(g,'#4c695c',x+6*s-1,0,2,h)
  }
  for(const y of [4,221,232,240]){
    line(g,'#716850',1.8,0,y,w,y);line(g,'#eee7c3',1,0,y+1,w,y+1)
  }
  for(let i=0;i<h;i+=3)line(g,'#341e100d',1,0,i,w,i)
  const r=rng(18377)
  for(let i=0;i<46;i++)circle(g,'#733a1b10',w*(.35+.3*r()),h*r()*.23,r()*12)
  stain(g,w,h,.24)
})

// Worn double hem, soft folds across the worktop, then a quarter round
// around the laminate nose. The lower part hangs clear of the pull.
function towel(b:Kit){
  const g=new T.PlaneGeometry(1,1,24,20),p=g.attributes.position,uv=g.attributes.uv
  const tint:number[]=[]
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),v=1-uv.getY(i)
    const t=Math.min(1,Math.max(0,(v-.4)*5))
    const s=(u-.5)*2
    const fold=.5+.5*Math.sin(24*u+Math.sin(9*u-2*v)*1.3+5*v)
    const hem=u<.012||u>.99||v>.981||v<.01
    const r=.021+(hem?.002:.0003)+(.006+.014*v)*fold**2
    const x=(u-.5)*(.266-.028*fold*.3)-.026*Math.cos(5*v+u)
    const y=-.018+r*Math.cos(t*pi*.5)-Math.max(0,v-.6)*(.545+.066*s+.025*fold)
    const z=.499+r*Math.sin(t*pi*.5)-Math.max(0,.4-v)*(.511-.028*s)
    p.setXYZ(i,x,y,z)
    const value=((hem?.71:.86)+.127*fold)*(1-.36*t)
    tint.push(value,value,value)
  }
  // Use continuous illumination from the exposed top. Sampling the two
  // thin side faces puts a dark seam along each strongly curled fold.
  g.userData.lightFace=2
  g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  for(const s of side){
    const sheet=g.clone()
    if(s===-1)sheet.index!.array.reverse()
    sheet.computeVertexNormals()
    b.mesh(sheet,0,0,0,{mat:'fabric',color:0xffffff,mark:cotton,density:0,shadow:false})
  }
  // Only the folded strip resting on the worktop occludes the counter.
  // Baking the bounding box would blacken the complete cabinet corner.
  b.box(.009,.002,.404,.244,.004,.198,{...a.paper,bakeOnly:true})
}

const [splash,spray]=[0,1].map(n=>graphic('v7-tap-spray-'+n,192,113,(g,w,h)=>{
  const r=rng(364+n*368)
  for(let j=0;j<170;j++){
    const x=r()*w,y=r()*h,s=r()**2*2+.3
    if(x<6||x>w-6||y<5||y>h-5)continue
    circle(g,'#6955384b',x,y,s)
    line(g,'#e0d3b89c',.7,x-s*.84,y-.66*s,x+.21*s,y-s)
  }
  for(let i=0;i<(n?0:4);i++){
    const y=r()*50+39
    g.beginPath();g.moveTo(5,y)
    g.quadraticCurveTo(58,y-34,179,y+.7)
    g.strokeStyle='#68583624';g.lineWidth=r()*6+1;g.stroke()
  }
}))
const mineral=graphic('v7-sink-return',228,57,(g,w,h)=>{
  const r=rng(795)
  for(let i=0;i<350;i++){
    const x=r()*w,y=h*.74+(r()-.5)*17
    circle(g,i%3?'#634c323a':'#e6d5ad56',x,y,.28+2*r())
  }
  for(let i=0;i<22;i++){
    const x=r()*w
    line(g,'#46331a48',r()*2+.35,x,h*.8,x+r()*3,h*.8-r()*28)
  }
})

const rota=graphic('v7-food-rota',168,234,(g,w,h)=>{
  fill(g,'#d7ceae',0,0,w,h)
  type(g,'FOOD SERVICE',84,29,18,'#463c2d',147,'bold serif')
  type(g,'CLEANING RECORD',84,52,14,'#2f493b',149)
  for(const x of [11,53,127,w-11])line(g,'#756149',1,x,71,x,211)
  const tasks=['Sink','Counter','Urn','Cupboard','Drains','Towels']
  for(let j=0;j<8;j++){
    const y=71+j*20
    line(g,'#756149',1,11,y,w-11,y)
    if(j>5)continue
    type(g,'7/'+(j+12),32,y+10,12,'#4e503f',34,'bold monospace')
    type(g,tasks[j],89,y+10,14,'#283957',61,'pen:gate')
    if(j<5)type(g,j%2?'LK':'FR',142,y+10,12,'#293850',21,'pen:dan')
  }
  stain(g,w,h,.19)
})

export function washing(b:Kit){
  b.group(26.74,1.005,6.88,0,k=>{
    k.group(.67,0,0,0,towel)
    k.print(.272,.011,-.306,.184,.073,spray,up,glaze)
    k.print(.411,.141,-.4132,.565,.184,spray,0,glaze)
    k.print(.127,.025,-.397,.714,.039,mineral,0,glaze)
    k.print(-.894,.025,-.397,.557,.039,mineral,0,glaze)
    k.print(-.237,.0008,.378,.602,.184,splash,up,glaze)
    k.print(.828,.0007,.063,.415,.267,spray,up,glaze)
    k.print(-.322,.0088,-.248,.254,.016,spray,up,glaze)
    k.print(-.247,-.048,.515,.427,.041,rub[1],0,glaze)
    // A teaspoon rests bowl down with the rolled rim catching the light.
    k.group(.684,0,-.086,-.378,q=>{
      const bowl=new T.SphereGeometry(1,13,8,0,2*pi,0,pi/2)
      bowl.scale(.015,.007,.023)
      q.mesh(bowl,0,.0003,0,a.nickel)
      const stations=[[.015,.0042,.004],[.023,.0053,.003],[.039,.0038,.0028],
        [.068,.0021,.0037],[.115,.0015,.0061],[.128,.0013,.0068],[.133,.0016,.0048],[.136,.0021,.002]]
      const blade=new T.PlaneGeometry(1,1,2,stations.length-1),p=blade.attributes.position
      for(const [i,[z,y,x]] of stations.entries()){
        for(const s of [-1,0,1])p.setXYZ(i*3+s+1,s*x,y+(s?0:.0008),z)
        if(i){
          const [u,v,w]=stations[i-1]
          for(const s of side)q.rod(s*x,y-.0006,z,s*w,v-.0006,u,.00076,a.steel,5)
        }
      }
      blade.computeVertexNormals()
      q.mesh(blade,0,0,0,a.nickel)
    })
    for(const s of side){
      const u=.4245*s
      k.print(u+s*.074,-.452,.4576,.117,.182,touch,0,glaze)
      k.print(u+.104,-.76,.4573,.29,.045,rub[0],0,glaze)
      k.print(.288*s,.0092,.25,s>0?.304:.389,.022,mineral,up,glaze)
    }
    k.print(-2.317,.0008,.182,.684,.327,spray,up,glaze)
    k.print(-2.123,-.195,.4381,.259,.12,touch,0,glaze)
  })
  b.group(23.872,0,9.75,-pi/2,k=>{
    for(const x of [-1.19,-.311,.568]){
      k.print(x,1.071,.5978,.145,.252,touch,0,glaze)
      k.print(x,.944,.598,.118,.066,rub[0],0,glaze)
      for(const s of side)screw(k,x+.31+s*.233,.277,.597,.005)
    }
    k.print(.842,1.264,.5975,.29,.336,moved,[0,0,.018],glaze)
    k.group(1.331,0,.048,pi/2,q=>{
      // The inventory card is held by a single, slightly crooked spring clip.
      q.box(.018,1.481,.009,.377,.484,.018,a.walnut)
      q.box(.021,1.472,.024,.306,.414,.012,a.paper)
      drape(q,[.021,1.475,.031],.298,.395,rota,[0,0,-.022],.014)
      q.box(.017,1.667,.04,.141,.03,.016,a.steel)
      for(const s of side)screw(q,.017+.047*s,1.667,.048,.004,a.iron)
      q.print(-.096,.914,.0009,.483,.097,rub[1],0,glaze)
    })
  })
}
