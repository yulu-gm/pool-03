import {BufferGeometry,Float32BufferAttribute} from 'three'
import type {Kit} from '../shared/kit'
import {graphic,line} from '../../print'
import {paint,small,side,round,rng} from './craft/shop'
import {nickel,bronze,brass,gasket} from './lift-panel'

// H has four independent, removable two-tube cassettes. The rear one
// above the switch side still has its original yellowed lens. The two
// halves of a bank should never share a luminous rectangle across the
// dead centre rail. All positions are in the moving car's rest frame.
const width=.478,length=1.397,height=2.325
const lens=[
  {x:-.66,z:-.707,color:0xffedcf,power:.132},
  {x:-.66,z: .707,color:0xecfff6,power:.181},
  {x: .66,z:-.707,color:0xfff8e9,power:.178},
  {x: .66,z: .707,color:0xffdda5,power:.069}
]
export function banks(k:Kit){
  for(const l of lens)k.light({...l,y:height-.002,w:width,d:length,
    distribution:'strip',circuit:9,id:'H:diffuser'})
}

// The 4 mm acrylic cover is pressed into a channel. A dark gasket and
// ageing at the tube ends interrupt the light, as does the centre catch.
// Bake the large transmission changes into the carrier vertices so they
// modulate the luminous face itself, including when viewed obliquely.
function cover(i:number){
  const g=new BufferGeometry(),pos:number[]=[],uv:number[]=[],rgb:number[]=[],ix:number[]=[]
  const u=[0,.008,.034,.098,.17,.26,.371,.5,.629,.74,.83,.902,.966,.992,1]
  const v=[0,.005,.019,.051,.092,.137,.26,.44,.492,.5,.508,.56,.74,.863,.908,.949,.981,.995,1]
  const rand=rng(329+31*i)
  for(const [j,t] of v.entries())for(const [n,s] of u.entries()){
    const x=(s-.5)*width,z=(t-.5)*length
    const rim=Math.min(width*.5-Math.abs(x),length*.5-Math.abs(z))
    const edge=Math.min(1,.08+Math.max(0,rim)*67)
    const tuft=Math.max(0,1-(length*.5-Math.abs(z))/.19)
    const cap=tuft*tuft*(.18+.52*rand())
    const shade=.68+.32*Math.min(1,Math.abs(z)/.016)
    const drop=edge*shade*(.957+.043*rand())*(1.-cap)
    const tint=cap+.702*(1.-edge)
    const k=pos.length/3
    pos.push(x,z,0)
    uv.push(s,t)
    rgb.push(drop,drop*(1.-.245*tint),drop*(1.-.494*tint))
    if(j&&n)ix.push(k-u.length-1,k-u.length,k,k,k-1,k-u.length-1)
  }
  g.setAttribute('position',new Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setAttribute('color',new Float32BufferAttribute(rgb,3))
  g.setIndex(ix);g.computeVertexNormals()
  return g
}

const film=graphic('H:prism',213,565,(g,w,h)=>{
  const r=rng(2938)
  for(let j=-w;j<h;j+=5){
    line(g,'#866d4841',.62,0,j,w,j+w)
    line(g,'#65492738',.66,w,j,0,j+w)
  }
  for(let i=0;i<520;i++){
    const u=r(),v=r()
    const y=i%3?v*h:(i%2?h-v**4*48:v**4*48)
    g.fillStyle=i%6?'#785e4458':'#3e30238f'
    g.fillRect(u*w,y,.48+r()*.85,.47+r()**5*2.46)
  }
  for(let i=0;i<17;i++){
    const x=7+(w-14)*r(),y=i%2?h-r()**2*57:r()**3*45
    line(g,'#3b241bb2',.91,x-1,y+1,x+1,y-.18,x+1.45,y-2.21)
  }
})
const dust=small(paint('trace',0xc2b49a,.89))
const satin=small(paint('steel',0xa7a99d,.38))
export function cassettes(k:Kit){
  for(const [i,{x,z,color,power}] of lens.entries()){
    k.box(x,height+.003,z,width-.001,.006,length,gasket)
    k.mesh(cover(i),x,height-.00012,z,{mat:'lamp',color,emit:power*11.1,circuit:9},[Math.PI/2,0,0])
    k.print(x,height-.00059,z,width-.005,length-.008,film,[Math.PI/2,0,x*z<0?Math.PI:0],dust)
    for(const s of side){
      // Folded returns on the cross rail. The catches can pivot out
      // without touching the neighbouring lamp bank or the intake.
      k.box(x+s*.215,height-.005,z,.037,.009,.027,round(satin,.002))
      k.cyl(x+s*.215,height-.0104,z,.006,.002,bronze,12)
    }
  }
  for(const s of side){
    const x=s*.66
    k.box(x,2.372,0,.616,.042,3.519,{...satin,density:16})
    k.box(x,2.349,0,.536,.037,2.91,round(gasket,.005))
    for(const t of side){
      k.box(x+.254*t,2.326,0,.03,.018,2.873,round(nickel,.003))
      k.box(x+.272*t,2.338,0,.006,.026,2.876,brass)
      k.box(x,2.325,1.419*t,.478,.016,.027,round(nickel,.002))
      k.box(x,2.321,1.403*t,.473,.008,.005,bronze)
      for(let i=-2;i<=2;i++)k.cyl(x+.254*t,2.3164,.678*i,.0057,.0024,brass,10)
    }
    for(let i=-1;i<=1;i++)k.box(x,2.321,.707*i,.478,.009,i?.009:.019,round(nickel,.002))
  }
}

// The shallow air returns are folded vanes in a captive frame. Leave
// the perforated backing in shadow so gaps retain parallax as we pass.
export function grille(k:Kit,z:number){
  k.box(0,2.353,z,.467,.011,.201,round(gasket,.003))
  for(const s of side){
    k.box(0,2.341,z+.088*s,.46,.015,.015,round(nickel,.002))
    k.box(.22*s,2.341,z,.02,.015,.161,round(satin,.002))
    for(const t of side)k.cyl(.22*s,2.3328,z+.069*t,.0042,.002,bronze,9)
  }
  for(let j=-4;j<=4;j++)
    k.box(0,2.341,z+j*.0176,.422,.0021,.0147,round(satin,.0006),[.68,0,0])
  k.box(0,2.342,z,.009,.018,.164,round(bronze,.001))
}
