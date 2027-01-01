import { modules } from '../modules.mjs'
export async function buildSite() {
  const M=await modules(`
    export {Joinery} from './src/galleria/kit.ts'
    export * from './src/v7/mall/plan.ts'
    export * from './src/v7/mall/solids.ts'
    export * from './src/v7/shared/body.ts'
    export * from './src/v7/shared/navigation.ts'
    export {geometry} from './src/v7/mall/geometry.ts'
  `)
  const data=M.staticSurvey()
  let triangles=0, groups=0, maxBatch=0
  const kit=new M.Joinery((q,glass)=>{
    if(!q.pos.every(Number.isFinite)||!q.light.every(Number.isFinite)||!q.normals.every(Number.isFinite)||!q.uv.every(Number.isFinite))throw Error('Non-finite '+q.tag)
    triangles+=q.ix.length/3
    maxBatch=Math.max(maxBatch,q.pos.length/3)
    groups++
  })
  for (const _ of M.geometry(kit,data.survey)) {}
  return { ...M, ...M.site(data), kit, triangles, groups, maxBatch }
}
