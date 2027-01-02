import assert from 'node:assert/strict'
import {Box3} from 'three'
import {modules} from '../import.mjs'

const {door,leaf,mortise,guest,measure,frame,physics,rooms,damask,wallpaper}=await modules(`
  export {door,leaf,mortise} from './src/v7/main/hotel/joinery'
  export {damask,wallpaper} from './src/v7/main/hotel/wallcovering'
  export {guest} from './src/v7/main/hotel/guest'
  export {measure} from './src/v7/shared/survey'
  export {physics} from './src/v7/shared/physics'
  export {frame,rooms} from './src/v7/shared/world'
`)
const volume=p=>new Box3().setFromArray([-.5,-.5,-.5,.5,.5,.5]).applyMatrix4(p.matrix)
const close=(x,y)=>Math.abs(x-y)<.0001
const r=rooms.guest,full=measure(b=>b.group(r.x,0,r.z,0,guest))
const rig=await physics(),zone=frame('H+2')
try{
  rig.add('H+2',full);rig.sync({})
  let openings=0,faces=0
  for(let n=501;n<=508;n++){
    const s=n%2===1?-1:1
    const leafOnly=measure(b=>door(b,n,s)).parts
    const skin=leafOnly.filter(p=>p.mat.mat==='wood').map(volume)
    const items=measure(b=>b.group(s*leaf.knob,0,0,0,k=>mortise(k,n))).parts
    const lock=volume(items[0])
    assert(close(lock.min.z,leaf.face))
    const support=skin.find(b=>close(b.max.z,leaf.face)&&b.min.x<lock.min.x&&b.max.x>lock.max.x&&b.min.y<lock.min.y&&b.max.y>lock.max.y)
    assert(support,'lock outside stile '+n)
    assert(lock.min.x-support.min.x>.012&&support.max.x-lock.max.x>.012)
    // All projections clear the raised panel and both beads, even the
    // wider base of the escutcheon. Touching the face is intentional.
    for(const p of items){
      const bb=volume(p)
      for(const timber of skin){
        const q=timber.clone().intersect(bb)
        if(!q.isEmpty()&&q.max.z-q.min.z>.0001)throw Error(n+' '+items.indexOf(p)+' '+JSON.stringify([bb,timber])+' hardware buried in wood')
      }
    }
    const sign=full.parts.find(p=>p.mat.mark?.key==='suite-'+n)
    const v=sign.matrix.elements
    const x=v[12],z=v[14],p=zone.pose({x,y:0,z:z+s*.99,yaw:0,pitch:0})
    assert(rig.canStand(p),'blocked at '+n)
    const [u,h,t]=zone.world(x,0,z-.71*s)
    assert(!rig.line(p.x,p.y+1.51,p.z,u,h+1.51,t,.01),'through '+n)
    assert(!rig.canStand({x:p.x,y:p.y,z:zone.world(x,0,z)[2],yaw:0,pitch:0}),'inside '+n)
    // Use light's true position rather than a surrogate point on the wall.
    const bulb=full.parts.find(p=>p.mat.mat==='led'&&close(p.matrix.elements[12],x+1.1516)&&
      Math.abs(p.matrix.elements[14]-z)<.27)
    assert(bulb&&!!bulb.mat.emit===(n!==506),'sconce '+n)
    openings++;faces+=items.length
  }
  const papers=full.parts.filter(p=>p.mat===damask)
  assert.equal(papers.length,24)
  assert(papers.every(p=>!p.mat.mark&&p.mat.mat==='wallpaper'&&p.mat.density===24))
  assert.equal(wallpaper.width,.53)
  assert.equal(wallpaper.height,.422)
  const rug=full.parts.find(p=>p.mat.mark?.key==='H:guest-runner')
  assert(rug&&close(rug.matrix.elements[0],18.25))
  const spot=new Set(full.parts.flatMap(p=>p.mat.mark?[p.mat.mark.key]:[]))
  assert(spot.has('suite-501'))
  console.log('PASS ·',openings,'latched leaves and wall fixtures ·',faces,'metal parts clear of timber · 24 cut papers')
}finally{rig.dispose()}
