import * as T from 'three'
import {emitterFrame} from '../../shared/survey'
import type {Game} from '../../app/game'
import type {Operator} from '../../../operator'

const {min,max,sqrt,abs}=Math
const slots=3
type Lamp={p:T.Vector4;c:T.Vector3;score:number}
const make=():Lamp=>({p:new T.Vector4(),c:new T.Vector3(),score:0})

// Direct light uses the same emitter power, aperture and live circuit as
// the wall. A diffuse fill approximates the secondary field on the mobile
// figure. No texture readback, shadow map or additional view is required.
export function sources(){
  const best=Array.from({length:slots},make)
  const virtual=make(),sun=make(),rgb=new T.Color(),q=new T.Vector3(),v=new T.Vector3()
  const fill=new T.Vector3(.12,.089,.057)
  const uniforms={
    origin:{value:best.map(l=>l.p)},flux:{value:best.map(l=>l.c)},fill:{value:fill},
    floorY:{value:0},clay:{value:0},vertical:{value:1},
  }
  function insert(l:Lamp){
    const i=best.findIndex(b=>l.score>b.score)
    if(i<0)return
    for(let j=slots-1;j>i;j--){
      best[j].p.copy(best[j-1].p);best[j].c.copy(best[j-1].c);best[j].score=best[j-1].score
    }
    best[i].p.copy(l.p);best[i].c.copy(l.c);best[i].score=l.score
  }
  const source=make()
  function sample(p:Operator,g:Game|undefined,vertical:boolean){
    for(const l of best){l.c.setScalar(0);l.p.set(0,0,0,1);l.score=0}
    const layer=g?.areas.active.get(g.floor)
    uniforms.floorY.value=p.floor
    uniforms.clay.value=layer?.u.clay.value??0
    uniforms.vertical.value=vertical?1:0
    if(!g||!layer){
      best[0].p.set(p.x-1,p.floor+3,p.z+.7,.2);best[0].c.set(2,1.7,1.3)
      fill.set(.126,.112,.082)
      return
    }
    const {f,lights,u}=layer
    const hall=g.floor==='H+2',moon=g.floor==='00',wet=g.floor==='P−1'
    const h=p.floor+1.35-p.crouch*.566
    const [x,y,z]=f.local(p.x,h,p.z)
    const circuits:Float32Array=u.branch.value
    sun.score=virtual.score=0
    for(const l of lights){
      if(l.transfer)continue
      const dx=l.x-x,dy=l.y-y,dz=l.z-z
      const dd=dx*dx+dy*dy+dz*dz
      if(dd>(wet?240:82)||dd<.00001)continue
      const n=l.normal
      const back=n?-(n[0]*dx+n[1]*dy+n[2]*dz):dy
      if(back<=0)continue
      const drive=circuits[l.circuit??0]??1
      const beam=5.7*drive*l.power*back/sqrt(dd)
      const area=l.w*l.d*.177
      const strength=beam/(dd+area)
      if(l.sun&&drive>0&&sun.score===0){
        const {n,u,v:axis}=emitterFrame(l)
        v.set(...l.sun).normalize()
        const t=back/max(.0001,-v.dot(n))
        q.set(-dx,-dy,-dz).addScaledVector(v,t)
        if(abs(q.dot(u))<l.w*.5&&abs(q.dot(axis))<l.d*.5&&
          g.rig.line(p.x,h,p.z,...f.world(x+v.x*t,y+v.y*t,z+v.z*t),.095,true)){
          sun.p.set(...f.world(x+v.x*60,y+v.y*60,z+v.z*60),.003)
          sun.c.set(1,.92,.755).multiplyScalar(3.15*3600*drive);sun.score=3.15*drive
        }
      }
      if(strength<.004||strength<best[slots-1].score)continue
      const [wx,wy,wz]=f.world(l.x,l.y,l.z)
      if(!g.rig.line(p.x,h,p.z,wx,wy,wz,.107,true))continue
      rgb.setHex(l.color)
      source.p.set(wx,wy,wz,area)
      source.c.set(rgb.r,rgb.g,rgb.b).multiplyScalar(beam)
      source.score=strength
      insert(source)
      if(!hall||!vertical||l.z>=15.19||z>=15.19||l.normal)continue
      // The elevator glass returns a second, warmer image of the pendant.
      // Admit it only if the reverse path actually hits a silvered pane.
      const reflected=30.398-l.z
      const r=(15.199-z)/(reflected-z)
      const X=abs(x+r*dx-1.75),Y=y+r*dy
      const aperture=X<1.13?Y>.224&&Y<2.27:abs(X-2.76)<1.12&&Y>.133&&Y<2.72
      if(!aperture)continue
      const path=dx*dx+dy*dy+(reflected-z)*(reflected-z)
      const factor=.735*sqrt(dd/path)
      const value=beam*factor/(path+area)
      if(value>virtual.score){
        virtual.p.set(wx,wy,2*(f.oz+15.199)-wz,area)
        virtual.c.copy(source.c).multiplyScalar(factor)
        virtual.score=value
      }
    }
    insert(virtual);insert(sun)
    const energy=best[0].score+best[1].score+best[2].score
    if(hall)fill.set(.192,.159,.127)
    else if(moon)fill.set(.014,.018,.023)
    else if(wet)fill.set(.104,.146,.156)
    else fill.set(.149,.139,.096)
    fill.multiplyScalar(.61+.64*min(1,sqrt(energy*.87)))
  }
  return {uniforms,sample}
}
