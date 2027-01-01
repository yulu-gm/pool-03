// The streaming material has to match both the old CPU noise and sampler.
// Use a real task boundary per yield without requiring a browser or GPU.
import assert from 'node:assert/strict'
import { setImmediate } from 'node:timers/promises'
import { modules } from './modules.mjs'

const { old, sliced }=await modules(`
  export {gypsum as old} from './src/micro.ts'
  export {gypsum as sliced} from './src/v7/shared/gypsum.ts'
`)
const start=performance.now(), reference=old(), sync=performance.now()-start
let since=performance.now()
const chunks=[]
const {field,prepare}=sliced(async()=>{
  chunks.push(performance.now()-since)
  await setImmediate()
  since=performance.now()
})
assert.equal(field.version,0)
const job=prepare()
assert.equal(job,prepare(),'Concurrent callers must share the same field')
await job
chunks.push(performance.now()-since)
assert.equal(prepare(),job,'Restoring GL must not rebuild the seed lattice')
assert.equal(field.version,reference.version)
for(const key of ['format','type','wrapS','wrapT','minFilter','magFilter','generateMipmaps','anisotropy']){
  assert.equal(field[key],reference[key],key)
}
assert.equal(field.image.width,reference.image.width)
assert.equal(field.image.height,reference.image.height)
assert.equal(Buffer.compare(field.image.data,reference.image.data),0,'Unexpected material change')
assert(chunks.length>=2)
console.log(field.image.data.length,'bytes identical. Old',sync.toFixed(1),'ms. New',
  chunks.length,'tasks, longest',Math.max(...chunks).toFixed(1),'ms')
field.dispose()
reference.dispose()
