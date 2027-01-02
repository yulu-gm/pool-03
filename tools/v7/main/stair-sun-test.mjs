import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdirSync} from 'node:fs'
import {modules} from '../import.mjs'
import {chartBuffer} from '../../../bake/v7/input.mjs'
const src=await modules(`
 export {build} from './src/v7/main/flights'
 export {measure,emitterFrame} from './src/v7/shared/survey'
 export * from './src/v7/shared/charts'
`)
const s=src.measure(src.build),atlas=src.charts(s),buf=chartBuffer(s,atlas,src)
const dir='checks/v7/stair-sun'
mkdirSync(dir,{recursive:true})
const exe=dir+'/disc'+(process.platform==='win32'?'.exe':'')
execFileSync(process.env.CXX||'c++',['-std=c++17','-pthread','-O2','tools/v7/main/stair-sun-test.cpp','-o',exe],{stdio:'inherit'})
const batch=[]
for(const [i,l] of s.lights.entries()){
  const at=16+88*atlas.count+112*i
  assert.equal(!!(buf.readInt32LE(at+80)&32768),l.id==='daylight:B')
  if(!l.sunBlock)continue
  batch.push(buf.subarray(at,at+112))
  const orig=l.sunBlock
  l.sunBlock=[...orig]
  l.sunBlock[4]+=.08
  assert.notEqual(src.charts(s).checksum,atlas.checksum)
  l.sunBlock[4]=l.sunBlock[1]
  assert.throws(()=>src.charts(s),/solar obstruction/)
  l.sunBlock=orig
}
assert.equal(batch.length,3)
process.stdout.write(execFileSync(exe,[],{input:Buffer.concat(batch)}))
