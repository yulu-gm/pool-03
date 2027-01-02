import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {modules} from './import.mjs'
// Check the live, yielded construction against the CLI author's pass.
// Force a budget boundary at every suspension. Include the same static
// fits, procedural meshes, joint references and lightmap rectangles.
const {mainModules,mainFloors,measure,measureLive,charts,chartsLive}=await modules(`
  export {mainModules} from './src/v7/main'
  export {mainFloors} from './src/v7/shared/world'
  export {measure,measureLive} from './src/v7/shared/survey'
  export {charts,chartsLive} from './src/v7/shared/charts'`)
const loaders=new Map()
mainModules((id,f)=>loaders.set(id,f))
const sign=s=>createHash('sha256').update(JSON.stringify([s.solids,s.walks,s.joints,s.lights,
  s.parts.map(p=>[p.chart,p.mat,p.kind,p.moving,p.seg,p.matrix,p.original,p.geometry?.attributes.position?.count])])).digest('hex')
let frames=0,total=0
async function next(){frames++}
for(const [id,load] of loaders){
  const def=await load()
  const a=measure(def.build),fit=charts(a),v=sign(a)
  let time=0
  const original=Object.getOwnPropertyDescriptor(performance,'now')
  try{
    await def.prepare?.()
    Object.defineProperty(performance,'now',{configurable:true,value:()=>time+=8})
    frames=0
    const b=await measureLive(def.build,next)
    if(mainFloors.includes(id))assert(frames>=2,id+' does not yield in construction')
    const sheet=await chartsLive(b,next)
    assert.equal(sign(b),v,id+' geometry drift')
    assert.equal(sheet.checksum,fit.checksum)
    assert.equal(sheet.width,fit.width)
    assert.equal(sheet.height,fit.height)
    assert.equal(Buffer.compare(Buffer.from(sheet.rect.buffer),Buffer.from(fit.rect.buffer)),0)
    // Re-run the stable reference sort independently of the yielded
    // counting passes. The top band for the moving caustic receivers
    // is also allocated at the bottom, at identical horizontal offsets.
    assert.equal(sheet.returnRows,fit.returnRows)
    assert.deepEqual(sheet.reflect,fit.reflect)
    const r=sheet.rect,order=Array.from({length:fit.count},(_,i)=>4*i)
    order.sort((i,j)=>r[j+3]-r[i+3]||r[j+2]-r[i+2])
    let top=0,mirrors=0
    for(const animated of [true,false]){
      const rows=[]
      for(const i of order){
        if((sheet.reflect?.[i/4]===1)!==animated)continue
        let row=rows.find(s=>s.x+r[i+2]<=fit.width)
        if(!row){rows.push(row={x:0,y:top});top+=r[i+3]}
        assert.equal(r[i],row.x);assert.equal(r[i+1],row.y)
        row.x+=r[i+2]
        if(animated){
          assert(row.y+r[i+3]<=sheet.returnRows,'Overlapping return band')
          mirrors++
        }
      }
      if(animated)assert.equal(top,sheet.returnRows)
    }
    assert.equal(mirrors>0,b.lights.some(source=>!!source.throughWater))
    assert.equal(top+sheet.returnRows,sheet.height)
    console.log(id,b.parts.length,'parts,',frames,'boundaries,',fit.checksum)
    total+=frames
  }finally{
    if(original)Object.defineProperty(performance,'now',original)
    else delete performance.now
    def.clear?.()
  }
}
console.log('PASS',loaders.size,'modules',total,'forced yield boundaries')
