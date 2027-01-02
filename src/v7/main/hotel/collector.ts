import * as T from 'three'
import type {Kit,Surface,XYZ} from '../../shared/kit'
import {sunDir} from '../pools/data'

// P−1 and H+2 both reflect X. The skylight and east windows receive the
// same oblique sunlight, but have different banks of silvered folds.
// In the section orthogonal to the folds, 'rise' metres of collector
// height are gained per metre across the exit pupil, away from the sun.
// Project both surfaces into the plane normal to their respective rays.
// An unraised, flat outlet cannot deliver more than its cosine permits.
export function collector(axis:XYZ,aim:XYZ,rise:number,pitch:number){
  const sun=new T.Vector3(...sunDir).normalize(),toward=new T.Vector3(...aim).normalize()
  const normal=sun.clone().sub(toward).normalize()
  const up=new T.Vector3(...axis)
  const across=normal.clone().addScaledVector(up,-normal.dot(up)).normalize()
  const height=toward.dot(up),incident=sun.dot(up),offset=toward.dot(across)/height
  const ratio=(incident+rise*(sun.dot(across)-incident*offset))/height
  if(!(height>0&&incident>0&&ratio>0))throw Error('Back-lit collector')
  const clear=Math.min(1,ratio)*.958
  // Two glass faces, protected aluminium, dust and the edge clamps.
  // Bound the added direct beam by flux. The separate diffuse portal
  // values (14.97 / 5.88) stay below the original overcast light after
  // both the front glass and dust, with extra loss for the channels.
  const throughput=clear*.914*.881*.936
  const power=6.13*throughput
  return {sun,toward,normal,across,up,aim,rise,pitch,offset,clear,throughput,power}
}
export const roofBank=collector([0,1,0],[.328,1,.374],.409,.0368)
export const eastBank=collector([1,0,0],[1,.268,-.327],0,.0146)

const channel:Surface={mat:'enamel',color:0x829091,rough:.524,emit:.254,circuit:8,density:0,shadow:false}
const trim:Surface={...channel,color:0xc1cac6,emit:.436}
const wall:Surface={mat:'sky',color:0xc5d3d7,emit:1.186,circuit:8,shadow:false,scatter:true}
const cover:Surface={mat:'sky',color:0xe6edf5,emit:2.58,circuit:8,shadow:false,scatter:true}

// Sloping rooftop monitor. The edge of each tray, viewed *along the
// emergent ray*, terminates over a real mullion. From a different line
// of sight the tray supports separate from their shadows by parallax.
export const head188=3.485
export function lantern(b:Kit,datum:number,z0:number,w:number,d:number){
  const {across,aim,rise}=roofBank
  const lift=(x:number,z:number,h:number):XYZ=>[x+aim[0]*h,datum+h,z+z0+aim[2]*h]
  const base=.0895
  const depth=(x:number,z:number)=>head188-rise*(across.x*x+across.z*z)
  const top=(x:number,z:number)=>lift(x,z,depth(x,z))
  function panel(a:XYZ,c:XYZ,e:XYZ,f:XYZ,skin:Surface){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute([...a,...c,...e,...f],3))
    g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals()
    b.mesh(g,0,0,0,skin)
  }
  // The extra 11 cm accommodates the angle from the lower glass to
  // the simulated portal, the finite solar disc and the perimeter seal.
  const W=w+.112,D=d+.11
  const corners=[[-W,-D],[W,-D],[W,D],[-W,D]]
  const frame=corners.map(([x,z])=>top(x,z))
  panel(frame[0],frame[1],frame[2],frame[3],cover)
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    const [x,z]=corners[i],[u,v]=corners[j]
    const p=lift(x,z,base),q=lift(u,v,base)
    panel(frame[j],frame[i],p,q,wall)
    b.rod(...p,...frame[i],.034,channel,8)
    b.rod(...p,...q,.031,channel,8)
    b.rod(...frame[i],...frame[j],.034,trim,8)
  }
  // The split tray has two longitudinal dividers and a butt-jointed
  // centre cap. Intermediate ties line up with the glazing bars.
  for(const sx of [-1,1]){
    const x=sx*w*.4
    b.rod(...top(x,-D),...top(x,D),.023,channel,8)
  }
  // Sheathed side panels. Each pair butts over a post anchored to the
  // perimeter rail. All posts are entirely outside the clear aperture.
  for(const side of [-1,1])for(let j=-2;j<=2;j++){
    for(const [x,z] of [[W*side,j*d*.4],[j*w*.4,D*side]]){
      b.rod(...lift(x,z,base),...top(x,z),.023,trim,8)
      b.rod(...lift(x,z,base),...lift(x,z,base+.257),.036,channel,8)
    }
  }
  for(const [a,c] of [[-W,-.4*w],[-.4*w,.4*w],[.4*w,W]])
    b.rod(...top(a,0),...top(c,0),.025,channel,8)
}

// Exterior vertical cassettes fixed to the original transoms. The
// bottom-hung indoor openers swing away from the housing. Only the
// frames are solid. The upper sky proxy stands for an open-back bank
// of folds, with a drained slot behind the fixed sash.
export function eastChannels(b:Kit,side:number){
  for(const x of [-.694,.694]){
    // Offset jamb on one side, 67 mm meeting stile on the other.
    const lip=x*side>0?-.046:-.039
    b.box(x,4.501,(lip-.103)/2,.032,2.803,lip+.103,channel)
    b.box(x+(x>0?-.019:.019),4.501,-.093,.006,2.803,.019,trim)
  }
  for(const y of [3.155,3.879,5.123,5.883]){
    b.box(0,y,-.076,1.344,.031,.053,channel)
    b.box(0,y-.019,-.095,1.344,.007,.015,trim)
  }
}
