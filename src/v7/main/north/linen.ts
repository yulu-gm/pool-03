import * as T from 'three'
import type { Kit } from '../../shared/kit'
import { paint, pi, skin, up } from '../craft/shop'
import { towel } from '../hotel/textiles'

const cotton=paint('fabric',0xdeddd0,.93)
const pad=paint('vinyl',0xa9b9aa,.57)
const ticking=paint('fabric',0xb9c9b7,.92)
const {abs,sin,cos,exp}=Math

// Soft objects remain single receivers. The measured relief supplies normal
// variation. Vertex tints describe the seam, fold and local compression only.
function cover(g:T.PlaneGeometry,tone:Float32Array){
  g.setAttribute('color',new T.BufferAttribute(tone,3))
  g.userData.lightFace=2
  g.computeVertexNormals()
  return g
}
function fitted(k:Kit,n:number){
  // The stretched binding wraps below the shoulder of the washable pad.
  // A small raised bead is the welded joint on the pad, never a loose strip.
  skin(k,[0,.595,0],[[.917,2.072,.063,0],[.962,2.121,.072,.02],[.967,2.128,.074,.074],
    [.97,2.131,.075,.077],[.967,2.128,.074,.08],[.967,2.128,.074,.112],
    [.941,2.104,.076,.128]],pad,up,3)
  const g=new T.PlaneGeometry(1,1,20,28)
  const {position:p,uv}=g.attributes,c=new Float32Array(3*p.count)
  const phase=n*5.71
  for(let i=0;i<p.count;i++){
    const u=sin((uv.getX(i)-.5)*pi),v=sin((.5-uv.getY(i))*pi)
    const x=.494*u,z=1.075*v
    const l=Math.max(0,(abs(x)-.413)/.081),r=Math.max(0,(abs(z)-.994)/.081)
    // Map the four square corners to rounded shoulders without collapsing triangles.
    const X=x+Math.sign(x)*.081*l*(Math.sqrt(1-.5*r*r)-1)
    const Z=z+Math.sign(z)*.081*r*(Math.sqrt(1-.5*l*l)-1)
    const edge=Math.max(l,r),pinch=edge**4
    const crease=sin(3.3*v+phase)+.67*sin(6.55*v+.73*phase)
    const draw=sin(28.42*u+v*8.15+crease)+sin(39.2*v+6.71*u+phase)
    const ridge=.0044*crease+.0017*draw+.0026*sin(6.42*u+.73*phase)
    const load=exp(-3.4*u*u-8*(v+.23)**2)
    const h=.793-.009*load+ridge*(.37+.86*edge-.73*pinch)-.092*pinch
    p.setXYZ(i,X,h,Z)
    const tone=(.964+.022*draw-.224*pinch)*(1-.071*load)
    c.set([tone,tone,tone],i*3)
  }
  k.mesh(cover(g,c),0,0,0,{...cotton,density:19})
}

// The upper and lower panels meet exactly on a turned, narrow flange.
// The pocket of filling thickens at the perimeter of the head impression.
function pillow(k:Kit,n:number){
  const phase=n*3.264
  k.group(.04*sin(phase),.789,n===4?-.615:-.687,n===4?.241:sin(phase)*.048,b=>{
    for(const upper of [true,false]){
      const g=new T.PlaneGeometry(1,1,19,13)
      const {position:p,uv}=g.attributes,c=new Float32Array(3*p.count)
      for(let i=0;i<p.count;i++){
        const u=sin((uv.getX(i)-.5)*pi),v=sin((.5-uv.getY(i))*pi)
        const edge=Math.max(abs(u),abs(v))
        const puff=((1-u*u)*(1-v*v))**.35
        const press=exp(-6.2*(u+.092*sin(phase))**2-5.4*v*v)
        const fold=.006*sin(u*8.1+v*9.41+phase)+.004*sin(20.6*u-8.34*v)
        const flange=.019+.004*u*u+.006*sin(4.83*u+phase)*v+.62*edge*fold
        const h=flange+(upper?(.119-.037*press+fold):-.056)*puff
        const x=.358*u*(1-.032*v*v+.013*sin(5*v+phase))
        const z=.221*v*(1-.057*u*u)+.018*u*u+.011*sin(u*4.6+phase)
        p.setXYZ(i,x,h,z)
        const seam=edge>.996?.707:edge>.969?.88:1
        const light=seam*(upper?.958-.093*press-.087*edge+fold*8:.38)
        c.set([light,light,light],3*i)
      }
      if(!upper){
        const a=g.index!.array
        for(let i=0;i<a.length;i+=3)[a[i],a[i+1]]=[a[i+1],a[i]]
      }
      b.mesh(cover(g,c),0,0,0,{...cotton,density:13})
    }
  })
}

// Two folds in a narrow hospital blanket. The stripe is woven through
// the upper fold. No separate floating band to clip through the terry.
const section=[
  [-.243,-.009,.49],[-.274,.006,.68],[-.275,.021,.71],[-.263,.027,.49],
  [-.268,.036,.71],[-.261,.054,.86],[-.237,.059,.98],[-.147,.061,1],
  [-.048,.058,1],[.056,.057,1],[.119,.056,1],[.122,.056,2],[.133,.056,2],
  [.136,.056,1],[.15,.057,1],[.153,.057,2],[.191,.058,2],[.194,.058,1],
  [.225,.057,.96],[.248,.052,.91],[.253,.038,.81],[.246,.03,.52],
  [.269,.025,.81],[.276,.012,.72],[.269,.002,.61],[.244,-.008,.41]
]
function blanket(k:Kit,n:number){
  const g=new T.PlaneGeometry(1,1,16,section.length-1)
  const {position:p,uv}=g.attributes,c=new Float32Array(p.count*3)
  const phase=n*2.28
  for(let i=0;i<p.count;i++){
    const u=sin((uv.getX(i)-.5)*pi),[z0,y0,tone]=section[Math.floor(i/17)]
    const tip=Math.max(0,1-u*u)**.22
    const ridge=.004*sin(9.11*u+z0*11+phase)+.003*sin(17.63*u-z0*7.23)
    const x=.46*u+.004*sin(z0*9.8+phase)
    const z=z0*(.96+.04*tip)+.009*sin(3.4*u+phase)+.005*cos(7.1*u-2*z0)
    const lateral=abs(x+.012*sin(phase)+.027*sin(phase)*z)
    const drop=.092*(Math.max(0,lateral-.413)/.081)**4
    const bias=.005*sin(2.3*u+phase)-.01*u**6-.021*u**16
    const y=.025+(y0-.025)*tip+ridge+bias-drop
    p.setXYZ(i,x,y,z)
    const light=(1+ridge*6)*(.75+.25*tip)
    const wash=.93+.042*sin(phase)
    if(tone===2)c.set([.91*light,.97*light,.93*light],3*i)
    else c.set([.347,.485,.474].map(channel=>channel*light*wash*tone),3*i)
  }
  k.group(.012*sin(phase),.789,.532+.007*cos(phase),.027*sin(phase),b=>{
    b.mesh(cover(g,c),0,0,0,{...ticking,density:17})
    if(n===4||n===2)b.group(-.158,.055,-.078,.174,q=>towel(q,0,0,0,.434,.069,.272,n))
  })
}

export function bedding(k:Kit,n:number){
  fitted(k,n)
  pillow(k,n)
  blanket(k,n)
}
