// Review-only drawing. No survey information is sent to the player's HUD.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Joinery } from '../../../src/galleria/kit.ts'
import { upperGeometry } from '../../../src/v7/mall/upper/geometry.ts'
import { upperSite } from '../../../src/v7/mall/upper/solids.ts'
import { staticSurvey } from '../../../src/v7/mall/solids.ts'
import { rooms,hides,landings } from '../../../src/v7/mall/upper/plan.ts'
import { WALKER } from '../../../src/v7/shared/space.ts'

export function capturePlan({trackLog,dist,duration,geometry}) {
  const data=staticSurvey(),kit=new Joinery(()=>{})
  for (const _ of upperGeometry(kit,data.survey)) {}
  const {ground,height,blocks,dynamic}=upperSite(data)
  // V8 and the browser can differ by a trigonometric rounding unit.
  // Require the packed file's actual collision shapes to agree at 10 µm.
  const exact=list=>JSON.parse(JSON.stringify(list,(_,v)=>typeof v==='number'?Math.round(v*1e5):v))
  for(const [key,set] of Object.entries({blocks,dynamic,supports:data.supports}))
    assert.deepEqual(exact(geometry[key]),exact(set),'Packed geometry changed '+key)
  let last=-1,previous=-1
  for(const point of trackLog){
    const [elapsed,t,x,z,,metres]=point,y=height(x,z)
    assert(point.every(Number.isFinite) && (point.length===6||point.length===9))
    assert(elapsed>last && metres>=previous && t<=duration)
    assert(Number.isFinite(ground.floor(x,z,y))&&!ground.hit(x,z,y),'Bad route at '+t)
    last=elapsed
    previous=metres
  }
  assert(trackLog.length>duration*9 && trackLog.at(-1)[1]===duration)
  assert(Math.abs(previous-dist)<.001)
  // Project walls and equipment to the local walking level. Omit high
  // headers, low nosings and ceiling ductwork. Keep circular obstacles.
  const solids=[]
  for(const b of blocks.concat(dynamic)){
    const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2,y=height(x,z)
    if(b.top<=y+.16 || b.bottom>=y+WALKER.height)continue
    const part=b.radius?[x,z,b.radius]:[x,z,b.x1-b.x0,b.z1-b.z0]
    solids.push(part.map(v=>+v.toFixed(3)))
  }
  return {rooms:rooms.map(({id,title,x,z,w,d})=>({id,title,x,z,w,d})),solids,landings,
    cover:hides.map(({x,z,name,id})=>({x,z,name,id}))}
}

export function routePage(film) {
  const {plan,trackLog,rooms,transitions,bells,duration,dist,closest,sha256}=film
  assert.equal(plan.rooms.length,12)
  assert.equal(plan.cover.length,4)
  const template=readFileSync(new URL('route.html',import.meta.url),'utf8').replaceAll('\r\n','\n')
  const data=JSON.stringify({plan,trackLog,rooms,transitions,bells,duration,dist,closest,sha256})
  return template.replace('/* RECORDED */',()=>data.replaceAll('<','\\u003c'))
}
