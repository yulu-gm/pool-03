import {graphic,circle} from '../../../print'
import {pi,rng} from '../craft/shop'

// Azimuth at the centre arch and apparent altitude. These are directions,
// not the position of a near object. 00 has local X = world +Z and Z = -X.
export const azimuth=-.3514,altitude=.0831
export const moonRay=[Math.cos(azimuth)*Math.cos(altitude),Math.sin(altitude),Math.sin(azimuth)*Math.cos(altitude)]
export const moonTint=0x819ebe
// At 4.76 degrees altitude a thin veil of marine aerosol has a long
// optical path. Apply its transmission once to all three beam paths.
export const moonIntensity=1.22*Math.exp(-.068/Math.sin(altitude))
export const ray=moonRay.map(n=>n.toFixed(7)).join(',')
export const radius=106,top=62,foot=-9
const coverage=(top-foot)/(2*pi*radius)

// Wind-sheared stratus below a thin, broken upper deck. A single small
// field supplies the density and edge lighting. It is drawn once when the
// storey mounts; no per-frame cloud loop or extra sampler is needed.
function layer(w:number,h:number){
  const random=rng(10351)
  const field=new Float32Array(w*h)
  for(const [nx,ny,weight] of [[11,3,.97],[21,6,.69],[47,12,.55],[93,19,.32],[170,36,.22],[321,61,.139],[692,91,.065]]){
    const samples=new Float32Array(nx*(ny+1))
    for(let i=0;i<samples.length;i++)samples[i]=random()-.5
    for(let y=0;y<h;y++){
      const py=ny*y/h,iy=Math.floor(py),t=py-iy,v=t*t*(3-2*t)
      const row=y*w,j=iy*nx
      for(let x=0;x<w;x++){
        const px=nx*(x/w+.018*y/h),ix=Math.floor(px),s=px-ix,a=s*s*(3-2*s)
        const i=j+ix%nx,k=j+(ix+1)%nx
        const lo=samples[i]+v*(samples[i+nx]-samples[i])
        const hi=samples[k]+v*(samples[k+nx]-samples[k])
        field[x+row]+=weight*(lo+a*(hi-lo))
      }
    }
  }
  return field
}
function cloudbank(mx:number,my:number){
  const field=document.createElement('canvas')
  const w=1384,h=156
  field.width=w;field.height=h
  const src=field.getContext('2d')!,picture=src.createImageData(w,h)
  const noise=layer(w,h),data=picture.data
  const rng0=rng(76518)
  const sat=(x:number)=>x>1?1:x<0?0:x
  // Distances on the cylindrical sky in radians. The thin lower band
  // is compressed towards the tangent plane. The upper rim scatters
  // more of the lunar beam than the belly of a cloud.
  const aa=new Float32Array(w)
  for(let x=0;x<w;x++){
    const u=(x/w-mx)*2*pi
    aa[x]=Math.exp(-u*u*19)
  }
  for(let y=0;y<h;y++){
    const fy=y/h
    const density=sat((1-fy)*12)*sat(fy*4.5)
    const v=(fy-my)*coverage*.512*2*pi
    const gain=Math.exp(-v*v*22)
    const band=sat((fy-.731)*6.1)
    const low=Math.min(h-1,Math.floor((h-1-y)*1.83))*w
    for(let x=0;x<w;x++){
      const i=y*w+x
      const f=noise[i],p=aa[x]*gain
      const gust=noise[(x+421)%w+low]
      const optical=f*(1-.42*band)+gust*.52*band+.31*fy-.149
      const cloudy=sat(2.53*optical)
      const edge=sat((f-noise[Math.max(0,y-2)*w+x])*2.4+.39-cloudy*.36)
      const sky=26+18*fy+32*band+6*gust+9*edge
      const light=p*(68+52*edge+18*(1-cloudy))
      data[4*i]=sky*.822+light*.874
      data[4*i+1]=sky*1.056+light
      data[4*i+2]=sky*1.398+light*1.103
      data[4*i+3]=density*cloudy*(179+16*rng0())*(1-.41*p)
    }
  }
  src.putImageData(picture,0,0)
  return field
}
export const night=graphic('00:seaward',1972,446,(g,w,h)=>{
  const random=rng(774682)
  const mx=.5+azimuth/(2*pi),my=(top-radius*Math.tan(altitude))/(top-foot)
  const grad=g.createLinearGradient(0,0,0,h)
  // Keep the last few degrees flat against the matching zenith plate.
  // At the closest sill even a narrow gradient here reads as a ring.
  grad.addColorStop(0,'#0b1323')
  grad.addColorStop(.086,'#0b1323')
  grad.addColorStop(.241,'#1b2d48')
  grad.addColorStop(.52,'#2a4362')
  grad.addColorStop(.69,'#445e7b')
  grad.addColorStop(.795,'#6985a1')
  grad.addColorStop(.876,'#9bb8d0')
  grad.addColorStop(.9,'#7c99b2')
  grad.addColorStop(1,'#1f3546')
  g.fillStyle=grad;g.fillRect(0,0,w,h)
  // Thin the brightest stars towards the visible horizon. Angular units
  // keep the brightest points round on the cylindrical print.
  const ratio=h/(w*coverage)
  for(let i=0;i<353;i++){
    const x=random()*w,y=h*.82*random(),r=.194+random()**5*.411
    g.globalAlpha=(.267+.426*random())*(1-.93*(y/h))*Math.min(1,y/(h*.08))
    g.save();g.translate(x,y);g.scale(1,ratio)
    circle(g,'#c5d3e6',0,0,r)
    g.restore()
  }
  g.globalAlpha=1
  g.save()
  g.translate(mx*w,my*h);g.scale(1,ratio)
  const veil=g.createRadialGradient(0,0,0,0,0,124)
  veil.addColorStop(0,'#fffef6')
  veil.addColorStop(.028,'rgba(235,241,239,.972)')
  veil.addColorStop(.066,'rgba(217,230,236,.978)')
  veil.addColorStop(.19,'rgba(204,223,231,.841)')
  veil.addColorStop(.431,'rgba(166,196,215,.512)')
  veil.addColorStop(.65,'rgba(127,161,188,.221)')
  veil.addColorStop(.871,'rgba(106,135,177,.059)')
  veil.addColorStop(1,'rgba(93,119,154,0)')
  g.fillStyle=veil;g.fillRect(-125,-125,250,250)
  g.restore()
  const cloud=cloudbank(mx,(my-.37)/.512)
  g.drawImage(cloud,0,h*.37,w,h*.512)
})
