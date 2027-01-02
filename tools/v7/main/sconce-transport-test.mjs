import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {modules} from '../import.mjs'
import {chartBuffer} from '../../../bake/v7/input.mjs'

const m=await modules(`
  export {measure,emitterFrame} from './src/v7/shared/survey'
  export {charts,axes,castsMesh} from './src/v7/shared/charts'
  export {wallLamp} from './src/lampProfile'
  export {sconce} from './src/v7/main/hotel/lamps'
`)
const {hem,taper,projection,lift,height,bulbOffset,bulbHeight,bulbWidth}=m.wallLamp
const fixture=power=>m.measure(b=>m.sconce(b,0,0,0,0,power))
const s=fixture(1),dark=fixture(0)
assert.equal(dark.lights.length,0)
assert(!dark.parts.some(p=>p.mat.emit||p.mat.reflectShade))
assert.equal(s.lights.length,3)
const glass=s.parts.find(p=>p.mat.mat==='led')
const e=glass.matrix.elements
const close=(a,b)=>assert(Math.abs(a-b)<.00001)
close(e[12],0);close(e[13],lift+bulbOffset);close(e[14],projection)
close(e[0],2*hem*bulbWidth);close(e[5],2*height*bulbHeight)
const atlas=m.charts(s)
const arm=s.parts.filter(p=>p.geometry?.type==='TubeGeometry'&&p.geometry.parameters.radius>.01)
assert.equal(arm.length,1)
assert(m.castsMesh(arm[0]))
for(const l of s.lights){
  assert.equal(l.distribution,'pleated')
  assert.deepEqual(l.pleatSection,[hem,hem*taper,height,bulbOffset,hem*bulbWidth,height*bulbHeight])
  close(l.z,projection);close(l.y,lift+l.normal[1]*height/2)
  if(l.id==='shade')continue
  assert(l.w===l.d&&l.w>0&&l.w<2*hem*(l.normal[1]>0?taper:1))
  const altered={...s,lights:[{...l,circuit:7}]}
  assert.throws(()=>m.charts(altered),/fixed wall lamp/)
}
const out='checks/v7/fixture'
mkdirSync(out,{recursive:true})
const file=out+'/sconce.dat',exe=out+'/transport'+(process.platform==='win32'?'.exe':'')
writeFileSync(file,chartBuffer(s,atlas,m))
execFileSync(process.env.CXX||'c++',['-std=c++17','-O2','-pthread','tools/v7/main/sconce-transport-test.cpp','-o',exe],{stdio:'inherit'})
execFileSync(exe,[file,String(arm[0].chart)],{stdio:'inherit'})
