import {readFileSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'
// Node-only. Never ship an offline page that first discovers an outdated
// lightmap when a player arrives at another floor.
export function lightManifest(name,s,a,probe){
  const {checksum,width,height,count:faces}=a
  return {name,checksum,width,height,parts:s.parts.length,faces,lights:s.lights.length,blocks:s.solids.length,walks:s.walks.length,...(a.suns?.length?{sunChannels:a.suns.length}:{}),...(probe?{probe}:{})}
}
export function verifyLight(manifest,base,quality=22){
  const file=base+'.webp',saved=JSON.parse(readFileSync(base+'.json','utf8'))
  for(const [k,v] of Object.entries(manifest)){
    assert.deepEqual(saved[k],v,base+' '+k+' differs from the scene. Regenerate this atlas before building.')
  }
  assert.equal(statSync(file).size,saved.bytes,file+' byte length')
  assert(Number.isFinite(saved.quality)&&saved.quality>=quality,base+' quality '+saved.quality+' < '+quality)
  if(manifest.name==='office'&&!base.includes('/mall/'))assert.equal(statSync(base+'.circuit.webp').size,saved.circuit,base+' circuit data')
  if(manifest.probe)assert.equal(statSync(base+'.probe.webp').size,saved.probeBytes,base+' reflection field')
  return saved
}
