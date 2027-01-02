import * as T from 'three'
import type {Kit} from '../../shared/kit'
import {graphic} from '../../../print'
import {api,paint,pi,rng,round,screw,side,small} from '../craft/shop'
import {iron,lens,pin,seam,wet} from './fittings'
import {portFlux,portTint} from './illumination'
import {moonBasin} from './apertures'

const rubber=small(paint('rubber',0x2c3835))
const cap=small(paint('steel',0xb7b5a5,.31))
export const porcelain=small(paint('ceramic',0xd2d9c7,.26))

// The straight runs end at different distances from the water. Return
// both tactile ribs on a corner piece with the same joint on either end.
export function corner(b:Kit,x:number,z:number,s:number,t:number){
  b.box(x+s*.121,.016,z+t*.1375,.2718,.037,.2378,round(wet,.008))
  b.box(x+s*.121,.0353,z+t*.018,.267,.002,.003,seam)
  b.box(x-s*.015,.0353,z+t*.136,.003,.002,.239,seam)
  for(const a of [.061,.171]){
    b.box(x+s*a,.036,z+t*(a-.0025)/2,.005,.003,a-.0025,porcelain)
    b.box(x+s*(a-.013)/2,.036,z+t*a,a+.018,.003,.005,porcelain)
  }
}

// Match the lengthwise chords of the lens, bezel and retaining shoes.
// A 70 cm undivided edge bows away from its fixings under refraction.
function bezel(){
  const p:number[]=[],uv:number[]=[],idx:number[]=[]
  const n=30
  for(const [w,h,r,d] of [
    [.717,.222,.037,.0075],[.717,.222,.037,.035],[.706,.211,.034,.044],
    [.666,.202,.029,.046],[.658,.201,.026,.078],[.648,.192,.024,.086],
    [.582,.154,.015,.086],[.562,.136,.012,.078],[.562,.136,.012,.061]
  ]){
    const start=p.length/3
    function vertex(x:number,y:number){
      p.push(x,y,d);uv.push(.5+x/.717,.5+y/.222)
    }
    for(let j=0;j<4;j++){
      const sign=j<2?1:-1
      for(let i=0;i<=2;i++){
        const a=(j+i/2)*pi/2
        vertex((j===0||j===3?1:-1)*(w/2-r)+r*Math.cos(a),sign*(h/2-r)+r*Math.sin(a))
      }
      if(j%2===0)for(let i=4;i>=-4;i--)vertex(sign*i*.0552,sign*h/2)
    }
    if(start)for(let i=0;i<n;i++){
      const a=start+i,c=start+(i+1)%n
      idx.push(a-n,c-n,a,c-n,c,a)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  return g
}

// Two narrow fluorescent tubes behind a ribbed safety cover. The short
// cathode shields leave the ends cool and dim. Bake the transmission on
// a single shared print so the ridges filter away at the opposite bank.
const flutes=graphic('00:flood-lens',220,50,(g,w,h)=>{
  const r=rng(821)
  const sheet=g.createImageData(w,h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const end=Math.min(1,(x+1)/23,(w-x)/23),v=(y+.5)/h
    const lamp=Math.exp(-42*(Math.abs(v-.5)-.212)**2)
    const gill=.918+.082*Math.cos(2*pi*y*.219)
    const tube=(.579+.416*lamp)*gill*(.393+.607*end)
    const wear=(1-end)*.183+r()*.044+.115*r()**9
    const i=4*(x+y*w)
    sheet.data[i]=255*tube*(1-wear*.86)
    sheet.data[i+1]=255*tube*(1-wear*.63)
    sheet.data[i+2]=255*tube*(1-wear)
    sheet.data[i+3]=255
  }
  // putImageData bypasses the atlas transform. Draw the resulting
  // plate at the assigned coordinates, including the low-grade scale.
  const glass=document.createElement('canvas')
  glass.width=w;glass.height=h
  glass.getContext('2d')!.putImageData(sheet,0,0)
  g.drawImage(glass,0,0)
})
export function port(b:Kit,x:number,z:number,s:number,flux=portFlux){
  const y=-.384
  // A drawn shell against the tile, a gasket beneath the separate glass
  // and two folded shoes which actually carry all nine protection bars.
  b.group(x,y,z,-s*pi/2,k=>{
    k.mesh(bezel(),0,0,0,iron)
    k.mesh(new T.BoxGeometry(.57,.139,.016,10),0,0,.078,rubber)
    k.mesh(new T.BoxGeometry(.552,.126,.011,10),0,0,.088,{...lens(portTint,flux*29.2),mark:flutes})
    k.mesh(new T.BoxGeometry(.562,.134,.009,10),0,0,.0981,small(api.glass))
    for(const t of side){
      k.mesh(new T.BoxGeometry(.592,.017,.031,10),0,t*.077,.1005,pin)
      for(const a of side)screw(k,t*.309,a*.056,.0858,.0088,cap)
    }
    for(let i=-4;i<=4;i++)k.box(i*.063,0,.111,.009,.15,.012,pin)
    // Reversed drip edge. The lower return cuts off the upward view
    // of the lamp but stays clear of the axis of the refractor.
    const rim=round(iron,.002)
    k.box(0,.078,.132,.592,.006,.051,rim,[.292,0,0])
    k.box(0,.060,.155,.592,.022,.005,rim)
    for(const end of side)k.box(.292*end,.051,.133,.008,.045,.039,rim)
  })
}

// A single insert holds twenty-five load bars. Their downturned webs
// have dark folded edges. Both cut ends are hidden in the side channels,
// and the bottom returns into the dark trough.
function grille(){
  const p:number[]=[],uv:number[]=[],n:number[]=[],ix:number[]=[]
  for(let i=-12;i<=12;i++){
    const z=.026*i
    for(const [u,v,y,h,a] of [[-.007,-.0064,-.003,.003,-1],[-.0064,.0064,.003,.003,0],[.0064,.007,.003,-.003,1]]){
      const j=p.length/3
      for(const [d,t] of [[u,y],[v,h]])for(const s of side){
        p.push(.051*s,t,z+d);uv.push((s+1)/2,.5+(z+d)/.64)
        n.push(0,a?.099504:1,.995037*a)
      }
      ix.push(j,j+2,j+1,j+1,j+2,j+3)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix)
  return g
}

// Short removable grilles, lipped side channels and a central bearer.
// 12 mm clear heel slots. Cartridges are bedded individually in the frame.
export function channel(b:Kit,x:number,z:number){
  b.box(x,.002,z,.119,.004,2.811,rubber)
  const clamp=small(iron)
  for(const t of side)b.box(x+t*.055,.006,z,.009,.012,2.811,clamp)
  for(let j=0;j<4;j++){
    const v=z+(j-1.5)*.702
    b.box(x,.006,v,.007,.005,.696,clamp)
    b.mesh(grille(),x,.009,v,{...pin,density:18})
    for(const t of side){
      const h=v+t*.334
      b.box(x,.008,h,.102,.008,.028,clamp)
      b.cyl(x,.012,h,.008,.0016,cap,8)
      b.box(x,.013,h,.012,.0008,.0018,small(api.rim),v*t)
    }
  }
}

// The last high water line records a narrow, broken tide of dissolved
// minerals. The active pool remains clear, including at the lowest eye.
const deposits=[0,1,2].map(key=>graphic('00:tide:'+key,416,21,(g,w,h)=>{
  const r=rng(72419+key*13)
  let v=h*.49
  for(let x=0;x<w;x++){
    v+=(r()-.5)*.91+(h*.49-v)*.06
    const a=Math.min(1,x/31,(w-x)/31)*Math.max(0,.51+.41*Math.sin(.061*x+key)+.28*Math.cos(.127*x+key*2))
    g.fillStyle='#716e58'
    g.globalAlpha=a*.27
    g.fillRect(x,v+2,1,h-v)
    for(let i=0;i<5;i++){
      g.fillStyle=i%2?'#efefc9':'#cdbd93'
      g.globalAlpha=a*(.107+r()*.55)
      g.fillRect(x,v+(r()-.5)*(i===4?18:5),.65+r()*.81,.4+r()**2*1.66)
    }
  }
  g.globalAlpha=1
}))

export function depositsAt(b:Kit,x:number,z:number,s:number){
  const y=moonBasin.level+.017
  const surface=paint('trace',0xffffff,.91)
  for(const [i,v] of [-11.264,-8.12,-4.628,-1.563,.755,3.255].entries()){
    b.print(x-s*.00867,y,v,1.421,.029,deposits[(i+(s>0?2:0))%3],-s*pi/2,surface)
  }
  for(const [i,u] of [2.486,4.15,9.76,11.928].entries()){
    b.print(u,y,z-s*.00867,1.483,.029,deposits[(i+(s>0?1:0))%3],s>0?pi:0,surface)
  }
}
