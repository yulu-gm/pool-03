// node tools/v7/main/occupation-test.mjs
// A detail can clip a moving door or a crawling player without changing a
// single Rapier body. Sweep conservative bounds on the actual V7H routes.
import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'
import { BoxGeometry, Matrix4, Vector3 } from 'three'
import { modules } from '../import.mjs'
const { measure, jointMatrix, jointVisible, craft, occupation, hides, nearest, footprints, office, yard } =
  await modules(`
    export {measure,jointMatrix,jointVisible} from './src/v7/shared/survey'
    export {hides} from './src/v7/shared/world'
    export {craft} from './src/v7/main/craft'
    export {occupation} from './src/v7/main/craft/occupation'
    export {office} from './whitebox/v7h/office'
    export {yard} from './whitebox/v7h/pursuit'
    export {nearest,footprints} from './whitebox/v7h/clearance'
  `)
const furniture=measure(craft), detail=measure(occupation)
assert.deepEqual([detail.lights,detail.solids,detail.walks],[[],[],[]])
for(const joint of detail.joints){
  assert(furniture.joints.some(j=>isDeepStrictEqual(j,joint)),joint.key+' detached from original hinge')
}
const marks=new Map()
for(const p of [...furniture.parts,...detail.parts]){
  const art=p.mat.mark
  if(art)marks.set(art.key,art.w*art.h)
}
const pixels=[...marks.values()].reduce((a,b)=>a+b,0)
assert(pixels<4e6,'Office furnishings exceed print budget')

const geometry=new BoxGeometry()
let sweeps=0,closest=Infinity
for(const state of [0,.25,.5,.75,1]){
  const group={traverseVisible(visit){
    for(const [id,p] of detail.parts.entries()){
      const j=detail.joints[p.moving]
      if(p.mat.bakeOnly||j&&!jointVisible(j,state))continue
      const m=p.matrix.clone()
      if(j)m.premultiply(jointMatrix(j,state,new Matrix4()))
      visit({name:id+' '+(p.mat.mark?.key||p.mat.mat),isInstancedMesh:true,count:1,
        parent:group,geometry,matrixWorld:m,getMatrixAt(_i,m){m.identity()}})
    }
  }}
  const items=footprints({group},{Matrix4,Vector3},true)
  function clear(a,b=a,actor='player'){
    sweeps++
    for(const o of items){
      if(!o[actor])continue
      const {d}=nearest(a,b,o[actor])
      assert(d>=(actor==='enemy'?.435:.31)-1e-6,actor+' clipped '+o.name+' at '+o.at)
      closest=Math.min(closest,d)
    }
  }
  for(const r of office.runs)for(const actor of ['player','enemy']){
    const path=r[actor]
    for(let i=1;i<path.length;i++)clear(path[i-1],path[i],actor)
  }
  for(const {p} of yard.L0.tasks)clear(p)
  for(const h of hides){
    const center=[h.x,h.z]
    if(h.kind==='locker')clear(center,center,'locker')
    for(const entry of h.fronts){
      clear(entry)
      if(h.kind==='desk'||state===1)clear(entry,center,h.kind==='desk'?'crawl':'locker')
    }
  }
}
console.log({parts:detail.parts.length,joints:detail.joints.length,pixels,sweeps,closest})
