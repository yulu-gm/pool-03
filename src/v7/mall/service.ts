import * as T from 'three'
import { Joinery } from '../../galleria/kit'
import { cartFrame,effigyCoat } from './effigy/float'
import { mask } from './effigy/carving'
import { batches } from './adjacent/batch'
import type { Action,Pose,Services } from '../shared/contract'
import { lower } from './gameplay/lower'
import { at,faces } from './gameplay/state'
import { nextFrame } from '../shared/optics'

async function foldedFigure(root:T.Group) {
  // Same wheels, mask, pivots and bouquets as M1. Keep this pawn independent
  // from the full M1 atlas so the one-way entrance works with M1 unloaded.
  const pivot=new T.Group()
  pivot.name='service-effigy'
  root.add(pivot)
  pivot.scale.setScalar(.575)
  const shapes:T.BufferGeometry[]=[]
  const material=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  const g=new Joinery(q=>{
    const geo=new T.BufferGeometry(),colors:number[]=[]
    for(let i=0,j=0;i<q.pos.length;i+=3,j+=4) {
      const n=q.normals
      const v=.14+.21*Math.max(0,n[i]*.367+n[i+1]*.79+n[i+2]*.48)
      colors.push(q.material[j]*v,q.material[j+1]*v,q.material[j+2]*v)
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(q.pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setIndex(q.ix)
    const mesh=new T.Mesh(geo,material)
    mesh.position.z=-.14
    pivot.add(mesh)
    shapes.push(geo)
  })
  g.dynamic=true
  cartFrame(g)
  effigyCoat(g,true)
  await nextFrame()
  g.place(-.034,3.02,.085,-.184,()=>mask(g,true))
  g.group('end')
  pivot.visible=false
  return {pivot,dispose(){pivot.removeFromParent();material.dispose();for(const geo of shapes)geo.dispose()}}
}

type MapData=Parameters<typeof lower>[1]
export async function service(ctx:Services,root:T.Group,map:MapData){
  const mission=lower(ctx,map),s=mission.state,actor=await foldedFigure(root)
  await nextFrame()
  const fixed=batches(root,true),{box,rod}=fixed
  const steel=0x435151,paper=0xe5d6b2,black=0x272d2a,brass=0xc48b3c,iron=0x242c28
  // Power disconnect at receiving, freestanding steel junction box.
  box(-21.46,.32,12.29,.515,.64,.26,steel)
  box(-21.46,.084,12.26,.754,.168,.5,iron)
  box(-21.46,1.21,12.29,.75,1.24,.32,steel)
  box(-21.46,1.21,12.092,.683,1.164,.091,0xa7afa4)
  box(-21.46,1.31,12.032,.299,.53,.029,iron)
  for(const x of [-21.74,-21.18])rod(x,.584,12.26,x,.028,12.26,.024,iron)
  // Portables strapped to the sorting pallet and dismantled CRTs.
  box(-7.12,1.164,10.13,.263,.651,.687,steel)
  box(-7.27,1.161,10.13,.054,.605,.628,paper)
  box(-7.304,1.163,10.13,.024,.246,.41,black)
  for(const z of [10.02,10.24])rod(-7.315,1.16,z,-7.327,1.16,z,.081,0xb6bcb6)
  for(let i=0;i<6;i++)box(-7.306,.968,9.947+i*.075,.045,.045,.054,i===1?0xc74827:steel)
  box(-6.43,1.284,-12.12,.55,.571,.33,steel)
  box(-6.43,1.307,-11.941,.504,.484,.044,0xb4b8ab)
  box(-6.43,1.25,-11.912,.159,.235,.022,iron)
  box(18.55,1.26,-12.05,1.08,.613,.15,steel)
  box(18.44,1.26,-12.145,.71,.324,.056,paper)
  for(const x of [18.29,18.59]){
    rod(x,1.26,-12.172,x,1.26,-12.196,.135,black)
    rod(x,1.26,-12.194,x,1.26,-12.201,.051,brass)
  }
  for(let i=0;i<8;i++)box(18.13+i*.111,1.012,-12.154,.087,.065,.06,i===6?0xe3763d:iron)
  // A separate roller blind covers the rear receptacle, above the sill.
  box(16.01,1.19,13.29,1.77,2.36,.21,steel)
  box(16.01,1.44,13.166,1.52,1.23,.039,0x192321)
  box(15.97,.77,13.06,1.96,.13,.78,0xb29e75)
  for(const x of [15.226,16.794])box(x,1.461,13.14,.064,1.244,.093,0xc6c3ab)
  // Six millimetre hinged floor plate, flush enough for the steering
  // cylinder. The existing pallet and panel colliders live in stations.ts.
  box(6.65,.005,1.6,1.89,.01,1.57,black)
  for(let i=-3;i<=3;i++){
    const x=6.65+i*.244
    box(x,.019,1.6,.069,.019,1.43,steel)
    for(const z of [.953,2.247])rod(x,.026,z,x,.032,z,.018,brass)
  }
  for(const side of [-1,1]){
    const x=6.65+side*.873
    box(x,.022,1.6,.059,.01,1.49,iron)
    for(let j=0;j<5;j++)box(x,.03,1.05+j*.274,.036,.01,.132,brass)
  }
  for(const x of [6.65,6.92])rod(x,3.6,1.6,x,2.86,1.6,.014,steel)
  box(6.789,2.744,1.6,.512,.323,.263,iron)
  for(let i=0;i<6;i++)box(6.789,2.643+i*.039,1.734,.477,.014,.012,0x9eaaa7)
  const release=fixed.finish()
  const cube=new T.BoxGeometry(),parts:T.Mesh<T.BoxGeometry,T.MeshBasicMaterial>[]=[]
  function moving(x:number,y:number,z:number,w:number,h:number,d:number,col:number){
    const part=new T.Mesh(cube,new T.MeshBasicMaterial({color:col,toneMapped:false}))
    part.position.set(x,y,z);part.scale.set(w,h,d)
    root.add(part)
    parts.push(part)
    return part
  }
  const lever=moving(-21.46,1.35,11.996,.156,.071,.211,0xba5820)
  const aux=moving(-6.43,1.25,-11.873,.109,.053,.139,0xba5820)
  const lamps=[
    moving(-21.71,1.549,12.034,.071,.058,.032,0),
    moving(-6.281,1.329,-11.91,.065,.049,.025,0),
    moving(-7.313,1.165,10.384,.042,.058,.059,0),
    moving(18.949,1.39,-12.14,.106,.103,.04,0),
  ]
  const blind=moving(16.01,1.457,13.131,1.52,1.22,.024,0x5c655f)
  const latch=moving(16.01,.864,13.095,1.52,.057,.074,0xaf722b)
  const plate=moving(6.65,.015,1.6,1.833,.013,1.524,0)
  const slip=moving(16,1.14,13.15,.31,.501,.014,0xd1bb86)
  const light=moving(6.788,2.76,1.739,.286,.026,.008,0)
  function animate(){
    const h=s.hunter
    actor.pivot.visible=h.visible
    if(h.visible){
      const gap=Math.hypot(h.x-6.65,h.z-1.6)
      actor.pivot.position.set(h.x,Math.max(0,Math.min(.023,.085*(1.16-gap))),h.z)
      actor.pivot.rotation.y=h.yaw
    }
    const power=s.power||s.step===3
    lever.rotation.x=power&&!s.annex?1.04:-.96
    aux.rotation.x=power&&s.annex?-.91:.79
    for(let i=0;i<4;i++) {
      const ready=(i<2?power:s.item)&&s.annex===!!(i%2)
      const waiting=i<2?!power:power&&!s.item&&s.annex===!!(i%2)
      lamps[i].material.color.setHex(ready?0x53d5a1:waiting?0xff772c:0x4b2f20)
    }
    const open=s.latched?1:s.holding?Math.min(1,(s.t-s.holding)/1.25):0
    blind.scale.y=1.22-open*1.185
    blind.position.y=2.067-blind.scale.y*.5
    latch.position.y=.864+open*1.184
    plate.material.color.setHex(s.holding?0x355946:0x4a371e)
    light.material.color.setHex(s.signal&&Math.sin(s.t*11)>0?0xe69a48:0x453a2d)
    slip.visible=s.step!==3
  }
  animate()
  function action(p:Pose):Action|undefined{
    const offer=mission.action(p)
    if(offer||mission.locked()||s.job||s.phase!=='idle'&&s.phase!=='won')return offer
    if(p.z> -11.7 && Math.hypot(p.x+7.2,p.z+12.15)<1.66 && faces(p,-7.2,-12.15,.77) &&
        map.ground.sight(at(p),[-7.2,-11.66],1.32,true)){
      return {label:'核对维修簿',run(){
        ctx.save.areas.mall.account=1
        ctx.emit({sound:'cloth',at:[-7.2,1.06,-12.15]})
        ctx.emit({sound:'line',at:[-8.21,1.2,-12.08],gain:.37})
        ctx.message('最后一张工单写着「西门，拆机，1994」。台上的旧电话却还有拨号音。',4.6)
      }}
    }
  }
  return {...mission,action,update(f:Parameters<typeof mission.update>[0]){mission.update(f);animate()},
    leave(){mission.leave();animate()},
    dispose(){
      release();actor.dispose();cube.dispose()
      for(const p of parts){p.removeFromParent();p.material.dispose()}
    }}
}
