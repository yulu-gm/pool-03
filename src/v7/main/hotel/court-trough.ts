import type {Kit} from '../../shared/kit'
import {graphic,fill,line} from '../../../print'
import {api as a,paint,pi,rng,side,out,up,small,screw} from '../craft/shop'
import {runoff} from './court-detail'

const seat={...paint('grout',0x514d41,.93),density:4}
const shoe={...paint('concrete',0x464339,.84,.004),density:6}
const liner={...paint('rubber',0x312f26,.87),density:4}
const limestone=[0xb9b39e,0xaaa998,0xa6a290,0xb6b19f]
  .map(c=>({...paint('stone',c,.613,.0028),density:9}))
const lip={...paint('stone',0xbeb9a9,.44,.0038),density:8,contact:14}
const bronze=small(paint('brass',0x655538,.53))
const stain=paint('trace',0x7c6443,.96)

// Moisture follows the grout, dries in a thin mineral tide line and
// lifts grit along the outer edge. Avoid a wash over the entire panel.
const salts=graphic('188-slurry',139,172,(g,w,h)=>{
  const rnd=rng(981)
  for(let i=0;i<76;i++){
    const x=w*(.45+.39*(rnd()+rnd()-1)),l=h*(.26+.69*rnd()**2)
    const grad=g.createLinearGradient(0,0,0,l)
    grad.addColorStop(0,'rgba(84,72,43,.11)')
    grad.addColorStop(.69,'rgba(145,132,83,.08)')
    grad.addColorStop(1,'rgba(135,124,85,0)')
    g.fillStyle=grad;g.fillRect(x,0,1+4*rnd(),l)
    for(let j=0;j<11;j++){
      const y=l*rnd()
      fill(g,'rgba(135,106,65,.29)',x+rnd()*3,y,.4+1.6*rnd(),.6+3*rnd())
    }
    line(g,'rgba(255,255,228,.29)',.84,x,l-.86,x+2*rnd(),l)
  }
})
const water=graphic('188-wet-edge',237,45,(g,w,h)=>{
  const rnd=rng(765)
  for(let i=0;i<1247;i++){
    const x=w*rnd(),y=h*(.51+.45*(rnd()+rnd()-1))
    const intensity=.82*Math.sin(pi*x/w)**.6*rnd()
    g.globalAlpha=intensity
    fill(g,i%9===0?'#f6eddc':'#4f4024',x,y,.7+6*rnd()**4,.6+1.63*rnd())
  }
  g.globalAlpha=1
})

function drain(k:Kit,x:number){
  // Replaceable strainers in the sump. The shadowed recess stays behind
  // the bronze bars and the two countersunk fixings of the outer flange.
  k.cyl(x,.21,.463,.04,.006,a.rim,18,out)
  k.cyl(x,.21,.468,.036,.004,bronze,18,out)
  k.cyl(x,.21,.4706,.023,.002,small(a.black),16,out)
  for(let i=-2;i<=2;i++){
    const y=.008*i
    k.box(x,.21+y,.4725,2*Math.sqrt(.024**2-y*y),.003,.003,bronze)
  }
  for(const s of side)screw(k,x+.029*s,.21,.47,.0038,a.iron)
  runoff(k,x,.181,.46086,.127,.095)
}

export function trough(k:Kit,q:number){
  // The plinth carries a recessed mortar bed and 42 mm stone facing.
  // Leave shadow joints between the returns, not bare paper-thin lines.
  k.box(0,.039,0,2.644,.078,.793,shoe)
  k.box(0,.356,0,2.718,.556,.836,seat)
  const random=rng(q<0?1830:1998)
  const face=()=>limestone[Math.floor(random()*limestone.length)]
  for(const s of side){
    k.box(1.38*s,.358,0,.042,.552,.832,face())
    for(const i of [-1,0,1])k.box(i*.934,.358,.439*s,.93,.552,.042,face())
  }
  for(const s of side){
    k.print(.477*s,.529,.46088,.18+.19*random(),.21,salts,0,stain)
    k.print(.718*s,.129,.46092,.63+.16*random(),.084,water,0,stain)
    drain(k,s*1.223)
  }
  // A continuous bed supports the eight coping slabs. The 3 mm joints
  // stop just short of the top, with a reveal at the drip edge below.
  k.box(0,.64225,0,2.819,.0165,.935,seat)
  for(const s of side){
    for(const i of [-1,0,1])k.box(i*.961,.7105,.444*s,.958,.12,.112,lip)
    k.box(1.3775*s,.7105,0,.125,.12,.77,lip)
    for(const t of side){
      k.box(.4805*t,.708,.444*s,.003,.115,.106,seat)
      k.box(1.3775*t,.708,.3865*s,.113,.115,.003,seat)
    }
    k.box(0,.699,.382*s,2.63,.097,.012,liner)
    k.box(1.309*s,.699,0,.012,.097,.752,liner)
    // Dirty water from the liner splashes the inner, horizontal edge.
    k.print(.288*q+.62*s,.7712,.42*s,.524+.17*random(),.056,water,up,stain)
  }
}
