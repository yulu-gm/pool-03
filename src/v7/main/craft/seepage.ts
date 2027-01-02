import {PlaneGeometry} from 'three'
import {graphic} from '../../../print'
import {rooms} from '../../shared/world'
import type {Kit} from '../../shared/kit'
import {fileLeak as leak} from '../continuity'
import {rng,api,side,up} from './shop'

// A cellulose tile is stained from above, darkest along each drying front.
// The paper facing has lifted at the pinhole; the stain stops within one bay.
const halo=graphic('wet:cellulose',391,359,(g,w,h)=>{
  const rnd=rng(20503)
  g.translate(w*.51,h*.476)
  function boundary(r:number){
    g.beginPath()
    for(let i=0;i<220;i++){
      const t=2*Math.PI*i/220
      const R=r*(.85+.102*Math.sin(t*4.1)+.059*Math.cos(2*t)+.039*Math.sin(13*t))+(rnd()-.5)*3
      g.lineTo(R*Math.cos(t),R*.839*Math.sin(t))
    }
    g.closePath()
  }
  for(const r of [172,142,140,102,91,48,23]){
    boundary(r)
    g.fillStyle='rgba(109,83,50,.113)';g.fill()
    g.lineWidth=.7+rnd()*1.7;g.strokeStyle='rgba(91,57,31,.3)';g.stroke()
  }
  for(let i=0;i<372;i++){
    const a=rnd()*Math.PI*2,r=rnd()**1.6*114
    g.fillStyle=i%4?'#66523c55':'#4a4132ac'
    g.fillRect(Math.cos(a)*r,Math.sin(a)*r*.7,1+rnd()*2,.6+rnd())
  }
})
export function seepage(b:Kit){
  const r=rooms.wet
  // Both thresholds have a compressed seal. The surface terminates beneath
  // it, never on the exposed vinyl of the neighbouring room or first tread.
  const h=leak.level
  b.mesh(new PlaneGeometry(r.w-.114,r.d-.114),r.x,h,r.z,{mat:'water',color:0xbcb794,shadow:false,density:0},up)
  for(const door of r.doors){
    const north=door.s==='N'
    b.group(door.x-(north?0:.059),0,door.z+(north?.059:0),north?0:Math.PI*.5,k=>{
      const span=door.width-(north?.325:0)
      k.box(0,.0118,0,span,.014,.062,{mat:'steel',color:0x898774,rough:.34,bevel:.003})
      k.box(0,.0096,north?-.023:.023,span,.017,.009,api.ink)
      for(const s of side)for(const x of [.19,.46])k.cyl(span*s*x,.019,0,.005,.0019,api.steel,7)
    })
  }
  b.print(leak.x,r.h-.0015,leak.z,.492,.674,halo,[Math.PI/2,0,0],{mat:'trace',color:0xfff8e3,rough:.93})
  b.cyl(leak.x,r.h-.0028,leak.z,.009,.005,{mat:'paint',color:0x57442d,shadow:false,density:0},9)
  b.motion({key:'leakDrop',move:[0,h+.004-r.h+.018,0]},q=>{
    q.rod(leak.x,r.h-.011,leak.z,leak.x,r.h-.022,leak.z,.0037,
      {mat:'glass',color:0x99b5ae,shadow:false,density:0},7)
    q.ball(leak.x,r.h-.021,leak.z,.0044,{mat:'steel',color:0x9ba9a3,rough:.11,shadow:false,density:0},7)
  })
}
