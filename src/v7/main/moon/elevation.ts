import * as T from 'three'
import {pendant} from './pendant'
import {pendantFlux} from './illumination'
import {moonRay,moonTint,moonIntensity} from './night'
import {arcadeRadius as radius,arcadeDepth as gauge,arcadeSpring as spring,skyHaze,pierPitch,seaward,sill,moonBasin} from './apertures'
import type { Kit } from '../../shared/kit'
import { graphic } from '../../../print'
import { pi, side, paint, rng } from '../craft/shop'
import { rail, bloom, limestone, black, pin, faience, wet, seam, white } from './fittings'

const crown=paint('stone',0xd0cfbf,.52)
const pilaster=paint('tile',0xcdd4c7,.36)
const n=29

// The pearl-grey cast stones are bedded on a single masonry opening. Each
// soffit has its own tangent coordinates, so even the springings sample the
// open arch, never the two rectangular faces buried in the piers.
function reveal(batch:number){
  return graphic('00:limestone:'+batch,64,218,(g,w,h)=>{
    const r=rng(13917+106*batch)
    g.fillStyle='#cac5b4';g.fillRect(0,0,w,h)
    const tide=g.createLinearGradient(0,0,0,h)
    tide.addColorStop(0,'#e7e4d6');tide.addColorStop(.21,'#f6f5ed')
    tide.addColorStop(.83,'#f7f6ef');tide.addColorStop(1,'#d8d6cb')
    g.fillStyle=tide;g.fillRect(.54,0,w-1.08,h)
    for(let i=0;i<574;i++){
      g.fillStyle=i%4?'rgba(117,112,102,.12)':'rgba(255,255,247,.48)'
      const d=.45+1.28*r()**3
      g.fillRect(r()*w,r()*h,d*.79,d)
    }
    // A wet band at the open end. There are no grouted rows across an
    // individual block. It extends through the full depth of the wall.
    for(let i=0;i<21;i++){
      const x=r()*w
      g.fillStyle='rgba(101,105,85,.058)'
      g.fillRect(x,h,1+r()*3,-r()*r()*61)
    }
  })
}

function arc(b:Kit){
  const pts=(i:number,r:number)=>new T.Vector2(r*Math.cos(i*pi/n),spring+r*Math.sin(i*pi/n))
  const outline=Array.from({length:n+1},(_,i)=>pts(i,radius))
  const wall=new T.Shape([...outline,new T.Vector2(-radius,3.6),new T.Vector2(radius,3.6)])
  const face=new T.ShapeGeometry(wall)
  face.deleteAttribute('uv')
  for(const s of side)b.mesh(face,0,0,s*gauge*.5,crown,s===1?0:pi)
  const step=pi/n,chord=2*radius*Math.sin(step*.5)
  const intrados=new T.PlaneGeometry(chord,gauge).rotateX(pi/2)
  const tiles=[0,1,2,3].map(i=>reveal(i))
  for(let i=0;i<n;i++){
    const u=outline[i],v=outline[i+1],a=(i+.5)*step-pi/2
    const color=[0xe0dfd4,0xd7d6cb,0xdcdaca,0xddddd7,0xdedbce][(i*71+i*i)%5]
    b.mesh(intrados,(u.x+v.x)*.5,(u.y+v.y)*.5,0,
      {...crown,density:11,color,mark:tiles[(i*7+((i/3)|0))%4]},[0,0,a])
    const large=i===(n-1)*.5
    const r=radius+(large?.191:.162)
    // Splayed joint, 3.5 mm at the arris. The skin terminates at the
    // same radius as the soffit so neither leaf shades a phantom recess.
    const foot=radius-.006
    const inset=.00175/(step*radius)
    // Express the face stone in the same frame, keeping its underside a
    // real chart even on the two courses that straddle a 45-degree normal.
    const theta=step*(.5-inset)
    const corner=(radiusAtEdge:number,s:number)=>new T.Vector2(
      s*radiusAtEdge*Math.sin(theta),radiusAtEdge*Math.cos(theta)-radius*Math.cos(step*.5))
    const f=new T.Shape([corner(foot,1),corner(foot,-1),corner(r,-1),corner(r,1)])
    const trim=new T.ExtrudeGeometry(f,{depth:large?.068:.05,bevelEnabled:false})
    trim.deleteAttribute('uv')
    b.mesh(trim,(u.x+v.x)*.5,(u.y+v.y)*.5,gauge*.5-.004,
      {...limestone,color:large?0xeae5d8:color,density:11},[0,0,a])
  }
  b.box(0,.087,0,radius*2,.174,gauge,pilaster)
  b.box(0,.185,0,radius*2,.032,gauge+.067,wet)
  b.box(0,.063,.348,radius*2,.126,.042,faience)
  rail(b,-radius+.116,.041,radius-.116,.041,sill,.939,black,true,true,'arcade:rail')
  // End sockets seal the hollow tubes and brace them to the masonry.
  for(const s of side)for(const [y,r] of [[1.14,.042],[.681,.026]]){
    const x=radius*s
    b.rod(x,y,.041,x-s*.116,y,.041,r,black,14)
    b.rod(x,y,.041,x-s*.015,y,.041,r+.027,black,16)
    b.rod(x-s*.013,y,.041,x-s*.053,y,.041,r+.006,black,16)
    for(const t of side)b.rod(x-s*.015,y+t*(r+.013),.041,x-s*.021,y+t*(r+.013),.041,.006,pin,7)
  }
}

// Both window bands share one offshore horizon and a continuous rising
// plinth. The west side of the loggia is open to the pool, beyond the piers.
function wall(b:Kit,x:number,z:number,yaw:number,len:number,count:number){
  const pitch=len/count,post=pitch-2*radius,inner=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw))
  const along=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw))
  b.group(x,0,z,yaw,k=>{
    for(let i=0;i<count;i++){
      const mid=pitch*(i+.5)-len*.5
      k.group(mid,0,0,0,arc)
      // One recessed rectangular source behind each opening. The cut
      // stones, cap, rail and piers occlude the diffuse field.
      const centre=new T.Vector3(x,1.521,z).addScaledVector(along,mid).addScaledVector(inner,-.378)
      // These five portals transmit finite sky irradiance including
      // refraction. Only the remote disc below supplies a direct beam.
      const sky=count>4?{sun:[...moonRay] as [number,number,number],fixedSun:true,sunPower:0,throughWater:moonBasin}:undefined
      const w=3.349,d=2.596
      // A sun aperture is captured at 3.65 times its linear tint. Load
      // the angular mean of the night sky, not a daylight card merely
      // turned down in the diffuse pass. For these five windows the same
      // radiance L enters the bake as 5.7*power*tint/(width*height).
      // The central opening includes the scattering halo of the disc.
      const haze=skyHaze[i]
      const tint=new T.Color(i===2?0xafcae6:0x91b3dc)
      const color=sky?tint.multiplyScalar(haze/(3.65*tint.g)).getHex():0x91b3dc
      b.light({x:centre.x,y:centre.y,z:centre.z,w,d,normal:inner.toArray(),...sky,
        circuit:8,color,power:sky?w*d*3.65/5.7:.346})
    }
    for(let i=0;i<=count;i++){
      const w=(i===0||i===count)?post*.5:post
      const u=pitch*i-len*.5+(i===0?w*.5:i===count?-w*.5:0)
      k.box(u,1.8,0,w,3.6,gauge,pilaster)
      k.block(u,1.8,.013,w,3.6,gauge+.063,'arcade:pier')
      k.box(u,.159,.005,w+.023,.307,gauge+.061,faience)
      k.box(u,.347,.019,w+.069,.057,gauge+.088,wet)
      k.box(u,1.472,0,w+.129,.107,gauge+.148,limestone)
      k.box(u,1.403,.012,w+.071,.031,gauge+.091,wet)
      k.box(u,1.541,.007,w+.158,.038,gauge+.174,white)
      if(i%2&&i<count)bloom(k,u+.021,1.38,gauge*.5+.002,0,w*.741,.516,i)
      k.box(u,3.369,gauge*.5+.011,w-.062,.188,.026,crown)
    }
    k.box(0,3.566,gauge*.5+.026,len,.068,.077,limestone)
    k.box(0,-.835,-.104,len,1.694,gauge*.67,black)
  })
}

export function elevations(b:Kit){
  // Room bounds meet closed return walls at either end. East is +X in the
  // floor-local frame, south is +Z. The building transform rotates by 90°.
  for(const {x,z,yaw,span,count} of seaward)wall(b,x,z,yaw,span,count)
  // Build the support of the remote disc perpendicular to the sky ray.
  // The solver samples the 0.00602 rad angular radius and shadows each
  // segment independently. The directional flux replaces the old area
  // approximation. Never add the latter on top of the transmitted beam.
  const [u,h,v]=moonRay,range=2688,span=range*.012
  b.light({x:7.2+u*range,y:1.52+h*range,z:-4.2625+v*range,w:span,d:span,
    normal:[-u,-h,-v],power:0,color:moonTint,circuit:9,
    sun:[u,h,v],sunPower:moonIntensity,fixedSun:true,tintedSun:true,throughWater:moonBasin,
    id:'moon:direct',transfer:true})
  // Four original pairs of structural piers, 0.79 x 0.76 metres. Cross beams
  // carry the lid, and a band of salt staining identifies the prevailing wind.
  for(let i=0;i<4;i++){
    const z=-4.2625+(i-1.5)*pierPitch
    b.box(7.2,3.461,z,16.346,.278,.526,limestone)
    if(i%2===0)pendant(b,13.108,z,pendantFlux[i/2])
    for(const s of side){
      const x=7.2+s*7.03
      b.box(x,1.668,z,.79,3.336,.76,white)
      b.block(x,1.729,z,.844,3.475,.816,'moon:pier')
      b.box(x,.078,z,.852,.156,.819,faience)
      b.box(x,.18,z,.822,.048,.786,wet)
      b.box(x,3.214,z,.841,.166,.801,limestone)
      b.box(x,3.285,z,.949,.087,.909,crown)
      b.box(x,3.346,z,1.024,.082,.991,white)
      b.box(x,3.105,z,.832,.045,.804,wet)
      if(s>0)bloom(b,x+.397,3.076,z+.053,pi/2,.465,1.611,i)
      for(const t of side)b.box(x+.386*t,1.634,z+.382,.007,2.863,.005,seam)
    }
  }
}
