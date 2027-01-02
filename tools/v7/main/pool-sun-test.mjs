import {mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {modules} from '../import.mjs'
import {chartBuffer} from '../../../bake/v7/input.mjs'
const src=await modules(`
  export {overhang} from './src/v7/main/pools/overhang'
  export {sunDir,impactRail} from './src/v7/main/pools/data'
  export {build,waters} from './src/v7/main/pools'
  export {measure,emitterFrame} from './src/v7/shared/survey'
  export * from './src/v7/shared/charts'
`)
const s=src.measure(src.build),atlas=src.charts(s)
assert(atlas.returnRows>0&&atlas.returnRows<atlas.height/4)
let receives=0
for(let i=0;i<atlas.rect.length;i+=4){
  const top=atlas.rect[i+1],end=top+atlas.rect[i+3]
  assert(end<=atlas.height-atlas.returnRows)
  if(top<atlas.returnRows){
    assert(end<=atlas.returnRows)
    receives++
  }
}
assert(receives>10)
console.log(receives+' receiving faces · '+atlas.returnRows+' rows of reflected sunlight')
const wet=s.lights.filter(l=>l.throughWater)
assert.equal(wet.length,3)
const bytes=chartBuffer(s,atlas,src)
const windows=s.lights.filter(l=>l.canopy)
assert.equal(windows.length,13)
assert.equal(src.overhang.length,13)
for(const pane of windows){
  assert.deepEqual(pane.canopy,src.overhang)
  assert(pane.canopy.every(([l,h,z,r,k,b])=>r>l&&h===5.2&&k>h&&b>z))
  const off=16+88*atlas.count+s.lights.indexOf(pane)*112
  assert(bytes.readInt32LE(off+80)&65536)
  assert(pane.sun.every((v,i)=>Math.abs(v-src.sunDir[i]/Math.hypot(...src.sunDir))<.00001))
}
const rails=s.solids.filter(b=>b.id==='pool-bumper')
assert.equal(rails.length,5)
for(const p of windows.filter(l=>l.y-l.d/2<.85)){
  const rail=rails.find(b=>Math.abs(b.x-p.x)<.001)
  assert(rail&&rail.w>=p.w&&Math.abs(rail.y-src.impactRail)<.0001&&rail.d>=.038)
  assert(rail.z+.5*rail.d<p.z-.13&&rail.z-.5*rail.d>17.06,'Guard must be on the occupied side of the jamb')
}
for(const l of wet){
  assert(l.id.startsWith('03 / '))
  assert.equal(l.throughWater,src.waters.sun)
  const o=16+88*atlas.count+s.lights.indexOf(l)*112
  assert.equal(bytes.readInt32LE(o+80)&16384,16384)
  const {l:x,r,t,b,level,bottom}=src.waters.sun
  for(const [i,v] of [6.13,x,r,t,b,level,bottom].entries())
    assert.equal(bytes.readFloatLE(o+84+4*i),Math.fround(v))
}
const [first]=wet
const canopy=first.canopy
first.canopy=canopy.slice(1)
assert.notEqual(src.charts(s).checksum,atlas.checksum,'Missing canopy must invalidate the bake')
first.canopy=canopy
first.sunPower=3.15
assert.notEqual(src.charts(s).checksum,atlas.checksum)
first.sunPower=8
assert.throws(()=>src.charts(s),/strength/)
const dir='bake/tmp/v7/main/check'
mkdirSync(dir,{recursive:true})
const exe=dir+'/pool-sun'+(process.platform==='win32'?'.exe':'')
execFileSync(process.env.CXX||'c++',['-std=c++17','-pthread','-O2','tools/v7/main/pool-sun-test.cpp','-o',exe],{stdio:'inherit'})
execFileSync(exe,[],{stdio:'inherit'})
