import * as T from 'three'
import type {Probe} from '../shared/probes'
import {finishes,type Finish,type Source} from '../shared/kit'
import {emitterFrame,jointMatrix,jointVisible,type Survey,type Part} from '../shared/survey'
import type {Charts} from '../shared/charts'
import {axes,axialBands} from '../shared/charts'
import {floors,rooms,frame,mainFloors,type Floor,type MainRoom,type Zone} from '../shared/world'
import {indexWindow,staticBatch,type Cell} from './batches'
import {liquidId,refractionMesh,opticalBeds} from '../main/pools/optics'
import {nextFrame} from './resources'
import {decalFrame} from './decal-frame'
const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry()
const shapes=new Map<string,T.BufferGeometry>()
function template(p:Part){
  if(p.geometry)return p.geometry
  if(p.kind==='print')return plane
  if(p.kind==='box')return cube
  const rings=axialBands(p)
  const key=p.kind+p.seg+':'+rings
  if(!shapes.has(key))shapes.set(key,p.kind==='ball'?new T.SphereGeometry(.5,p.seg,Math.max(5,p.seg>>1)):new T.CylinderGeometry(.5,.5,1,p.seg,rings))
  return shapes.get(key)!
}
const shine:Partial<Record<Finish,number>>={
  steel:.31,brass:.3,rubber:.67,vinyl:.44,leather:.55,tile:.46,paint:.54,ceramic:.28,
  laminate:.45,wood:.46,plastic:.38,enamel:.4,mirror:.064,glass:.087,poolTile:.28,marble:.27,water:.08,
}
const vec=new T.Vector3(),nm=new T.Vector3(),matrix=new T.Matrix3(),bb=new T.Matrix4()
const a0=[0,0,1,1]
function faceIndex(x:number,y:number,z:number){
  const a=Math.abs(x),b=Math.abs(y),c=Math.abs(z)
  if(a>b&&a>c)return x>0?0:1
  if(b>c)return y>0?2:3
  return z>0?4:5
}
function along(a:number,x:number,y:number,z:number){
  return Math.sign(a)*(Math.abs(a)===1?x:Math.abs(a)===2?y:z)
}
// Four nearest source candidates per component. Shared source data is
// sampled only for the view-dependent lobe. Diffuse visibility is ray traced.
function sourcePicker(lights:Source[]){
  // Resolve immutable source properties once per layer. Keep doubles and
  // original IDs so close ties keep their previous source order.
  const points=new Float64Array(lights.length*8)
  let end=0
  for(let i=0;i<lights.length;i++){
    const l=lights[i]
    if(l.transfer)continue
    points.set([l.x,l.y,l.z,...l.normal??[0,-1,0],Math.min(4,Math.sqrt(l.power))+.23,i+1],end)
    end+=8
  }
  const out=new Uint16Array(4),d=new Float64Array(4)
  return (x:number,y:number,z:number)=>{
    out.fill(0);d.fill(Infinity)
    for(let i=0;i<end;i+=8){
      const dx=x-points[i],dy=y-points[i+1],dz=z-points[i+2]
      if(dx*points[i+3]+dy*points[i+4]+dz*points[i+5]<-.12)continue
      const dist=(dx*dx+dy*dy+dz*dz+.4)/points[i+6]
      if(dist>=d[3])continue
      let k=3
      while(k>0&&dist<d[k-1]){d[k]=d[k-1];out[k]=out[k-1];k--}
      out[k]=points[i+7];d[k]=dist
    }
    return out
  }
}
export function lightTable(s:Survey,probes:Probe[]=[]){
  if(s.lights.length>1023)throw Error('At most 1023 luminaires per light table')
  const n=Math.max(s.lights.length,probes.length)+1
  const array=new Float32Array(n*20)
  probes.forEach((p,i)=>array.set(p,4*(i+1+4*n)))
  s.lights.forEach((l,i)=>{
    const color=new T.Color(l.color)
    array.set([l.x,l.y,l.z,l.power],4*(i+1))
    array.set([color.r,color.g,color.b,l.circuit??0],4*(i+1+n))
    // Same orthogonal frame and extents as the offline emitter.
    const {u:x,v:y}=emitterFrame(l)
    array.set([x.x,x.y,x.z,l.w*.5],4*(i+1+2*n))
    array.set([y.x,y.y,y.z,l.d*.5],4*(i+1+3*n))
  })
  const tex=new T.DataTexture(array,n,5,T.RGBAFormat,T.FloatType)
  tex.needsUpdate=true
  return tex
}
type Boundary={l:number;t:number;right:number;b:number}
type Field={index:number;at:Probe;room?:Boundary}
const coated=new Set<Finish>(['steel','brass','laminate','glass','ceramic','plastic','enamel','wood','leather'])
function closestField(fields:Field[],x:number,y:number,z:number){
  let bay=0,best=Infinity
  for(const {at,room,index} of fields){
    if(room&&(x<room.l||x>room.right||z<room.t||z>room.b))continue
    const d=(at[0]-x)**2+(at[1]-y)**2+(at[2]-z)**2
    if(d>at[3]*at[3]||d>=best)continue
    bay=index;best=d
  }
  return bay
}
function mm(e:number[],j:number){
  return Math.min(65535,Math.round(1000*Math.hypot(e[j],e[j+1],e[j+2])))
}
function combine(parts:Part[],a:Charts,art:Map<string,number[]>,flip:boolean,lights:Source[],pick:ReturnType<typeof sourcePicker>,fields:Field[],cab:boolean,zone:Zone,incidence?:Int32Array){
  let count=0,indexCount=0
  const wet=zone==='P−1'||zone==='00'?new Map<Part,{shape:T.BufferGeometry;tank:number}>():null
  let level=-Infinity
  for(const part of parts){
    let shape=template(part)
    const tank=wet?liquidId(part,zone):0
    if(wet&&tank){
      shape=refractionMesh(part,shape,tank)
      wet.set(part,{shape,tank})
      level=Math.max(level,opticalBeds[tank-1].level)
    }
    const n=shape.attributes.position.count
    count+=n;indexCount+=shape.index?.count??n
  }
  const positions=new Float32Array(3*count),normals=new Int8Array(3*count)
  const stride=parts.some(p=>p.opened)?4:2
  const uv=new Uint16Array(2*count),uv2=new Float32Array(stride*count)
  const base=new Uint8Array(4*count),meta=new Uint8Array(4*count)
  const border=new Uint16Array(4*count),near=new Uint16Array(4*count)
  const indices=count>65534?new Uint32Array(indexCount):new Uint16Array(indexCount)
  let ptr=0,ii=0
  for(const p of parts){
    const optics=wet?.get(p),shape=optics?.shape??template(p)
    if(!shape.attributes.normal)shape.computeVertexNormals()
    const {position,normal,uv:st,color}=shape.attributes
    const dryRim:Uint8Array|undefined=shape.userData.dryRim
    // A continuous carved surface may use one irradiance chart plus linear
    // vertex colours for relief. Boxes and unpainted geometry are unchanged.
    const receiver:number|undefined=p.geometry?.userData.lightFace
    const e=p.matrix.elements
    const dims=[0,mm(e,0),mm(e,4),mm(e,8)]
    const M=p.original??p.matrix
    matrix.getNormalMatrix(M)
    if(p.original)bb.copy(p.matrix).invert().multiply(M)
    const mat=p.mat,kind=finishes.indexOf(mat.mat)
    const rgb=mat.color,alpha=Math.round(255*(mat.rough??shine[mat.mat]??.815))
    const mark=mat.mark?art.get(mat.mark.key)!:a0
    const src=pick(e[12],e[13],e[14])
    if(mat.reflectShade){
      // Reuse a single light index on this hardware. No extra sampler,
      // vertex attribute, beam table or draw pass on other materials.
      let best=.48*.48,index=-1
      for(let i=0;i<lights.length;i++){
        const l=lights[i]
        if(l.id!=='shade')continue
        const d=(l.x-e[12])**2+(l.y-e[13])**2+(l.z-e[14])**2
        if(d<best){best=d;index=i}
      }
      if(index<0||mat.mat!=='brass')throw Error('Unpaired sconce reflector')
      src[3]=index+1
    }
    // A floor can have up to 63 fields. Keep the vertex stride unchanged
    // by using six spare bits of the fourth source ID, exact in a float.
    // The lift's prefiltered room and its passengers share the moving
    // car's rest frame. A stationary landing must never borrow its field.
    if(fields.length&&coated.has(mat.mat)&&(zone==='lift'?cab:p.moving<0))
      src[3]+=closestField(fields,e[12],e[13],e[14])<<10
    const emit=mat.emit??(mat.mat==='lamp'?4.8:mat.mat==='led'?1.4:mat.mat==='sky'?2.65:0)
    const emittance=Math.min(255,Math.round(emit*16)),circuit=(mat.circuit??0)+(cab?16:0)+32*(optics?.tank??0)
    // Bit zero selects printed UVs. Other bits select the saw cut so
    // identically sized board faces do not repeat across an entire wall.
    const flags=(mat.mark?1:0)+((mat.mat==='wood'||mat.mat==='laminate')?2*((p.chart*73+31)&127):mat.batwing?4:(mat.reflectShade||mat.reflectionBox||mat.scatter)?2:0)
    const isBox=p.kind==='box'
    const scale=Math.min(65535,Math.round((mat.scale??1)*1024))
    // A punched slab is one horizontal receiver despite its irregular
    // outline. Keep the box's per-pixel lightmap path and a 10 µm edge.
    const flat=receiver!==undefined&&p.geometry?.userData.flatReceiver
    const bev=isBox?Math.min(65535,Math.round(100000*(mat.bevel??.00085))):flat?1:0
    const id=ptr,first=ii
    for(let j=0;j<position.count;j++,ptr++){
      const t=ptr*2,k=ptr*3,q=ptr*4
      const x=normal.getX(j),y=normal.getY(j),z=normal.getZ(j)
      const face=receiver??faceIndex(x,y,z),[,u,v]=axes[face]
      const w=dims[Math.abs(u)],h=dims[Math.abs(v)]
      vec.fromBufferAttribute(position,j)
      if(p.original)vec.applyMatrix4(bb)
      const s0=mat.axialStep&&v===2?
        .5+Math.asin(Math.max(-1,Math.min(1,along(u,x,y,z))))*(2/Math.PI):
        Math.min(1,Math.max(0,.5+along(u,vec.x,vec.y,vec.z)))
      const t0=Math.min(1,Math.max(0,.5+along(v,vec.x,vec.y,vec.z)))
      vec.fromBufferAttribute(position,j).applyMatrix4(M)
      nm.set(x,y,z).applyMatrix3(matrix).normalize()
      positions[k]=vec.x;positions[k+1]=vec.y;positions[k+2]=vec.z
      normals[k]=Math.round(nm.x*127);normals[k+1]=Math.round(nm.y*127);normals[k+2]=Math.round(nm.z*127)
      const j0=4*(p.chart+face),rect=a.rect
      const off=ptr*stride
      uv2[off]=(rect[j0]+.5+s0*(rect[j0+2]-1))/a.width
      uv2[off+1]=(rect[j0+1]+.5+t0*(rect[j0+3]-1))/a.height
      if(p.opened){
        const other=4*(p.opened.chart+face)
        uv2[off+2]=(rect[other]+.5+s0*(rect[other+2]-1))/a.width
        uv2[off+3]=(rect[other+1]+.5+t0*(rect[other+3]-1))/a.height
      }
      let U=st?st.getX(j):s0,V=st?st.getY(j):t0
      if(flip&&mat.mark)U=1-U
      uv[t]=Math.round(65535*(mark[0]+U*mark[2]));uv[t+1]=Math.round(65535*(mark[1]+V*mark[3]))
      base[q]=rgb>>16;base[q+1]=rgb>>8;base[q+2]=rgb;base[q+3]=alpha
      if(color)for(let c=0;c<3;c++){
        const linear=Math.max(0,Math.min(1,color.getComponent(j,c)))
        base[q+c]=Math.round(base[q+c]*Math.pow(linear,1/2.2))
      }
      meta[q]=kind;meta[q+1]=emittance;meta[q+2]=dryRim?.[j]?circuit%32:circuit;meta[q+3]=flags
      border[q]=w;border[q+1]=h
      border[q+2]=scale;border[q+3]=bev
      // Use the free six bits in each of the first three indices to
      // interpolate a second footprint on static, unprinted box faces.
      // The fourth contains a room ID on coated surfaces.
      let address=0
      if(incidence&&incidence[j0+2]){
        const X=Math.round(s0*(incidence[j0+2]-1)*16)
        const Y=Math.round(t0*(incidence[j0+3]-1)*16)
        address=incidence[j0]+(X>>4)+(incidence[j0+1]+(Y>>4))*512
        // Wet-line cuts and refraction split some boxes in mid-face.
        // Only non-emitting surfaces qualify. Keep the sub-cell offset
        // in that unused byte, with both true chart edges still exact.
        meta[q+1]=(X&15)+((Y&15)<<4)
      }
      near[q]=src[0]|(address&63)<<10;near[q+1]=src[1]|(address>>6&63)<<10
      near[q+2]=src[2]|(address>>12)<<10;near[q+3]=src[3]
    }
    if(shape.index){const ids=shape.index.array;for(let j=0;j<ids.length;j++)indices[ii++]=id+ids[j]}
    else for(let j=id;j<ptr;j++)indices[ii++]=j
    if(mat.mat==='trace'&&mat.mark)decalFrame(positions,normals,uv,indices,border,id,ptr,first,ii)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(positions,3))
  geometry.setAttribute('normal',new T.BufferAttribute(normals,3,true))
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2,true))
  geometry.setAttribute('chart',new T.BufferAttribute(uv2,stride))
  geometry.setAttribute('coating',new T.BufferAttribute(base,4,true))
  geometry.setAttribute('surface',new T.BufferAttribute(meta,4))
  geometry.setAttribute('edge',new T.BufferAttribute(border,4))
  geometry.setAttribute('sourceIds',new T.BufferAttribute(near,4))
  geometry.setIndex(new T.BufferAttribute(indices,1))
  geometry.computeBoundingBox()
  if(wet?.size){
    if(geometry.boundingBox!.max.y<level)geometry.userData.rest=geometry.boundingBox!.clone().expandByScalar(.026)
    geometry.userData.apparent=level
    geometry.boundingBox!.max.y=Math.max(geometry.boundingBox!.max.y,geometry.userData.apparent)
  }
  geometry.boundingBox!.expandByScalar(.026)
  geometry.boundingSphere=geometry.boundingBox!.getBoundingSphere(new T.Sphere())
  return geometry
}
export async function pack(zone:Zone,s:Survey,a:Charts,art:Map<string,number[]>,materials:T.ShaderMaterial[],probes:Probe[]=[],grouped?:T.ShaderMaterial,yieldFrame=nextFrame,incidence?:Int32Array){
  const f=frame(zone),root=new T.Group(),buckets=new Map<string,Part[]>(),geometry:T.BufferGeometry[]=[]
  root.name=zone
  root.matrixAutoUpdate=false
  root.matrix.set(f.u[0],0,f.v[0],f.ox, 0,1,0,f.oy, f.u[2],0,f.v[2],f.oz, 0,0,0,1)
  root.matrixWorldNeedsUpdate=true
  const joints=s.joints.map(()=>{const g=new T.Group();g.matrixAutoUpdate=false;root.add(g);return g})
  const last=s.joints.map(()=>NaN),levels=s.joints.map(()=>NaN)
  const moving:{root:T.Group;mesh:T.Mesh}[]=[]
  const meshes:Cell[]=[],collector=grouped?staticBatch(grouped):null
  // The submerged sculpture fits a separate 16-bit index page. It need
  // not occupy GPU storage while the player is at the daylight pool.
  const sculpture=grouped&&zone==='P−1'?staticBatch(grouped):null
  const list=mainFloors.includes(zone as Floor)?floors[zone as Floor].rooms.map(k=>rooms[k as MainRoom]):[]
  const fields:Field[]=probes.map((at,i)=>({
    index:i+1,at,room:list.find(r=>at[0]>=r.l&&at[0]<=r.right&&at[2]>=r.t&&at[2]<=r.b)
  }))
  // Do not let a full-width ceiling, floor or wall expand a small-prop
  // batch into every adjacent room. Extents use the authored rotation.
  function cluster(e:number[]){
    const rx=.5*(Math.abs(e[0])+Math.abs(e[4])+Math.abs(e[8]))
    const rz=.5*(Math.abs(e[2])+Math.abs(e[6])+Math.abs(e[10]))
    for(let i=0;i<list.length;i++){
      const r=list[i]
      if(e[12]-rx>r.l+.055&&e[12]+rx<r.right-.055&&e[14]-rz>r.t+.055&&e[14]+rz<r.b-.055)return i+1
    }
    return 0
  }
  for(const p of s.parts){
    if(p.mat.bakeOnly)continue
    const e=p.matrix.elements
    const mode=p.mat.mat==='glass'||p.mat.mat==='trace'?1:p.mat.mat==='water'?2:0
    const size=zone==='flights'?5.8:10.24
    const room=p.moving>=0?0:cluster(e)
    // The 00 sky follows both eyes in the vertex shader. Its cylinder and
    // zenith cap must share a visibility cell. A static height slice at 62 m
    // can reject the cap above the far arches and in their sea reflections.
    const sky=zone==='00'&&p.moving===-1&&p.mat.mat==='sky'&&p.mat.circuit===9
    const key=sky?'0:sky':[mode,p.moving,...(p.moving>=0?[]:[room,Math.floor(e[12]/size),Math.floor(e[14]/size),Math.floor((e[13]+.35)/4)])].join(':')
    let arr=buckets.get(key)
    if(!arr){arr=[];buckets.set(key,arr)}
    arr.push(p)
  }
  const pick=sourcePicker(s.lights)
  let lastYield=performance.now()
  for(const [key,parts] of buckets){
    const mode=Number(key[0]),i=parts[0].moving
    // Only the cabin travels with its own fixtures. Bit 4 keeps the
    // material's rest frame on the car, never on a fixed shaft door.
    const joint=s.joints[i]
    const cab=zone==='lift'&&(joint?.key==='liftTravel'||joint?.carrier?.key==='liftTravel')
    const g=combine(parts,a,art,f.flip,s.lights,pick,fields,cab,zone,incidence)
    if(collector&&mode===0&&i===-1){
      const page=sculpture&&g.boundingBox!.min.y< -6&&parts.some(p=>p.geometry?.userData.lightFace!==undefined)?sculpture:collector
      page.add(g)
      if(performance.now()-lastYield>8){await yieldFrame();lastYield=performance.now()}
      continue
    }
    geometry.push(g)
    const mesh=new T.Mesh(g,materials[mode])
    mesh.name=zone+':'+key
    // Submit the south landing's fixed furnishings before the hidden
    // flights. On 4x MSAA the stair edges behind the glazing bead can
    // change its wood-grain derivatives. Keep sills and doors in order.
    const landing=zone==='N+1'&&i===-1&&list[cluster(parts[0].matrix.elements)-1]?.id==='south'
    // The banquet hall has no glass door to the atrium. Keep the
    // place settings together, ahead of those hidden window panes.
    const table=zone==='H+2'&&mode===1&&i===-1&&list[cluster(parts[0].matrix.elements)-1]?.id==='party'
    mesh.renderOrder=mode===2?1:mode===1?(table?1.5:2):landing?-1:0
    if(mode===2)mesh.layers.set(2)
    if(s.joints[i]?.reflectionOnly)mesh.layers.set(3)
    ;(joints[i]??root).add(mesh)
    if(i>=0)moving.push({root:joints[i],mesh})
    else if(i===-1){
      const trim=mode===0&&(zone==='H+2'||zone==='P−1'||zone==='N+1')
      if(!trim||!indexWindow(mesh,meshes))
        meshes.push({box:g.boundingBox!,rest:g.userData.rest,show:v=>{mesh.visible=v}})
    }
    if(performance.now()-lastYield>8){await yieldFrame();lastYield=performance.now()}
  }
  const batch=await collector?.attach(root,meshes,yieldFrame)
  const figure=await sculpture?.attach(root,meshes,yieldFrame)
  function update(values:Record<string,number>){
    for(let i=0;i<joints.length;i++){
      const j=s.joints[i],k=values[j.key]??0
      const level=j.carrier?values[j.carrier.key]??0:0
      if(last[i]===k&&levels[i]===level)continue
      const g=joints[i]
      g.visible=jointVisible(j,k)&&(!j.reflectionOnly||k>0)
      jointMatrix(j,k,g.matrix,level);levels[i]=level
      g.matrixWorldNeedsUpdate=true;last[i]=k
    }
  }
  update({})
  return {root,meshes,moving,update,dispose(){for(const g of geometry)g.dispose();batch?.dispose();figure?.dispose();root.removeFromParent()}}
}
