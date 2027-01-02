import {Vector3} from 'three'
import type {Survey} from '../../shared/survey'

type Deposit=(x:number,z:number,w:number,d:number,amount:number,ink?:string,angle?:number)=>void
type Trail=(points:number[],w:number,amount:number,ink?:string)=>void

// The blue channel stores a local moisture budget, not a specular mask.
// Concrete fissures interrupt this budget again at the fragment footprint.
// Track positions come straight from the lettering / rubber receivers.
export function slabHistory(s:Survey,g:CanvasRenderingContext2D,spot:Deposit,path:Trail,rand:()=>number){
  const wet='#0000ff',wear='#00ff00'
  const a=new Vector3(),b=new Vector3()
  g.save()
  for(const part of s.parts){
    const key=part.mat.mark?.key
    if(!key||part.moving>=0)continue
    if(key.startsWith('B1:tyre:')&&part.geometry&&part.original){
      // The two vertices at a given arc length are the actual outer
      // and inner limit of a tyre. Reuse their midpoint so polish and
      // rubber cannot drift apart on the tighter steering arcs.
      const pos=part.geometry.getAttribute('position')
      let width=0
      g.beginPath()
      for(let i=0;i+1<pos.count;i+=2){
        a.fromBufferAttribute(pos,i).applyMatrix4(part.original)
        b.fromBufferAttribute(pos,i+1).applyMatrix4(part.original)
        if(!i)width=a.distanceTo(b)
        a.lerp(b,.5)
        if(i===0)g.moveTo(a.x,a.z)
        else g.lineTo(a.x,a.z)
      }
      const faint=part.mat.color!==0xffffff
      for(const [size,gain] of [[.61,.083],[.356,.112],[.24,.149],[.131,.161]]){
        g.lineWidth=size*width/.296;g.globalAlpha=gain*(faint?.62:1)
        g.strokeStyle=wear;g.stroke()
      }
      continue
    }
    const grate=key.startsWith('B1:runoff:')
    if(!grate&&!key.startsWith('B1:oil:'))continue
    const e=part.matrix.elements,x=e[12],z=e[14]
    if(grate){
      // Follow the yaw of each grate. The north valve has been repaired.
      const angle=Math.atan2(e[2],e[0]),dry=z<0
      spot(x,z,1.19,.624,dry?.414:.817,wet,angle)
      spot(x-.15,z+.066,.74,.293,dry?.169:.453,wet,angle+.103)
    }else if((part.mat.rough??1)<.6){
      spot(x,z,.48,.371,.46,wet,Math.atan2(e[2],e[0]))
      spot(x,z,.591,.416,.317,wear)
    }
  }
  g.restore()

  // From the grate beneath the return to C, gritty run-off reaches
  // the joint. Do not draw turning arcs through the enclosures.
  path([-4.4,4.74,-5.62,4.76,-8.82,5.285,-10.55,5.309],.286,.451,wet)
  path([-5.632,6.623,-5.462,8.396,-4.8,10.321,-2.504,11.075,.73,11.149],1.66,.186)
  spot(-6.433,5.592,3.658,1.175,.58,wet,-.219)
  spot(-8.032,5.961,1.696,.598,.45,wet,.183)
  spot(-10.472,6.46,2.16,.72,.433,wet,.327)
  spot(-11.677,6.317,3.662,.386,.465,wet,-.047)
  spot(-13.952,5.134,2.842,.878,.379,wet,-.268)
  spot(-19.917,10.128,1.692,1.201,.617,wet,.22)
  spot(-17.971,8.511,2.35,1.09,.498,wet,-.54)
  spot(-6.429,9.511,3.516,1.016,.596,wet,.31)
  // Water pushed into the loading trench picks up grit under the
  // shutter and trails out under the heavy wheel line, not to J.
  path([-.1,11.05,6.8,11.39,14.73,11.2,23,11.19],2.61,.179)
  path([.56,10.22,1.4,10.511,4.312,10.406,8.723,10.253],.319,.396,wet)
  spot(1.911,10.74,2.365,1.863,.548,wet,.533)
  spot(4.251,11.184,2.898,.973,.731,wet,.168)
  spot(7.126,11.698,2.539,.558,.479,wet,-.012)
  spot(12.782,11.318,3.61,1.061,.428,wet,-.076)
  spot(19.768,10.991,2.756,1.553,.62,wet,-.691)

  // The south draw-off leaks. Condensation from two saddles on the
  // overhead return leaves separate footprints across the service path.
  spot(13.503,3.885,.263,.388,.646,wet,.18)
  spot(12.783,4.11,.362,.327,.582,wet,.07)
  for(let i=0;i<13;i++){
    const t=rand()*Math.PI*2
    spot(13.238+.518*Math.cos(t),3.954+.309*Math.sin(t),.09+.157*rand(),.082+.122*rand(),.145+rand()*.428,wet,t)
  }
  path([4.5,.8,11.779,.532,15.301,.347,19.11,.274,25.07,.326],1.46,.26)
  path([12.728,.52,13.31,1.83,13.452,2.681,13.745,3.441],.59,.286)
  for(const z of [-2.632,3.54])for(const c of [-1,1])
    spot((z<0?12.75:13.248)+.243*c,z,.173,.344,.331,wear,c*.32)
  for(let i=0;i<3;i++)spot(13.657+.111*i,3.352-.369*i,.062,.225,.5-i*.119,wet,.31)
  spot(20.48,.86,3.57,1.71,.532,wet)
  spot(18.714,.453,2.049,1.204,.603,wet,.322)
  spot(17.448,1.625,.811,.783,.583,wet,.226)
  spot(14.236,1.718,1.405,1.563,.615,wet,-.343)
  spot(13.511,.581,2.322,.632,.537,wet,.406)
  spot(8.384,-.695,2.542,1.216,.463,wet,.081)

  // VCT loses its soft wax in front of the panel, along the archive
  // path and in a ring under the five twin castors of the operator seat.
  path([-12.928,-5.67,-12.324,-7.134,-9.879,-9.91,-7.936,-10.211,-3.557,-10.647,.14,-10.847],1.26,.581)
  path([.22,-10.845,5.47,-10.581,11.871,-10.78,15.177,-10.13,17.15,-9.193,18.76,-9.534],1.308,.623)
  spot(18.872,-9.996,.761,.802,.56,wear)
  spot(-7.927,-10.638,.839,.486,.469,wear)
}
