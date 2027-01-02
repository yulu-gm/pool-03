import * as T from 'three'
import type { Kit } from '../../shared/kit'
import { graphic, fill } from '../../../print'
import { paint, pi, rng } from '../craft/shop'

const towels=[0xe4e1d1,0xcac5b5,0xb5bfba].map(c=>paint('fabric',c,.93))
const hems=graphic('housekeeping-pile',288,192,(g,w,h)=>{
  const random=rng(1156)
  fill(g,'#fffcf9',0,0,w,h)
  for(const s of [1,-1]){
    const band=(x:number,width:number,col:string)=>fill(g,col,s>0?x:w-x-width,0,width,h)
    band(15,9,'#d8d4c3')
    band(16,1,'#aaa598')
    band(19,2,'#b8b3a3')
    band(23,1,'#aaa598')
    band(26,1,'#d1cfbe')
  }
  for(let i=0;i<4700;i++)fill(g,'rgba(104,83,69,.16)',w*random(),h*random(),1,1.55)
})
const signed=(v:number,p:number)=>Math.abs(v)<1e-7?0:Math.sign(v)*Math.pow(Math.abs(v),p)

// Folded bath linen. Sweep the return edge of each layer along the cloth,
// compressing the pile near the sides and dimpling it where a hand lifted it.
// A hidden inner volume casts the contact shadow beneath the loose folds.
export function towel(b:Kit,x:number,y:number,z:number,w:number,h:number,d:number,i:number){
  const surface=towels[Math.abs(i)%towels.length]
  const cart=w<.6,hero=cart&&y>.82
  const layers=hero?3:2, U=hero?19:cart?11:7, V=hero?16:cart?12:8
  const seed=35.16*x+14.773*y+2.74*i+z
  const H=h/layers
  b.box(x,y+h*.496,z,w*.915,h*.895,d*.886,{...surface,bakeOnly:true,density:0})
  for(let layer=0;layer<layers;layer++){
    const q=layer/(layers-1), phase=seed+1.785*layer
    const sheet=new T.PlaneGeometry(1,1,U,V)
    const {position:p,uv}=sheet.attributes
    for(let j=0;j<p.count;j++){
      const u=(uv.getX(j)-.5)*pi,v=uv.getY(j)*2*pi
      const a=Math.sin(u), cap=signed(Math.cos(u),.172)
      const edge=signed(Math.cos(v),.214)*cap
      const thickness=signed(Math.sin(v),.455)*cap
      const ridge=Math.sin(a*8.03+seed+edge*3.1)+.62*Math.sin(18.05*a-seed-5.1*edge)
      const roll=Math.sin(edge*10.92+seed+a*1.561)
      const load=.046*Math.cos(3.09*a+phase)*Math.cos(1.8*edge)+.014*ridge
      const droop=(.044+.017*Math.sin(phase))*edge**6+.051*a**4
      const X=w*(.49-.02*q)*a+.003*roll+.008*q*Math.sin(phase)+.005*edge*Math.sin(seed)
      const Y=H*(layer+.5+.565*thickness)+h*(load+.016*roll-droop*(.45+.55*q))
      const Z=d*(.49-.032*q)*edge+.004*ridge+.009*q*Math.cos(phase)+.004*a*Math.sin(seed)
      p.setXYZ(j,X,Y,Z)
      uv.setX(j,.5+.5*a)
    }
    sheet.computeVertexNormals()
    b.mesh(sheet,x,y,z,hero||i%3===0?{...surface,mark:hems}:surface)
  }
}

// One unfolded hand towel is left hanging over the rear edge of the 501 cart.
export function handTowel(k:Kit){
  const U=16,V=26
  const cloth=new T.PlaneGeometry(1,1,U,V)
  const {position:p,uv}=cloth.attributes
  const profile=new T.CatmullRomCurve3([
    [.158,1.038],[.093,1.042],[-.059,1.041],[-.183,1.037],[-.226,1.018],
    [-.249,.967],[-.264,.916],[-.287,.896],[-.326,.89],[-.366,.878],
    [-.388,.845],[-.391,.778],[-.393,.696]
  ].map(([z,y])=>new T.Vector3(0,y,z)))
  for(let j=0;j<p.count;j++){
    const u=uv.getX(j)*2-1,v=uv.getY(j)
    const q=profile.getPoint(v)
    const a=(.0028+.0031*v)*Math.sin(11*u+2.7*v)+.0022*Math.sin(23*u-1.88*v)
    const hang=Math.max(0,(v-.692)*3.247)
    p.setXYZ(j,.26+.143*u+.017*v+.005*Math.sin(3*v+u*.687),
      q.y+a*(1-hang)-.005*u*u+.016*u*hang-.006*hang*Math.sin(4*u),q.z-a*hang)
  }
  cloth.computeVertexNormals()
  const surface={...paint('fabric',0xe3dfcd,.9),mark:graphic('501-binding',104,256,(g,w,h)=>{
    fill(g,'#fefefd',0,0,w,h)
    for(const y of [6,244])fill(g,'#d3d5bd',0,y,w,4)
    for(const y of [17,28,229,240])fill(g,'#bbc6af',0,y,w,2)
    for(const y of [20,232])fill(g,'#899f89',0,y,w,7)
  })}
  k.mesh(cloth,0,0,0,surface)
  const back=cloth.clone(),ix=back.index!.array
  for(let j=0;j<ix.length;j+=3)[ix[j],ix[j+2]]=[ix[j+2],ix[j]]
  back.computeVertexNormals()
  k.mesh(back,0,0,0,surface)
}
