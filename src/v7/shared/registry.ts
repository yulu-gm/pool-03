import type { Zone,Floor,Pose,Flags,Rift } from './world'
import type { Kit,XYZ } from './kit'
import type {Survey} from './survey'
import type {Group,IUniform,ShaderMaterial,Texture} from 'three'
export type Recording=`v7/${'mall'|'main'}/${string}`
export type Ambience = {bed:'office'|'plant'|'pool'|'sea'|'clock'|Recording; wet:number; decay:number; gain:number}
export type Frame = {
  dt:number; time:number; feet:Pose; flags:Flags; room:string; use:boolean; moving:boolean;
  bell:boolean; sprint:boolean; crouch:boolean; motion:Record<string,number>
  circuits:Float32Array; exposure:number
}
export type Sound = {cue:string; at:XYZ; gain?:number}
export type Hook = {
  sound:(e:Sound)=>void; narrate:(text:string,seconds?:number)=>void
  clear:(from:XYZ,to:XYZ,throughGlass?:boolean)=>boolean
  rift:(key:Rift)=>void; objective:(text:string)=>void; prompt:(text:string)=>void
}
export type Lifecycle = {
  update?:(state:Frame)=>void // Fixed step, floor-local. No scene graph mutations.
  render?:(state:Frame)=>void // Called only for visible regions.
  snapshot?:()=>unknown // JSON-safe, detached local state. Shared progress belongs in flags.
  restore?:(value:unknown)=>void // Undefined resets a prior scene for a fresh investigation.
  dispose?:()=>void
}
// A physical landing belongs to one provider; the peer supplies a matching
// preload hint at its own end. Neither hint changes pose or unlocks a door.
export type Approach={to:Floor;at:XYZ;radius:number;when?:(flags:Readonly<Flags>)=>boolean}
export type Extra={
  material:ShaderMaterial;texture:Texture<{width:number;height:number}>
  update:(motion:Flags)=>void;dispose:()=>void
}
export type ZoneDef = {
  id:Zone; build:(kit:Kit)=>void
  prepare?:()=>Promise<void>; clear?:()=>void
  wallpaper?:{roll:()=>HTMLCanvasElement;width:number;height:number;contrast:number}
  wear?:(s:Survey,low:boolean)=>Promise<{image:HTMLCanvasElement;left:number;top:number;width:number;height:number}>
  air?:import('./probes').Air
  directional?:boolean
  practical?:boolean // two locally occludable lamps on each directional receiver
  probes?:import('./probes').Probe[]
  ambience:Ambience; bake?:string // e.g. mall/west. Only main-building providers may omit their prefix.
  beds?:Recording[]
  ambienceAt?:(room:string,flags:Readonly<Flags>)=>Ambience
  install?:(root:Group,time:IUniform<number>,low:boolean)=>Extra[]
  approaches?:Approach[]
  titles?:Record<string,string>
  roomAt?:(x:number,z:number)=>string
  connect?:(api:Hook)=>Lifecycle
  entities?:string[]; events?:string[]
}
export type Provider=()=>Promise<ZoneDef>
export type Instance = {def:ZoneDef; dispose:()=>void}
export class Regions<T extends Instance> {
  private loaders=new Map<Zone,Provider>()
  private jobs=new Map<Zone,{promise:Promise<T|undefined>;controller:AbortController}>()
  readonly active=new Map<Zone,T>()
  readonly wanted=new Set<Zone>()
  constructor(private mount:(def:ZoneDef,signal:AbortSignal)=>Promise<T>){}
  register(id:Zone,provider:Provider){
    if(this.loaders.has(id))throw Error('Duplicate zone '+id)
    this.loaders.set(id,provider)
  }
  async load(id:Zone){
    const provider=this.loaders.get(id)
    if(!provider)throw Error('Zone unavailable '+id)
    this.wanted.add(id)
    if(this.active.has(id))return this.active.get(id)
    const job=this.jobs.get(id)
    if(job&&!job.controller.signal.aborted)return job.promise
    // A reversal can re-request the room while its old mesh generator
    // unwinds. Wait for that generation's clear() before preparing it again.
    const controller=new AbortController(),signal=controller.signal
    const prior=job?job.promise.catch(()=>undefined):Promise.resolve()
    const promise=prior.then(()=>{signal.throwIfAborted();return provider()}).then(async def=>{
      if(def.id!==id)throw Error('Zone ID mismatch '+def.id)
      for(const hint of def.approaches??[]){
        if(!this.loaders.has(hint.to)||hint.to===id||hint.to.startsWith('M')!==id.startsWith('M')||
          ![...hint.at,hint.radius].every(Number.isFinite)||hint.radius<=0)
          throw Error('Invalid ordinary landing '+id+' → '+hint.to)
      }
      signal.throwIfAborted()
      const item=await this.mount(def,signal)
      if(signal.aborted){item.dispose();return}
      this.active.set(id,item)
      return item
    }).catch(err=>{
      if(!signal.aborted||err!==signal.reason)throw err
      return undefined
    }).finally(()=>{
      if(this.jobs.get(id)?.controller===controller)this.jobs.delete(id)
    })
    this.jobs.set(id,{promise,controller})
    return promise
  }
  release(id:Zone){
    this.wanted.delete(id)
    this.jobs.get(id)?.controller.abort()
    const value=this.active.get(id)
    if(value){this.active.delete(id);value.dispose()}
  }
  dispose(){for(const id of this.wanted)this.release(id)}
}
export type Save = {version:7; floor:Floor; pose:Pose; crouched?:boolean; flags:Flags; visited:string[]; clues?:string[]; elapsed:number; scenes?:Partial<Record<Zone,unknown>>}
export const saveKey='pool03:v7:main:1'
export function decodeSave(json:string|null):Save|null{
  if(!json)return null
  try{
    const v=JSON.parse(json)
    if(v?.version!==7||v.crouched!==undefined&&typeof v.crouched!=='boolean'||v.scenes!==undefined&&(!v.scenes||typeof v.scenes!=='object'||Array.isArray(v.scenes))||!v.flags||typeof v.flags!=='object'||Array.isArray(v.flags)||
       !['x','y','z','pitch','yaw'].every(k=>Number.isFinite(v.pose?.[k])&&Math.abs(v.pose[k])<1000)||
       v.clues!==undefined&&(!Array.isArray(v.clues)||!v.clues.every((k:unknown)=>typeof k==='string'))||
       !Array.isArray(v.visited)||!v.visited.every((k:unknown)=>typeof k==='string')||!Number.isFinite(v.elapsed)||
       !['L0','B−2','P−1','N+1','H+2','00','M1','M2','M−1'].includes(v.floor)||
       Object.entries(v.flags).some(([k,n])=>!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(k)||!Number.isFinite(n)))return null
    return v
  }catch{return null}
}
