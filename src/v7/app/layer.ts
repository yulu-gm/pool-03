import * as T from 'three'
import {frame} from '../shared/world'
import {measureLive} from '../shared/survey'
import {incidenceLive} from '../shared/incidence'
import {chartsLive} from '../shared/charts'
import type {ZoneDef} from '../shared/registry'
import {circuitMap,freeMap,imprints,irradiance,nextFrame,reflectionField,paperTexture} from './resources'
import {staticMaterial} from './batches'
import {lightTable,pack} from './pack'
import {rippleField} from './ripple'
import {waterShader} from './surfaces'
import {shadowBoxes} from '../main/porter/shadow'
import {flightScreens} from './shaft-sight'
import {finishesFor} from './finish'

export async function layer(def:ZoneDef,stock:Record<string,T.Texture>,low:boolean,multi=false,signal?:AbortSignal){
  const yieldFrame=async()=>{await nextFrame();signal?.throwIfAborted()}
  let survey
  try{await def.prepare?.();signal?.throwIfAborted();survey=await measureLive(def.build,yieldFrame)}
  finally{def.clear?.()}
  await yieldFrame()
  const atlas=await chartsLive(survey,yieldFrame)
  const probes=low?undefined:def.probes
  // In the compatibility profile decode only the distant walls for the
  // fixed panes. Keep general local probes and normal responses off.
  const capture=probes??(low&&def.probes?.length&&survey.parts.some(p=>p.mat.reflectionBox)?def.probes:undefined)
  const incidence=capture?.length&&def.directional?await incidenceLive(survey,yieldFrame):undefined
  const textures:T.Texture[]=[]
  try{
    // Decode all three in parallel. A late bitmap has to be closed even
    // if one of the other decoders already found a corrupt asset.
    const maps=await Promise.allSettled([irradiance(def.bake,atlas),circuitMap(def.bake,atlas),reflectionField(def.bake,capture,incidence,low,def.practical,capture?def.air:undefined)])
    for(const r of maps)if(r.status==='fulfilled'&&r.value)textures.push(r.value)
    for(const r of maps)if(r.status==='rejected')throw r.reason
    const [light,circuit,gloss]=maps.map(r=>r.status==='fulfilled'?r.value:null)
    if(!light)throw Error('Missing irradiance '+def.id)
    signal?.throwIfAborted()
    // The roll reads its ink back for height derivatives. Finish it before
    // recording the large print sheet, so it never drains that command list.
    const finish=def.wallpaper,roll=finish&&paperTexture(finish.roll(),low)
    if(roll){textures.push(roll);await yieldFrame()}
    const art=await imprints(survey,low,yieldFrame),table=lightTable(survey,probes)
    textures.push(table,art.texture)
    const {u,solid,glass}=finishesFor(def.id,stock,light,art.texture,table,low)
    if(finish&&roll){
      u.tPaper.value=roll
      u.paperRoll.value.set(finish.width,finish.height,finish.contrast)
    }
    if(gloss)u.tGloss.value=gloss
    if(gloss&&incidence?.shell){
      const box=incidence.shell
      u.boxMin.value.set(box[0],box[1],box[2])
      u.boxMax.value.set(box[3],box[4],box[5])
      u.boxRow.value=low?0:Math.ceil(probes!.length/8)*48
    }
    if(gloss&&!low&&def.air&&incidence){
      const {lo,hi,rows,density}=def.air
      const row=gloss.image.height-incidence.rows*(def.practical?2:1)-(incidence.floorRows||0)-rows
      u.airLo.value.set(...lo,row)
      u.airSpan.value.set(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2],rows)
      u.extinction.value=density
    }
    if(gloss&&!low&&incidence?.floorRows)u.slabRow.value=gloss.image.height-incidence.rows*(def.practical?2:1)-incidence.floorRows
    u.returnBand.value=atlas.returnRows/atlas.height
    // Inverse of directionalScale() in the offline solver.
    const beams=survey.lights.filter(l=>l.sun)
    if(beams.some(l=>(l.sunPower??3.15)>3.175))u.sunStep.value=.05
    else if(beams.some(l=>l.tintedSun)&&beams.every(l=>(l.sunPower??3.15)<=1.5875))u.sunStep.value=.0125
    u.tBanks.value=circuit??stock.tNoise
    const water=survey.parts.some(p=>p.mat.mat==='water')
    // A 14 mm film on vinyl has capillary rings but no deep-water caustics.
    const flow=water&&def.id!=='L0'?await rippleField(low,yieldFrame):null
    if(flow){textures.push(flow);u.tFlow.value=flow}
    const history=await def.wear?.(survey,low)
    signal?.throwIfAborted()
    const site=history?new T.CanvasTexture(history.image):null
    if(site&&history){
      textures.push(site)
      site.flipY=false
      u.tSite.value=site
      u.site.value.set(history.left,history.top,1/history.width,1/history.height)
    }
    const mats=[solid,glass,water?waterShader(def.id,u):solid]
    const grouped=multi&&(def.id==='P−1'||def.id==='H+2')?staticMaterial(solid):undefined
    const bundle=await pack(def.id,survey,atlas,art.cells,mats,probes,grouped,yieldFrame,low?undefined:incidence?.rect)
    signal?.throwIfAborted()
    if(grouped)mats.push(grouped)
    const equipment=def.install?.(bundle.root,u.time,low)??[]
    u.localFromWorld.value.copy(bundle.root.matrix).invert()
    const {solids,walks,joints,lights}=survey
    const f=frame(def.id)
    let storage=0,triangles=0
    bundle.root.traverse(o=>{
      if(o instanceof T.Mesh){
        const g=o.geometry as T.BufferGeometry
        for(const a of Object.values(g.attributes))storage+=a.array.byteLength
        storage+=g.index!.array.byteLength;triangles+=g.index!.count/3
      }
    })
    const stats={id:def.id,checksum:atlas.checksum,parts:survey.parts.length,lights:lights.length,triangles,storage,texels:atlas.width*atlas.height*(circuit?3:1)+art.texture.image.width*art.texture.image.height}
    if(finish)stats.texels+=u.tPaper.value.image.width*u.tPaper.value.image.height
    if(gloss)stats.texels+=gloss.image.width*gloss.image.height
    if(site)stats.texels+=site.image.width*site.image.height
    if(flow)stats.texels+=flow.image.width*flow.image.height
    const practicalRow=(!low&&def.practical&&gloss&&incidence)?gloss.image.height-incidence.rows:0
    const porterBoxes=def.id==='L0'&&!low?shadowBoxes(survey.parts):undefined
    const screens=def.id==='flights'?flightScreens(survey.parts,bundle.root.matrix):undefined
    survey.parts.length=0
    for(const item of equipment){
      mats.push(item.material);textures.push(item.texture)
      stats.texels+=item.texture.image.width*item.texture.image.height
    }
    return {def,signal,stats,f,practicalRow,porterBoxes,suns:atlas.suns,root:bundle.root,screens,moving:bundle.moving,meshes:bundle.meshes,u,solids,walks,joints,lights,mats,textures,
      update(m:Record<string,number>){
        bundle.update(m)
        for(const item of equipment)item.update(m)
      },
      dispose(){
        for(const item of equipment)item.dispose()
        bundle.dispose()
        for(const t of textures)freeMap(t)
        for(const m of new Set(mats))m.dispose()
      }}
  }catch(e){
    for(const t of textures)freeMap(t)
    throw e
  }
}
export type Layer=Awaited<ReturnType<typeof layer>>
