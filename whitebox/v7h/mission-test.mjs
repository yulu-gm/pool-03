import { build } from 'esbuild'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {revisions} from './revision.js'
import {survey} from './navigation.js'
const js=await build({stdin:{contents:"export {construct, floors} from './model.js';export {Scene,Matrix4,Vector3} from 'three';export {servicePawn} from './mission.js'",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,nodePaths:[resolve('../../node_modules')]})
const T=await import('data:text/javascript;base64,'+Buffer.from(js.outputFiles[0].contents).toString('base64'))
const scene=new T.Scene();T.construct(scene);scene.updateMatrixWorld(true)
import {pursuit} from './pursuit.js'
export function test(id,variant,seq,verbose=false,entry=''){
 const g=pursuit(id,navs[id],variant,()=>{},entry),s=g.state
 g.start()
 s.peak=0
 const step=()=>{g.tick(1/30);s.peak=Math.max(s.peak,s.pressure||0)}
 for(const cmd of seq){
  if(s.phase!=='running')break
  if(typeof cmd==='number'){for(let t=0;t<cmd;t+=1/30)step();continue}
  if(!g.choose(cmd)){if(verbose)console.log('rejected',cmd,s.memo);break}
  if(cmd!=='bell')for(let i=0;i<1800&&s.phase==='running'&&(s.job||s.hide||s.player.path.length);i++)step()
  if(verbose)console.log(cmd,s.t.toFixed(1),s.phase,s.player.at.map(x=>x.toFixed(1)),s.hunter.at.map(x=>x.toFixed(1)),s.memo)
 }
 return s
}
export const navs=Object.fromEntries(Object.keys(revisions).map(id=>[id,survey(T.floors[id],T)]))
for(const v of [0,1]){
  const key=v?'wait':'copy'
  for(const delay of [.25,.7,1,1.5,2]){
    const s=test('L0',v,['fuse',delay,'bell',delay,key,delay,'exit'])
    console.log(key,delay,s.phase,s.t.toFixed(2),s.peak.toFixed(2))
    assert.equal(s.phase,'won')
    assert.equal(s.step,3)
    assert(s.peak>0)
  }
  assert.equal(test('L0',v,['fuse',key,'exit']).phase,'lost')
  assert.equal(test('L0',v,['fuse','bell',key==='copy'?'wait':'copy']).step,1)
}
for(const entry of ['market','escalator','sorting'])for(const d of [0,.8,1.5,2,2.5,3]){
 const x=test('M−1',0,[d,'mains',d,'deck',d,'bell',d,'hatch'],false,entry)
 if(d<=2){assert.equal(x.phase,'won');assert.equal(x.latched,true)}
 if(d===3)assert.equal(x.phase,'lost')
 console.log(entry,d,x.phase,x.t.toFixed(1),x.step)
}
for(const id of ['L0','M−1']){
 const g=pursuit(id,navs[id]),s=g.state
 assert(!g.choose(g.plan.tasks[0].id))
 g.start()
 for(const cmd of ['exit','copy','bell','deck','hatch','hide-999'])assert(!g.choose(cmd),cmd+' before power')
 g.pause()
 assert(!g.choose(g.plan.tasks[0].id))
 g.tick(4)
 assert.equal(s.t,0)
 g.start()
 assert(g.choose(g.plan.tasks[0].id))
 for(let i=0;i<30;i++)g.tick(1/30)
 assert(g.choose(g.plan.start))
 assert(!s.job)
 for(let i=0;i<1200;i++)g.tick(1/30)
 assert.equal(s.phase,'lost')
 assert.equal(s.step,0)
}
assert.equal(test('M−1',0,['mains','deck','hatch']).phase,'lost')
console.log('All entrances, two clues, light proximity, invalid shortcuts, interruption, pause and loss passed.')

// V7H also allows starting exactly where the optional repair ledger was read.
for(const entry of ['market','escalator','sorting','serviceLab']){
 for(const d of [0,.8,1.5,2]){
   const s=test('M−1',1,[d,'feed',d,'reel',d,'bell',d,'hatch'],false,entry)
   assert.equal(s.phase,'won',entry+' workshop delay '+d)
   assert(s.annex&&s.latched&&s.holding>0&&s.step===3)
   assert(s.peak>0)
   if(entry==='serviceLab')assert.equal(test('M−1',0,[d,'mains',d,'deck',d,'bell',d,'hatch'],false,entry).phase,'won')
 }
 assert.equal(test('M−1',1,['feed','reel','hatch'],false,entry).phase,'lost')
}
for(const seq of [
 ['hide-4','feed','reel','bell','hatch'],
 ['feed','hide-5','reel','bell','hatch'],
 ['feed','reel','hide-6','bell','hatch']
])assert.equal(test('M−1',1,seq,false,'market').phase,'won',seq.join(' / '))
assert.equal(test('M−1',1,['feed','reel','hide-6','bell','hatch'],false,'sorting').phase,'lost')
assert.equal(test('M−1',1,[4,'feed'],false,'market').phase,'lost')
const annex=pursuit('M−1',navs['M−1'],1)
annex.start()
for(const cmd of ['mains','reel','deck','hatch','bell'])assert(!annex.choose(cmd))
assert(annex.choose('feed'))
assert(annex.state.player.path.some(([x,z])=>x< -27&&z< -17))
for(let i=0;i<1000&&annex.state.job;i++)annex.tick(1/30)
assert(annex.choose('reel'))
for(let i=0;i<1000&&annex.state.job;i++)annex.tick(1/30)
assert(annex.choose('bell'))
assert(!annex.choose('bell'))
assert(annex.choose('hatch'))
assert(annex.state.player.path.some(([x,z])=>x>24&&z< -17))
assert(annex.choose([19.85,-17.15]))
assert.equal(annex.state.job,null)
console.log('Workshop route, recharge, changing the suggested route, four spawns, three hide sites and missed broadcast passed.')
// Use actual transformed vertices so the envelope includes every petal.
const source=T.floors.M1.group.getObjectByName('trolley-effigy')
function envelope(actor){
 const m=new T.Matrix4(),p=new T.Vector3()
 let low=Infinity,high=-Infinity,left=Infinity,right=-Infinity
 for(const c of actor.children)if(c.isInstancedMesh){
   const v=c.geometry.getAttribute('position')
   for(let j=0;j<c.count;j++){
     c.getMatrixAt(j,m)
     for(let i=0;i<v.count;i++){
       p.fromBufferAttribute(v,i).applyMatrix4(m).add(c.position).multiply(actor.scale)
       high=Math.max(high,p.y);low=Math.min(low,p.y)
       left=Math.min(left,p.x);right=Math.max(right,p.x)
     }
   }
 }
 return {height:high-low,top:high+.058,width:right-left}
}
const hall=envelope(source),compact=envelope(T.servicePawn(source))
assert(hall.width>3&&hall.height>3.45)
assert(compact.top<2.1&&compact.width<1.1)
assert.deepEqual(envelope(source),hall)
console.log('Basement marker and original effigy dimensions',compact,hall)
