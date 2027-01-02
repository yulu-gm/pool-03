// Round-trip a survey through the actual bake writer and BVH. No WebGL
// context, network, or replacement scene data in the shipped game.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
import {BufferGeometry,Float32BufferAttribute} from 'three'
import {modules} from '../import.mjs'
import {chartBuffer} from '../../../bake/v7/input.mjs'
const src=await modules(`
  export {measure,emitterFrame} from './src/v7/shared/survey'
  export * from './src/v7/shared/charts'
`)
function triangle(){
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute([0,0,0, 1,0,0, 0,1,0, .18,.39,0],3))
  g.setIndex([0,1,3, 0,3,2, 1,2,3, 2,2,2])
  return g
}
const red={mat:'enamel',color:0xff0000},g=triangle()
const fixed=triangle()
fixed.userData.lightFace=3
const s=src.measure(b=>{
  b.group(2,0,0,Math.PI/2,k=>k.mesh(g,0,0,0,red))
  b.mesh(fixed,-1,0,0,red)
  b.mesh(g,1,0,0,{...red,mat:'glass'})
  b.mesh(g,1,0,0,{...red,shadow:false})
  b.motion({key:'moving',move:[0,1,0]},k=>k.mesh(g,1,0,0,red))
  b.box(-.5,-1,0,3,.1,1,{...red,contact:121})
  b.cyl(8,1,0,.75,1.65,red,16)
  b.ball(13,1,0,.75,red,16)
  b.cyl(19,1,0,.75,1.65,{...red,axialStep:.18},16,[0,0,Math.PI/2])
})
assert.deepEqual(s.parts.map(src.castsMesh),[true,true,false,false,false,false,false,false,false])
const atlas=src.charts(s)
const tube=s.parts[8]
assert.equal(src.axialBands(tube),10)
for(const i of [0,1,4,5]){
  const j=4*(tube.chart+i)
  assert.deepEqual(Array.from(atlas.rect.slice(j+2,j+4)),[5,11])
}
for(const change of [{seg:18},{kind:'ball'},{moving:1},{mat:{...tube.mat,axialStep:0}},{mat:{...tube.mat,shadow:false}}])
  assert.throws(()=>src.axialBands({...tube,...change}),/Axial sampling/)
const top=4*(s.parts[5].chart+2)
assert.deepEqual(Array.from(atlas.rect.slice(top+2,top+4)),[363,121])
assert(atlas.rect[top+6]<100,'bottom should use ordinary sampling')
g.attributes.position.setX(3,.2)
assert.notEqual(src.charts(s).checksum,atlas.checksum,'internal vertex moved without moving the AABB')
g.attributes.position.setX(3,.18)
g.setIndex([0,3,1, 0,3,2, 1,2,3, 2,2,2])
assert.notEqual(src.charts(s).checksum,atlas.checksum,'winding altered')
g.setIndex([0,1,3, 0,3,2, 1,2,3, 2,2,2])
assert.equal(src.charts(s).checksum,atlas.checksum)
const dir='bake/tmp/v7/main/check'
mkdirSync(dir,{recursive:true})
const file=dir+'/triangles.dat',exe=dir+'/transport-test'+(process.platform==='win32'?'.exe':'')
writeFileSync(file,chartBuffer(s,atlas,src))
execFileSync(process.env.CXX||'c++',['-std=c++17','-pthread','-O2','tools/v7/main/transport-test.cpp','-o',exe],{stdio:'inherit'})
execFileSync(exe,[file],{stdio:'inherit'})
