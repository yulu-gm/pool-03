import * as T from 'three'
import type { Kit } from '../../shared/kit'
import { graphic, fill, line, type } from '../../../print'
import { rng, paint } from './shop'

// One cotton swatch. The return of the open edge occupies the last 32 rows.
// Continuous selvage on the top and either end, with a faded laundry stripe.
const binding=graphic('linen-return',224,144,(g,w,h)=>{
  const rand=rng(70311)
  fill(g,'#fffefc',0,0,w,h)
  for(const s of [-1,1]){
    g.save()
    if(s<0){g.translate(w,0);g.scale(-1,1)}
    for(const [x,size,ink] of [
      [3,1,'#b3ae9b'],[4,1,'#ebe5d7'],[11,1,'#97a69c'],[14,5,'#b2beb1'],
      [14,1,'#88988a'],[17,1,'#d7dbce'],[21,1,'#97a59b']
    ] as const)fill(g,ink,x,0,size,h)
    for(let y=0;y<h;y+=3)fill(g,'#938d7c',1.5,y,.8,1.8)
    g.restore()
  }
  // A compressed hem casts a fine, interrupted shadow onto the layer below.
  for(let x=0;x<w;x++){
    const y=h-15.7+.67*Math.sin(x*.034)+.33*Math.cos(x*.132)
    fill(g,'rgba(63,53,32,.23)',x,y-1,1,2.3)
    fill(g,'rgba(46,44,33,.46)',x,y-.5,1,1)
    fill(g,'rgba(73,71,46,.17)',x,y-4,1,.9)
    if(x%3)fill(g,'rgba(65,49,32,.34)',x,y-5.6,1,.69)
  }
  for(let i=0;i<3000;i++)fill(g,'rgba(105,78,61,.118)',rand()*w,rand()*h,.94,.65+rand()*1.32)
  for(let i=0;i<72;i++){
    const x=rand()*w,y=rand()*h
    line(g,'rgba(87,65,41,.055)',.7,x,y,x+rand()*33,y+rand()-.4)
  }
})

const dyes=[0xece6d6,0xdeddd3,0xc5cfc8,0xd6cbb9,0xe4e1cd,0xe8e6dc].map(rgb=>new T.Color(rgb))
const rack=[-1,-.908,-.553,.047,.542,.902,1]
const side=[1,.906,-.901,-1]
const close=[-1,-.922,-.747,-.499,-.18,.159,.533,.798,.929,1]
const deep=[1,.913,.469,-.022,-.537,-.911,-1]
const heroWidth=[-1,-.915,-.852,-.744,-.609,-.474,-.328,-.187,-.061,.079,.212,.354,.499,.649,.781,.852,.916,1]
const heroDepth=[1,.911,.782,.524,.234,-.059,-.376,-.695,-.913,-1]
const {sin,cos,abs}=Math
type Stock='shelf'|'table'|'wagon'|'top'|'hero'

const tab=graphic('linen-cotton',42,36,(g,w,h)=>{
  fill(g,'#e7e0cd',0,0,w,h)
  type(g,'P. A.',w/2,23,8.5,'#496055',w-6,'bold serif')
  fill(g,'#65776e',2,30,w-4,1)
  for(let i=0;i<15;i++)fill(g,'#a9a290',3*i,33,1,1)
})

// One sewn-in laundry tab follows the actual join, protruding by just
// enough to clear the roll below it before turning under its own weight.
function cottonTab(k:Kit,x:number,y:number,z:number,pos:number[],join:number,L:number){
  const cloth=new T.PlaneGeometry(1,1,2,5)
  const p=cloth.attributes.position,i=3*(join+4)
  for(let j=0;j<3;j++){
    const u=.085+j*.41
    const at=(q:number)=>pos[q]+u*(pos[q+3]-pos[q])
    const X=at(i),Y=at(i+1),Z=at(i+2)
    const span=Math.max(.017,at(i+2-3*L)-Z+.005)
    const profile=[[0,0],[span*.44,.0007],[span,.0003],[span+.004,-.003],
      [span+.006,-.013],[span+.005,-.021+.002*u]]
    for(let a=0;a<6;a++){
      const [w,h]=profile[a]
      p.setXYZ(3*a+j,X+a*.00043,Y+h,Z+w+a*.00014*Math.sin(j*2))
    }
  }
  cloth.computeVertexNormals()
  const surface={...paint('fabric',0xf7f5ed,.93),mark:tab,shadow:false}
  k.mesh(cloth,x,y,z,surface)
  const back=cloth.clone(),idx=back.index!.array
  for(let i=0;i<idx.length;i+=3)[idx[i],idx[i+2]]=[idx[i+2],idx[i]]
  back.computeVertexNormals()
  k.mesh(back,x,y-.0006,z-.0006,surface)
}

// Build a whole stack as a single open-bottom shell with supported edges.
// Shared, wavy interfaces replace buried top/bottom faces and proxy boxes.
// Y is strictly ordered even under the compression at a turned corner.
export function folded(k:Kit,x:number,y:number,z:number,w:number,h:number,d:number,
  seed:number,stock:Stock){
  // The roll and the lateral displacement shrink with a quarter fold.
  // On a hand towel, full-size offsets can turn a pleat through its
  // neighbour at the two narrowest corner segments.
  const amount=Math.min(1,Math.min(w,d)**2/.49**2)
  const rand=rng(Math.imul(seed,55471)+691)
  const broad=stock==='shelf',heavy=stock==='table'
  const count=Math.round(h/(heavy?.047:broad?.065:.048))
  const hero=stock==='hero',detail=heavy||hero||stock==='top'
  const X=hero?heroWidth:detail?close:rack
  const Z=hero?heroDepth:detail?deep:side
  const N=X.length,M=Z.length,outline:number[]=[]
  for(let i=0;i<N;i++)outline.push(i)
  for(let j=1;j<M;j++)outline.push((j+1)*N-1)
  for(let i=N-2;i>=0;i--)outline.push((M-1)*N+i)
  for(let j=M-2;j>0;j--)outline.push(j*N)
  const phase=rand()*6.28,sag=.003+.007*rand()
  const inset=detail?.011:.014, striped=rand()<((stock==='top'||hero)?.65:.36)
  const slack=broad?1:heavy?.78:.6
  const heights=Array.from({length:count},()=>.85+rand()*.3)
  const total=heights.reduce((a,b)=>a+b,0)
  let dye=Math.floor(rand()*dyes.length)
  const folds=heights.map((thickness,i)=>{
    if(i>0&&rand()<.54)dye=Math.floor(rand()*dyes.length)
    const q=i/count
    return {
      tone:dyes[dye],span:thickness/total,crease:rand()<.55,
      edge:(.012+.016*rand())*q,slant:slack*(rand()-.5)*.024,
      left:slack*(rand()-.5)*.032,front:slack*(rand()-.5)*.033,
      phase:rand()*6.28,band:striped&&(i===count-1||rand()<.41)
    }
  })
  const pos:number[]=[],uv:number[]=[],ink:number[]=[],idx:number[]=[]
  const slopes:number[]=[],top:number[]=[]
  let start=0,join=0
  for(let r=0;r<count;r++){
    const f=folds[r],next=folds[r+1]||f
    const final=r===count-1
    if(final)join=pos.length/3-outline.length
    // q in this fold, horizontal roll-in, normal elevation, compression shade.
    const strips=[[.2,.002,-.694,.815],[.79,.002,.664,.973]]
    if(r===0)strips.unshift([0,inset,-1.04,.493])
    if(detail){
      // Two lips fold into the same seam. Preserve the silhouette even
      // when the weave disappears in the distant mirror.
      if(f.crease&&r>=count-3){
        strips.splice(strips.length-1,0,[.399,0,.21,.97],[.48,.005,0,.534],[.575,-.002,-.42,.91])
      }else strips.splice(strips.length-1,0,[.465,-.002,-.07,.983])
    }
    if(!final)strips.push([1,inset,.02,.29])
    const row=(indices:number[]|null,t:number,pull:number,rise:number,shade:number)=>{
      const cap=!indices,off=pos.length/3,q=start+f.span*t
      const bend=t===1?.5:0
      if(cap)outline.forEach((id,i)=>top[id]=off-outline.length+i)
      for(let a=0;a<(indices?indices.length:M*N);a++){
        const id=indices?indices[a]:a
        if(cap){
          if(top[id]!==undefined)continue
          top[id]=pos.length/3
        }
        const u=X[id%N],v=Z[Math.floor(id/N)]
        const corner=abs(u)===1&&abs(v)===1?1:0
        // Leave room for the last grid cell when the corner rolls onto
        // the top. A fixed offset can fold that cell back over itself.
        const turn=Math.min(.012,Math.min(w,d)*(final&&t===1?.012:.024))*corner
        const push=amount*(cap?inset*Math.max(abs(u),abs(v))**3:pull)
        const phase2=f.phase+(next.phase-f.phase)*bend
        const a0=phase+3.42*u+1.15*v
        const ridge=.0048*sin(phase2+7.31*u+3.17*v)+.0024*cos(phase2-12.49*v+11.32*u)
        const dx=(f.left+(next.left-f.left)*bend)+(f.slant+(next.slant-f.slant)*bend)*v
        const dz=(f.front+(next.front-f.front)*bend)-(f.slant+(next.slant-f.slant)*bend)*u
        const size=f.edge+(next.edge-f.edge)*bend
        const A=u*(.5*w-push-amount*size-turn)+amount*dx+amount*ridge*.76
        const stripe=hero&&final&&f.band&&abs(u)===.852?.00144:0
        const C=v*(.5*d-push-.73*amount*size-turn-stripe)+amount*dz+amount*ridge
        const crown=1-u**4-v**4
        const puckering=.0042*sin((r+t)*.83+phase+3.17*u+1.39*v)
          +.0034*cos((r+t)*1.27+2.8*phase-1.6*u+1.67*v)
        const B=q*(h+amount*crown*sag-.0035*corner-stripe+amount*.0057*sin(a0)+amount*.0043*cos(phase-1.2*u+4.49*v))
          +amount*Math.min(q*4,1)*(puckering+.0043*cos(phase+7.37*u+2.47*v)+.0026*sin(phase+16.32*u-8.78*v))
        pos.push(A,B,C)
        // Two phases of the same print, so a cut edge alternates with
        // rounded returns. A plain sheet misses the two woven stripes.
        const U=.5+u*(f.band?.498:.371)
        const roll=r%2&&!final?.198-.171*t:.027+.171*t
        const V=final&&t===1?.61-.354*v:f.crease?roll:.209
        uv.push(U,V)
        const {r:cr,g:cg,b:cb}=f.tone
        const color=shade*(.985+.015*cos(phase2+4*u-v))
        ink.push(cr*color,cg*color,cb*color)
        if(!cap){
          slopes.push(rise+.061*cos(a0))
          if(off){
            const j=off+a,b=off+(a+1)%outline.length,l=outline.length
            idx.push(j-l,b-l,j,b-l,b,j)
          }
        }
      }
    }
    for(const [t,pull,rise,shade] of strips)row(outline,t,pull,rise,shade)
    if(final){
      row(outline,1,inset,2.33,.978)
      row(null,1,inset,0,.978)
      for(let j=N+1;j<M*N;j++)if(j%N){
        idx.push(top[j-N-1],top[j-N],top[j-1],top[j-N],top[j],top[j-1])
      }
    }
    start+=f.span
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(ink,3))
  g.setIndex(idx)
  g.computeVertexNormals()
  const n=g.attributes.normal,L=outline.length
  // Average the two unit tangents at each rolled edge. Averaging face
  // areas instead makes the tight bends inherit the broad side normals.
  const capNormal=new T.Vector3(),edgeNormal=new T.Vector3()
  for(let i=0;i<slopes.length;i++){
    const a=i%L,b=(i+(a?-1:L-1))*3,c=(i+(a===L-1?1-L:1))*3
    const dx=pos[3*i]-pos[b],dz=pos[3*i+2]-pos[b+2]
    const ex=pos[c]-pos[3*i],ez=pos[c+2]-pos[3*i+2]
    const left=Math.hypot(dx,dz),right=Math.hypot(ex,ez)
    const x=-(dz/left+ez/right),z=dx/left+ex/right
    edgeNormal.set(x,slopes[i]*Math.hypot(x,z),z).normalize()
    if(i+L>=slopes.length){
      capNormal.fromBufferAttribute(n,i)
      edgeNormal.lerp(capNormal,.48).normalize()
    }
    n.setXYZ(i,edgeNormal.x,edgeNormal.y,edgeNormal.z)
  }
  k.mesh(g,x,y,z,{...paint('fabric',0xffffff,.914),mark:binding,density:detail?12:7})
  if(hero&&count>=5)cottonTab(k,x,y,z,pos,join,outline.length)
}
