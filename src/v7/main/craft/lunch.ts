import * as T from 'three'
import type {Kit} from '../../shared/kit'
import {graphic, fill, type, line, stain, circle} from '../../../print'
import {api as a, side, pi, up, small, round, skin, ring, tube, turned, paint, screw, label, rng} from './shop'
import {ringStain, wrapper} from './pantry'
import {glaze, rub} from './occupation/wear'

// Cylinders interpolate irradiance between cap centres and rims. Keep the
// walnut pedestal, but sample the laminate near actual footprints, where
// rolled napkins, a thermos and cups cast sub-centimetre contact shadows.
export function tableTop(k:Kit,i:number){
  const pads=i===0
    ? [[-.24,.427,.118,.112],[.152,.267,.203,.217],[.21,-.496,.115,.112]]
    : [[-.239,.388,.119,.109],[.172,.421,.172,.161],[.368,.161,.166,.146],[-.051,-.1,.184,.144]]
  const v:number[]=[],ix:number[]=[],radius=.824,arcs=32,pitch=.021
  let prev:number[]=[]
  function row(z:number,r:number){
    const next:number[]=[],near=pads.filter(([,t,,h])=>Math.abs(t-z)<=h)
    for(let j=-39;j<=39;j++){
      const x=pitch*j
      if(Math.abs(x)>r-.001||j%6&&!near.some(([u,,w])=>Math.abs(u-x)<=w))continue
      next.push(v.length/3);v.push(x,0,z)
    }
    next.unshift(v.length/3);v.push(-r,0,z)
    if(r>.0001){next.push(v.length/3);v.push(r,0,z)}
    if(prev.length){
      let a=0,b=0
      while(a<prev.length-1||b<next.length-1){
        const left=b===next.length-1||a<prev.length-1&&v[3*prev[a+1]]<v[3*next[b+1]]
        ix.push(prev[a],next[b],left?prev[++a]:next[++b])
      }
    }
    prev=next
  }
  row(-radius,0)
  for(let j=1;j<=arcs;j++){
    const u=pi*(j-1)/arcs,v=pi*j/arcs,z=-radius*Math.cos(u),d=-radius*Math.cos(v)-z
    const n=pads.some(([,t,,h])=>Math.abs(t-z-d/2)<h+d/2)?Math.ceil(d/pitch):1
    for(let q=1;q<=n;q++)row(z+d*q/n,radius*((1-q/n)*Math.sin(u)+q/n*Math.sin(v)))
  }
  const cap=new T.BufferGeometry()
  cap.setAttribute('position',new T.Float32BufferAttribute(v,3))
  cap.setIndex(ix);cap.computeVertexNormals()
  cap.userData.lightFace=2
  k.cyl(0,.752,0,.837,.056,a.walnut,48)
  k.mesh(new T.CylinderGeometry(radius,radius,.008,2*arcs,1,true),0,.784,0,a.formica)
  k.mesh(cap,0,.788,0,{...a.formica,density:81,shadow:false})
}

// L. Kim signed the cooler service ticket, punched in, left dinner closed.
const lunchName=graphic('pa-kraft-bag',152,186,(g,w,h)=>{
  const r=rng(779)
  fill(g,'#b38655',0,0,w,h)
  for(let i=0;i<250;i++){
    const x=r()*w,y=r()*h
    line(g,r()<.5?'#5027061a':'#f1dfbf2d',r()*1.77,x,y,x+(r()-.5)*13,y+(r()-.5)*16)
  }
  for(const x of [4,143])line(g,'#46220b49',1.3,x,0,x+.2,h)
  line(g,'#3d1d056f',1.6,0,156,w,158)
  line(g,'#f5deae7f',1.7,0,158,w,160)
  for(let i=0;i<56;i++)circle(g,'#6f3b1413',41+r()*50,158+r()*21,r()*17)
  g.save();g.translate(76,79);g.rotate(-.158)
  type(g,'L. KIM',0,0,29,'#27364e',108,'pen:gate')
  line(g,'#283147',1.7,-38,16,34,15,18,19)
  g.restore()
  stain(g,w,h,.15)
})
// The gussets fold in toward each other and the two lips meet in a roll.
// Use sharp normals along the four creases but share the edge positions.
function bag(b:Kit){
  const levels=[[0,.069,.044,0,0],[.015,.07,.045,.002,.002],[.044,.073,.044,.004,.01],
    [.062,.072,.037,.002,.013],[.109,.073,.04,.01,.015],[.128,.073,.035,.005,.022],
    [.161,.077,.014,.006,.036],[.18,.078,.002,.007,.041]]
  const point=(j:number,x:number,s:number)=>{
    const [h,w,d,lean]=levels[j]
    const bend=Math.sin(.98*j+5*x)*.0036
    return [x*w+lean,h+s*.001*Math.sin(4*x)*j/7,s*(d+(1-x*x)*bend)] as const
  }
  for(const s of side){
    const plate=new T.PlaneGeometry(1,1,10,7)
    const v=plate.attributes.position,uv=plate.attributes.uv
    for(let i=0;i<v.count;i++){
      const j=Math.round(uv.getY(i)*7)
      v.setXYZ(i,...point(j,s*(uv.getX(i)*2-1),s))
    }
    plate.computeVertexNormals()
    plate.userData.lightFace=s>0?4:5
    b.mesh(plate,0,0,0,s>0?{mat:'paper',color:0xffffff,mark:lunchName}:paint('paper',0xbd955f))
    for(const t of side){
      const edge=new T.PlaneGeometry(1,1,1,7)
      const v=edge.attributes.position,uv=edge.attributes.uv
      for(let i=0;i<v.count;i++){
        const j=Math.round(uv.getY(i)*7),[h,w,,lean,fold]=levels[j]
        if((uv.getX(i)===0)===(t===s))v.setXYZ(i,...point(j,s,t))
        else v.setXYZ(i,(w-fold)*s+lean,h,0)
      }
      edge.computeVertexNormals()
      b.mesh(edge,0,0,0,paint('paper',0x987042))
    }
  }
  b.box(0,.00065,0,.136,.0013,.086,a.manila)
  b.box(.007,.181,0,.157,.014,.009,round(paint('paper',0xb38753),.003))
  b.box(.007,.174,.006,.157,.021,.007,round(paint('paper',0xbc9161),.002),[-.17,0,0])
  b.box(.007,.166,.01,.155,.001,.003,small(a.trim))
  b.rod(-.044,.176,.011,-.033,.175,.011,.0011,small(a.iron),5)
}

function flask(k:Kit){
  const red=paint('enamel',0x7f2921,.395)
  turned(k,[0,0,0],[[0,.003],[.044,0],[.051,0],[.056,.009],[.056,.192],
    [.052,.207],[.047,.218],[.046,.23],[0,.23]],red,19)
  k.cyl(0,.01,0,.057,.016,a.ink,21)
  for(const y of [.022,.03,.174,.184])ring(k,[0,y,0],.056,.0017,a.iron)
  ring(k,[0,.192,0],.055,.004,a.steel)
  turned(k,[0,.217,0],[[.048,0],[.051,.004],[.05,.06],[.044,.065],[0,.065]],a.steel,19)
  k.cyl(0,.219,0,.052,.007,a.blacktop,21)
  wrapper(k,[0,.144,0],.0564,.026,1.048,label('VACUUM','32 FL. OZ.','#352820','#d9bd8a',75,32))
  k.box(-.054,.115,0,.012,.136,.02,a.rim)
  tube(k,[[-.057,.171,0],[-.081,.17,0],[-.091,.129,0],[-.09,.074,0],[-.055,.048,0]],.008,a.blacktop,11,7)
}

function dispenser(k:Kit){
  k.box(0,.005,0,.164,.01,.081,a.ink)
  skin(k,[0,0,0],[[.175,.097,.009,.009],[.18,.099,.009,.012],
    [.18,.099,.009,.138],[.174,.096,.009,.141]],a.steel)
  for(const s of side)k.group(0,.08,s*.049, s<0?pi:0,m=>{
    m.box(0,0,0,.139,.05,.003,a.rim)
    m.box(0,.006,.002,.124,.029,.004,a.paper)
    for(const t of side)screw(m,.077*t,.024,.001,.003)
    const g=new T.PlaneGeometry(.119,.071,8,9),v=g.attributes.position,uv=g.attributes.uv
    for(let i=0;i<v.count;i++){
      const u=uv.getX(i),t=1-uv.getY(i)
      const x=(u-.5)*.119
      const y=.019-.057*t+.003*Math.sin(u*8)*t
      const z=.004+.031*(1-(1-t)**3)+.006*Math.sin(20*u+2*t)*t
      v.setXYZ(i,x,y,z)
    }
    g.computeVertexNormals()
    m.mesh(g,0,0,0,a.paper)
  })
}
const chit=graphic('pa-chit',72,109,(g,w,h)=>{
  fill(g,'#e6dfc0',0,0,w,h)
  type(g,'PIER  DELI',36,12,10,'#443f39',58,'bold monospace')
  type(g,'07-17-98    19:37',36,26,6,'#423d39',66,'monospace')
  for(const [i,t] of ['TURKEY   2.95','TEA      0.65','             ','TOTAL    3.60','CASH     5.00','CHANGE   1.40'].entries())
    type(g,t,36,41+i*9,7,'#302b28',61,'monospace')
  line(g,'#695a43',1,6,97,66,97)
  stain(g,w,h,.117)
})

export function lateMeal(k:Kit){
  k.group(-.051,0,-.1,.212,dispenser)
  k.group(.368,0,.161,.369,flask)
  k.group(.172,0,.421,.486,bag)
  k.group(-.017,0,.527,-.436,q=>{
    q.box(0,.00039,0,.076,.00078,.136,a.paper)
    q.print(0,.0011,0,.076,.135,chit,up)
  })
  ringStain(k,.404,0,.169,.164)
  ringStain(k,-.262,0,.402)
  k.print(.091,.0009,.666,.281,.072,rub[0],up,glaze)
}
