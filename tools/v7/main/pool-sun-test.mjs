import {mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {modules} from '../import.mjs'
import {chartBuffer} from '../../../bake/v7/input.mjs'
const src=await modules(`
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
first.sunPower=3.15
assert.notEqual(src.charts(s).checksum,atlas.checksum)
first.sunPower=8
assert.throws(()=>src.charts(s),/strength/)
const dir='bake/tmp/v7/main/check'
mkdirSync(dir,{recursive:true})
const exe=dir+'/pool-sun'+(process.platform==='win32'?'.exe':'')
execFileSync(process.env.CXX||'c++',['-std=c++17','-pthread','-O2','tools/v7/main/pool-sun-test.cpp','-o',exe],{stdio:'inherit'})
execFileSync(exe,[],{stdio:'inherit'})
