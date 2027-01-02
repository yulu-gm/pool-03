// Real Rapier sweeps on the assembled P−1 module and both stair thresholds.
// The floor is reflected on X. Always traverse in the assembled world frame.
import assert from 'node:assert/strict'
import {modules} from '../import.mjs'

const {physics,measure,charts,frame,links,flights,build,prepare,clear,waters,waterAt,
  diveLadders,poolActions,drawdown,jointShape}=await modules(`
  export {physics} from './src/v7/shared/physics'
  export {measure,jointShape} from './src/v7/shared/survey'
  export {charts} from './src/v7/shared/charts'
  export {frame,links} from './src/v7/shared/world'
  export {build as flights} from './src/v7/main/flights'
  export * from './src/v7/main/pools'
`)
const scene=await physics(),floor=frame('P−1')
const survey=measure(build),atlas=charts(survey)
const world=([x,y,z])=>floor.pose({x,y,z,yaw:0,pitch:0})
const local=({x,y,z})=>floor.local(x,y,z).map(v=>Math.round(v*1000)/1000)
const line=(a,b)=>scene.line(...floor.world(...a),...floor.world(...b))
let steps=0,travel=0,tallest=0,swum=0
const paths=[]
function both(name,points,wet=false){
  for(const path of [points,[...points].reverse()]){
    const p=world(path[0])
    assert(scene.canStand(p),name+' bad entry at '+path[0])
    for(let i=1;i<path.length;i++){
      const q=world(path[i])
      const x=p.x,y=p.y,z=p.z
      const len=Math.hypot(x-q.x,wet?y-q.y:0,z-q.z)
      const n=Math.ceil(len/.04)
      if(wet)swum+=len
      else travel+=len
      for(let j=1;j<=n;j++){
        const u=x+(q.x-x)*j/n,v=y+(q.y-y)*j/n,t=z+(q.z-z)*j/n,h=p.y
        if(wet)scene.swim(p,u-p.x,v-p.y,t-p.z)
        else scene.move(p,u-p.x,t-p.z)
        assert(Math.hypot(u-p.x,t-p.z,wet?v-p.y:0)<.004,
          name+' blocked from '+path[i-1]+' to '+path[i]+' at '+local(p))
        if(!wet)tallest=Math.max(tallest,Math.abs(h-p.y))
        steps++
      }
      assert(Math.abs(q.y-p.y)<.011,name+' elevation '+path[i]+' got '+local(p))
    }
  }
  paths.push(name)
}
try{
  // A cancelled staged load must neither retain a partial result nor
  // change the order / shape of a subsequent deterministic bake.
  const pending=prepare()
  clear()
  await pending
  await prepare()
  const staged=measure(build)
  assert.equal(charts(staged).checksum,atlas.checksum)
  assert.deepEqual(staged.solids,survey.solids)
  for(const [i,v] of survey.parts.entries()){
    if(!v.geometry)continue
    assert.deepEqual(staged.parts[i].geometry.attributes.position.array,v.geometry.attributes.position.array)
    assert.deepEqual(staged.parts[i].geometry.index?.array,v.geometry.index?.array)
    assert.deepEqual(staged.parts[i].geometry.attributes.color?.array,v.geometry.attributes.color?.array)
  }
  clear()
  scene.add('P−1',survey)
  scene.add('flights',measure(flights))
  scene.sync({})
  const first=links.A.path.slice(-2).map(p=>floor.local(...p))
  const last=links.B.path.slice(0,2).map(p=>floor.local(...p))
  const entry=[35.209,0,7.2],north=[35.209,0,-1.666],west=[16.767,0,-1.666]
  both('A',[...first,entry])
  both('03 perimeter',[entry,north,west,[16.767,0,15.812],[35.209,0,15.812],entry])
  both('03 submerged stair',[[18.4,0,-1.669],[18.4,-1.555,3.34],[25.96,-1.555,7.2]])
  both('04 locker 17',[[16.767,0,11.52],[7.55,0,11.52],[6.194,0,13.132],[3.103,0,13.132]])
  both('04 drain valve',[[7.55,0,11.52],[8.77,0,10.978]])
  both('02 well access',[[16.767,0,1.44],[13.265,0,1.44],[13.265,0,-4.865],[4.4,0,-4.865],[4.4,0,-8.01]])
  both('01 upper stair and B',[[4.4,0,-8.01],[.036,0,-9.242],[.036,0,-13.14],[7.933,2.695,-13.14],[10.4,2.695,-13.14],...last])
  both('01 upper board',[[10.4,2.695,-13.14],[10.4,2.695,-15.834],[-2.93,2.695,-15.834]])
  both('01 to shallow hall',[[4.4,0,-8.01],[-3.996,0,-11.52],[-21.56,0,-11.52]])
  both('02 flooded stair',[[13.265,0,0],[7.143,-2.105,0],[-5.152,-2.105,0]])
  for(const sign of [-1,1]){
    const p=world([-5.72+sign*1.02,-2.105,0])
    scene.move(p,sign*2.24,0)
    assert((local(p)[0]+5.72)*sign>.341,'Closed low arch leaks')
  }
  assert(line([3.01,1.58,13.13],poolActions.tape),'Number 17 door obscures the cassette')
  assert(!line([-4.514,-.53,0],[-6.412,-.53,0]),'Missing screen')
  for(let i=0;i<=32;i++){
    const drain=i/32
    const gate=survey.solids.find(s=>s.id==='welllane')
    const v=jointShape(gate,survey.joints,{drain})
    assert(Math.abs(v.y+1.303-2.013*drain)<.0001)
    assert(Math.abs(waterAt(-2.7,.4,drain).level+.082+drain*drawdown)<.0001)
  }
  scene.sync({drain:1,tape:1,waterdoor:1})
  assert(line([-4.514,-.53,0],[-6.412,-.53,0]),'Open low arch occluded')
  both('02 to 25 m',[[-5.152,-2.105,0],[-14.052,-2.105,1.62],[-21.56,-2.105,1.62]])
  both('25 m east stair',[[-7.37,-2.105,0],[-7.37,0,6.812],[-7.37,0,15.68],[-35.15,0,15.68]])
  both('25 m north stair',[[-21.56,-2.105,1.62],[-21.56,0,-6.781],[-20.019,0,-7.14],[-20.019,0,-11.52]])
  const lip=[-20,0,-19.203]
  both('08 south ladder',[[-20.019,0,-11.52],lip,[-23.39,0,-19.203],diveLadders[0].deck])
  both('08 gauge and north ladder',[lip,[-6.77,0,-19.284],[-6.77,0,-39.36],[-6.77,0,-40.66],[-6.77,0,-54.94],[-12.30,0,-54.94],diveLadders[1].deck])
  // Try to leave the 24 m basin and to swim through the fixed sculpture.
  for(const [start,target,axis,sign,limit] of [
    [[-24,-12,-25],[-24,-12,-17],2,1,-21.074],
    [[-29,-16,-26],[-37,-16,-26],0,-1,-33.607],
    [[-23.44,-6.11,-31],[-23.44,-6.11,-41.37],2,-1,-39.347],
    [[-15.46,-5.21,-32],[-15.46,-5.21,-38.35],2,-1,-37.017],
    [[-23.45,-16.23,-31],[-23.45,-16.23,-43],2,-1,-39.646],
  ]){
    const p=world(start),q=world(target)
    scene.swim(p,q.x-p.x,q.y-p.y,q.z-p.z)
    assert((local(p)[axis]-limit)*sign<=0,'Swim obstruction failed '+start+' to '+local(p))
  }
  for(const a of diveLadders){
    assert.equal(waterAt(a.wet[0],a.wet[2]).room,'abyss')
    assert.equal(waterAt(a.deck[0],a.deck[2]),undefined)
    const action=[a.wet[0],-.08,(a.wet[2]+a.deck[2])/2]
    for(const spot of [a.deck,a.wet]){
      const [x,y,z]=spot
      assert(line([x,y+1.58,z],action),'Ladder grip hidden')
    }
  }
  both('08 submerged crossing',[diveLadders[0].wet,[-30,-1.48,-24],[-30,-17.35,-38],[-30,-17.35,-50],
    [-12.3,-4.336,-51.512],diveLadders[1].wet],true)
  both('08 descent to floor',[diveLadders[0].wet,[-21.533,-1.68,-25.03],[-21.533,waters.abyss.bottom+.038,-25.03]],true)
  for(const [key,at] of Object.entries({tape:[3.3,1.54,13.211],valve:[8.77,1.49,10.888],tracks:[-2.34,-.532,1.03],
    gauge:[-6.744,1.493,-39.36],waterdoor:[-6.745,1.461,-40.29]})){
    if(key==='tape')scene.sync({})
    assert(line(at,poolActions[key]),key+' interaction hidden')
    scene.sync({drain:1,tape:1,waterdoor:1})
  }
  assert.equal(survey.parts.filter(v=>v.mat.mat==='water').length,4)
  assert.equal(survey.solids.filter(v=>v.id==='shallow-pier').length,18)
  assert.equal(survey.solids.filter(v=>v.id==='03-arcade').length,8)
  assert.equal(survey.solids.filter(v=>v.id==='01-steps-riser').length,15)
  assert(tallest<=.221&&atlas.height<=8192)
  console.log('P−1 · '+paths.length+' bidirectional paths · '+steps+' capsule samples · '+travel.toFixed(2)+' m walked · '+swum.toFixed(2)+' m swum · max step '+tallest.toFixed(3)+' m')
  console.log('P−1 · 33 screen / drawdown states · 10 interaction rays · 5 swim obstructions · cold and staged measurements identical · '+atlas.width+'×'+atlas.height+' · '+atlas.checksum)
  scene.remove('flights')
  scene.remove('P−1')
  assert.equal(scene.count,0)
} finally {scene.dispose()}
