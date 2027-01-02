import * as T from 'three'
import type { Mark } from '../../print'

export const finishes = [
  'wallpaper','carpet','tile','concrete','ceiling','enamel','steel','rubber','wood','laminate',
  'glass','paper','lamp','led','plastic','paint','fabric','vinyl','ceramic','plaster','brass',
  'marble','poolTile','stone','grout','rust','leather','mirror','sky','water','ash','hole','trace','terrazzo'
] as const
export type Finish = typeof finishes[number]
export type XYZ = [number, number, number]
export type Rotation = number | XYZ | T.Quaternion // yaw or Euler XYZ in radians
export type Surface = {
  mat: Finish
  color: number // sRGB 0xRRGGBB
  rough?: number
  emit?: number // scene linear multiplier, 0 unless lamp, led or sky
  circuit?: number // 0 general (default), 1..6 L0 hall west->east, 7 emergency, 8 daylight, 9 permanent
  mark?: Mark // UV 0..1. Use print() on a face or mesh() for curved paper.
  shadow?: boolean // false for non-occluding trim
  partition?: boolean // fixed room divider. Protect buried ends of adjoining light charts
  bakeOnly?: boolean // static stand-in occluder for another module's landing
  density?: number // lightmap texels/metre, 0 to sample local probes
  faceDensity?:Partial<Record<0|1|2|3|4|5,number>> // local +X, -X, +Y, -Y, +Z, -Z in texels/metre
  reflectionBox?:readonly [number,number,number,number,number,number] // lower XYZ, upper XYZ of the static glazed hall
  reflectFloor?:boolean // sealed slab on the y=0 local datum. Opt into aperture visibility fields.
  batwing?:boolean // wide prismatic lens on a low-glare desk fitting
  scatter?:boolean // scattered light in a frosted globe or gathered voile
  reflectShade?: boolean // brass bracket lit by a Source with id "shade" at the physical cone centre
  contact?: number // texels per metre on the upper face of an instrument table
  bevel?: number // optional in metres, for selected close-up boxes
  scale?: number // texture pattern size multiplier
  axialStep?:number // maximum spacing in metres between light samples on a cylinder
}
export type FinishSpec = Surface | Finish | number
export type Block = { x:number; y:number; z:number; w:number; h:number; d:number; yaw:number; id:string; motion?:string }
export type Walk = { x:number; y:number; z:number; w:number; d:number; yaw:number; id:string }
export type Source = {
  x:number; y:number; z:number; w:number; d:number // horizontal emitter at bottom face
  transfer?:boolean // light arriving through another module's opening. Diffuse bake only.
  color:number; power:number // strength integrates area, 1.0 = one typical 2x4 troffer
  // Opt all sun apertures of a fixed-light module into direct-sun masks.
  // The auxiliary channel then carries sun visibility instead of circuit 7.
  fixedSun?:boolean
  tintedSun?:boolean // Use this transfer source’s colour for both the direct and reflected beam.
  sunPower?:number // normal irradiance in air. Default 3.15. Limit 6.35 on a fixed-sun map.
  // Exterior mass beyond an aperture, in floor coordinates. Only the
  // directional disc is cut. XYZ of the lower and upper corners.
  sunBlock?:[number,number,number,number,number,number]
  // Multi-part exterior slab. Independent of any submerged receiver.
  canopy?:[number,number,number,number,number,number][]
  // Fixed tank in floor coordinates, independent of the aperture frame.
  throughWater?:{l:number;r:number;t:number;b:number;level:number;bottom:number;clear?:boolean}
  distribution?:'pleated'|'prism'|'strip'|'batwing'
  // Radii and height of the sewn cone, then centre offset and radii of the frosted bulb.
  pleatSection?:readonly [hem:number,crown:number,height:number,offset:number,radial:number,axial:number]
  circuit?:number; normal?:XYZ; id?:string; sun?:XYZ // optional direction from receiver towards sunlight, limited by this aperture
}
export type Motion = {
  key:string; pivot?:XYZ; move?:XYZ; turn?:XYZ; hide?:boolean; show?:boolean; clip?:number
  swingLight?:boolean // sample both end stops of a quarter-turn door
  reflectionOnly?:boolean // No collision or direct-view draw. 0 hides the reflection.
  carrier?:{key:string;rise:number;yaw?:number} // e.g. the moving cab underneath a telescoping door
} // 0 = rest, 1 = move & turn fully, hidden/shown respectively
export interface Kit {
  // Everything in floor-local metres. Dimensions are full spans. No implicit colliders.
  box(x:number,y:number,z:number,w:number,h:number,d:number,s:FinishSpec,rotation?:Rotation):void
  cyl(x:number,y:number,z:number,r:number,h:number,s:FinishSpec,segments?:number,rotation?:Rotation):void
  rod(x:number,y:number,z:number,u:number,v:number,t:number,r:number,s:FinishSpec,segments?:number):void
  ball(x:number,y:number,z:number,r:number,s:FinishSpec,segments?:number):void
  mesh(g:T.BufferGeometry,x:number,y:number,z:number,s:FinishSpec,rotation?:Rotation):void
  print(x:number,y:number,z:number,w:number,h:number,art:Mark,rotation?:Rotation,s?:FinishSpec):void // front +Z, top +Y. To face up set [-Math.PI/2,0,0]
  block(x:number,y:number,z:number,w:number,h:number,d:number,id?:string,yaw?:number):void
  walk(x:number,y:number,z:number,w:number,d:number,id?:string,yaw?:number):void // top surface, supports stairs & overlap
  light(source:Source):void
  group(x:number,y:number,z:number,yaw:number,draw:(local:Kit)=>void):void
  motion(m:Motion,draw:(moving:Kit)=>void):void // one articulated part per call, no nested motion. pivot in current frame
}
